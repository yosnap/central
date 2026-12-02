import { describe, expect, test } from 'bun:test'
import { contadores, filtrar, CPU_ALTO, type Fila } from './containers-filter'

const fila = (x: Partial<Fila> = {}): Fila => ({
  name: x.name ?? 'web', image: x.image ?? 'node:22', state: x.state ?? 'ok', role: x.role ?? null,
  domains: x.domains ?? [], projectServiceId: x.projectServiceId ?? null, infra: x.infra ?? false,
  projectService: x.projectService ?? null,
})

const rows: Fila[] = [
  fila({ name: 'api', role: 'app', projectServiceId: 'p1', projectService: { project: { id: 'p1', name: 'Web' } } }),
  fila({ name: 'db', image: 'postgres:17', state: 'ok', projectServiceId: 'p1', projectService: { project: { id: 'p1', name: 'Web' } } }),
  fila({ name: 'cache', image: 'redis:7' }),
  fila({ name: 'migracion', state: 'done' }),
  fila({ name: 'apagado', state: 'scaled' }),
  fila({ name: 'panel', state: 'ok', infra: true }),
  fila({ name: 'roto', state: 'down', projectServiceId: 'p2', projectService: { project: { id: 'p2', name: 'Otra' } } }),
]
const consume = { api: { cpu: 40, mem: 12 }, panel: { cpu: 3, mem: 2 } }

describe('filtros de servicios Docker', () => {
  test('los contadores salen por estado, tipo (por rol), proyecto y consumo', () => {
    const c = contadores(rows, consume)
    expect(c.total).toBe(7)
    expect(c.estado).toEqual([
      { key: '', label: 'Todos', n: 7 },
      { key: 'down', label: 'Caídos', n: 1 },
      { key: 'ok', label: 'En marcha', n: 4 },
      { key: 'done', label: 'Completadas', n: 1 },
      { key: 'scaled', label: 'Sin réplicas', n: 1 },
    ])
    expect(c.tipo.find((t) => t.label === 'Base de datos')?.n).toBe(1)
    expect(c.proyecto.find((t) => t.key === 'p1')?.n).toBe(2)
    expect(c.proyecto.find((t) => t.key === 'sin')?.n).toBe(3)
    expect(c.proyecto.find((t) => t.key === 'infra')?.n).toBe(1)
    expect(c.consumo).toEqual([
      { key: '', label: 'Todos', n: 7 },
      { key: 'alto', label: `CPU ≥ ${CPU_ALTO} %`, n: 1 },
    ])
  })

  test('filtra por estado, tipo, proyecto y consumo, y combina con el texto', () => {
    expect(filtrar(rows, consume, { estado: 'down' }).map((c) => c.name)).toEqual(['roto'])
    expect(filtrar(rows, consume, { tipo: 'database' }).map((c) => c.name)).toEqual(['db'])
    expect(filtrar(rows, consume, { proyecto: 'p1' }).map((c) => c.name).sort()).toEqual(['api', 'db'])
    expect(filtrar(rows, consume, { proyecto: 'sin' }).map((c) => c.name).sort()).toEqual(['apagado', 'cache', 'migracion'])

    expect(filtrar(rows, consume, { proyecto: 'infra' }).map((c) => c.name)).toEqual(['panel'])
    expect(filtrar(rows, consume, { consumo: 'alto' }).map((c) => c.name)).toEqual(['api'])
    expect(filtrar(rows, consume, { q: 'POSTGRES' }).map((c) => c.name)).toEqual(['db'])
    expect(filtrar(rows, consume, { estado: 'ok', proyecto: 'p1', consumo: 'alto' }).map((c) => c.name)).toEqual(['api'])
    expect(filtrar(rows, consume, { q: 'no existe nada' })).toEqual([])
  })
})
