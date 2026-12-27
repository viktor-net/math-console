import type { Group } from './types.ts'

export function exampleColumns({ rows }: Group) {
  return {
    code: rows.some(([, , , e]) => e?.cs || e?.sql),
    types: rows.some(([, , , e]) => e?.cs && e.output !== '—'),
  }
}
