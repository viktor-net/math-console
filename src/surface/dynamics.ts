// Время в расчёте Лотки — Вольтерры меняется с переменным шагом.
// Интерполируем по времени, чтобы обе метки проходили один и тот же отрезок.
export function populationsAt(path: number[][], t: number) {
  let lo = 0,
    hi = path.length - 1
  while (hi > lo + 1) {
    const mid = Math.floor((lo + hi) / 2)
    if (path[mid][0] <= t) lo = mid
    else hi = mid
  }
  const [a, n, c] = path[lo],
    [b, nextN, nextC] = path[hi]
  if (t <= a) return [n, c]
  if (t >= b) return [nextN, nextC]
  const k = (t - a) / (b - a)
  return [n + k * (nextN - n), c + k * (nextC - c)]
}

export function populationCycle(path: number[][]) {
  // Расчёт охватывает два периода. Берём первый внутренний максимум N и
  // ближайший следующий максимум C, чтобы сравнить пики в одном цикле.
  const end = path.at(-1)![0]
  let prey = 0,
    predators = 0
  for (let i = 0; i < path.length; i++) {
    const [t, n, c] = path[i]
    if (t < end / 4 || t > (3 * end) / 4) continue
    if (!prey || n > path[prey][1]) prey = i
    if (!predators || c > path[predators][2]) predators = i
  }
  const maxN = path[prey][1],
    maxC = path[predators][2]
  // До 156 тысяч строк при длинном периоде. Для рисунка пропускаем
  // близкие точки сразу в обеих проекциях. Для метки остаётся полный путь.
  let previous = path[0]
  const points = path.filter((row, i) => {
    if (
      i > 0 &&
      i < path.length - 1 &&
      i !== prey &&
      i !== predators &&
      row[0] - previous[0] < end / 1200 &&
      Math.abs(row[1] - previous[1]) < maxN / 1200 &&
      Math.abs(row[2] - previous[2]) < maxC / 1200
    )
      return false
    previous = row
    return true
  })
  return { points, end, maxN, maxC, preyPeak: path[prey][0], predatorPeak: path[predators][0] }
}
