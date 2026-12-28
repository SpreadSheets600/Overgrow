// Settings, the share link and the controls around the garden
import { EXTRAS, FLOWERS, FONTS, SCENES, STANDING } from './art.js'
import { HEIGHT, compose, grownBy, palette } from './garden.js'
import { canRecord, h264, mp4, png, save, svg, webm } from './export.js'
import { growGarden, live, loadFont } from './stage.js'

const $ = (id) => document.getElementById(id)
const FRAMES = { fit: ['Fit', 0], square: ['Square', 1], wide: ['16:9', 16 / 9], banner: ['3:1', 3] }
const MAX = 24
const newSeed = () => Math.random().toString(36).slice(2, 8)

// the link is untrusted input: keep only values the app knows
const read = () => {
  const q = new URLSearchParams(location.search)
  const hex = (v) => (/^[0-9a-f]{6}$/i.test(v ?? '') ? `#${v.toLowerCase()}` : null)
  const scene = SCENES[q.get('s')] ? q.get('s') : 'meadow'
  const density = Number.parseInt(q.get('d'), 10)
  return {
    word: (q.get('w') ?? 'Overgrow').slice(0, MAX),
    scene,
    density: Number.isNaN(density) ? 45 : Math.min(100, Math.max(0, density)),
    font: FONTS[q.get('f')] ? q.get('f') : 'jersey',
    flower: hex(q.get('fc')),
    letter: hex(q.get('lc')),
    bg: q.get('bg') === 'none' ? 'none' : hex(q.get('bg')),
    extras: q.has('x') ? q.get('x').split(',').filter((x) => EXTRAS[x]) : [...SCENES[scene].extras],
    seed: /^[a-z0-9]{1,12}$/.test(q.get('seed') ?? '') ? q.get('seed') : newSeed(),
    frame: FRAMES[q.get('fr')] ? q.get('fr') : 'fit',
  }
}
const write = (s) => {
  const q = new URLSearchParams({ w: s.word, s: s.scene, d: s.density, f: s.font, seed: s.seed, x: s.extras.join(',') })
  if (s.flower) q.set('fc', s.flower.slice(1))
  if (s.letter) q.set('lc', s.letter.slice(1))
  if (s.bg) q.set('bg', s.bg === 'none' ? 'none' : s.bg.slice(1))
  if (s.frame !== 'fit') q.set('fr', s.frame)
  history.replaceState(null, '', `?${q}`)
}

const settings = read()
const input = $('word'), garden = live($('garden'), input, { ...settings })
const scene = () => SCENES[settings.scene]
const background = () => (settings.bg === 'none' ? null : settings.bg ?? scene().bg)

// page colours follow the scene, so the garden fills the screen
const theme = () => {
  const root = document.documentElement.style, bg = background()
  root.setProperty('--scene-bg', bg ?? scene().bg)
  root.setProperty('--scene-ink', settings.letter ?? scene().letter)
  document.body.classList.toggle('see-through', !bg)
  document.querySelector('meta[name=theme-color]').content = bg ?? scene().bg
}

const update = (change, regrow) => {
  Object.assign(settings, change)
  write(settings)
  theme()
  sync()
  garden.set({ ...settings }, regrow)
}

// ---- panels

const tabs = [...document.querySelectorAll('[aria-controls^="panel-"]')]
const open = (id) => {
  for (const tab of tabs) {
    const on = tab.getAttribute('aria-controls') === id && tab.getAttribute('aria-expanded') !== 'true'
    tab.setAttribute('aria-expanded', on)
    $(tab.getAttribute('aria-controls')).hidden = !on
  }
}
for (const tab of tabs) tab.onclick = () => open(tab.getAttribute('aria-controls'))
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') open(null) })
$('stage').addEventListener('pointerdown', () => open(null))

const button = (label, attrs = {}) => Object.assign(document.createElement('button'), { type: 'button', ...attrs, textContent: label })

