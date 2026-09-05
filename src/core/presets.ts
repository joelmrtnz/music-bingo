import type { BoardSize } from "./types";

export interface BoardShape {
  readonly rows: number;
  readonly cols: number;
}

/**
 * With one free cell per row, a board of R rows and C columns holds
 * R * (C - 1) songs: 6, 9 and 16 for the three presets.
 */
export const BOARD_SIZES: Record<BoardSize, BoardShape> = {
  small: { rows: 3, cols: 3 },
  medium: { rows: 3, cols: 4 },
  large: { rows: 4, cols: 5 },
};

export const DEFAULT_SIZE: BoardSize = "medium";
