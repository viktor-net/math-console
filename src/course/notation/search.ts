import { basics } from './basics.ts'
import { analysis } from './analysis.ts'
import { probability } from './probability.ts'
import { numerics } from './numerics.ts'
import { optimization } from './optimization.ts'
import { models } from './models.ts'
import { experiment } from './experiment.ts'
import { kinds, type Entry, type Group, type Source } from './types.ts'
import { reviewNotation } from './reviews.ts'
import type { ReviewKey } from '../reviews.ts'

export const groups: Group[] = [
  ...basics,
  ...analysis,
  ...probability,
  ...numerics,
  ...optimization,
  ...models,
  ...experiment,
]

// Учитываем регистр математических символов. Φ и φ, Δ и δ, Π и π не взаимозаменяемы.
const symbols: Record<string, string> = {
  alpha: 'α',
  beta: 'β',
  gamma: 'γ',
  delta: 'δ',
  epsilon: 'ε',
  varepsilon: 'ε',
  zeta: 'ζ',
  eta: 'η',
  theta: 'θ',
  vartheta: 'θ',
  iota: 'ι',
  kappa: 'κ',
  lambda: 'λ',
  mu: 'μ',
  nu: 'ν',
  xi: 'ξ',
  pi: 'π',
  rho: 'ρ',
  sigma: 'σ',
  tau: 'τ',
  phi: 'φ',
  varphi: 'φ',
  chi: 'χ',
  psi: 'ψ',
  omega: 'ω',
  Delta: 'Δ',
  Phi: 'Φ',
  Pi: 'Π',
  Psi: 'Ψ',
  Omega: 'Ω',
  Sigma: 'Σ',
  Gamma: 'Γ',
  forall: '∀',
  exists: '∃',
  Rightarrow: '⇒',
  Leftrightarrow: '⇔',
  Longleftrightarrow: '⇔',
  iff: '⇔',
  neg: '¬',
  wedge: '∧',
  vee: '∨',
  to: '→',
  downarrow: '↓',
  uparrow: '↑',
  longrightarrow: '→',
  Longrightarrow: '⇒',
  leftrightarrow: '↔',
  checkmark: '✓',
  supset: '⊃',
  div: '÷',
  dots: '...',
  gets: '←',
  Theta: 'Θ',
  in: '∈',
  notin: '∉',
  subset: '⊂',
  subseteq: '⊆',
  nsubseteq: '⊈',
  supseteq: '⊇',
  subsetneq: '⊊',
  supsetneq: '⊋',
  varnothing: '∅',
  emptyset: '∅',
  cup: '∪',
  cap: '∩',
  bigcup: '⋃',
  bigcap: '⋂',
  setminus: '∖',
  triangle: '△',
  oplus: '⊕',
  times: '×',
  mid: '|',
  ell: 'l',
  sum: '∑',
  prod: '∏',
  int: '∫',
  infty: '∞',
  sqrt: '√',
  partial: '∂',
  nabla: '∇',
  le: '≤',
  leq: '≤',
  ge: '≥',
  geq: '≥',
  ne: '≠',
  neq: '≠',
  approx: '≈',
  cong: '≅',
  equiv: '≡',
  pm: '±',
  mp: '∓',
  perp: '⊥',
  cdot: '·',
  langle: '⟨',
  rangle: '⟩',
  prime: "'",
  succ: '≻',
  succeq: '≽',
  sim: '∼',
  ll: '≪',
  gg: '≫',
  lesssim: '≲',
  gtrsim: '≳',
  lfloor: '⌊',
  rfloor: '⌋',
  lceil: '⌈',
  rceil: '⌉',
  ldots: '...',
  cdots: '⋯',
  vdots: '⋮',
  ddots: '⋱',
  blacksquare: '∎',
  therefore: '∴',
}

