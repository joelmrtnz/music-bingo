import { BOARD_SIZES, DEFAULT_SIZE } from "./presets";
import { randomFloat, randomInt, shuffle } from "./random";
import { validateDeck } from "./validator";
import {
  BingoError,
  songKey,
  type BoardSize,
  type Card,
  type Cell,
  type Deck,
  type Song,
} from "./types";

export interface GenerateOptions {
  readonly songs: readonly Song[];
  readonly cards: number;
  /** Board shape: a preset, or explicit rows/cols which take precedence. */
  readonly size?: BoardSize;
  readonly rows?: number;
  readonly cols?: number;
  /** One free cell per row keeps every row worth the same when calling a line. */
  readonly freeCellPerRow?: boolean;
  /**
   * Minimum number of songs any two cards must NOT share. "auto" (the default)
   * asks for three when the playlist can afford it and relaxes when it cannot,
   * so a short playlist degrades instead of failing.
   */
  readonly minDifferentSongs?: number | "auto";
  /** How many candidate cards to try before settling for the best one seen. */
  readonly candidatesPerCard?: number;
  /**
   * Return as many cards as the playlist allows instead of refusing when it
   * cannot reach `cards`; the deck then holds fewer cards than requested.
   */
  readonly fitCards?: boolean;
}

const DEFAULTS = {
  freeCellPerRow: true,
  minDifferentSongs: "auto",
  candidatesPerCard: 5000,
  fitCards: false,
} as const;

/** Fresh searches tried when a fitted deck comes up short, keeping the longest. */
const FIT_ATTEMPTS = 3;

/** What "auto" aims for when the playlist is long enough to allow it. */
const PREFERRED_DIFFERENCE = 3;



function dedupe(songs: readonly Song[]): { unique: Song[]; removed: number } {
  const seen = new Map<string, Song>();
  for (const song of songs) {
    if (!seen.has(songKey(song))) seen.set(songKey(song), song);
  }
  return { unique: [...seen.values()], removed: songs.length - seen.size };
}

export function generateDeck(options: GenerateOptions): Deck {
  const settings = { ...DEFAULTS, ...options };
  const shape = BOARD_SIZES[options.size ?? DEFAULT_SIZE];
  const rows = options.rows ?? shape.rows;
  const cols = options.cols ?? shape.cols;

  if (!Number.isInteger(rows) || !Number.isInteger(cols) || rows < 1 || cols < 1) {
    throw new BingoError("INVALID_BOARD", "Rows and columns must be positive integers.");
  }
  if (settings.freeCellPerRow && cols < 2) {
    throw new BingoError(
      "INVALID_BOARD",
      "A board with a free cell on every row needs at least 2 columns.",
    );
  }
  if (!Number.isInteger(settings.cards) || settings.cards < 1) {
    throw new BingoError("INVALID_BOARD", "The deck needs at least one card.");
  }

  const songsPerCard = rows * (cols - (settings.freeCellPerRow ? 1 : 0));
  const { unique, removed } = dedupe(settings.songs);
  const poolSize = unique.length;

  if (poolSize < songsPerCard) {
    throw new BingoError(
      "NOT_ENOUGH_SONGS",
      "A " + rows + " by " + cols + " card needs " + songsPerCard +
        " songs; the playlist has " + poolSize + ".",
      { songs: poolSize, songsPerCard },
    );
  }

  // Pigeonhole: two cards of N songs drawn from a pool of P always share at
  // least 2N - P of them, so the request can be impossible before we start.
  const forcedOverlap = Math.max(0, 2 * songsPerCard - poolSize);
  const bestPossibleDifference = songsPerCard - forcedOverlap;

  const minDifferent =
    settings.minDifferentSongs === "auto"
      ? Math.max(1, Math.min(PREFERRED_DIFFERENCE, bestPossibleDifference))
      : settings.minDifferentSongs;

  // Only one card can meet the floor, so fitting settles for that one card.
  const onlyOneFits = bestPossibleDifference < minDifferent;
  if (settings.cards > 1 && onlyOneFits && !settings.fitCards) {
    const missing = songsPerCard + minDifferent - poolSize;
    throw new BingoError(
      "IMPOSSIBLE_DISTINCTNESS",
      "Two cards of " + songsPerCard + " songs can differ by at most " +
        bestPossibleDifference + " when only " + poolSize +
        " songs are available. Add " + missing + " more songs or use a smaller board.",
      { songs: poolSize, songsPerCard },
    );
  }

  const search = {
    cards: onlyOneFits ? 1 : settings.cards,
    minDifferentSongs: minDifferent,
    candidatesPerCard: settings.candidatesPerCard,
    forcedOverlap,
    fitCards: settings.fitCards,
  };
  let picks = selectSongSets(poolSize, songsPerCard, search);
  for (let attempt = 1; attempt < FIT_ATTEMPTS && picks.length < search.cards; attempt += 1) {
    const retry = selectSongSets(poolSize, songsPerCard, search);
    if (retry.length > picks.length) picks = retry;
  }
  const cards: Card[] = picks.map((indexes, index) => ({
    number: index + 1,
    rows,
    cols,
    cells: layout(
      indexes.map((songIndex) => unique[songIndex] as Song),
      rows,
      cols,
      settings.freeCellPerRow,
    ),
  }));

  const deck: Deck = {
    cards,
    rows,
    cols,
    songsPerCard,
    duplicatesRemoved: removed,
    worstOverlap: worstOverlap(picks),
    minDifferentSongs: minDifferent,
  };

  // The generator audits its own output: a deck that breaks a rule never
  // reaches the printer.
  const issues = validateDeck(deck, { minDifferentSongs: minDifferent });
  if (issues.length > 0) {
    throw new BingoError("GENERATOR_FAILED", issues.map((issue) => issue.message).join(" "));
  }
  return deck;
}

