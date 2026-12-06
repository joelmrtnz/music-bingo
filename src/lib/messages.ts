import { BingoError, type BingoErrorDetails } from "@/core";

/**
 * The core library speaks English and reports typed codes; the interface is in
 * Spanish, so the translation happens here rather than inside the library.
 */
const BY_CODE: Record<string, (details: BingoErrorDetails) => string | null> = {
  NOT_ENOUGH_SONGS: ({ songs, songsPerCard }) =>
    songs === undefined || songsPerCard === undefined
      ? null
      : "Este tablero necesita " + songsPerCard + " canciones y tu lista tiene " + songs + ".",
  INVALID_BOARD: () =>
    "Ese tablero no es válido: revisá las filas, las columnas y la cantidad de cartones.",
};

export function describeError(cause: unknown, fallback: string): string {
  if (cause instanceof BingoError) return BY_CODE[cause.code]?.(cause.details) ?? fallback;
  if (cause instanceof Error && cause.message.length > 0) return cause.message;
  return fallback;
}

/** Shown when the playlist only allows fewer cards than were asked for. */
export function cardsLimitNotice(songs: number, cards: number): string {
  return cards === 1
    ? "Con " + songs + " canciones solo sale 1 cartón distinto."
    : "Con " + songs + " canciones salen hasta " + cards + " cartones distintos.";
}
