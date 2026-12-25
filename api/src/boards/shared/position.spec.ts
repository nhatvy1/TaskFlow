import {
  comparePositions,
  initialPositions,
  needsRebalance,
  positionBetween,
} from './position'

describe('fractional position helpers', () => {
  it('generates ordered initial positions', () => {
    const positions = initialPositions(5)

    expect(positions).toHaveLength(5)
    expect(new Set(positions).size).toBe(5)
    expect([...positions].sort(comparePositions)).toEqual(positions)
  })

  it('generates a position between neighbors in ASCII order', () => {
    const position = positionBetween('a0', 'a1')

    expect(position > 'a0').toBe(true)
    expect(position < 'a1').toBe(true)
    expect(positionBetween(null, 'a0') < 'a0').toBe(true)
    expect(positionBetween('Zz', 'a0')).toBeTruthy()
    expect('Zz' < 'a0').toBe(true)
  })

  it('detects positions that need rebalancing', () => {
    expect(needsRebalance('a0')).toBe(false)
    expect(needsRebalance('a'.repeat(64))).toBe(false)
    expect(needsRebalance('a'.repeat(65))).toBe(true)
  })
})