/**
 * Picks one song set per card, greedily keeping each new card as unlike the
 * previous ones as it can while spreading the playlist evenly. Songs are
 * handled as indexes into the pool: the search runs millions of comparisons.
 */
function selectSongSets(
  poolSize: number,
  songsPerCard: number,
  settings: {
    cards: number;
    minDifferentSongs: number;
    candidatesPerCard: number;
    forcedOverlap: number;
    fitCards: boolean;
  },
): number[][] {
  const maxShared = songsPerCard - settings.minDifferentSongs;
  // Cards are made as unlike each other as the playlist allows, so the search
  // stops early only on a candidate nothing could beat: the overlap the pool
  // size makes unavoidable. Otherwise it spends the whole budget, which is
  // what the extra distinctness is worth on a 32-song playlist.
  const target = settings.forcedOverlap;

  const usage = new Int32Array(poolSize);
  const rank = new Float64Array(poolSize);
  const order = Array.from({ length: poolSize }, (_, index) => index);
  const byRank = (a: number, b: number) => (rank[a] as number) - (rank[b] as number);

  const masks: Uint8Array[] = [];
  const picks: number[][] = [];

  for (let cardIndex = 0; cardIndex < settings.cards; cardIndex += 1) {
    let best: number[] | null = null;
    let bestWorst = Number.POSITIVE_INFINITY;
    let bestTotal = Number.POSITIVE_INFINITY;

    for (let attempt = 0; attempt < settings.candidatesPerCard; attempt += 1) {
      // Bias the draw toward the songs used least so far, with enough jitter
      // that the order still changes on every attempt.
      for (let i = 0; i < poolSize; i += 1) rank[i] = (usage[i] as number) + randomFloat() * 1.4;
      order.sort(byRank);
      const candidate = order.slice(0, songsPerCard);

      let worst = 0;
      let total = 0;
      for (const mask of masks) {
        let shared = 0;
        for (const songIndex of candidate) shared += mask[songIndex] as number;
        if (shared > worst) worst = shared;
        total += shared;
      }

      if (worst < bestWorst || (worst === bestWorst && total < bestTotal)) {
        best = candidate;
        bestWorst = worst;
        bestTotal = total;
      }
      if (bestWorst <= target) break;
    }

    if (best === null || bestWorst > maxShared) {
      if (settings.fitCards) break;
      throw new BingoError(
        "GENERATOR_FAILED",
        "Could not build card " + (cardIndex + 1) + " while keeping " +
          settings.minDifferentSongs +
          " songs different from every other card. Try fewer cards or a longer playlist.",
        { songs: poolSize, songsPerCard },
      );
    }

    const mask = new Uint8Array(poolSize);
    for (const songIndex of best) {
      mask[songIndex] = 1;
      usage[songIndex] = (usage[songIndex] as number) + 1;
    }
    masks.push(mask);
    picks.push(best);
  }

  return picks;
}

/** Column of the free cell on each row, never the same column on every row. */
function freeColumns(rows: number, cols: number): number[] {
  for (;;) {
    const columns = Array.from({ length: rows }, () => randomInt(cols));
    if (rows < 2 || cols < 2 || new Set(columns).size > 1) return columns;
  }
}

function layout(songs: Song[], rows: number, cols: number, freeCellPerRow: boolean): Cell[] {
  const pool = shuffle(songs);
  const columns = freeCellPerRow ? freeColumns(rows, cols) : [];
  const cells: Cell[] = [];
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      cells.push(freeCellPerRow && columns[row] === col ? null : (pool.pop() as Song));
    }
  }
  return cells;
}

function worstOverlap(picks: readonly number[][]): number {
  let worst = 0;
  for (let i = 0; i < picks.length; i += 1) {
    const first = new Set(picks[i] as number[]);
    for (let j = i + 1; j < picks.length; j += 1) {
      let shared = 0;
      for (const songIndex of picks[j] as number[]) if (first.has(songIndex)) shared += 1;
      if (shared > worst) worst = shared;
    }
  }
  return worst;
}
