export const dialogTitles = {
  source: 'Исходный код',
  guide: 'Справка',
}

export function sourceTabs(file: string) {
  return [
    { label: 'Модуль', filename: file + '.ts' },
    { label: 'Общие', filename: 'common.ts' },
    { label: 'Пример', filename: 'example.json' },
  ]
}
