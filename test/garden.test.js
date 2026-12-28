import { expect, test } from 'bun:test'
import { SCENES } from '../public/js/art.js'
import { HEIGHT, arrange, compose, growEnds, grownBy, plantWord } from '../public/js/garden.js'
import { mux, svg } from '../public/js/export.js'

// a blocky stand-in for a font: every letter is a 10 by 16 dot slab on the baseline
const glyphOf = () => {
  const dots = [], top = {}
  for (let x = 0; x < 10; x++) { top[x] = 38; for (let y = 38; y < 54; y++) dots.push([x, y]) }
  return { w: 12, dots, top }
}
const settings = (more) => ({ seed: 'abc', scene: 'meadow', density: 50, font: 'jersey', extras: [], ...more })
const grow = (word, s) => {
  const letters = plantWord(word, glyphOf, s)
  letters.forEach((l, i) => { l.born = i * 90 })
  return arrange({ letters, ends: growEnds(s).map((e) => ({ ...e, born: 0 })) })
}
const frame = (g, s, t) => compose(g, t, { x0: 30, y0: 4, w: g.width + 60, h: HEIGHT + 8, still: false, settings: s })

test('the same word and seed grow the same garden in every scene', () => {
  for (const scene of Object.keys(SCENES)) {
    const s = settings({ scene, extras: [...SCENES[scene].extras] })
    expect(frame(grow('Hello', s), s, 2500)).toEqual(frame(grow('Hello', s), s, 2500))
  }
})

test('a new seed grows a different garden, density grows more', () => {
  const cells = (s) => grow('Garden', s).letters.reduce((n, l) => n + l.cells.length, 0)
  expect(cells(settings({ seed: 'abc' }))).not.toBe(cells(settings({ seed: 'xyz' })))
  expect(cells(settings({ density: 100 }))).toBeGreaterThan(cells(settings({ density: 0 })))
})

test('letters keep their plants when other letters change', () => {
  const s = settings()
  const before = plantWord('abc', glyphOf, s), after = plantWord('abxc', glyphOf, s, new Map(before.map((l) => [l.key, l])))
  expect(after[0]).toBe(before[0])
  expect(after[3]).toBe(before[2])
})

test('stems stay clear of the letters and the garden grows over time', () => {
  // under 75, nothing perches on the letters, so every stem-green plant square is a stem or leaf
  const s = settings({ density: 70 }), g = grow('Hi', s)
  const stems = frame(g, s, 99999).filter(([, , k, c]) => k === 2 && c === SCENES.meadow.stem)
  expect(stems.length).toBeGreaterThan(0)
  for (const [x, y] of stems) expect(g.clear.has((x - 30) * 256 + y - 4)).toBe(false)
  expect(frame(g, s, 100).length).toBeLessThan(frame(g, s, grownBy(g)).length)
})

test('svg joins same-coloured squares into few shapes and keeps the picture', () => {
  const squares = [[0, 0, 2, '#ff0000'], [2, 0, 2, '#ff0000'], [0, 2, 2, '#ff0000'], [2, 2, 2, '#ff0000'], [5, 1, 1, '#00ff00']]
  const out = svg(squares, 8, 4, null, 'a<b')
  expect(out).toContain('<path fill="#ff0000" d="M0 0h4v4h-4z"/>')
  expect(out).toContain('<path fill="#00ff00" d="M5 1h1v1h-1z"/>')
  expect(out).toContain('<title>a&#60;b</title>')
  expect(out).not.toContain('<rect')
})

// reads boxes back out of the file so the index and the data can be checked against each other
const boxes = (bytes, from = 0, to = bytes.length) => {
  const view = new DataView(bytes.buffer, bytes.byteOffset), out = {}
  for (let at = from; at < to;) {
    const size = view.getUint32(at), type = String.fromCharCode(...bytes.slice(at + 4, at + 8))
    out[type] = { at, size }
    at += size
  }
  return out
}

test('mp4 index points at the frames it describes', () => {
  const chunks = [{ data: new Uint8Array([1, 2, 3]), key: true }, { data: new Uint8Array([4, 5]), key: false }, { data: new Uint8Array([6]), key: true }]
  const file = mux({ width: 640, height: 360, fps: 30, description: new Uint8Array([1, 100, 0, 31]), chunks })
  const top = boxes(file)
  expect(Object.keys(top)).toEqual(['ftyp', 'moov', 'mdat'])
  expect(top.ftyp.at + top.ftyp.size + top.moov.size + top.mdat.size).toBe(file.length)

  const text = new TextDecoder('latin1').decode(file)
  const find = (type) => text.indexOf(type) - 4
  const view = new DataView(file.buffer)
  const stco = find('stco'), offset = view.getUint32(stco + 16)
  expect(offset).toBe(top.mdat.at + 8)
  expect([...file.slice(offset, offset + 6)]).toEqual([1, 2, 3, 4, 5, 6])
  const stsz = find('stsz')
  expect(view.getUint32(stsz + 16)).toBe(3)
  expect([20, 24, 28].map((o) => view.getUint32(stsz + o))).toEqual([3, 2, 1])
  const stss = find('stss')
  expect([view.getUint32(stss + 12), view.getUint32(stss + 16), view.getUint32(stss + 20)]).toEqual([2, 1, 3])
})
