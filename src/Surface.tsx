import { useEffect, useRef } from 'react'

// Оба семейства линий проходят через одни и те же узлы поверхности.
function drawGrid(ctx: CanvasRenderingContext2D, width: number, height: number, phase: number) {
  const shift = 0.88 * Math.sin(phase)
  const tilt = 0.42 * Math.sin(2 * phase)
  const swell = 39 + 4 * Math.sin(phase * 2)
  const scaleY = Math.min(width / 220, height / 158)
  ctx.clearRect(0, 0, width, height)
  ctx.lineWidth = 0.9
  ctx.beginPath()
  for (const flip of [false, true]) {
    for (let i = -10; i <= 10; i++) {
      for (let j = -40; j <= 40; j++) {
        const x = flip ? i / 10 : j / 40
        const y = flip ? j / 40 : i / 10
        const z =
          swell * Math.sin(3.1 * x + shift) * Math.cos(2.3 * y + tilt) + 15 * Math.sin(3 * y - shift)
        const u = width * (0.5 + (69 * x + 49 * y) / 220)
        const v = height / 2 + scaleY * (23 * y - 17 * x - z)
        if (j === -40) ctx.moveTo(u, v)
        else ctx.lineTo(u, v)
      }
    }
  }
  ctx.stroke()
}

export function Surface() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let last = 0
    let phase = 0
    const refresh = () => {
      cancelAnimationFrame(frame)
      const { width, height } = canvas.getBoundingClientRect()
      if (!width || !height || document.hidden) return
      const ratio = window.devicePixelRatio || 1
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.strokeStyle = getComputedStyle(canvas).color
      drawGrid(ctx, width, height, phase)
      if (reduced.matches) return

      last = performance.now()
      const animate = (now: number) => {
        const elapsed = now - last
        if (elapsed >= 32) {
          phase += (Math.min(elapsed, 80) * 2 * Math.PI) / 12000
          drawGrid(ctx, width, height, phase)
          last = now
        }
        frame = requestAnimationFrame(animate)
      }
      frame = requestAnimationFrame(animate)
    }

    const observer = new ResizeObserver(refresh)
    observer.observe(canvas)
    reduced.addEventListener('change', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      reduced.removeEventListener('change', refresh)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  return <canvas ref={ref} aria-hidden="true" />
}
