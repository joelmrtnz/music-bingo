import { describe, expect, it } from "vitest";

import { generateDeck } from "../generator";
import { simulateGame } from "../simulate";
import type { Song } from "../types";

const playlist = (count: number): Song[] =>
  Array.from({ length: count }, (_, index) => ({
    title: "Song " + (index + 1),
    artist: "Artist " + (index + 1),
  }));

describe("simulateGame", () => {
  it("finds a line before a full card, and both within the playlist", () => {
    const songs = playlist(40);
    const length = simulateGame(generateDeck({ songs, cards: 18 }), songs);

    expect(length.firstLine).toBeGreaterThanOrEqual(3);
    expect(length.firstLine).toBeLessThan(length.fullCard);
    expect(length.fullCard).toBeLessThanOrEqual(40);
  });

  it("ends sooner with more cards in play", () => {
    const songs = playlist(60);
    const few = simulateGame(generateDeck({ songs, cards: 2 }), songs);
    const many = simulateGame(generateDeck({ songs, cards: 40 }), songs);

    expect(many.fullCard).toBeLessThan(few.fullCard);
  });

  it("needs every song when the only card holds the whole playlist", () => {
    const songs = playlist(9);
    const length = simulateGame(generateDeck({ songs, cards: 1 }), songs);

    expect(length.fullCard).toBe(9);
  });

  it("counts songs the playlist lists twice only once", () => {
    const songs = playlist(9);
    const length = simulateGame(generateDeck({ songs, cards: 1 }), [...songs, ...songs]);

    expect(length.fullCard).toBe(9);
  });
});
