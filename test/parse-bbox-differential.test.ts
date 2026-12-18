import { describe, it, expect } from 'vitest';
import { parseBbox } from '../src/aws/stac/client';

// Reference implementation: the pattern as it stood before the linear rewrite.
// Kept only to prove the new pattern accepts and rejects exactly the same strings.
function legacyParseBbox(
  input: string,
): [number, number, number, number] | undefined {
  const m = input.match(
    /^\s*(-?\d+\.?\d*),\s*(-?\d+\.?\d*),\s*(-?\d+\.?\d*),\s*(-?\d+\.?\d*)\s*$/,
  );
  if (m)
    return [
      parseFloat(m[1]),
      parseFloat(m[2]),
      parseFloat(m[3]),
      parseFloat(m[4]),
    ];
  return undefined;
}

function* allStrings(alphabet: string[], maxLen: number): Generator<string> {
  yield '';
  let layer = [''];
  for (let len = 1; len <= maxLen; len++) {
    const next: string[] = [];
    for (const s of layer) for (const c of alphabet) next.push(s + c);
    for (const s of next) yield s;
    layer = next;
  }
}

// Small deterministic PRNG so failures are reproducible.
function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe('parseBbox differential against the previous pattern', () => {
  it('agrees on every string up to length 6 over a hostile alphabet', () => {
    let n = 0;
    for (const s of allStrings(['0', '7', '-', '.', ',', ' ', '\n', 'x'], 6)) {
      expect(parseBbox(s), JSON.stringify(s)).toEqual(legacyParseBbox(s));
      n++;
    }
    expect(n).toBe(299593);
  }, 60_000);

  it('agrees on 200000 seeded strings built from bbox-shaped tokens', () => {
    const tokens = [
      '0',
      '12',
      '-3',
      '4.',
      '.5',
      '-.5',
      '6.25',
      '-',
      '.',
      ',',
      ',',
      ',',
      ' ',
      '\t',
      '\u00a0',
      '\n',
      'e5',
      'abc',
      '+1',
      '1,2,3,4',
      '--1',
      '1..2',
    ];
    const rand = mulberry32(20261218);
    let accepted = 0;
    for (let i = 0; i < 200000; i++) {
      const len = 1 + Math.floor(rand() * 14);
      let s = '';
      for (let j = 0; j < len; j++)
        s += tokens[Math.floor(rand() * tokens.length)];
      const got = parseBbox(s);
      expect(got, JSON.stringify(s)).toEqual(legacyParseBbox(s));
      if (got) accepted++;
    }
    // Make sure the generator actually exercises the accept path, not just rejects.
    expect(accepted).toBeGreaterThan(100);
  }, 60_000);

  it('agrees on valid-looking boxes with varied numbers and spacing', () => {
    const nums = [
      '0',
      '-0',
      '1.',
      '-1.',
      '10.50',
      '-122.5',
      '37',
      '180',
      '007',
    ];
    const gaps = ['', ' ', '  ', '\t', '\n'];
    for (const a of nums)
      for (const b of nums)
        for (const c of nums)
          for (const d of nums)
            for (const g of gaps)
              for (const lead of ['', ' '])
                for (const trail of ['', ' ', '\n']) {
                  const s = `${lead}${a},${g}${b},${g}${c},${g}${d}${trail}`;
                  expect(parseBbox(s), JSON.stringify(s)).toEqual(
                    legacyParseBbox(s),
                  );
                  expect(parseBbox(s)).toBeDefined();
                }
  }, 60_000);
});
