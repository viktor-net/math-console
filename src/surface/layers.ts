import type { Point } from '../math/common.ts'
import type { paths } from '../math/search.ts'
import type { FieldFrame } from './field.ts'
import {
  clamp as clip,
  mix as lerp,
  xMin,
  size,
  contoursAt,
  corners,
  type Mesh,
  type Position,
  type View,
  type Vertex,
} from './geometry.ts'

type Model =
  | {
      kind: 'search'
      results: ReturnType<typeof paths>
      step: number
      chosen: number
      section: boolean
      level: number
    }
  | {
      kind: 'field'
      section: false
      mesh: Mesh
      frame: FieldFrame
    }
export type SurfaceScene = Model & { marker?: Position }
export type SurfaceOptions = SurfaceScene & {
  top: boolean
  animated: boolean
  zoom: number
  pan: boolean
}

const { abs, min, max, PI, hypot } = Math
const n = size,
  m = size
const css = (color: string, alpha: number) =>
  color +
  Math.round(alpha * 255)
    .toString(16)
    .padStart(2, '0')

export function paint(
  ctx: CanvasRenderingContext2D,
  layer: HTMLCanvasElement,
  w: number,
  h: number,
  view: View,
  mesh: Mesh,
  panX: number,
  panY: number,
  options: SurfaceOptions,
  series: string[],
  dark: boolean,
) {
  const { points, floor } = mesh
  const { ax, ay, forward, up } = view
  const { section, top } = options
  const fg = dark ? '#eff4ff' : '#18314f',
    bg = dark ? '#181c24' : '#ffffff'
  const tone = dark ? '#85d5ff' : '#458bc6'
  function project(x: number, y: number, z?: number): Point {
    const [u, v] = view.project(x, y, z)
    return [u + panX, v + panY]
  }
  function line(points: Point[], ink: string, width = 1, dash: number[] = [], fill?: string) {
    ctx.beginPath()
    for (const [x, y] of points) ctx.lineTo(x, y)
    if (fill) {
      ctx.fillStyle = fill
      ctx.fill()
    }
    ctx.setLineDash(dash)
    ctx.lineWidth = width
    ctx.strokeStyle = ink
    ctx.stroke()
    ctx.setLineDash([])
  }
  function dot([x, y]: Point, size: number, c: string, diamond = false) {
    ctx.save()
    ctx.translate(x, y)
    ctx.beginPath()
    if (diamond) {
      ctx.rotate(PI / 4)
      ctx.rect(-size * 0.8, -size * 0.8, size * 1.6, size * 1.6)
    } else ctx.arc(0, 0, size, 0, 2 * PI)
    ctx.strokeStyle = bg
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = c
    ctx.fill()
    ctx.restore()
  }
  const marker = options.marker && project(...options.marker)
  const boxes = [[34, 35, 35]]
  if (marker) boxes.push([...marker, 10])
  function markPoint() {
    if (marker) dot(marker, 7, '#c02e60', true)
  }
  function path(points: number[][]) {
    const list = [project(points[0][0], points[0][1])]
    for (let k = 1; k < points.length; k++) {
      const [x0, y0] = points[k - 1],
        [x1, y1] = points[k]
      const ns = max(1, Math.ceil(36 * hypot(x1 - x0, y1 - y0)))
      for (let i = 1; i <= ns; i++) list.push(project(lerp(x0, x1, i / ns), lerp(y0, y1, i / ns)))
    }
    return list
  }

  function routes() {
    if (options.kind !== 'search') return
    const { chosen, step, results } = options
    for (const i of [0, 1, 2].sort((a, b) => Number(a === chosen) - Number(b === chosen))) {
      const track = results[i].path.slice(0, i === chosen ? step + 1 : undefined)
      const pts = path(track)
      const width = i === chosen ? 3.2 : 2
      line(pts, css(bg, 0.95), width + 2.6)
      line(pts, series[i], width, i === 0 ? [6, 4] : [])
      let prev = pts[0]
      for (const [x, y] of track.slice(1)) {
        const now = project(x, y)
        if (hypot(now[0] - prev[0], now[1] - prev[1]) > 9) {
          dot(now, 3.2, series[i])
          prev = now
        }
      }
    }
  }
  function cut(level: number) {
    const plane = corners.map(([x, y]) => project(x, y, level))
    line(plane, css(tone, 0.66), 1.2, [5, 4], css(tone, 0.12))
    const outline = dark ? '#88eaff' : '#075d85'
    for (const ring of contoursAt(level)) {
      const curve = ring.map((p) => project(...p))
      line(curve, css(bg, 0.94), 5.4, [], css(tone, 0.16))
      line(curve, outline, 2.8)
    }
  }
  function compass() {
    const p: Point = [34, 35],
      size = 22
    if (options.zoom > 1) {
      ctx.beginPath()
      ctx.roundRect(0, 0, 70, 70, 10)
      ctx.fillStyle = css(bg, 0.82)
      ctx.fill()
    }
    ctx.font = 'italic 13px system-ui'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const axes = options.kind === 'field' ? options.frame.axes : ['x', 'y', 'z']
    for (const [name, x, y] of [
      [axes[0], ax, ay * forward],
      [axes[1], ay, -ax * forward],
      [axes[2], 0, -up],
    ] as const) {
      if (up < 0.24 && name === axes[2]) continue
      const end: Point = [p[0] + size * x, p[1] + size * y]
      line([p, end], css(fg, 0.6), 1.2)
      const shift = name !== axes[2] && up >= 0.24 && y < 0 && abs(x) < 0.32 ? (x < 0 ? -1 : 1) * 9 : 0
      ctx.fillStyle = fg
      ctx.fillText(name, p[0] + (size + 8) * x + shift, p[1] + (size + 8) * y)
    }
    dot(p, 2, fg)
  }
  function label(p: Point, name: string, xshift: number, yshift: number, boxes: number[][]) {
    if (p[0] < 0 || p[0] > w || p[1] < 0 || p[1] > h) return
    ctx.font = '500 ' + (w < 470 ? 11.5 : 13) + 'px system-ui'
    const width = ctx.measureText(name).width + 14,
      half = width / 2
    const tx = clip(p[0] + xshift, half + 3, w - half - 3)
    let ty = clip(p[1] + yshift, 13, h - 13)
    for (let i = 0; i < 8; i++) {
      if (!boxes.some(([x, y, d]) => abs(x - tx) < half + d + 4 && abs(y - ty) < 26)) break
      ty = clip(p[1] + (i % 2 === 0 ? -1 : 1) * (31 + Math.floor(i / 2) * 25), 13, h - 13)
    }
    boxes.push([tx, ty, half])
    line([p, [tx, ty]], css(bg, 0.86), 2.6)
    line([p, [tx, ty]], css(fg, 0.64), 1)
    ctx.beginPath()
    ctx.roundRect(tx - half, ty - 11, width, 22, 6)
    ctx.fillStyle = css(bg, 0.96)
    ctx.fill()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = fg
    ctx.fillText(name, tx, ty)
  }
  function base() {
    const proj = (p: Vertex) => project(p.x, p.y, floor)
    const outline = []
    for (let i = 0; i <= n; i++) outline.push(proj(points[i * (m + 1)]))
    for (let j = 1; j <= m; j++) outline.push(proj(points[n * (m + 1) + j]))
    for (let i = n - 1; i >= 0; i--) outline.push(proj(points[i * (m + 1) + m]))
    for (let j = m - 1; j >= 0; j--) outline.push(proj(points[j]))
    ctx.save()
    ctx.shadowColor = css(tone, 0.12)
    ctx.shadowBlur = 12
    line(outline, css(tone, 0.22), 1, [], css(tone, 0.065))
    ctx.restore()
    ctx.save()
    ctx.clip()
    for (let i = -6; i <= 6; i++) {
      const a = mesh.normalized ? (i * 1.6) / 6 : i / 3,
        b = mesh.normalized ? (i * 2.4) / 6 : i / 2
      line([project(a, -4, floor), project(a, 4, floor)], css(tone, i ? 0.16 : 0.32))
      line([project(-2, b, floor), project(2, b, floor)], css(tone, i ? 0.16 : 0.32))
    }
    ctx.restore()
    for (let i = 0; i <= n; i += 12) {
      const p = points[i * (m + 1)]
      line([proj(p), project(p.x, p.y, p.z)], css(fg, 0.14), 0.9, [2, 3])
    }
    if (mesh.normalized) return
    for (const [x, y] of [
      [-1, 3],
      [xMin, 1.5 * xMin],
      [-xMin, -1.5 * xMin],
      [0, 0],
    ]) {
      line([project(x, y), project(x, y, floor)], css(fg, 0.26), 1, [3, 3])
    }
  }

  ctx.clearRect(0, 0, w, h)
  if (!section && !top) base()
  ctx.drawImage(layer, 0, 0, w, h)
  if (options.kind === 'field') {
    const { curve, reference, point, label: caption } = options.frame
    const trace = curve.map((p) => project(...p))
    const pin = project(...point)
    if (reference) {
      const guide = reference.map((p) => project(...p))
      line(guide, css(bg, 0.88), 3.7)
      line(guide, fg, 1.8, [5, 3])
    }
    if (!top) {
      const foot = project(point[0], point[1], floor)
      line([foot, pin], css(bg, 0.94), 3.2)
      line([foot, pin], fg, 1.5, [4, 3])
      dot(foot, 3, fg, true)
    }
    line(trace, css(bg, 0.96), 5.6)
    line(trace, dark ? '#88eaff' : '#074f77', 2.8)
    label(pin, caption, pin[0] < w / 2 ? -32 : 32, pin[1] < 58 ? 39 : -39, boxes)
    dot(pin, 5, fg)
    markPoint()
    compass()
    return
  }
  const { results, chosen, step, level } = options
  if (section) cut(level)
  else routes()
  const left = project(-xMin, -1.5 * xMin),
    right = project(xMin, 1.5 * xMin)
  const start = project(-1, 3),
    saddle = project(0, 0)
  const span = left[0] < right[0] ? 1 : -1
  const shift = min(42, w * 0.061),
    vertical = abs(left[0] - right[0]) < abs(left[1] - right[1])
  const offset = vertical ? min(81, w * 0.29) : section ? min(75, w * 0.12) : shift
  if (!section) label(start, 'Старт (−1; 3)', 0, -29, boxes)
  label(left, '−1,265625', -span * offset, vertical ? 5 : section ? 42 : 34, boxes)
  label(right, '−1,265625', span * offset, vertical ? 5 : section ? 42 : 34, boxes)
  label(saddle, 'Седло · 0', vertical ? 76 : 0, vertical ? 0 : section ? -38 : 32, boxes)
  dot(left, 5, fg)
  dot(right, 5, fg)
  dot(saddle, 4, fg, true)
  if (!section) {
    dot(start, 5, fg)
    const [x, y] = results[chosen].path[step]
    const current = project(x, y)
    dot(current, 6, series[chosen])
    dot(current, 2, fg)
  }
  markPoint()
  compass()
}
