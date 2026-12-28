export const dialogTitles = {
  connections: 'Связи глав',
  legend: 'Легенда',
  excerpt: 'Материалы',
  original: 'Оригинал',
}

// Вкладка и окно с её пояснением носят одно название.
export const modes = {
  theory: 'Теория',
  sources: 'Материалы',
  solution: 'Решение',
  lab: 'Расчёт',
  code: 'Код',
  notation: 'Нотация',
}

export const notationTabs = [
  { key: 'base', label: 'Общие' },
  { key: 'all', label: 'Весь словарь' },
]

export function sourceTabs(file: string) {
  return [
    { label: 'Модуль', filename: file + '.ts' },
    { label: 'Общие', filename: 'common.ts' },
    { label: 'Пример', filename: 'example.json' },
  ]
}
