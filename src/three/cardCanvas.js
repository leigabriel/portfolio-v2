// Paints one tunnel card (accent frame, cover-fit media, name chip) to a canvas.
// Used for the static texture and, while a case is open, redrawn from a <video>.

const FONT = '"Bricolage Grotesque Variable", system-ui, sans-serif'

const luminance = (hex) => {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255]
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
}

const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

export class CardCanvas {
  constructor(work, longSide) {
    this.work = work
    const r = work.ratio
    this.width = Math.round(r >= 1 ? longSide : longSide * r)
    this.height = Math.round(r >= 1 ? longSide / r : longSide)
    this.canvas = document.createElement('canvas')
    this.canvas.width = this.width
    this.canvas.height = this.height
    this.ctx = this.canvas.getContext('2d')
    this.short = Math.min(this.width, this.height)
  }

  draw(source) {
    const { ctx, width: W, height: H, short: S, work } = this
    const border = S * 0.04
    const outer = S * 0.075
    ctx.clearRect(0, 0, W, H)

    ctx.fillStyle = work.accent
    roundRect(ctx, 0, 0, W, H, outer)
    ctx.fill()

    const ix = border, iy = border, iw = W - border * 2, ih = H - border * 2
    ctx.save()
    roundRect(ctx, ix, iy, iw, ih, Math.max(outer - border, 2))
    ctx.clip()
    ctx.fillStyle = '#111'
    ctx.fillRect(ix, iy, iw, ih)
    if (source) {
      const sw = source.videoWidth || source.naturalWidth || source.width
      const sh = source.videoHeight || source.naturalHeight || source.height
      if (sw && sh) {
        const k = Math.max(iw / sw, ih / sh)
        const dw = sw * k, dh = sh * k
        ctx.drawImage(source, ix + (iw - dw) / 2, iy + (ih - dh) / 2, dw, dh)
      }
    }
    ctx.restore()

    // name chip, top right
    const fs = S * 0.042
    ctx.font = `700 ${fs}px ${FONT}`
    ctx.textBaseline = 'middle'
    const label = work.chip
    const tw = ctx.measureText(label).width
    const ph = fs * 1.95
    const pad = fs * 0.85
    const ring = fs * 0.62
    const pw = pad + ring + fs * 0.45 + tw + pad
    const px = W - border - S * 0.03 - pw
    const py = border + S * 0.03
    const dark = luminance(work.accent) > 0.62
    ctx.fillStyle = work.accent
    roundRect(ctx, px, py, pw, ph, ph / 2)
    ctx.fill()
    ctx.strokeStyle = dark ? '#0a0a0a' : '#fff'
    ctx.fillStyle = ctx.strokeStyle
    ctx.lineWidth = fs * 0.16
    ctx.beginPath()
    ctx.arc(px + pad + ring / 2, py + ph / 2, ring / 2, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillText(label, px + pad + ring + fs * 0.45, py + ph / 2 + fs * 0.04)
  }
}

export const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const im = new Image()
    im.decoding = 'async'
    im.onload = () => resolve(im)
    im.onerror = reject
    im.src = src
  })
