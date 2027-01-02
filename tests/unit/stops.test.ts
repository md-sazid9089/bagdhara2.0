import { expect, test } from 'vitest'

import { REST, restFor, withRests } from '@/lib/client/stops'

test('a scene rests around every stop and moves evenly in between', () => {
  for (const stop of [0, 1, 2, 3, 4]) {
    expect(withRests(stop)).toBe(stop)
    if (stop < 4) expect(withRests(stop + REST / 2)).toBe(stop)
    if (stop > 0) expect(withRests(stop - REST / 2)).toBe(stop)
  }
  expect(withRests(2.5)).toBeCloseTo(2.5)
  let before = 0
  for (let raw = 0; raw <= 4; raw += 0.01) {
    expect(withRests(raw)).toBeGreaterThanOrEqual(before)
    before = withRests(raw)
  }
})

test('a scroll that stops halfway carries on in its own direction', () => {
  expect(withRests(restFor(1.3, 4, 1)!)).toBe(2)
  expect(withRests(restFor(1.7, 4, -1)!)).toBe(1)
  expect(withRests(restFor(1.4, 4, 0)!)).toBe(1)
  expect(withRests(restFor(1.6, 4, 0)!)).toBe(2)
})

test('the page is left alone at rest and outside the scene', () => {
  for (const raw of [0, 0.1, 0.95, 2, 3.1, 4]) for (const direction of [-1, 0, 1]) expect(restFor(raw, 4, direction)).toBeNull()
})
