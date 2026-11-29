import { describe, expect, test } from 'bun:test'
import { bfs, farthestCell, office, rng } from './office'

describe('office floor plan', () => {
  test('every cell of 500 random plans can be reached, so every level is winnable', () => {
    for (let seed = 1; seed <= 500; seed++) {
      const d = bfs(office(16, 16, rng(seed)), 0, 0)
      expect(d.flat().every((v) => v < Infinity)).toBe(true)
    }
  })

  test('the outer border stays closed, so the player cannot walk off the map', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const p = office(16, 16, rng(seed))
      expect(p.hW[0].every(Boolean) && p.hW[16].every(Boolean)).toBe(true)
      expect(p.vW.every((row) => row[0] && row[16])).toBe(true)
    }
  })

  test('the exit is the cell farthest from the start, so it is never trivially close', () => {
    const p = office(16, 16, rng(7))
    const [x, y] = farthestCell(p)
    const d = bfs(p, 0, 0)
    expect(d[y][x]).toBe(Math.max(...d.flat()))
    expect(d[y][x]).toBeGreaterThan(8)
  })
})
