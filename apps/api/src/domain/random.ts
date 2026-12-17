/** Mixes the bits of a 32-bit number so that close inputs give unrelated outputs (MurmurHash3). */
function mix(value: number): number {
  let hash = value;
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return (hash ^ (hash >>> 16)) >>> 0;
}

/** One 32-bit number from several. The same parts always give the same result. */
export function hash(...parts: number[]): number {
  let result = 0x9e3779b9;
  for (const part of parts) result = mix(Math.imul(result, 31) + part);
  return result;
}

export function hashText(text: string): number {
  return hash(...Array.from(text, (character) => character.codePointAt(0) ?? 0));
}

/** Normally distributed (mean 0, variance 1), chosen by the key instead of a running state. */
export function gaussian(key: number): number {
  const first = (mix(key ^ 0x5bd1e995) + 1) / 2 ** 32; // in (0, 1]: log(0) is infinite
  const second = mix(key ^ 0x1b873593) / 2 ** 32;
  return Math.sqrt(-2 * Math.log(first)) * Math.cos(2 * Math.PI * second);
}
