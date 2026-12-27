import { camera, buildMesh, clamp, contoursAt, type Position, type View } from './surface/geometry.ts'
import { raster } from './surface/raster.ts'
import { paint, type SurfaceOptions } from './surface/layers.ts'

const { min, max, hypot, PI, round } = Math
const initial = { yaw: 0.68, pitch: 0.52, cutPitch: 1.18 }
const limitPitch = (v: number) => clamp(v, 0.17, 1.52)

type Grab = {
  id: number
  x: number
  y: number
  point: Position | null
  startX: number
  startY: number
  yawDir: number
  tiltDir: number
  radial: boolean
  travelX: number
  travelY: number
  moved: boolean
}

export function createSurface(canvas: HTMLCanvasElement, options: SurfaceOptions) {
  const ctx = canvas.getContext('2d')!
  const events = new AbortController()
  const { signal } = events
  const pose = { ...initial }
  let mesh = buildMesh(options.section),
    view: View
  let buffer: ReturnType<typeof raster>
  let w = 0,
    h = 0,
    ratio = 1,
    panX = 0,
    panY = 0
  let dirty = true,
    visible = false,
    raf = 0,
    timer = 0,
    elapsed = 0,
    last = 0
  let drag: Grab | null = null
  let series: string[],
    dark = false
  const pitch = () => (options.top ? PI / 2 : options.section ? pose.cutPitch : pose.pitch)

  function align() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    if (!w || !h) return
    const resolution = clamp(window.devicePixelRatio || 1, 1.7, 2.4)
    if (canvas.width !== round(w * resolution)) canvas.width = round(w * resolution)
    if (canvas.height !== round(h * resolution)) canvas.height = round(h * resolution)
    const style = getComputedStyle(canvas)
    dark = style.getPropertyValue('--surface-dark').trim() === '1'
    series = ['--hooke', '--descent', '--newton'].map(
      (key, i) => style.getPropertyValue(key).trim() || ['#43577f', '#596aca', '#c14c76'][i],
    )
    ctx.setTransform(canvas.width / w, 0, 0, canvas.height / h, 0, 0)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    const moving = !!drag?.moved
    ratio = moving ? min(1.15, 700 / w) : resolution
    const W = round(w * ratio),
      H = round(h * ratio)
    if (!buffer || buffer.width !== W || buffer.height !== H) buffer = raster(W, H)
    const stride = moving ? 3 : 1
    view = camera(mesh, w, h, pose.yaw, pitch(), stride)
    if (drag?.point && moving) {
      const [x, y] = view.project(...drag.point)
      const fade = Math.exp(-18 * ((drag.travelX / w) ** 2 + (drag.travelY / h) ** 2))
      panX = (drag.startX + drag.travelX - x) * fade
      panY = (drag.startY + drag.travelY - y) * fade
    }
    const mx = min(0.095 * w, max(0, view.marginX - 7)),
      my = min(0.085 * h, max(0, view.marginY - 10))
    panX = clamp(panX, -mx, mx)
    panY = clamp(panY, -my, my)
    buffer.shade(mesh, view, panX, panY, ratio, stride, dark)
  }
  function draw(now: number) {
    raf = 0
    if (signal.aborted || document.hidden || !visible) return
    if (dirty) {
      align()
      dirty = false
    }
    if (!w || !h) return
    const running = options.animated && !drag
    if (running && last) elapsed += min(100, now - last) / 1000
    last = running ? now : 0
    paint(ctx, buffer.tint(elapsed), w, h, view, mesh, panX, panY, options, series, dark)
    if (running) timer = window.setTimeout(() => schedule(false), 34)
  }
  function schedule(full = true) {
    dirty = dirty || full
    clearTimeout(timer)
    if (!raf && visible && !document.hidden && !signal.aborted) raf = requestAnimationFrame(draw)
  }
  function visibility() {
    last = 0
    if (!visible || document.hidden) {
      clearTimeout(timer)
      cancelAnimationFrame(raf)
      raf = 0
    } else schedule()
  }

  // Кольца лежат на секущей плоскости. При захвате кольца нельзя брать
  // глубину задней стенки, которую видно через полупрозрачную поверхность.
  function pick(x: number, y: number): Position | null {
    if (!buffer || dirty || options.top) return null
    const depth = buffer.depthAt(x * ratio, y * ratio)
    x -= panX
    y -= panY
    if (options.section) {
      const plane = view.fromScreen(x, y, 0, options.level)
      const [u, v] = plane
      if (Math.abs(u / 2 + v / 3) <= 1.94 && Math.abs(v - 1.5 * u) <= 1.69) {
        if (!Number.isFinite(depth)) return plane
        for (const loop of contoursAt(options.level))
          for (const p of loop) {
            const [a, b] = view.project(...p)
            if (hypot(a - x, b - y) < 9) return plane
          }
      }
    }
    return Number.isFinite(depth) ? view.fromScreen(x, y, depth) : null
  }
  function start(e: PointerEvent) {
    if (e.button !== 0 || drag || !w || !h) return
    e.preventDefault()
    const bounds = canvas.getBoundingClientRect()
    const x = e.clientX - bounds.left,
      y = e.clientY - bounds.top
    const point = pick(x, y)
    let yawDir = -1,
      tiltDir = -1
    if (point) {
      // Проверяем направление движения именно захваченной точки, с учётом
      // проекции и подбора масштаба для нового угла.
      const test = (a: number, p: number) => camera(mesh, w, h, a, p, 4).project(...point)
      const a = pose.yaw,
        b = pitch()
      if (test(a + 0.07, b)[0] > test(a - 0.07, b)[0]) yawDir = 1
      if (test(a, b + 0.07)[1] > test(a, b - 0.07)[1]) tiltDir = 1
    }
    drag = {
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      moved: false,
      point,
      yawDir,
      tiltDir,
      startX: x,
      startY: y,
      travelX: 0,
      travelY: 0,
      radial: options.top && hypot(x - w / 2, y - h / 2) > min(w, h) * 0.16,
    }
    canvas.setPointerCapture(e.pointerId)
    clearTimeout(timer)
  }
  function rotate(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (!dx && !dy) return
    const turn = (2 * PI) / clamp(w, 420, 720)
    if (drag.radial) {
      const x = drag.startX + drag.travelX - w / 2,
        y = drag.startY + drag.travelY - h / 2
      const d = Math.atan2(x * dy - y * dx, x * (x + dx) + y * (y + dy))
      const limit = hypot(dx, dy) * turn * 1.4
      pose.yaw += clamp(d, -limit, limit)
    } else pose.yaw += drag.yawDir * dx * turn
    drag.travelX += dx
    if (!options.top) {
      const key = options.section ? 'cutPitch' : 'pitch'
      const old = pose[key],
        speed = (drag.tiltDir * PI) / clamp(h, 340, 480)
      pose[key] = limitPitch(old + dy * speed)
      drag.travelY += (pose[key] - old) / speed
    } else drag.travelY += dy
    drag.x = e.clientX
    drag.y = e.clientY
    drag.moved = true
    schedule()
  }
  function finish(e: PointerEvent | FocusEvent) {
    if (!drag || ('pointerId' in e && drag.id !== e.pointerId)) return
    if (e.type === 'pointerup' && 'pointerId' in e) rotate(e)
    const { id, moved } = drag
    if (moved && dirty) align()
    drag = null
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
    pose.yaw %= 2 * PI
    last = 0
    schedule(moved)
  }
  function resetView() {
    Object.assign(pose, initial)
    panX = panY = 0
    schedule()
  }
  function keyboard(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    const key = options.section ? 'cutPitch' : 'pitch'
    switch (e.key) {
      case 'Home':
        resetView()
        break
      case 'ArrowLeft':
        pose.yaw -= PI / 12
        break
      case 'ArrowRight':
        pose.yaw += PI / 12
        break
      case 'ArrowUp':
      case 'ArrowDown':
        if (options.top) return
        pose[key] = limitPitch(pose[key] + ((e.key === 'ArrowUp' ? 1 : -1) * PI) / 24)
        break
      default:
        return
    }
    e.preventDefault()
    panX = panY = 0
    schedule()
  }
  canvas.addEventListener('pointerdown', start, { signal })
  canvas.addEventListener('pointermove', (e) => (e.buttons & 1 ? rotate(e) : finish(e)), { signal })
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
    canvas.addEventListener(name, finish, { signal })
  canvas.addEventListener('keydown', keyboard, { signal })
  window.addEventListener('blur', finish, { signal })
  document.addEventListener('visibilitychange', visibility, { signal })
  const resize = new ResizeObserver(() => schedule())
  resize.observe(canvas)
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    visibility()
  })
  intersection.observe(canvas)
  return {
    resetView,
    update(next: SurfaceOptions) {
      const changed = next.section !== options.section || next.top !== options.top
      if (next.section !== options.section) mesh = buildMesh(next.section)
      if (changed) panX = panY = 0
      options = next
      schedule(changed)
    },
    destroy() {
      events.abort()
      if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id)
      resize.disconnect()
      intersection.disconnect()
      clearTimeout(timer)
      cancelAnimationFrame(raf)
    },
  }
}