// a little picture of each scene, drawn from its own art
const thumb = (id) => {
  const s = SCENES[id], art = { meadow: FLOWERS.rose, sakura: FLOWERS.blossom, sunflower: FLOWERS.sunflower, desert: STANDING.barrel, forest: STANDING.toadstool, ivy: FLOWERS.bell }[id]
  const color = palette({ scene: id, extras: [] }), p = 4, w = 15, h = 11
  const c = Object.assign(document.createElement('canvas'), { width: w * p, height: h * p }), ctx = c.getContext('2d')
  ctx.fillStyle = s.bg
  ctx.fillRect(0, 0, w * p, h * p)
  const left = Math.floor((w - art[0].length) / 2), top = Math.floor((h - art.length) / 2)
  art.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === '.') return
    ctx.fillStyle = color(ch, 0)
    ctx.fillRect((left + i) * p, (top + j) * p, p, p)
  }))
  return c.toDataURL()
}

for (const [id, s] of Object.entries(SCENES)) {
  const b = button('', { className: 'scene', value: id })
  b.append(Object.assign(new Image(), { src: thumb(id), alt: '' }), Object.assign(document.createElement('span'), { textContent: s.name }))
  b.onclick = () => update({ scene: id, extras: [...s.extras], flower: null, letter: null, bg: null }, true)
  $('scenes').append(b)
}
for (const [id, f] of Object.entries(FONTS)) {
  const b = button(f.name, { value: id })
  b.style.fontFamily = `"${f.family}"`
  b.onclick = async () => { await loadFont(id); update({ font: id }, true) }
  $('fonts').append(b)
}
for (const [id, name] of Object.entries(EXTRAS)) {
  const b = button(name, { value: id })
  b.onclick = () => update({ extras: settings.extras.includes(id) ? settings.extras.filter((x) => x !== id) : [...settings.extras, id] })
  $('extras').append(b)
}
for (const [id, [name]] of Object.entries(FRAMES)) {
  const b = button(name, { value: id })
  b.onclick = () => update({ frame: id })
  $('frames').append(b)
}

let regrowing
$('density').oninput = (e) => {
  // regrowing on every step of the slider is heavy, so wait until it rests
  clearTimeout(regrowing)
  const density = +e.target.value
  regrowing = setTimeout(() => update({ density }, true), 120)
}
$('flower-mixed').onclick = () => update({ flower: null })
$('flower-pick').oninput = (e) => update({ flower: e.target.value })
$('letter-scene').onclick = () => update({ letter: null })
$('letter-pick').oninput = (e) => update({ letter: e.target.value })
$('bg-scene').onclick = () => update({ bg: null })
$('bg-none').onclick = () => update({ bg: 'none' })
$('bg-pick').oninput = (e) => update({ bg: e.target.value })

const pressed = (container, test) => { for (const b of $(container).children) b.setAttribute('aria-pressed', test(b.value)) }
const sync = () => {
  pressed('scenes', (v) => v === settings.scene)
  pressed('fonts', (v) => v === settings.font)
  pressed('extras', (v) => settings.extras.includes(v))
  pressed('frames', (v) => v === settings.frame)
  $('density').value = settings.density
  $('flower-mixed').setAttribute('aria-pressed', !settings.flower)
  $('letter-scene').setAttribute('aria-pressed', !settings.letter)
  $('bg-scene').setAttribute('aria-pressed', !settings.bg)
  $('bg-none').setAttribute('aria-pressed', settings.bg === 'none')
  $('flower-pick').value = settings.flower ?? scene().colors[0]
  $('letter-pick').value = settings.letter ?? scene().letter
  $('bg-pick').value = background() ?? scene().bg
}

// ---- typing

