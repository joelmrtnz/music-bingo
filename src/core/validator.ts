import type { Card, Deck, Issue, Song } from "./types";

export interface ValidateOptions {
  /** Minimum number of songs any two cards must NOT share. Defaults to 3. */
  readonly minDifferentSongs?: number;
}

const key = (song: Song) => song.title + " :: " + song.artist;

const songsOf = (card: Card): Song[] => card.cells.filter((cell): cell is Song => cell !== null);

/**
 * Audits a finished deck against the rules that make the game fair. Returns
 * every problem it finds rather than throwing, so a caller can show them all.
 */
export function validateDeck(deck: Deck, options: ValidateOptions = {}): Issue[] {
  const minDifferent = options.minDifferentSongs ?? 3;
  const issues: Issue[] = [];
  const sets: Set<string>[] = [];

  for (const card of deck.cards) {
    const songs = songsOf(card);
    const keys = songs.map(key);
    const unique = new Set(keys);
    sets.push(unique);

    if (songs.length !== deck.songsPerCard) {
      issues.push({
        code: "WRONG_SONG_COUNT",
        cards: [card.number],
        message:
          "Card " + card.number + " holds " + songs.length + " songs instead of " +
          deck.songsPerCard + ".",
      });
    }

    if (unique.size !== keys.length) {
      const repeated = [...new Set(keys.filter((k, i) => keys.indexOf(k) !== i))];
      issues.push({
        code: "DUPLICATE_SONG_IN_CARD",
        cards: [card.number],
        message:
          "Card " + card.number + " repeats " + repeated.join(", ") +
          ", so one song would cross off two cells.",
      });
    }

    const freeColumns: number[] = [];
    for (let row = 0; row < card.rows; row += 1) {
      const cells = card.cells.slice(row * card.cols, (row + 1) * card.cols);
      const free = cells.reduce<number[]>(
        (acc, cell, index) => (cell === null ? [...acc, index] : acc),
        [],
      );
      if (free.length > 1) {
        issues.push({
          code: "ROW_FREE_CELL_COUNT",
          cards: [card.number],
          message:
            "Card " + card.number + " row " + (row + 1) + " has " + free.length +
            " free cells, so that row is easier to complete than the others.",
        });
      }
      if (free.length === 1) freeColumns.push(free[0] as number);
    }

    if (
      card.rows > 1 &&
      card.cols > 1 &&
      freeColumns.length === card.rows &&
      new Set(freeColumns).size === 1
    ) {
      issues.push({
        code: "FREE_CELLS_IN_ONE_COLUMN",
        cards: [card.number],
        message: "Card " + card.number + " stacks every free cell in one column.",
      });
    }
  }

  for (let i = 0; i < sets.length; i += 1) {
    for (let j = i + 1; j < sets.length; j += 1) {
      const a = sets[i] as Set<string>;
      const b = sets[j] as Set<string>;
      let shared = 0;
      for (const song of a) if (b.has(song)) shared += 1;
      const different = deck.songsPerCard - shared;
      const numbers = [
        (deck.cards[i] as Card).number,
        (deck.cards[j] as Card).number,
      ];

      if (a.size === b.size && different === 0) {
        issues.push({
          code: "IDENTICAL_CARDS",
          cards: numbers,
          message: "Cards " + numbers.join(" and ") + " are identical.",
        });
      } else if (different < minDifferent) {
        issues.push({
          code: "CARDS_TOO_SIMILAR",
          cards: numbers,
          message:
            "Cards " + numbers.join(" and ") + " differ by only " + different +
            " songs (at least " + minDifferent + " required).",
        });
      }
    }
  }

  return issues;
}
