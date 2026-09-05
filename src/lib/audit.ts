import { validateDeck, type Deck, type Issue, type Song } from "@/core";

export interface DeckAudit {
  readonly pairs: number;
  readonly worstOverlap: number;
  readonly bestOverlap: number;
  readonly minDifferent: number;
  readonly songsUsed: number;
  readonly songsAvailable: number;
  readonly leastUsed: number;
  readonly mostUsed: number;
  readonly issues: readonly Issue[];
}

const key = (song: Song) => song.title + " :: " + song.artist;

/** Measures a finished deck so the numbers behind the rules can be shown. */
export function auditDeck(deck: Deck, songsAvailable: number): DeckAudit {
  const sets = deck.cards.map(
    (card) => new Set(card.cells.filter((cell): cell is Song => cell !== null).map(key)),
  );

  let worstOverlap = 0;
  let bestOverlap = Number.POSITIVE_INFINITY;
  let pairs = 0;
  for (let i = 0; i < sets.length; i += 1) {
    for (let j = i + 1; j < sets.length; j += 1) {
      let shared = 0;
      for (const song of sets[i] as Set<string>) {
        if ((sets[j] as Set<string>).has(song)) shared += 1;
      }
      worstOverlap = Math.max(worstOverlap, shared);
      bestOverlap = Math.min(bestOverlap, shared);
      pairs += 1;
    }
  }

  const uses = new Map<string, number>();
  for (const set of sets) {
    for (const song of set) uses.set(song, (uses.get(song) ?? 0) + 1);
  }
  const counts = [...uses.values()];

  return {
    pairs,
    worstOverlap,
    bestOverlap: pairs === 0 ? 0 : bestOverlap,
    minDifferent: deck.songsPerCard - worstOverlap,
    songsUsed: uses.size,
    songsAvailable,
    leastUsed: counts.length === 0 ? 0 : Math.min(...counts),
    mostUsed: counts.length === 0 ? 0 : Math.max(...counts),
    issues: validateDeck(deck, { minDifferentSongs: deck.minDifferentSongs }),
  };
}
