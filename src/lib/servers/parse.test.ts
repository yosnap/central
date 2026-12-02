import { describe, expect, test } from 'bun:test'
import { cards, type Ctx } from './status'
import { interpret } from './parse'

const ctx: Ctx = { webs: [], exposed: [], knownIps: [], sshPort: 22, allowMail: false }

/** Salida del script como la ve el parseador: secciones «### nombre» con sus líneas. */
const lectura = (lineasServicios: string[]) =>
  [
    '### version', '3',
    '### version_root', '6',
    '### servicios', ...lineasServicios,
    '### fin_root', 'omitidos 0',
  ].join('\n')

describe('servicios de Swarm: tareas puntuales y servicios caídos', () => {
  test('una migración que terminó bien (0/1 completed) no es caída: está completada', () => {
    const r = interpret(lectura([
      'bloom_mcp-migrate\t0/1 (completed)\t',
      'web_api\t2/2\t',
    ]))
    const m = r.services?.find((s) => s.name === 'bloom_mcp-migrate')
    expect(m).toBeDefined()
    expect(m!.ok).toBe(true)
    expect(m!.done).toBe(true)
    expect(m!.scaled).toBe(false)
    expect(m!.reason).toBeNull()
    const t = cards(r, ctx)
    expect(t.services?.down).toEqual([])
    expect(t.services?.level).toBe('green')
  })

  test('un replicated-job completado (1/1 completed) también está completado', () => {
    const r = interpret(lectura(['job_web\t1/1 (completed)\t']))
    expect(r.services?.[0].done).toBe(true)
    expect(r.services?.[0].ok).toBe(true)
  })

  test('un 0/1 cuya última tarea acabó en Complete (scripts sin marcarlo) también está completado', () => {
    const r = interpret(lectura(['bloom_mcp-migrate\t0/1\tComplete 38 hours ago\t']))
    const m = r.services?.[0]
    expect(m?.done).toBe(true)
    expect(m?.ok).toBe(true)
    expect(cards(r, ctx).services?.down).toEqual([])
  })

  test('un 0/1 sin completar sigue caído, con el motivo de la última tarea', () => {
    const r = interpret(lectura(['roto\t0/1\tFailed 5 minutes ago\timage not found']))
    const s = r.services?.[0]
    expect(s?.ok).toBe(false)
    expect(s?.done).toBe(false)
    expect(s?.reason).toBe('image not found')
    const t = cards(r, ctx)
    expect(t.services?.down).toEqual(['roto'])
    expect(t.services?.level).toBe('red')
  })

  test('un 0/0 sigue escalado a cero, sin contar como caído', () => {
    const r = interpret(lectura(['apagado\t0/0\t']))
    expect(r.services?.[0].scaled).toBe(true)
    const t = cards(r, ctx)
    expect(t.services?.down).toEqual([])
    expect(t.services?.scaled).toEqual(['apagado'])
  })

  test('los procesos que más consumen se leen de la sección «procesos» (el nombre va al final)', () => {
    const texto = [
      '### version', '4',
      '### version_root', '6',
      '### procesos',
      '12.3 4.5 node',
      '2.1 1.0 traefik',
      '40.0 8.0 bloom_mcp-migrate',
      '### fin_root', 'omitidos 0',
    ].join('\n')
    const r = interpret(texto)
    expect(r.processes).toEqual([
      { name: 'node', cpu: 12.3, mem: 4.5 },
      { name: 'traefik', cpu: 2.1, mem: 1 },
      { name: 'bloom_mcp-migrate', cpu: 40, mem: 8 },
    ])
  })
})
