import { clamp as clip, mix, size, minimum, type Mesh, type Vertex, type View } from './geometry.ts'
const { abs, min, max, hypot, round } = Math

// Цвет зависит от высоты. Для блика сохраняем фазу в координатах поверхности,
// чтобы при повороте он оставался на том же участке сетки.
const stops = [
  [42, 51, 169],
  [48, 107, 225],
  [24, 169, 196],
  [94, 112, 235],
  [156, 109, 245],
]
const colors = Array.from({ length: 1025 }, (_, i) => {
  const t = (4 * Math.log1p((i / 1024) * 8)) / Math.log(9),
    k = Math.min(3, Math.floor(t))
  return stops[k].map((c, j) => mix(c, stops[k + 1][j], t - k))
})

export function raster(width: number, height: number) {
  const layer = document.createElement('canvas')
  layer.width = width
  layer.height = height
  const pen = layer.getContext('2d')!
  const zbuf = new Float32Array(width * height)
  const phase = new Uint8Array(zbuf.length)
  const pix = new Uint8ClampedArray(zbuf.length * 4)
  const frame = pen.createImageData(width, height)
  const rgb = new Int16Array(256 * 3)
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
    const iso = section ? 0.25 : 1,
      grid = section ? 4 : 3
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

          const q = clip((z - minimum) / (section ? 3.72 : 22.27))
          const base = colors[round(1024 * q)]
          const across = abs(u - round(u * grid) / grid) / xwidth
          const along = abs(v - (round((v * grid) / 1.5) * 1.5) / grid) / ywidth
          const height = abs(z - round(z / iso) * iso) / fwidth
          const net = clip(0.78 - min(across, along))
          const contour = clip(1.04 - height) * min(1, iso / (5 * fwidth))
          const lit = clip(lam * 0.095 + net * 0.42 + contour * 0.5)
          const shade = clip(0.26 - 0.31 * lam + (det > 0 ? 0.11 : 0))
          for (let ch = 0; ch < 3; ch++) pix[k * 4 + ch] = mix(base[ch] * (1 - shade), 255, lit)
          pix[k * 4 + 3] = (det > 0 ? 115 : section ? 179 : 192) + (dark ? 12 : 0)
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
  // Меняем только оттенок. Геометрию, сетку и глубину рассчитываем при смене ракурса.
  function tint(time: number) {
    for (let i = 0; i < 256; i++) {
      const a = (i * Math.PI) / 128
      const blue = Math.cos(a - time * 0.4)
      const violet = Math.sin(a * 2 + time * 0.28)
      rgb[3 * i] = round(28 * blue + 11 * violet)
      rgb[3 * i + 1] = round(-18 * blue + 15 * violet)
      rgb[3 * i + 2] = round(10 + 11 * blue + 5 * violet)
    }
    const out = frame.data
    for (let k = 0; k < phase.length; k++) {
      const j = k * 4
      if (!pix[j + 3]) continue
      const i = phase[k] * 3
      out[j] = pix[j] + rgb[i]
      out[j + 1] = pix[j + 1] + rgb[i + 1]
      out[j + 2] = pix[j + 2] + rgb[i + 2]
    }
    pen.putImageData(frame, 0, 0)
    return layer
  }
  return {
    width,
    height,
    shade,
    tint,
    depthAt: (x: number, y: number) => zbuf[round(y) * width + round(x)],
  }
}
