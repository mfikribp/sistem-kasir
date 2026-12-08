import { describe, expect, it } from 'vitest';
import { createId } from './ids';

describe('createId', () => {
  it('memakai awalan yang diberikan', () => {
    expect(createId('input').startsWith('input-')).toBe(true);
  });

  it('selalu menghasilkan id berbeda', () => {
    expect(createId('input')).not.toBe(createId('input'));
  });
});
