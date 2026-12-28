// The live garden on the page: letters from the font, typing, growth over time and flowers that lean from the pointer
import { FONTS } from './art.js'
import { BASE, CAP, HEIGHT, arrange, compose, growEnds, palette, plantWord } from './garden.js'

// letters are drawn 4 times too big, then read from the middle of every dot
const PEN = 64
const pen = Object.assign(document.createElement('canvas'), { width: PEN * 4, height: HEIGHT * 4 }).getContext('2d', { willReadFrequently: true })
const glyphs = new Map()

export const loadFont = (font) => document.fonts.load(`20px "${FONTS[font].family}"`)

export const glyphOf = (font) => (ch) => {
  const id = `${font}|${ch}`
  if (glyphs.has(id)) return glyphs.get(id)
  pen.font = `${FONTS[font].size * 4}px "${FONTS[font].family}"`
  pen.clearRect(0, 0, PEN * 4, HEIGHT * 4)
  pen.fillText(ch, 8, BASE * 8)
  const px = pen.getImageData(0, 0, PEN * 4, HEIGHT * 4).data, dots = [], top = {}
  for (let y = 0; y < HEIGHT; y++) for (let x = 0; x < PEN; x++) {
    if (px[((y * 4 + 2) * PEN * 4 + x * 4 + 2) * 4 + 3] <= 110) continue
    dots.push([x - 2, y])
    top[x - 2] ??= y
  }
  const glyph = { w: Math.round(pen.measureText(ch).width / 4), dots, top }
  glyphs.set(id, glyph)
  return glyph
}

// a whole garden at once, for files: the ends start first, then the letters one after another
export const growGarden = (text, settings) => {
  const letters = plantWord(text, glyphOf(settings.font), settings)
  letters.forEach((l, i) => { l.born = 250 + i * 90 })
  const ends = growEnds(settings).map((e) => ({ ...e, born: 0 }))
  return arrange({ letters, ends })
}

export const live = (canvas, input, first) => {
  const ctx = canvas.getContext('2d')
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  const pointer = { x: -99, y: -99 }
  let settings = first, garden = arrange({ letters: [], ends: [{ cells: [] }, { cells: [] }], dying: [] })
  let size = 1, cols = 0, rows = 0, x0 = 0, y0 = 0, last = 0, ticking = false

  const place = () => {
    const need = Math.max(160, garden.width + 56)
    size = Math.max(1, Math.floor(Math.min((canvas.width * 0.9) / need, (canvas.height * 0.55) / HEIGHT)))
    cols = Math.ceil(canvas.width / size)
    rows = Math.ceil(canvas.height / size)
    x0 = Math.floor((cols - garden.width) / 2)
    y0 = Math.floor((rows - HEIGHT) * 0.4)
  }

  const paint = (t) => {
    const still = calm.matches
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (const [x, y, k, c] of compose(garden, t, { x0, y0, w: cols, h: rows, still, settings })) {
      const dx = x - pointer.x, dy = y - pointer.y, far = Math.hypot(dx, dy) || 1, push = far < 12 ? (12 - far) * 0.8 : 0
      ctx.fillStyle = c
      ctx.fillRect((x + Math.round((dx / far) * push)) * size, (y + Math.round((dy / far) * push)) * size, k * size, k * size)
    }
    if (document.activeElement !== input) return
    const color = palette(settings)
    const at = (i) => x0 + garden.letters.slice(0, i).reduce((sum, l) => sum + l.w, 0)
    const [from, to] = [input.selectionStart, input.selectionEnd]
    if (from !== to) {
      ctx.fillStyle = color('2', 0)
      ctx.fillRect(at(from) * size, (y0 + BASE * 2 + 3) * size, (at(to) - at(from)) * size, size)
    } else if (still || t % 1000 < 600) {
      ctx.fillStyle = color('2', 0)
      ctx.fillRect(at(to) * size, (y0 + CAP * 2) * size, 2 * size, (BASE - CAP) * 2 * size)
    }
  }
  const run = (t) => {
    requestAnimationFrame(run)
    if (t - last < 40) return
    last = t
    garden.dying = garden.dying.filter((d) => t - d.gone < 500)
    paint(t)
  }
  const start = () => {
    if (ticking) return paint(performance.now())
    ticking = true
    requestAnimationFrame(run)
  }

  // letters that stay keep their plants, the others wither where they stood
  const write = (text, regrow = false) => {
    const now = performance.now(), before = x0
    const keep = regrow ? new Map() : new Map(garden.letters.map((l) => [l.key, l]))
    const letters = plantWord(text, glyphOf(settings.font), settings, keep)
    const stays = new Set(letters)
    const gone = garden.letters.filter((l) => !stays.has(l)).map((l) => ({ ...l, gone: now }))
    let fresh = 0
    for (const l of letters) if (!keep.has(l.key) || l.born === undefined) l.born = now + fresh++ * 80
    const ends = regrow || !garden.letters.length ? growEnds(settings).map((e) => ({ ...e, born: now + 300 })) : garden.ends
    garden = arrange({ letters, ends, dying: [...garden.dying, ...(regrow ? [] : gone)] })
    place()
    for (const d of gone) d.x += before - x0
    start()
  }
  const fit = () => {
    canvas.width = Math.round(canvas.clientWidth * devicePixelRatio)
    canvas.height = Math.round(canvas.clientHeight * devicePixelRatio)
    place()
    paint(performance.now())
  }

  new ResizeObserver(fit).observe(canvas)
  canvas.parentElement.onpointermove = (e) => {
    const r = canvas.getBoundingClientRect()
    pointer.x = ((e.clientX - r.left) * devicePixelRatio) / size
    pointer.y = ((e.clientY - r.top) * devicePixelRatio) / size
  }
  canvas.parentElement.onpointerleave = () => { pointer.x = pointer.y = -99 }
  calm.onchange = start

  return {
    // regrow: plants change with the scene, density, font or seed. Colours only repaint
    set: (next, regrow) => {
      settings = next
      if (regrow) write(input.value, true)
      else start()
    },
    write: (text) => write(text),
    repaint: start,
  }
}
