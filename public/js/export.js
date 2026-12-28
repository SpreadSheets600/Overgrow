// Turns frames of squares into files: SVG, PNG and video. The MP4 writer is here too, so there is nothing to install.

// a frame of squares on a w by h dot grid, painted at s pixels per dot
export const paint = (ctx, squares, s, bg) => {
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height)
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height) }
  for (const [x, y, k, c] of squares) { ctx.fillStyle = c; ctx.fillRect(x * s, y * s, k * s, k * s) }
}

const escape = (text) => text.replace(/[<>&"]/g, (c) => `&#${c.charCodeAt(0)};`)

// one rectangle per block of same-coloured dots: runs along each row, stacked while the run repeats below
export const svg = (squares, w, h, bg, title) => {
  const cells = new Array(w * h)
  for (const [x, y, k, c] of squares) for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
    if (x + i >= 0 && x + i < w && y + j >= 0 && y + j < h) cells[(y + j) * w + x + i] = c
  }
  const paths = {}
  const emit = ({ x, e, c, top }, bottom) => { (paths[c] ??= []).push(`M${x} ${top}h${e - x}v${bottom - top}h${x - e}z`) }
  let open = new Map()
  for (let y = 0; y <= h; y++) {
    const next = new Map()
    for (let x = 0; y < h && x < w;) {
      const c = cells[y * w + x]
      if (!c) { x++; continue }
      let e = x
      while (e < w && cells[y * w + e] === c) e++
      const key = `${x},${e},${c}`
      next.set(key, open.get(key) ?? { x, e, c, top: y })
      x = e
    }
    for (const [key, run] of open) if (!next.has(key)) emit(run, y)
    open = next
  }
  const body = Object.entries(paths).map(([c, d]) => `<path fill="${c}" d="${d.join('')}"/>`).join('')
  const back = bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 4}" height="${h * 4}" shape-rendering="crispEdges"><title>${escape(title)}</title>${back}${body}</svg>`
}

export const png = (squares, w, h, bg, s) => {
  const canvas = Object.assign(document.createElement('canvas'), { width: w * s, height: h * s })
  paint(canvas.getContext('2d'), squares, s, bg)
  return new Promise((done) => canvas.toBlob(done, 'image/png'))
}

// ---- video

const FPS = 30
const config = (codec, width, height) => ({ codec, width, height, bitrate: 8_000_000, framerate: FPS, avc: { format: 'avc' } })

// the first H.264 profile this browser can encode at this size, or null
export const h264 = async (width, height) => {
  if (!('VideoEncoder' in globalThis)) return null
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028']) {
    const { supported } = await VideoEncoder.isConfigSupported(config(codec, width, height)).catch(() => ({}))
    if (supported) return codec
  }
  return null
}
export const canRecord = () => 'MediaRecorder' in globalThis && MediaRecorder.isTypeSupported('video/webm')

const frames = (duration) => Math.ceil((duration / 1000) * FPS)

export const mp4 = async (codec, frameAt, duration, width, height, s, bg, progress) => {
  const canvas = Object.assign(document.createElement('canvas'), { width, height }), ctx = canvas.getContext('2d')
  const chunks = []
  let description, failure
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      const d = meta?.decoderConfig?.description
      if (d) description = ArrayBuffer.isView(d) ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength).slice() : new Uint8Array(d).slice()
      const data = new Uint8Array(chunk.byteLength)
      chunk.copyTo(data)
      chunks.push({ data, key: chunk.type === 'key' })
    },
    error: (e) => { failure = e },
  })
  encoder.configure(config(codec, width, height))
  const total = frames(duration)
  for (let i = 0; i < total && !failure; i++) {
    paint(ctx, frameAt((i * 1000) / FPS), s, bg)
    const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) })
    encoder.encode(frame, { keyFrame: i % (FPS * 2) === 0 })
    frame.close()
    while (encoder.encodeQueueSize > 6) await new Promise((done) => setTimeout(done, 2))
    progress((i + 1) / total)
  }
  if (!failure) await encoder.flush()
  encoder.close()
  if (failure) throw failure
  return new Blob([mux({ width, height, fps: FPS, description, chunks })], { type: 'video/mp4' })
}

