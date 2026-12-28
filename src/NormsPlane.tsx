import type { PointerEvent } from 'react'
import { fmt } from './Controls'
import type { Point } from './math/common.ts'
import { studies, type StudyKey } from './surface/catalog.ts'
import s from './StudyFigure.module.css'

const curves: [StudyKey, string, string][] = [
  ['length', 'Окружность', '#3766bb'],
  ['sum', 'Ромб', '#b05519'],
  ['max', 'Квадрат', '#14816f'],
]

export function NormsPlane({ xy, onChange }: { xy?: Point; onChange?: (p: Point) => void }) {
  function move(e: PointerEvent<SVGSVGElement>) {
    const inverse = e.currentTarget.getScreenCTM()?.inverse()
    if (!inverse) return
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(inverse)
    const clamp = (n: number) => Math.max(-1.5, Math.min(1.5, Math.round(n) / 100))
    onChange?.([clamp(p.x), clamp(-p.y)])
  }
  const visible = xy && Math.max(Math.abs(xy[0]), Math.abs(xy[1])) <= 1.5
  return (
    <div className={s.plane}>
      <svg
        viewBox="-163 -163 326 326"
        role="img"
        aria-label="Три единичных шара на плоскости. Координаты вектора можно ввести в полях выше."
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          move(e)
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e)
        }}
      >
        <path d="M-150 0H150M0 -150V150" stroke="#9eafbf" />
        <g fill="#4a6179" fontSize="16">
          <text x="142" y="-8">
            x
          </text>
          <text x="9" y="-140">
            y
          </text>
          <text x="-14" y="17">
            0
          </text>
          <text x="105" y="17">
            1
          </text>
          <text x="6" y="-106">
            1
          </text>
        </g>
        <g fill="none" strokeWidth="2.4">
          <circle r="100" stroke={curves[0][2]} />
          <path d="M100 0L0 -100L-100 0L0 100Z" stroke={curves[1][2]} strokeDasharray="8 3" />
          <rect x="-100" y="-100" width="200" height="200" stroke={curves[2][2]} strokeDasharray="3 3" />
        </g>
        {visible && (
          <g stroke="#c02e60">
            <line x2={100 * xy[0]} y2={-100 * xy[1]} strokeWidth="2.6" />
            <circle
              cx={100 * xy[0]}
              cy={-100 * xy[1]}
              r="6"
              fill="#c02e60"
              stroke="white"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>
      <div>
        <strong>Единичные шары</strong>
        {curves.map(([id, label, color]) => {
          const v = xy && studies[id].evaluate(...xy)
          return (
            <div key={id}>
              <b style={{ color }}>{label}</b>
              <div>
                {v === undefined
                  ? 'Введите вектор'
                  : 'ρ = ' +
                    fmt(v) +
                    ' · ' +
                    (Math.abs(v - 1) < 1e-12 ? 'на границе' : v < 1 ? 'внутри' : 'вне шара')}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
