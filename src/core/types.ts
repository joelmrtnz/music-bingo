export interface Song {
  readonly title: string;
  readonly artist: string;
}

/** A cell is either a song to cross off, or a free (unused) slot. */
export type Cell = Song | null;

export interface Card {
  readonly number: number;
  readonly rows: number;
  readonly cols: number;
  readonly cells: readonly Cell[];
}

export interface Deck {
  readonly cards: readonly Card[];
  readonly rows: number;
  readonly cols: number;
  readonly songsPerCard: number;
  /** Songs dropped because the playlist listed them more than once. */
  readonly duplicatesRemoved: number;
  /** Highest number of songs any two cards have in common. */
  readonly worstOverlap: number;
  /** The distinctness floor this deck was built and checked against. */
  readonly minDifferentSongs: number;
}

export type BoardSize = "small" | "medium" | "large";

export type IssueCode =
  | "WRONG_SONG_COUNT"
  | "DUPLICATE_SONG_IN_CARD"
  | "IDENTICAL_CARDS"
  | "CARDS_TOO_SIMILAR"
  | "ROW_FREE_CELL_COUNT"
  | "FREE_CELLS_IN_ONE_COLUMN";

export interface Issue {
  readonly code: IssueCode;
  readonly message: string;
  /** Card numbers the issue refers to. */
  readonly cards: readonly number[];
}

export type ErrorCode =
  | "NOT_ENOUGH_SONGS"
  | "IMPOSSIBLE_DISTINCTNESS"
  | "INVALID_BOARD"
  | "GENERATOR_FAILED";

export class BingoError extends Error {
  constructor(
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "BingoError";
  }
}
