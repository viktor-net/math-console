import type { Point } from './common.ts'
export const quartic = (x: number) => 3 * x ** 4 - 37 * x + 13
export const target = Math.cbrt(37 / 12)
// Вблизи минимума вычисляем f(x) − f(x*) без вычитания почти равных чисел.
export const excess = (x: number) => 3 * (x - target) ** 2 * (x ** 2 + 2 * target * x + 3 * target ** 2)
export const methods = ['Дихотомия с δ', 'Дихотомия без δ', 'Золотое сечение', 'Фибоначчи']

// Во всех четырёх методах работаем с [0, 2]. Храним границы и пробные точки до сужения.
export function minimize(method: number, eps = 1e-6) {
  if (!(eps >= 1e-6 && eps < 1)) throw Error('Допустимая точность от 10⁻⁶ до 1, не включая 1')
  let a = 0,
    b = 2,
    calls = 0,
    x = 0,
    y = 0
  function f(t: number) {
    calls++
    return quartic(t)
  }
  const steps: { bounds: Point; probes: number[] }[] = []
  function record(...probes: number[]) {
    steps.push({ bounds: [a, b], probes })
  }

  if (method === 0) {
    const d = eps / 10
    while (b - a > 2 * eps) {
      const m = (a + b) / 2,
        u = m - d,
        v = m + d
      record(u, v)
      const diff = f(u) - f(v)
      if (diff <= 0) b = v
      if (diff >= 0) a = u
    }
    x = (a + b) / 2
    y = f(x)
  } else if (method === 1) {
    x = (a + b) / 2
    y = f(x)
    while (b - a > eps) {
      const u = (a + x) / 2,
        v = (b + x) / 2,
        fu = f(u),
        fv = f(v)
      record(u, x, v)
      if (fu <= y && fu <= fv) {
        b = x
        x = u
        y = fu
      } else if (fv < y) {
        a = x
        x = v
        y = fv
      } else {
        a = u
        b = v
      }
    }
  } else {
    // Одна из проб сохраняется при каждом сужении.
    const fib = method === 3,
      F = [0, 1]
    while (fib && F.at(-1)! * eps <= b - a) F.push(F.at(-1)! + F.at(-2)!)
    let n = F.length - 1
    const q = (Math.sqrt(5) - 1) / 2
    let u = fib ? a + ((b - a) * F[n - 2]) / F[n] : b - q * (b - a)
    let v = fib ? a + ((b - a) * F[n - 1]) / F[n] : a + q * (b - a)
    let fu = f(u),
      fv = f(v)
    while (fib ? n > 3 : b - a > eps) {
      record(u, v)
      n--
      if (fu < fv) {
        b = v
        v = u
        fv = fu
        if (fib && n === 3) continue
        u = a + b - v
        fu = f(u)
      } else {
        a = u
        u = v
        fu = fv
        if (fib && n === 3) {
          v = u
          fv = fu
          continue
        }
        v = a + b - u
        fv = f(v)
      }
    }
    x = v
    y = fv
  }
  record(x)
  return { name: methods[method], steps, x, y, calls, error: Math.abs(x - target) }
}
