import { clamp as clip, mix, size, type Mesh, type Vertex, type View } from './geometry.ts'
import { heightColor, linearColor } from './height.ts'
const { abs, min, max, hypot, round } = Math

export function raster(width: number, height: number) {
  const layer = document.createElement('canvas')
  layer.width = width
  layer.height = height
  const pen = layer.getContext('2d')!
  const zbuf = new Float32Array(width * height)
  const phase = new Uint8Array(zbuf.length)
  const pix = new Uint8ClampedArray(zbuf.length * 4)
  const frame = pen.createImageData(width, height)
  const light = new Int16Array(256)
  function shade(
    mesh: Mesh,
    view: View,
    panX: number,
    panY: number,
    ratio: number,
    stride: number,
    dark: boolean,
  ) {
    const W = width,
      H = height
    const { section, stretch, points } = mesh
    const { ax, ay, up, forward, scale, ox, oy } = view
    const field = mesh.normalized
    const iso = field ? 1 / 12 : section ? 0.25 : 1,
      grid = field ? 3.75 : section ? 4 : 3
    zbuf.fill(-Infinity)
    pix.fill(0)
    for (let i = 0; i <= size; i += stride)
      for (let j = 0; j <= size; j += stride) {
        const p = points[i * (size + 1) + j]
        const d = -ay * 1.5 * p.x + ax * p.y
        p.u = (ox + panX + scale * (ax * 1.5 * p.x + ay * p.y)) * ratio
        p.v = (oy + panY - scale * (d * forward + stretch * p.z * up)) * ratio
        p.depth = -d * up + stretch * p.z * forward
      }
    // Барицентрическая интерполяция глубины и освещения внутри треугольника.
    function tri(a: Vertex, b: Vertex, c: Vertex) {
      const x1 = b.u - a.u,
        y1 = b.v - a.v,
        x2 = c.u - a.u,
        y2 = c.v - a.v
      const det = x1 * y2 - y1 * x2
      if (abs(det) < 1e-8) return
      const x0 = max(0, Math.ceil(min(a.u, b.u, c.u))),
        xe = min(W - 1, Math.floor(max(a.u, b.u, c.u)))
      const y0 = max(0, Math.ceil(min(a.v, b.v, c.v))),
        ye = min(H - 1, Math.floor(max(a.v, b.v, c.v)))
      const iu = y2 / det,
        iv = -x2 / det,
        ju = -y1 / det,
        jv = x1 / det
      const fx = b.z - a.z,
        fy = c.z - a.z,
        dx = b.x - a.x,
        dy = c.x - a.x,
        ex = b.y - a.y,
        ey = c.y - a.y
      const fwidth = max(0.0001, hypot(fx * iu + fy * ju, fx * iv + fy * jv) * ratio)
      const xwidth = max(0.0001, hypot(dx * iu + dy * ju, dx * iv + dy * jv) * ratio)
      const ywidth = max(0.0001, hypot(ex * iu + ey * ju, ex * iv + ey * jv) * ratio)
      for (let y = y0; y <= ye; y++) {
        let i = (x0 - a.u) * iu + (y - a.v) * iv,
          j = (x0 - a.u) * ju + (y - a.v) * jv
        for (let x = x0; x <= xe; x++, i += iu, j += ju) {
          if (i < -0.00001 || j < -0.00001 || i + j > 1.00001) continue
          const k = y * W + x,
            depth = a.depth + i * (b.depth - a.depth) + j * (c.depth - a.depth)
          if (depth < zbuf[k]) continue
          zbuf[k] = depth
          const u = a.x + i * dx + j * dy,
            v = a.y + i * ex + j * ey,
            z = a.z + i * fx + j * fy
          const lam = a.light + i * (b.light - a.light) + j * (c.light - a.light)

          const base = field ? linearColor(z) : heightColor(z)
          const across = abs(u - round(u * grid) / grid) / xwidth
          const along = abs(v - (round((v * grid) / 1.5) * 1.5) / grid) / ywidth
          const height = abs(z - round(z / iso) * iso) / fwidth
          const net = clip(0.78 - min(across, along))
          const contour = clip(1.04 - height) * min(1, iso / (5 * fwidth))
          const lit = clip(lam * 0.05 + net * 0.39 + contour * 0.46)
          const shade = clip(0.21 - 0.27 * lam + (det > 0 ? 0.09 : 0))
          for (let ch = 0; ch < 3; ch++) pix[k * 4 + ch] = mix(base[ch] * (1 - shade), 255, lit)
          pix[k * 4 + 3] = (det > 0 ? 142 : section ? 206 : 215) + (dark ? 12 : 0)
          phase[k] = round(a.phase + i * (b.phase - a.phase) + j * (c.phase - a.phase))
        }
      }
    }
    for (let i = 0; i < size; i += stride)
      for (let j = 0; j < size; j += stride) {
        const k = i * (size + 1) + j,
          next = k + stride * (size + 1)
        tri(points[k], points[next], points[next + stride])
        tri(points[k], points[next + stride], points[k + stride])
      }
    frame.data.set(pix)
  }
  // Блик проходит вдоль поверхности за восемь секунд. Он меняет только
  // освещённость, сохраняя цветовую шкалу высот.
  function tint(time: number) {
    const shift = (2 * Math.PI * time) / 8
    for (let i = 0; i < 256; i++) {
      const a = (i * Math.PI) / 128
      const wave = a - shift + 1.1
      const gleam = (0.5 + 0.5 * Math.cos(wave)) ** 8
      light[i] = round(54 * gleam + 6 * Math.sin(2 * a + shift / 2) - 8)
    }
    const out = frame.data
    for (let k = 0; k < phase.length; k++) {
      const j = k * 4
      if (!pix[j + 3]) continue
      const shine = light[phase[k]]
      out[j] = pix[j] + shine
      out[j + 1] = pix[j + 1] + shine
      out[j + 2] = pix[j + 2] + shine
    }
    pen.putImageData(frame, 0, 0)
    return layer
  }
  return {
    width,
    height,
    shade,
    tint,
  }
}
