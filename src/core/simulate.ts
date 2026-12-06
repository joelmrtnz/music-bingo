import { shuffle } from "./random";
import { songKey, type Deck, type Song } from "./types";

export interface GameLength {
  /** Songs played until the first card completes a row (median over the runs). */
  readonly firstLine: number;
  /** Songs played until the first card is fully crossed off (median over the runs). */
  readonly fullCard: number;
}

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] as number;
};

/**
 * Plays the whole playlist in random order many times over this deck and
 * counts the songs until the first line and the first full card. Songs that
 * are on no card still take their turn, as they do at the party.
 */
export function simulateGame(deck: Deck, songs: readonly Song[], runs = 500): GameLength {
  const index = new Map<string, number>();
  for (const song of songs) if (!index.has(songKey(song))) index.set(songKey(song), index.size);

  const cards = deck.cards.map((card) =>
    Array.from({ length: card.rows }, (_, row) =>
      card.cells
        .slice(row * card.cols, (row + 1) * card.cols)
        .filter((cell): cell is Song => cell !== null)
        .map((song) => index.get(songKey(song)) as number),
    ),
  );

  const order = Array.from({ length: index.size }, (_, song) => song);
  const turn = new Int32Array(index.size);
  const lines: number[] = [];
  const fulls: number[] = [];

  for (let run = 0; run < runs; run += 1) {
    shuffle(order).forEach((song, position) => {
      turn[song] = position + 1;
    });

    let firstLine = Number.POSITIVE_INFINITY;
    let fullCard = Number.POSITIVE_INFINITY;
    for (const rows of cards) {
      let cardLine = Number.POSITIVE_INFINITY;
      let cardFull = 0;
      for (const row of rows) {
        let rowDone = 0;
        for (const song of row) rowDone = Math.max(rowDone, turn[song] as number);
        cardLine = Math.min(cardLine, rowDone);
        cardFull = Math.max(cardFull, rowDone);
      }
      firstLine = Math.min(firstLine, cardLine);
      fullCard = Math.min(fullCard, cardFull);
    }
    lines.push(firstLine);
    fulls.push(fullCard);
  }

  return { firstLine: median(lines), fullCard: median(fulls) };
}