// for browsers without an H.264 encoder: record the canvas as WebM in real time
export const webm = (frameAt, duration, width, height, s, bg, progress) => new Promise((done, fail) => {
  const canvas = Object.assign(document.createElement('canvas'), { width, height }), ctx = canvas.getContext('2d')
  paint(ctx, frameAt(0), s, bg)
  const recorder = new MediaRecorder(canvas.captureStream(FPS), { mimeType: 'video/webm', videoBitsPerSecond: 8_000_000 }), parts = []
  recorder.ondataavailable = (e) => parts.push(e.data)
  recorder.onstop = () => done(new Blob(parts, { type: 'video/webm' }))
  recorder.onerror = (e) => fail(e.error)
  const start = performance.now()
  const tick = (now) => {
    const t = now - start
    paint(ctx, frameAt(Math.min(t, duration)), s, bg)
    progress(Math.min(1, t / duration))
    if (t < duration) requestAnimationFrame(tick)
    else recorder.stop()
  }
  recorder.start()
  requestAnimationFrame(tick)
})

// ---- MP4: one H.264 track, all samples in one chunk, the index (moov) before the data

const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]
const u16 = (n) => [(n >>> 8) & 255, n & 255]
const ascii = (text) => [...text].map((c) => c.charCodeAt(0))
const zeros = (n) => new Array(n).fill(0)
const join = (parts) => {
  const all = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0))
  let at = 0
  for (const p of parts) { all.set(p, at); at += p.length }
  return all
}
const box = (type, ...parts) => {
  const body = join(parts)
  return join([u32(body.length + 8), ascii(type), body])
}
const fullBox = (type, version, flags, ...parts) => box(type, [version, ...u32(flags).slice(1)], ...parts)
const MATRIX = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].flatMap(u32)

// shortcut: assumes frames arrive in display order (no B-frames, so no ctts box). WebCodecs encoders do this today; add ctts if one ever reorders
export const mux = ({ width, height, fps, description, chunks }) => {
  const n = chunks.length, ms = Math.round((n * 1000) / fps)
  const keys = chunks.flatMap((c, i) => (c.key ? [i + 1] : []))
  const moov = (offset) => box('moov',
    fullBox('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(ms), u32(0x10000), u16(0x100), zeros(10), MATRIX, zeros(24), u32(2)),
    box('trak',
      fullBox('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(ms), zeros(8), u16(0), u16(0), u16(0), u16(0), MATRIX, u32(width * 65536), u32(height * 65536)),
      box('mdia',
        fullBox('mdhd', 0, 0, u32(0), u32(0), u32(fps), u32(n), u16(0x55c4), u16(0)),
        fullBox('hdlr', 0, 0, u32(0), ascii('vide'), zeros(12), ascii('VideoHandler\0')),
        box('minf',
          fullBox('vmhd', 0, 1, zeros(8)),
          box('dinf', fullBox('dref', 0, 0, u32(1), fullBox('url ', 0, 1))),
          box('stbl',
            fullBox('stsd', 0, 0, u32(1), box('avc1', zeros(6), u16(1), zeros(16), u16(width), u16(height), u32(0x480000), u32(0x480000), u32(0), u16(1), zeros(32), u16(0x18), u16(0xffff), box('avcC', description))),
            fullBox('stts', 0, 0, u32(1), u32(n), u32(1)),
            fullBox('stss', 0, 0, u32(keys.length), keys.flatMap(u32)),
            fullBox('stsc', 0, 0, u32(1), u32(1), u32(n), u32(1)),
            fullBox('stsz', 0, 0, u32(0), u32(n), chunks.flatMap((c) => u32(c.data.length))),
            fullBox('stco', 0, 0, u32(1), u32(offset)),
          ),
        ),
      ),
    ),
  )
  const ftyp = box('ftyp', ascii('isom'), u32(512), ascii('isomiso2avc1mp41'))
  const head = ftyp.length + moov(0).length
  return join([ftyp, moov(head + 8), box('mdat', ...chunks.map((c) => c.data))])
}

export const save = (blob, name) => {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
