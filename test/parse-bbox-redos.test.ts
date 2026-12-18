import { describe, it, expect } from 'vitest';
import { parseBbox } from '../src/aws/stac/client';

// The previous pattern (`\d+\.?\d*`) backtracked quadratically on a long digit run
// that ends in garbage. At this length it took many seconds; a linear pattern takes
// a few milliseconds, so the coarse wall-clock bound separates the two.
const digits = '9'.repeat(200_000);
const CEILING_MS = 2000;

function timed(input: string) {
  const t0 = performance.now();
  const out = parseBbox(input);
  return { out, ms: performance.now() - t0 };
}

describe('parseBbox does not backtrack quadratically', () => {
  it.each([
    ['first', `${digits}X`],
    ['middle', `1,${digits}X,3,4`],
    ['last', `1,2,3,${digits}X`],
  ])('rejects a long digit run in the %s number quickly', (_name, input) => {
    const { out, ms } = timed(input);
    expect(out).toBeUndefined();
    expect(ms).toBeLessThan(CEILING_MS);
  }, 120_000);

  it('still accepts a long valid number', () => {
    const n = '1'.repeat(300);
    expect(parseBbox(`1,2,3,${n}`)).toEqual([1, 2, 3, parseFloat(n)]);
  });
});