input.maxLength = MAX
input.oninput = () => {
  garden.write(input.value)
  settings.word = input.value
  write(settings)
  $('hint').hidden = input.value.length > 0
}
input.onfocus = () => input.select()
for (const type of ['keyup', 'select', 'blur', 'pointerup']) input.addEventListener(type, garden.repaint)
document.addEventListener('selectionchange', garden.repaint)

$('shuffle').onclick = () => update({ seed: newSeed() }, true)
$('share').onclick = async () => {
  await navigator.clipboard.writeText(location.href)
  $('share').classList.add('done')
  $('status').textContent = 'Link copied'
  setTimeout(() => { $('share').classList.remove('done'); $('status').textContent = '' }, 1600)
}

// ---- saving

const name = (ext) => `overgrow-${settings.word.trim().replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase() || 'garden'}.${ext}`
const exportable = () => {
  const g = growGarden(settings.word, settings), [, ratio] = FRAMES[settings.frame]
  let w = g.width + 56, h = HEIGHT + 8
  if (ratio) { w = Math.max(w, Math.ceil(h * ratio)); h = Math.max(h, Math.ceil(w / ratio)) }
  const at = { x0: Math.floor((w - g.width) / 2), y0: Math.floor((h - HEIGHT) / 2), w, h, settings: { ...settings } }
  return { g, w, h, frame: (t, still = false) => compose(g, t, { ...at, still }) }
}
const note = (text) => { $('save-note').textContent = text }

let busy = false
const saving = async (kind, job) => {
  if (busy) return
  busy = true
  const b = document.querySelector(`[data-save="${kind}"]`), label = b.textContent
  b.setAttribute('aria-busy', 'true')
  try {
    await job((share) => { b.textContent = `${Math.round(share * 100)}%` })
  } catch (error) {
    note(`That did not work: ${error.message}. Try again, or try another browser.`)
  } finally {
    busy = false
    b.textContent = label
    b.removeAttribute('aria-busy')
  }
}

$('save-svg').onclick = () => saving('svg', async () => {
  const { w, h, frame } = exportable()
  save(new Blob([svg(frame(0, true), w, h, background(), settings.word)], { type: 'image/svg+xml' }), name('svg'))
  note(background() ? 'Saved. SVG stays sharp at any size.' : 'Saved with a see-through background.')
})
$('save-png').onclick = () => saving('png', async () => {
  const { w, h, frame } = exportable()
  save(await png(frame(0, true), w, h, background(), Math.min(16, Math.max(2, Math.floor(2400 / w)))), name('png'))
  note('Saved.')
})
$('save-video').onclick = () => saving('video', async (progress) => {
  const { g, w, h, frame } = exportable()
  const s = Math.max(1, Math.floor(Math.min((w / h < 1.2 ? 1080 : 1920) / w, 1080 / h)))
  const width = w * s + ((w * s) % 2), height = h * s + ((h * s) % 2), duration = grownBy(g) + 2500
  // a video has no see-through background, so it takes the scene's colour
  const bg = background() ?? scene().bg
  const codec = await h264(width, height)
  if (codec) save(await mp4(codec, frame, duration, width, height, s, bg, progress), name('mp4'))
  else if (canRecord()) save(await webm(frame, duration, width, height, s, bg, progress), name('webm'))
  else throw new Error('this browser cannot make video files')
  note(settings.bg === 'none' ? 'Saved. Videos cannot be see-through, so it has the scene colour behind it.' : 'Saved.')
})

// ---- start

h264(1920, 1080).then((codec) => {
  if (codec) return
  $('save-video').textContent = canRecord() ? 'WebM video' : 'Video'
  $('save-video').disabled = !canRecord()
})
input.value = settings.word
theme()
sync()
await loadFont(settings.font)
garden.set({ ...settings }, true)
// the hint stays until the first keystroke, since the page opens with a word already there
const fine = matchMedia('(pointer: fine)').matches
$('hint').textContent = fine ? 'Start typing a name' : 'Tap to type a name'
if (fine) input.focus({ preventScroll: true })
