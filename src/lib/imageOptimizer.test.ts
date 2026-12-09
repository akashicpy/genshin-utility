import { describe, expect, it } from 'vitest'
import { fitWithin } from './imageOptimizer'

describe('fitWithin', () => {
  it('shrinks so the longest side matches the limit, keeping the ratio', () => {
    expect(fitWithin(1024, 512, 128)).toEqual({ width: 128, height: 64 })
    expect(fitWithin(500, 1000, 100)).toEqual({ width: 50, height: 100 })
  })
  it('never scales up', () => {
    expect(fitWithin(64, 32, 128)).toEqual({ width: 64, height: 32 })
  })
  it('never returns a zero-size image', () => {
    expect(fitWithin(10000, 1, 100)).toEqual({ width: 100, height: 1 })
  })
})