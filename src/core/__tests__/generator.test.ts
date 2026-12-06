import { describe, expect, it } from "vitest";

import { generateDeck } from "../generator";
import { BOARD_SIZES } from "../presets";
import { validateDeck } from "../validator";
import { BingoError, type Card, type Song } from "../types";

const playlist = (count: number): Song[] =>
  Array.from({ length: count }, (_, index) => ({
    title: "Song " + (index + 1),
    artist: "Artist " + (index + 1),
  }));

const songsOf = (card: Card) => card.cells.filter((cell): cell is Song => cell !== null);

const keysOf = (card: Card) => songsOf(card).map((song) => song.title + song.artist);

describe("generateDeck", () => {
  it.each(["small", "medium", "large"] as const)("fills a %s board", (size) => {
    const { rows, cols } = BOARD_SIZES[size];
    const deck = generateDeck({ songs: playlist(40), cards: 6, size });

    expect(deck.songsPerCard).toBe(rows * (cols - 1));
    for (const card of deck.cards) {
      expect(card.cells).toHaveLength(rows * cols);
      expect(songsOf(card)).toHaveLength(deck.songsPerCard);
    }
  });

  it("accepts explicit rows and columns over the preset", () => {
    const deck = generateDeck({ songs: playlist(40), cards: 3, size: "small", rows: 2, cols: 6 });

    expect(deck.rows).toBe(2);
    expect(deck.cols).toBe(6);
    expect(deck.songsPerCard).toBe(10);
  });

  it("never repeats a song inside a card", () => {
    for (let run = 0; run < 20; run += 1) {
      const deck = generateDeck({ songs: playlist(32), cards: 18, candidatesPerCard: 200 });
      for (const card of deck.cards) {
        const keys = keysOf(card);
        expect(new Set(keys).size).toBe(keys.length);
      }
    }
  });

  it("leaves exactly one free cell per row, never all in one column", () => {
    for (let run = 0; run < 20; run += 1) {
      const deck = generateDeck({ songs: playlist(32), cards: 18, candidatesPerCard: 200 });
      for (const card of deck.cards) {
        const freeColumns: number[] = [];
        for (let row = 0; row < card.rows; row += 1) {
          const cells = card.cells.slice(row * card.cols, (row + 1) * card.cols);
          const free = cells.flatMap((cell, index) => (cell === null ? [index] : []));
          expect(free).toHaveLength(1);
          freeColumns.push(free[0] as number);
        }
        expect(new Set(freeColumns).size).toBeGreaterThan(1);
      }
    }
  });

  it("keeps at least the requested number of songs different between any two cards", () => {
    for (let run = 0; run < 4; run += 1) {
      const deck = generateDeck({ songs: playlist(32), cards: 18, minDifferentSongs: 3 });
      expect(deck.worstOverlap).toBeLessThanOrEqual(deck.songsPerCard - 3);
      expect(validateDeck(deck, { minDifferentSongs: 3 })).toEqual([]);
    }
  });

  it("records the floor it was built against", () => {
    const generous = generateDeck({ songs: playlist(32), cards: 4 });
    const tight = generateDeck({ songs: playlist(11), cards: 2 });

    expect(generous.minDifferentSongs).toBe(3);
    expect(tight.minDifferentSongs).toBe(2);
  });

  it("honours a stricter distinctness requirement", () => {
    const deck = generateDeck({ songs: playlist(32), cards: 8, minDifferentSongs: 6 });

    expect(deck.worstOverlap).toBeLessThanOrEqual(3);
    expect(validateDeck(deck, { minDifferentSongs: 6 })).toEqual([]);
  });

  it("drops songs the playlist lists twice", () => {
    const songs = playlist(20);
    const deck = generateDeck({ songs: [...songs, songs[0] as Song, songs[1] as Song], cards: 4 });

    expect(deck.duplicatesRemoved).toBe(2);
  });

  it("can build a board with no free cells", () => {
    const deck = generateDeck({ songs: playlist(30), cards: 4, rows: 3, cols: 3, freeCellPerRow: false });

    expect(deck.songsPerCard).toBe(9);
    expect(deck.cards.every((card) => card.cells.every((cell) => cell !== null))).toBe(true);
  });

  it("produces a different deck on every call", () => {
    const first = generateDeck({ songs: playlist(32), cards: 18 });
    const second = generateDeck({ songs: playlist(32), cards: 18 });
    const serialise = (deck: typeof first) => deck.cards.map(keysOf).join("|");

    expect(serialise(first)).not.toBe(serialise(second));
  });

  describe("refuses impossible requests", () => {
    it("when the playlist is shorter than one card", () => {
      expect(() => generateDeck({ songs: playlist(5), cards: 2 })).toThrowError(
        expect.objectContaining({ code: "NOT_ENOUGH_SONGS" }),
      );
    });

    it("but not when the caller leaves the floor on auto", () => {
      // 10 songs and 9 per card force an overlap of 8: auto settles for the
      // one song that can differ instead of refusing to build anything.
      const deck = generateDeck({ songs: playlist(10), cards: 2 });

      expect(deck.minDifferentSongs).toBe(1);
      expect(validateDeck(deck, { minDifferentSongs: deck.minDifferentSongs })).toEqual([]);
    });

    it("when distinctness cannot be satisfied by any deck", () => {
      // 10 songs, 9 per card: two cards must share at least 8 of them.
      expect(() =>
        generateDeck({ songs: playlist(10), cards: 2, minDifferentSongs: 3 }),
      ).toThrowError(expect.objectContaining({ code: "IMPOSSIBLE_DISTINCTNESS" }));
    });

    it("with the numbers behind the refusal", () => {
      expect(() => generateDeck({ songs: playlist(5), cards: 2 })).toThrowError(
        expect.objectContaining({ details: { songs: 5, songsPerCard: 9 } }),
      );
    });
  });

  describe("when fitting cards to the playlist", () => {
    it("builds as many cards as the rules allow instead of refusing", () => {
      const deck = generateDeck({ songs: playlist(12), cards: 100, fitCards: true });

      expect(deck.cards.length).toBeGreaterThanOrEqual(1);
      expect(deck.cards.length).toBeLessThan(100);
      expect(validateDeck(deck, { minDifferentSongs: deck.minDifferentSongs })).toEqual([]);
    });

    it("settles for one card when every second card would repeat the first", () => {
      expect(generateDeck({ songs: playlist(9), cards: 5, fitCards: true }).cards).toHaveLength(1);
    });

    it("still builds every card the playlist can afford", () => {
      expect(generateDeck({ songs: playlist(32), cards: 18, fitCards: true }).cards).toHaveLength(18);
    });

    it("still refuses a playlist shorter than one card", () => {
      expect(() => generateDeck({ songs: playlist(5), cards: 2, fitCards: true })).toThrowError(
        expect.objectContaining({ code: "NOT_ENOUGH_SONGS" }),
      );
    });
  });

  describe("refuses", () => {
    it("a board that makes no sense", () => {
      expect(() => generateDeck({ songs: playlist(32), cards: 2, rows: 3, cols: 1 })).toThrowError(
        BingoError,
      );
      expect(() => generateDeck({ songs: playlist(32), cards: 0 })).toThrowError(BingoError);
    });
  });
});
