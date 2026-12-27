import { bisect } from '../math/common.ts'
import { sample, type Study } from './field.ts'

export const nextGeneration: Study = {
  title: 'Численность следующего поколения',
  formula: 'M = 2N / (1 + (N/2)ᵇ)',
  axes: ['N', 'b', 'M'],
  x: [0, 5],
  y: [0.1, 10],
  z: [0, 5],
  evaluate: (n, b) => (2 * n) / (1 + (n / 2) ** b),
  control: { label: 'Показатель b', min: 0.1, max: 10, step: 0.025, initial: 2 },
  probe: (b) => [2, b],
  reference: sample((t) => [2, 0.1 + 9.9 * t]),
  note: 'Здесь a = 0,5 и R = 2. При любой степени b точка N = 2 остаётся равновесием. Наклон сечения в ней равен 1 − b/2. При b = 4 он достигает −1.',
}

export function growth(u: number, v: number, second: boolean): Study {
  const capacity = second ? 200 : 150
  return {
    title: second ? 'Рост второго вида' : 'Рост первого вида',
    formula: second
      ? 'N₂′ = 2N₂ [1 − (N₂ + α₂₁N₁)/200],   α₂₁ = ' + String(v).replace('.', ',')
      : 'N₁′ = 1,5N₁ [1 − (N₁ + α₁₂N₂)/150],   α₁₂ = ' + String(u).replace('.', ','),
    axes: second ? ['N₂', 'N₁', 'N₂′'] : ['N₁', 'N₂', 'N₁′'],
    x: [0, capacity],
    y: [0, second ? 150 : 200],
    z: [-300, 100],
    evaluate: (n, c) => (second ? 2 : 1.5) * n * (1 - (n + (second ? v : u) * c) / capacity),
    control: { label: 'Численность конкурента', min: 0, max: second ? 150 : 200, step: 1, initial: 100 },
    markX: true,
    probe: (c) => [Math.max(0, capacity - (second ? v : u) * c), c],
    reference: sample((t) => {
      const c = (second ? 150 : 200) * t
      return [Math.max(0, capacity - (second ? v : u) * c), c]
    }),
    note: 'Сечение задаёт скорость изменения численности при постоянном числе конкурентов. Точка отмечает неотрицательное равновесие, к которому стремится данный вид при этих условиях.',
  }
}

export function invariant(q: number): Study {
  // На каждой полупрямой из нуля H возрастает. Предел радиуса соответствует
  // границе прямоугольника, уровень гарантированно ниже значения на ней.
  function energy(x: number, y: number) {
    return q * (Math.expm1(x) - x) + 2 * (Math.expm1(y) - y)
  }
  function at(angle: number, fraction: number): [number, number] {
    const dx = Math.cos(angle),
      dy = Math.sin(angle)
    const limit = 1 / Math.max(dx / 1.5, -dx / 2, dy / 1.5, -dy / 2)
    const r = bisect((t) => energy(dx * t, dy * t) - fraction * q, 0, limit)
    return [dx * r, dy * r]
  }
  return {
    title: 'Замкнутые циклы хищника и жертвы',
    formula: 'H = q(eˣ − x − 1) + 2(eʸ − y − 1),   q = ' + String(q).replace('.', ','),
    axes: ['x', 'y', 'H'],
    x: [-2, 1.5],
    y: [-2, 1.5],
    z: [0, 8],
    evaluate: energy,
    control: { label: 'Уровень H в долях q', min: 0.05, max: 1, step: 0.025, initial: 0.6 },
    probe: (p) => at(0, p),
    trace: (p) => sample((t) => at(2 * Math.PI * t, p)),
    note: 'Логарифмические координаты x = ln(N/N*) и y = ln(C/4) отсчитываются от равновесия. На выбранном цикле H постоянно. Уровень можно менять независимо от начальных условий расчёта.',
  }
}