const words = (s: string) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replaceAll('ё', 'е')
    .replace(/[‐‑–—−-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const accents: Record<string, string> = {
  bar: '\u0304',
  overline: '\u0304',
  dot: '\u0307',
  hat: '\u0302',
  tilde: '\u0303',
  vec: '\u20d7',
}

const blackboard: Record<string, string> = { N: 'ℕ', Z: 'ℤ', Q: 'ℚ', R: 'ℝ', C: 'ℂ', E: '𝔼' }

function formula(s: string) {
  return (
    s
      // Сохраняем положение индекса до NFKC, иначе C² и C₂ становятся одной записью.
      .replaceAll('ᵧ', '_y')
      .replace(/[₀-₉₊-₎ₐ-ₜᵢⱼᵣᵤᵥ]+/gu, '_$&')
      .replace(/[⁰¹²³⁴-⁾ᵀⁱⁿᵏᵖᵇ]+/gu, '^$&')
      // NFKC также превращает ℝ в R, хотя в курсе это разные обозначения.
      .replace(/[ℕℤℚℝℂ𝔼]/gu, '\\mathbb{$&}')
      .normalize('NFKC')
      .replace(/\\mathbb\s*\{?([A-Z])\}?/g, (_, letter) => blackboard[letter] ?? letter)
      .replace(/[−–]/g, '-')
      .replaceAll('′', "'")
      .replaceAll('∗', '*')
      .replaceAll('∆', 'Δ')
      .replace(/[∙⋅]/g, '·')
      .replaceAll('⟶', '→')
      .replaceAll('⟹', '⇒')
      .replaceAll('⟺', '⇔')
      .replaceAll('⟷', '↔')
      .replaceAll('▪', '∎')
      .replaceAll('■', '∎')
      .replaceAll('⪰', '≽')
      .replaceAll('∥', '‖')
      .replace(/\\\||\|\|/g, '‖')
      .replaceAll('\\,', '')
      .replaceAll('\\ ', '')
      .replace(/\\(?:operatorname|mathrm|mathcal|mathbb|texttt|text|rm|left|right)\b/g, '')
      .replace(/\\(?:d|t)?frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1/$2')
      .replace(
        /\\(bar|overline|dot|hat|tilde|vec)\s*\{?([a-zA-Z])\}?/g,
        (_, accent, x) => x + accents[accent],
      )
      .replace(/\\([a-zA-Z]+)/g, (_, name) => (Object.hasOwn(symbols, name) ? symbols[name] : name))
      .replace(/\\|[{}$\s]/g, '')
      .replaceAll('\u0305', '\u0304')
      .normalize('NFC')
  )
}

// Ввод без LaTeX, например chi2, Phi_mu или alpha12.
function queryFormula(input: string) {
  if (/^[A-Z]\s*\\\s*[A-Z]$/.test(input)) return formula(input.replace('\\', '∖'))
  if (input.includes('\\')) return formula(input)
  return formula(
    input.replace(
      /(^|[_^\s])([a-zA-Z]+)(?=$|[^a-zA-Z])/g,
      (_, before, name) => before + (Object.hasOwn(symbols, name) ? symbols[name] : name),
    ),
  )
}

const plain = (s: string) => s.replace(/[_^]/g, '')

// Пробелы в параметрах типа и списках аргументов можно опускать.
const compactCode = (s: string) => s.toLowerCase().replace(/\s+/g, '')

function indexEntry(title: string, [symbol, read, meaning, extra]: Entry) {
  const display = formula(symbol)
  const examples = extra?.cs ? [extra, ...(extra.variants ?? [])] : []
  const code = examples.flatMap((e) => [
    e.cs,
    e.sql,
    e.operation ? e.input + ', ' + e.operation : e.input,
    e.output,
  ])
  const hasSql = !!extra?.sql || extra?.variants?.some((e) => e.sql)
  const text = words(
    [
      title,
      read,
      meaning,
      extra?.also,
      display,
      extra?.cs ? 'C# .NET' : extra?.sql,
      hasSql ? 'SQL PostgreSQL' : '',
      ...code,
      ...examples.flatMap((e) => [kinds[e.kind], e.note]),
    ].join(' '),
  )
  return {
    text,
    snippets: examples.flatMap(({ cs, sql }) => (sql ? [cs, sql] : [cs])),
    code: compactCode(code.join('\0')),
    tokens: text.split(/[^\p{L}\d]+/u),
    display,
    simple: plain(display),
    aliases: (extra?.also ?? '').split(/\s+/).filter(Boolean).map(formula),
  }
}

const index = groups.map((group) => ({
  group,
  entries: group.rows.map((row) => indexEntry(group.title, row)),
}))

const mathSigns = /[\\∂∇∫∑∏α-ωΑ-Ω=<>|()ℕℤℚℝℂ𝔼∖/]/u

function matches(input: string) {
  const key = queryFormula(input)
  const text = words(input)
  const indexed = /[_^]/.test(key)
  const mathOnly =
    (indexed && !/^[a-z]{3,}_[a-z]{2,}$/i.test(input)) ||
    mathSigns.test(input) ||
    /^[a-zA-Z]{1,2}$/.test(input) ||
    text.length <= 1 ||
    Object.hasOwn(symbols, input)
  const russian = /^[а-я]+$/u.test(text)
  // Сохраняем различие Φ/φ и P(A)/p(a). Расширяем поиск только для кода.
  const code =
    /[a-z]\.\w|\b[a-z]\w{2,}\s*[<(]|\b(select|where|from|table)\b|\[\]|=>|==|!=|&&|\|\||\w\s*[<>]=?\s*\w/i.test(
      input,
    )
      ? compactCode(input).replace(/\(\)$/, '(')
      : ''
  const primitive = /^(int|uint|bool|double|long|float|void|decimal|string)$/.test(text)
  // Any() не должно совпадать с окончанием SelectMany().
  const method = /^([a-z]\w{2,})\(\)$/i.exec(text)?.[1]
  return (item: ReturnType<typeof indexEntry>) => {
    // Скопированный пример может выглядеть как формула, например a = b или (x / r, y / r).
    if (item.snippets.includes(input)) return true
    if (key && ((indexed ? item.display : item.simple).includes(key) || item.aliases.includes(key)))
      return true
    if (method) return item.tokens.includes(method) && item.code.includes(method + '(')
    if (code && item.code.includes(code)) return true
    if (mathOnly) return false
    // «Предел» не должен выдавать каждую строку со словом «определение».
    if (primitive) return item.tokens.includes(text)
    if (russian) return item.tokens.some((t) => (text.length <= 2 ? t === text : t.startsWith(text)))
    return item.text.includes(text)
  }
}

export function sourceKey(source: Source) {
  return 'source-' + source
}

export function findNotation(query: string, topic = '', scope?: Source | ReviewKey): Group[] {
  if (!query.trim() && !topic && scope === undefined) return groups
  const review =
    typeof scope === 'string' && scope !== 'exam' && scope !== 'base' ? reviewNotation[scope] : undefined
  const source = /^(?:глава|лекция|работа|практика)\s*№?\s*(1[0-2]|[1-9])(?=\s|$)/i.exec(query.trim())
  const input = query
    .trim()
    .slice(source?.[0].length ?? 0)
    .trim()
  // Пробелы внутри формулы не делят её на независимые поисковые слова.
  const expression = (mathSigns.test(input) || /[_^]/.test(input)) && !/[а-яё]{2}/iu.test(input)
  const filters = input ? (expression ? [input] : input.split(/\s+/)).map(matches) : []
  const complete = input && filters.length > 1 ? matches(input) : null
  return index.flatMap(({ group, entries }) => {
    const selected = review?.[group.title]
    if (review && !selected) return []
    const rows = group.rows.filter(([symbol, , , extra], i) => {
      const sources = extra?.sources ?? group.sources
      if (selected && selected !== true && !selected.includes(symbol)) return false
      // Общие знаки доступны при поиске по всему курсу, в главе показываем её собственные обозначения.
      if (
        !review &&
        scope !== undefined &&
        (!sources.some((s) => s === scope) || (scope !== 'base' && sources.includes('base')))
      )
        return false
      if (source && !sources.includes(Number(source[1]))) return false
      if (topic && topic !== group.title && !sources.some((s) => sourceKey(s) === topic)) return false
      return complete?.(entries[i]) || filters.every((match) => match(entries[i]))
    })
    if (!rows.length) return []
    const sources = [...new Set(rows.flatMap(([, , , extra]) => extra?.sources ?? group.sources))]
    return [{ ...group, rows, sources }]
  })
}
