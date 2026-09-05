/**
 * Randomness comes from the platform CSPRNG (Web Crypto, available in browsers
 * and Node 18+). Math.random is engine-seeded and biased in some hosts; for a
 * game where players compare cards side by side, that matters.
 *
 * Building a deck asks for millions of values, and one getRandomValues call per
 * value is the slowest part of generation, so entropy is drawn in blocks.
 */
const BLOCK = 4096;

const buffer = new Uint32Array(BLOCK);
let cursor = BLOCK;

function nextWord(): number {
  if (cursor >= BLOCK) {
    globalThis.crypto.getRandomValues(buffer);
    cursor = 0;
  }
  const word = buffer[cursor] as number;
  cursor += 1;
  return word;
}

/** Uniform integer in [0, maxExclusive), rejecting the biased tail. */
export function randomInt(maxExclusive: number): number {
  if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
    throw new RangeError("maxExclusive must be a positive integer");
  }
  const limit = Math.floor(0x100000000 / maxExclusive) * maxExclusive;
  let word = nextWord();
  while (word >= limit) word = nextWord();
  return word % maxExclusive;
}

/** Float in [0, 1) with 32 bits of entropy. */
export function randomFloat(): number {
  return nextWord() / 0x100000000;
}

/** Fisher-Yates on a copy. */
export function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j] as T, result[i] as T];
  }
  return result;
}
