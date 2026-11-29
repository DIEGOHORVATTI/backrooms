import { describe, expect, test } from 'bun:test'
import { Collision } from './collision'
import { segmentBox } from './walls'

describe('collision against wall boxes', () => {
  const walls = new Collision([segmentBox([3.2, 1.6, true])])

  test('a wall between two points blocks the line of sight, so entities can hide behind it', () => {
    expect(walls.sees(1, 1.6, 5, 1.6)).toBe(false)
  })

  test('points on the same side of the wall see each other', () => {
    expect(walls.sees(1, 0.5, 1, 2.8)).toBe(true)
  })

  test('the player body is stopped before touching the wall', () => {
    expect(walls.blocked(3.0, 1.6)).toBe(true)
    expect(walls.blocked(2.5, 1.6)).toBe(false)
  })

  test('props block movement but not sight, so you can look over a chair', () => {
    const c = new Collision([])
    c.props = [[0.8, 0.8, 1.2, 1.2]]
    expect(c.blocked(1, 1)).toBe(true)
    expect(c.sees(0, 1, 2, 1)).toBe(true)
  })
})
