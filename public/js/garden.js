// The garden as data: letters, the plants that grow out of them, and what is visible at any moment.
// No DOM here, so the page, the SVG, the PNG and the video all draw the same garden.
import { BEE, BUTTERFLY, CAT, FIXED, FLOWERS, LEAVES, SCENES, STANDING, Z } from './art.js'

// rows count plant pixels: the word stands on BASE, capitals reach up to CAP
export const ROWS = 40, BASE = 27, CAP = 19, HEIGHT = ROWS * 2, STEP = 45

export const hash = (text) => {
  let h = 2166136261
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0), 16777619)
  return h >>> 0
}
// mulberry32: small, fast and the same everywhere, so a shared link grows the same garden
export const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const mix = (hex, to, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - k) + to * k).toString(16).padStart(2, '0')).join('')}`
const pick = (rng, list) => list[Math.floor(rng() * list.length)]
const weighted = (rng, pairs) => {
  let r = rng() * pairs.reduce((sum, [, w]) => sum + w, 0)
  for (const [value, w] of pairs) if ((r -= w) < 0) return value
  return pairs[0][0]
}

// collects the cells of one letter and its plants. put takes plant pixels, dot takes letter dots
const grower = (rng) => {
  const cells = [], heads = []
  const dot = (x, y, c, at, layer = 0, slot = 0, k = 2) => cells.push({ x, y, k, c, at, layer, slot, fade: rng() })
  const put = (x, y, c, at, layer, slot) => dot(x * 2, y * 2, c, at, layer, slot)
  return { cells, heads, dot, put, rng }
}

const bloom = (g, art, x, y, at, slot) => {
  const cx = (art[0].length - 1) / 2, cy = (art.length - 1) / 2
  art.forEach((row, j) => [...row].forEach((p, i) => {
    if (p !== '.') g.put(x + i - Math.floor(cx), y + j - Math.floor(cy), p, at + Math.hypot(i - cx, j - cy) * 110, 2, slot)
  }))
  g.heads.push([x * 2, y * 2])
}

// art standing with its bottom row just above dot row `top`, centred on dot column x
const stand = (g, art, x, top, at, slot) => {
  const h = art.length, left = x - art[0].length + 1
  art.forEach((row, j) => [...row].forEach((p, i) => {
    if (p !== '.') g.dot(left + i * 2, top - (h - j) * 2, p, at + (h - 1 - j) * STEP * 1.6 + Math.abs(i * 2 - art[0].length) * 20, 2, slot)
  }))
}
// stands art on the highest point of the letter under it, if the letter has any ink there
const perch = (g, art, glyph, x, at, slot) => {
  let top = Infinity
  for (let i = x - art[0].length + 1; i <= x + art[0].length; i++) top = Math.min(top, glyph.top[i] ?? Infinity)
  if (top === Infinity) return
  stand(g, art, x, top, at, slot)
  g.heads.push([x, top - art.length * 2])
}

const stem = (g, { x, tall, way, at, wobble = 1.8, leaf = LEAVES.plain, every = 4, both = false, buds }) => {
  const lean = g.rng() < 0.5 ? -1 : 1
  let px = x, py = way < 0 ? BASE - 1 : BASE - 3
  for (let s = 0; s < tall; s++) {
    py += way
    px = x + Math.round(lean * Math.sin(s / 2.6) * wobble)
    g.put(px, py, 'g', at + s * STEP)
    // leaves only where they are clear of the word, one on each side in turn
    const clear = way < 0 ? CAP - py : py - BASE
    if (!leaf || s > tall - 3 || clear < 1 || clear % every !== 1 % every) continue
    const side = Math.floor(clear / every) % 2 ? lean : -lean
    for (const sd of both ? [-1, 1] : [side]) {
      for (const [dx, dy, c] of leaf) g.put(px + sd * dx, py - dy * way, c, at + s * STEP + 150 + dx * 60)
      if (!buds) continue
      const [dx, dy] = leaf.at(-1)
      bloom(g, FLOWERS[pick(g.rng, buds)], px + sd * (dx + 1), py - (dy - 1) * way, at + s * STEP + 500, Math.floor(g.rng() * 9))
    }
  }
  return [px, py]
}

// a saguaro: a trunk from the ground, arms only where they clear the word, a flower on top
const saguaro = (g, x, tall, at, slot) => {
  for (let s = 0; s < tall; s++) for (const [dx, c] of [[-1, 'd'], [0, 'l'], [1, 'g']]) g.put(x + dx, BASE - 1 - s, c, at + s * STEP * 1.3)
  const top = BASE - tall
  g.put(x, top, 'l', at + tall * STEP * 1.3)
  for (const side of g.rng() < 0.5 ? [-1, 1] : [g.rng() < 0.5 ? -1 : 1]) {
    const y = Math.min(CAP - 2, top + 3 + Math.floor(g.rng() * 3)), up = 2 + Math.floor(g.rng() * 3), t = at + (BASE - y) * STEP * 1.3
    if (y - up < top) continue
    for (const dx of [2, 3]) g.put(x + side * dx, y, 'd', t + dx * 80)
    for (let s = 1; s <= up; s++) for (const [dx, c] of [[2, 'd'], [3, 'g']]) g.put(x + side * (side > 0 ? dx : 5 - dx), y - s, c, t + 240 + s * STEP * 1.3)
  }
  bloom(g, FLOWERS[pick(g.rng, ['tiny', 'blossom'])], x, top - 2, at + tall * STEP * 1.3 + 200, slot)
}

// how each kind of plant grows from a letter. c.x is the plant's column, c.size its height
const KINDS = {
  flower: (g, c) => { const [x, y] = stem(g, { x: c.x, tall: c.size(11, 19), way: -1, at: c.at }); bloom(g, FLOWERS[pick(g.rng, c.scene.flowers)], x, y, c.at + c.last(), c.slot) },
  bare: (g, c) => { stem(g, { x: c.x, tall: c.size(8, 14), way: -1, at: c.at }) },
  hang: (g, c) => {
    const [x, y] = stem(g, { x: c.x, tall: c.size(5, 9), way: 1, at: c.at })
    if (g.rng() < 0.6) bloom(g, FLOWERS[pick(g.rng, ['bell', 'bud', 'daisy'])], x, y + 1, c.at + c.last(), c.slot)
  },
  sunflower: (g, c) => { const [x, y] = stem(g, { x: c.x, tall: c.size(14, 19), way: -1, at: c.at, wobble: 0.5, leaf: LEAVES.broad }); bloom(g, FLOWERS.sunflower, x, y - 1, c.at + c.last(), c.slot) },
  branch: (g, c) => {
    const [x, y] = stem(g, { x: c.x, tall: c.size(12, 19), way: -1, at: c.at, wobble: 1.2, leaf: LEAVES.twig, every: 3, buds: c.scene.flowers })
    bloom(g, FLOWERS.blossom, x, y - 1, c.at + c.last(), c.slot)
  },
  droop: (g, c) => { stem(g, { x: c.x, tall: c.size(5, 9), way: 1, at: c.at, wobble: 1, leaf: LEAVES.twig, every: 3, buds: c.scene.flowers }) },
  cactus: (g, c) => saguaro(g, c.x, c.size(11, 19), c.at, c.slot),
  fern: (g, c) => {
    const [x, y] = stem(g, { x: c.x, tall: c.size(9, 16), way: -1, at: c.at, wobble: 1.2, leaf: LEAVES.fern, every: 1, both: true })
    for (const [dx, dy] of [[1, -1], [2, -1], [2, 0]]) g.put(x + dx, y + dy, 'l', c.at + c.last() + dx * 80)
  },
  mushroom: (g, c) => perch(g, STANDING[g.rng() < 0.6 ? 'toadstool' : 'cap'], c.glyph, c.x * 2 + 1, c.at + 300, c.slot),
  ivy: (g, c) => {
    const [x, y] = stem(g, { x: c.x, tall: c.size(12, 19), way: -1, at: c.at, wobble: 2.4, leaf: LEAVES.ivy, every: 2 })
    if (g.rng() < 0.4) bloom(g, FLOWERS[pick(g.rng, c.scene.flowers)], x, y - 1, c.at + c.last(), c.slot)
  },
  trail: (g, c) => {
    const [x, y] = stem(g, { x: c.x, tall: c.size(6, 9), way: 1, at: c.at, wobble: 1.5, leaf: LEAVES.ivy, every: 2 })
    if (g.rng() < 0.4) bloom(g, FLOWERS.tiny, x, y + 1, c.at + c.last(), c.slot)
  },
}
// what sits on top of letters once the garden is very dense
const PERCHED = { desert: 'barrel', forest: 'cap' }

// letter dots, then the plants. density is 0 to 100: from a few stems to fully overgrown
export const growLetter = (glyph, key, settings) => {
  const g = grower(random(hash(key))), scene = SCENES[settings.scene], d = settings.density / 100
  const ink = new Set(glyph.dots.map(([x, y]) => `${x},${y}`))
  // a soft drop shadow first, so the letter draws over it
  for (const [x, y] of glyph.dots) if (!ink.has(`${x + 1},${y + 1}`)) g.dot(x + 1, y + 1, 'S', g.rng() * 200, 1, 0, 1)
  for (const [x, y] of glyph.dots) g.dot(x, y, 'L', g.rng() * 200, 1, 0, 1)
  if (!glyph.dots.length) return g

  const expect = 0.35 + d * 2.2, count = Math.floor(expect) + (g.rng() < expect % 1 ? 1 : 0)
  for (let i = 0; i < count; i++) {
    const kind = weighted(g.rng, scene.plants), tall = 0.8 + d * 0.3
    let last = 0
    const c = {
      scene, glyph, at: i * 180, slot: Math.floor(g.rng() * 9),
      x: Math.floor(((glyph.w / 2) * (i + 0.5 + (g.rng() - 0.5) * 0.6)) / count),
      size: (lo, hi) => { const n = Math.min(hi, Math.round((lo + g.rng() * (hi - lo)) * tall)); last = n * STEP; return n },
      last: () => last,
    }
    KINDS[kind](g, c)
  }
  // moss creeps over the tops of the letters
  if (d > 0.55) for (const [x, top] of Object.entries(glyph.top)) {
    if (g.rng() < (d - 0.55) * 1.6) g.dot(+x, top - 1, g.rng() < 0.5 ? 'l' : 'g', 500 + g.rng() * 900, 2, 0, 1)
    if (g.rng() < (d - 0.55) * 0.7) g.dot(+x, top - 2, 'l', 900 + g.rng() * 900, 2, 0, 1)
  }
  if (d > 0.75 && g.rng() < (d - 0.75) * 3) perch(g, STANDING[PERCHED[settings.scene] ?? 'sprout'], glyph, Math.floor(glyph.w * (0.25 + g.rng() * 0.5)), 700, Math.floor(g.rng() * 9))
  return g
}

// the curls at both ends of the word
export const growEnds = (settings) => [-1, 1].map((side) => {
  const g = grower(random(hash(`${settings.seed}|${settings.scene}|end${side}`)))
  const path = Array.from({ length: 8 }, (_, s) => [s + 1, Math.round(Math.sin(s / 2) * 1.4)])
  path.push([9, -2], [10, -3], [10, -4], [9, -5], [8, -5], [7, -4], [8, -3])
  path.forEach(([x, y], s) => g.put(side * x, BASE - 4 + y, 'g', s * STEP))
  for (const [x, y] of [[3, -1], [4, -2], [5, -2], [4, -1]]) g.put(side * x, BASE - 5 + y, 'l', 400 + x * 60)
  return { cells: g.cells, heads: [] }
})

// one entry per character. Keys hold everything that shapes a plant, so unchanged letters keep theirs
export const plantWord = (text, glyphOf, settings, keep = new Map()) => {
  const seen = {}
  return [...text].map((ch) => {
    seen[ch] = (seen[ch] ?? 0) + 1
    const key = [settings.seed, settings.scene, settings.density, settings.font, ch, seen[ch]].join('|')
    if (keep.has(key)) return keep.get(key)
    const glyph = glyphOf(ch), { cells, heads } = growLetter(glyph, key, settings)
    return { key, ch, glyph, w: glyph.w, cells, heads }
  })
}

// places letters side by side from x = 0 and marks the space the word needs kept clear of stems
export const arrange = (garden) => {
  let x = 0
  for (const l of garden.letters) { l.x = x; x += l.w }
  garden.width = x
  garden.ends[0].x = 0
  garden.ends[1].x = x - 2
  garden.clear = new Set()
  for (const l of garden.letters) for (const p of l.cells) {
    if (p.c !== 'L') continue
    for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) garden.clear.add((l.x + p.x + i) * 256 + p.y + j)
  }
  return garden
}

// resolves art characters to colours for one set of settings
export const palette = (settings) => {
  const scene = SCENES[settings.scene], cache = {}
  const letter = settings.letter ?? scene.letter
  const resolve = (c, slot) => {
    const petal = settings.flower ?? scene.colors[slot % scene.colors.length]
    const named = { 1: mix(petal, 0, 0.42), 2: petal, 3: mix(petal, 255, 0.45), 4: scene.eye, g: scene.stem, l: scene.leaf, d: mix(scene.stem, 0, 0.3), L: letter, S: mix(letter, 0, 0.62) }
    return named[c] ?? FIXED[c]
  }
  return (c, slot = 0) => (cache[c + slot] ??= resolve(c, slot))
}

// every square visible at time t, as [x, y, size, colour] in dots, with the garden's left edge at x0 and top at y0
export const draw = (garden, t, { x0, y0, still, color }) => {
  const layers = [[], [], []]
  for (const s of [...garden.letters, ...garden.ends, ...(garden.dying ?? [])]) for (const p of s.cells) {
    if (!still && (t - s.born < p.at || (t - s.gone) / 450 > p.fade)) continue
    const x = s.x + p.x, y = p.y
    if (p.layer === 0 && garden.clear.has(x * 256 + y)) continue
    layers[p.layer].push([x0 + x, y0 + y, p.k, color(p.c, p.slot)])
  }
  return layers.flat()
}

const sprite = (out, art, x, y, k, color) => art.forEach((row, j) => [...row].forEach((p, i) => {
  if (p !== '.') out.push([Math.round(x) + i * k, Math.round(y) + j * k, k, color(p)])
}))
const shades = (hex) => (p) => ({ 1: mix(hex, 0, 0.42), 2: hex, 3: mix(hex, 255, 0.45) })[p] ?? FIXED[p]
const loop = (v, n) => ((v % n) + n) % n
const WINGS = ['#f6d77a', '#9ec8f0', '#f4a7c0', '#f2a65a']

// moving things over the whole stage, w by h dots. Each draws the same at the same t
const EXTRA = {
  butterflies: (r, t, st, out) => {
    for (let i = 0; i < 3; i++) {
      const cx = st.w * (0.2 + 0.6 * r()), cy = st.y0 + 6 + r() * 30, sp = 0.7 + r() * 0.6, a = r() * 7, b = r() * 7
      const x = cx + Math.sin((t / 2600) * sp + a) * st.w * 0.16, y = cy + Math.sin((t / 1100) * sp + b) * 9
      sprite(out, BUTTERFLY[Math.floor(t / 140 + a * 3) % 2], x, y, 2, shades(WINGS[i % 4]))
    }
  },
  bees: (r, t, st, out) => {
    if (!st.heads.length) return
    for (let i = 0; i < 2; i++) {
      const off = Math.floor(r() * st.heads.length), seg = t / 2600 + i * 0.5, n = Math.floor(seg), f = Math.min(1, (seg - n) * 3)
      const [ax, ay] = st.heads[(off + n) % st.heads.length], [bx, by] = st.heads[(off + n + 1) % st.heads.length]
      const ease = f * f * (3 - 2 * f), x = ax + (bx - ax) * ease + Math.sin(t / 170 + i) * 2, y = ay + (by - ay) * ease - 9 - Math.sin(ease * Math.PI) * 10 + Math.cos(t / 130 + i) * 1.5
      sprite(out, BEE[Math.floor(t / 70) % 2], x, y, 2, (p) => FIXED[p])
    }
  },
  fireflies: (r, t, st, out) => {
    const n = Math.min(26, Math.round((st.w * st.h) / 900))
    for (let i = 0; i < n; i++) {
      const x = loop(r() * st.w + t * (r() - 0.5) * 0.004, st.w), y = r() * st.h + Math.sin(t / 1400 + r() * 7) * 6, glow = Math.sin(t / 520 + r() * 7)
      if (glow < -0.2) continue
      if (glow > 0.6) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) out.push([Math.round(x) + dx, Math.round(y) + dy, 1, '#a89a46'])
      out.push([Math.round(x), Math.round(y), 1, glow > 0.3 ? '#fff4a3' : '#c9bb5c'])
    }
  },
  petals: (r, t, st, out) => {
    const n = Math.round(st.w / 12)
    for (let i = 0; i < n; i++) {
      const v = 0.006 + r() * 0.006, y = loop(r() * (st.h + 20) + t * v, st.h + 20) - 10
      const x = loop(r() * st.w + t * v * 0.7 + Math.sin(t / 700 + r() * 7) * 4, st.w), color = st.color('3', Math.floor(r() * 9))
      out.push([Math.round(x), Math.round(y), 2, color])
      if (Math.floor(t / 400 + i) % 2) out.push([Math.round(x) + 2, Math.round(y) - 1, 1, st.color('2', i)])
    }
  },
  rain: (r, t, st, out) => {
    const n = Math.round(st.w / 4)
    for (let i = 0; i < n; i++) {
      const v = 0.09 + r() * 0.05, x = Math.floor(r() * st.w), y = Math.round(loop(r() * st.h + t * v, st.h + 8) - 4)
      for (let j = 0; j < 3; j++) out.push([x, y + j, 1, j ? '#8ba7b8' : '#5f7a8c'])
    }
  },
  cat: (r, t, st, out) => {
    const inked = st.letters.filter((l) => l.glyph.dots.length)
    if (!inked.length || t < 900) return
    const l = inked[Math.floor(r() * inked.length)], art = CAT[Math.floor(t / 1700) % 2], half = art[0].length
    const cx = st.x0 + l.x + Math.floor(l.w / 2)
    let top = Infinity
    for (let x = cx - half; x < cx + half; x++) for (const o of inked) top = Math.min(top, o.glyph.top[x - st.x0 - o.x] ?? Infinity)
    const y = st.y0 + top - art.length * 2
    sprite(out, art, cx - half, y, 2, (p) => FIXED[p])
    const z = loop(t, 2600) / 2600
    if (z < 0.85) sprite(out, Z, cx - half - 2 - z * 6, y - 4 - z * 16, 1, () => FIXED.z)
  },
}

// the garden and its extras on a stage of w by h dots, the garden centred at x0, y0
export const compose = (garden, t, { x0, y0, w, h, still, settings }) => {
  const color = palette(settings)
  const out = draw(garden, t, { x0, y0, still, color })
  const heads = []
  for (const l of garden.letters) for (const [x, y] of l.heads) heads.push([x0 + l.x + x, y0 + y])
  const st = { w, h, x0, y0, heads, color, letters: garden.letters }
  for (const name of settings.extras) EXTRA[name]?.(random(hash(settings.seed + name)), still ? 4000 : t, st, out)
  return out
}

// how long the garden takes to finish growing, from t = 0
export const grownBy = (garden) => {
  let end = 0
  for (const s of [...garden.letters, ...garden.ends]) for (const p of s.cells) end = Math.max(end, s.born + p.at)
  return end
}
