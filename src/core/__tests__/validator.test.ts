import { describe, expect, it } from "vitest";

import { validateDeck } from "../validator";
import type { Card, Cell, Deck, IssueCode, Song } from "../types";

const song = (n: number): Song => ({ title: "Song " + n, artist: "Artist " + n });

/** Builds a 3x4 card from song numbers, with `null` for a free cell. */
const card = (number: number, plan: readonly (number | null)[]): Card => ({
  number,
  rows: 3,
  cols: 4,
  cells: plan.map<Cell>((value) => (value === null ? null : song(value))),
});

const deck = (cards: Card[]): Deck => ({
  cards,
  rows: 3,
  cols: 4,
  songsPerCard: 9,
  duplicatesRemoved: 0,
  worstOverlap: 0,
  minDifferentSongs: 3,
});

const healthy = card(1, [1, 2, 3, null, 4, null, 5, 6, null, 7, 8, 9]);

const codes = (issues: ReturnType<typeof validateDeck>): IssueCode[] =>
  issues.map((issue) => issue.code);

describe("validateDeck", () => {
  it("passes a well-formed deck", () => {
    const other = card(2, [10, 11, 12, null, 13, null, 14, 15, null, 16, 17, 18]);

    expect(validateDeck(deck([healthy, other]))).toEqual([]);
  });

  it("catches the same song twice on one card", () => {
    const cheat = card(1, [1, 2, 3, null, 4, null, 5, 6, null, 7, 8, 1]);

    expect(codes(validateDeck(deck([cheat])))).toContain("DUPLICATE_SONG_IN_CARD");
  });

  it("catches two identical cards", () => {
    const twin = { ...healthy, number: 2 };

    expect(codes(validateDeck(deck([healthy, twin])))).toContain("IDENTICAL_CARDS");
  });

  it("catches cards that are too similar", () => {
    // Eight of nine songs shared: only one different.
    const almost = card(2, [1, 2, 3, null, 4, null, 5, 6, null, 7, 8, 99]);

    expect(codes(validateDeck(deck([healthy, almost])))).toContain("CARDS_TOO_SIMILAR");
  });

  it("accepts a similar pair when the caller asks for less distinctness", () => {
    const almost = card(2, [1, 2, 3, null, 4, null, 5, 6, null, 7, 8, 99]);

    expect(validateDeck(deck([healthy, almost]), { minDifferentSongs: 1 })).toEqual([]);
  });

  it("catches a row with two free cells", () => {
    const lopsided = card(1, [1, 2, null, null, 3, null, 4, 5, null, 6, 7, 8]);

    expect(codes(validateDeck(deck([lopsided])))).toContain("ROW_FREE_CELL_COUNT");
  });

  it("catches free cells stacked in a single column", () => {
    const stacked = card(1, [null, 1, 2, 3, null, 4, 5, 6, null, 7, 8, 9]);

    expect(codes(validateDeck(deck([stacked])))).toContain("FREE_CELLS_IN_ONE_COLUMN");
  });

  it("catches a card that lost a song", () => {
    const short = card(1, [1, 2, 3, null, 4, null, 5, 6, null, 7, 8, null]);

    expect(codes(validateDeck(deck([short])))).toContain("WRONG_SONG_COUNT");
  });

  it("names the cards involved in each issue", () => {
    const twin = { ...healthy, number: 7 };
    const issues = validateDeck(deck([healthy, twin]));

    expect(issues[0]?.cards).toEqual([1, 7]);
  });
});
