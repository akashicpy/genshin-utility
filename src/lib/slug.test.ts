import { describe, expect, it } from 'vitest'
import { slugify } from './slug'

describe('slugify', () => {
  it('lowercases and joins words with dashes', () => {
    expect(slugify('Vajrada Amethyst')).toBe('vajrada-amethyst')
  })
  it('strips accents, punctuation and edge dashes', () => {
    expect(slugify("  Éclair d'Or!! ")).toBe('eclair-d-or')
  })
  it('returns an empty string when nothing usable is left', () => {
    expect(slugify('!!!')).toBe('')
  })
})