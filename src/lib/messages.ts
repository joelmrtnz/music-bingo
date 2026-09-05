import { BingoError } from "@/core";

/**
 * The core library speaks English and reports typed codes; the interface is in
 * Spanish, so the translation happens here rather than inside the library.
 */
const BY_CODE: Record<string, string> = {
  NOT_ENOUGH_SONGS:
    "La playlist no tiene canciones suficientes para un cartón de este tamaño. Probá un tablero más chico.",
  IMPOSSIBLE_DISTINCTNESS:
    "Con esta cantidad de canciones no se pueden armar cartones tan distintos entre sí. Sumá más canciones, achicá el tablero o bajá las canciones distintas por par.",
  GENERATOR_FAILED:
    "No se pudo armar el mazo con estas opciones. Probá con menos cartones o una playlist más larga.",
  INVALID_BOARD: "Ese tablero no es válido: revisá las filas, las columnas y la cantidad de cartones.",
};

export function describeError(cause: unknown, fallback: string): string {
  if (cause instanceof BingoError) return BY_CODE[cause.code] ?? fallback;
  if (cause instanceof Error && cause.message.length > 0) return cause.message;
  return fallback;
}
