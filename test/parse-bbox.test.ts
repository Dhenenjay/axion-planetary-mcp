import { describe, it, expect } from 'vitest';
import { parseBbox } from '../src/aws/stac/client';

describe('parseBbox', () => {
  it('parses a 4-number string', () => {
    expect(parseBbox('-122.5,37.5,-122.0,38.0')).toEqual([-122.5, 37.5, -122.0, 38.0]);
  });

  it('parses a 4-number string with spaces', () => {
    expect(parseBbox('-122.5, 37.5, -122.0, 38.0')).toEqual([-122.5, 37.5, -122.0, 38.0]);
  });

  it('accepts a 4-element array', () => {
    expect(parseBbox([1, 2, 3, 4])).toEqual([1, 2, 3, 4]);
  });

  it('rejects a 6-element array', () => {
    expect(parseBbox([1, 2, 3, 4, 5, 6])).toBeUndefined();
  });

  it('rejects a 6-number string instead of truncating it', () => {
    expect(parseBbox('1,2,3,4,5,6')).toBeUndefined();
  });

  it('rejects trailing garbage', () => {
    expect(parseBbox('1,2,3,4,abc')).toBeUndefined();
  });

  it('rejects leading garbage', () => {
    expect(parseBbox('bbox=1,2,3,4')).toBeUndefined();
  });
});
