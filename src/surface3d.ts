import { camera, buildMesh, clamp, type View } from './surface/geometry.ts'
import { raster } from './surface/raster.ts'
import { paint, type SurfaceOptions } from './surface/layers.ts'

const { min, max, PI, round } = Math
const initial = { yaw: 0.68, pitch: 0.52, cutPitch: 1.18 }
const limitPitch = (v: number) => clamp(v, 0.17, 1.52)

type Grab = {
  id: number
  x: number
  y: number
  pan: boolean
  moved: boolean
}

export function createSurface(canvas: HTMLCanvasElement, options: SurfaceOptions) {
  const ctx = canvas.getContext('2d')!
  const events = new AbortController()
  const { signal } = events
  const pose = { ...initial }
  let mesh = options.kind === 'field' ? options.mesh : buildMesh(options.section),
    view: View
  let buffer: ReturnType<typeof raster>
  let w = 0,
    h = 0,
    panX = 0,
    panY = 0
  let dirty = true,
    visible = false,
    raf = 0,
    timer = 0,
    zoomTimer = 0,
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
    const moving = !!drag?.moved || zoomTimer !== 0
    const ratio = moving ? min(1.15, 700 / w) : resolution
    const W = round(w * ratio),
      H = round(h * ratio)
    if (!buffer || buffer.width !== W || buffer.height !== H) buffer = raster(W, H)
    const stride = moving ? 3 : 1
    view = camera(mesh, w, h, pose.yaw, pitch(), stride, options.zoom)
    // После увеличения разрешаем сдвинуть к центру обрезанные края.
    const extra = max(0, options.zoom - 1) / 2
    const mx = max(min(0.095 * w, max(0, view.marginX - 7)), extra * w),
      my = max(min(0.085 * h, max(0, view.marginY - 10)), extra * h)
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
    const running = options.animated
    if (running && last) elapsed += min(100, now - last) / 1000
    last = running ? now : 0
    paint(ctx, buffer.tint(elapsed), w, h, view, mesh, panX, panY, options, series, dark)
    if (running) timer = window.setTimeout(() => schedule(false), 24)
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

  // Ближний край движется за указателем. Оси поворота не зависят
  // от глубины точки захвата, формы поверхности и текущего азимута.
  function rotate(right: number, down: number) {
    pose.yaw -= right
    if (options.top) return
    const key = options.section ? 'cutPitch' : 'pitch'
    pose[key] = limitPitch(pose[key] + down)
  }
  function start(e: PointerEvent) {
    if (e.button !== 0 || drag || !w || !h) return
    e.preventDefault()
    drag = {
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      moved: false,
      pan: options.zoom > 1 && (options.pan || e.shiftKey),
    }
    canvas.setPointerCapture(e.pointerId)
  }
  function move(e: PointerEvent) {
    if (!drag || drag.id !== e.pointerId) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (!dx && !dy) return
    drag.x = e.clientX
    drag.y = e.clientY
    drag.moved = true
    if (drag.pan) {
      panX += dx
      panY += dy
    } else {
      rotate((dx * 2 * PI) / clamp(w, 420, 720), (dy * PI) / clamp(h, 340, 480))
    }
    schedule()
  }
  function finish(e: PointerEvent | FocusEvent) {
    if (!drag || ('pointerId' in e && drag.id !== e.pointerId)) return
    if (e.type === 'pointerup' && 'pointerId' in e) move(e)
    const { id, moved } = drag
    drag = null
    if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
    pose.yaw %= 2 * PI
    schedule(moved)
  }
  function resetView() {
    Object.assign(pose, initial)
    panX = panY = 0
    schedule()
  }
  function keyboard(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (options.zoom > 1 && (options.pan || e.shiftKey) && e.key.startsWith('Arrow')) {
      panX += e.key === 'ArrowRight' ? 24 : e.key === 'ArrowLeft' ? -24 : 0
      panY += e.key === 'ArrowDown' ? 24 : e.key === 'ArrowUp' ? -24 : 0
      e.preventDefault()
      schedule()
      return
    }
    switch (e.key) {
      case 'Home':
        resetView()
        break
      case 'ArrowLeft':
      case 'ArrowRight':
        rotate(e.key === 'ArrowRight' ? PI / 12 : -PI / 12, 0)
        break
      case 'ArrowUp':
      case 'ArrowDown':
        if (options.top) return
        rotate(0, e.key === 'ArrowDown' ? PI / 24 : -PI / 24)
        break
      default:
        return
    }
    e.preventDefault()
    schedule()
  }
  canvas.addEventListener('pointerdown', start, { signal })
  canvas.addEventListener('pointermove', (e) => (e.buttons & 1 ? move(e) : finish(e)), { signal })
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
      const newMesh =
        next.kind === 'field'
          ? next.mesh !== mesh
          : options.kind !== 'search' || next.section !== options.section
      const changed = newMesh || next.top !== options.top
      const resized = next.zoom !== options.zoom
      // Пока движется ползунок, рисуем с той же детализацией, что и при
      // повороте. После остановки восстанавливаем полное разрешение.
      if (resized) {
        clearTimeout(zoomTimer)
        zoomTimer = window.setTimeout(() => {
          zoomTimer = 0
          schedule()
        }, 120)
      }
      if (newMesh) mesh = next.kind === 'field' ? next.mesh : buildMesh(next.section)
      if (changed || (resized && next.zoom <= 1)) panX = panY = 0
      else if (resized) {
        panX *= next.zoom / options.zoom
        panY *= next.zoom / options.zoom
      }
      options = next
      schedule(changed || resized)
    },
    destroy() {
      events.abort()
      if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id)
      resize.disconnect()
      intersection.disconnect()
      clearTimeout(timer)
      clearTimeout(zoomTimer)
      cancelAnimationFrame(raf)
    },
  }
}
