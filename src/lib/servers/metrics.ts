/**
 * Historial de rendimiento de un servidor para las gráficas de la ficha:
 * muestras (cada lectura, ~5 min; se conservan 7 días) para 24 h y 7 días, y los
 * agregados por hora (se conservan 90 días) para 14 y 30. Los procesos que más
 * consumen salen de las muestras, así que solo hay para 24 h y 7 días.
 */
import { prisma } from '../prisma'
import type { Proceso, Punto, Rango } from './metrics-types'

export { RANGOS } from './metrics-types'
export type { Proceso, Punto, Rango } from './metrics-types'

const MS: Record<Rango, number> = { '24h': 86_400_000, '7d': 7 * 86_400_000, '14d': 14 * 86_400_000, '30d': 30 * 86_400_000 }
/** A partir de qué rango se baja la resolución de las muestras (minutos por punto). */
const BUCKET_MIN: Record<Rango, number> = { '24h': 1, '7d': 10, '14d': 1440, '30d': 1440 }

/** Media de un conjunto, a un decimal. */
const media = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null)

type TopRow = { at: Date; cpu: number | null; mem: number | null; top: unknown }

function fromSamples(rows: TopRow[], bucketMin: number): { puntos: Punto[]; procesos: Proceso[] } {
  // procesos que más consumieron en el periodo: media por nombre entre las muestras en que apareció
  const proc = new Map<string, { cpu: number; mem: number; n: number }>()
  for (const r of rows) {
    const top = Array.isArray(r.top) ? (r.top as { name?: unknown; cpu?: unknown; mem?: unknown }[]) : []
    for (const p of top) {
      if (typeof p?.name !== 'string' || !p.name) continue
      const x = proc.get(p.name) ?? { cpu: 0, mem: 0, n: 0 }
      x.cpu += Number(p.cpu) || 0
      x.mem += Number(p.mem) || 0
      x.n += 1
      proc.set(p.name, x)
    }
  }
  const procesos = [...proc.entries()]
    .map(([name, x]) => ({ name, cpu: media([x.cpu / x.n]) ?? 0, mem: media([x.mem / x.n]) ?? 0, n: x.n }))
    .sort((a, b) => b.cpu - a.cpu)
    .slice(0, 8)

  const bucket = bucketMin * 60_000
  const pts = new Map<number, { cpu: number[]; mem: number[]; cpuMax: number[] }>()
  for (const r of rows) {
    if (r.cpu == null && r.mem == null) continue
    const b = Math.floor(r.at.getTime() / bucket)
    const x = pts.get(b) ?? { cpu: [], mem: [], cpuMax: [] }
    if (r.cpu != null) x.cpu.push(r.cpu)
    if (r.mem != null) x.mem.push(r.mem)
    if (r.cpu != null) x.cpuMax.push(r.cpu)
    pts.set(b, x)
  }
  const puntos = [...pts.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([b, x]) => ({ at: new Date(b * bucket).toISOString(), cpu: media(x.cpu), mem: media(x.mem), cpuMax: x.cpuMax.length ? Math.round(Math.max(...x.cpuMax) * 10) / 10 : null }))
  return { puntos, procesos }
}

/** Muestras del rango (bajando la resolución si hace falta) y los procesos que más consumieron en él. */
async function delRangoDeMuestras(serverId: string, rango: Rango): Promise<{ puntos: Punto[]; procesos: Proceso[] | null }> {
  const rows = await prisma.serverSample.findMany({
    where: { serverId, at: { gte: new Date(Date.now() - MS[rango]) } },
    orderBy: { at: 'asc' },
    select: { at: true, cpu: true, mem: true, top: true },
  })
  return fromSamples(rows, BUCKET_MIN[rango])
}

/** Agregados por hora del rango; sin procesos (no se agregan por hora). */
async function delRangoPorHoras(serverId: string, rango: Rango): Promise<{ puntos: Punto[]; procesos: Proceso[] | null }> {
  const rows = await prisma.serverHour.findMany({
    where: { serverId, hour: { gte: new Date(Date.now() - MS[rango]) } },
    orderBy: { hour: 'asc' },
    select: { hour: true, cpuAvg: true, cpuMax: true, memMax: true },
  })
  return {
    procesos: null,
    puntos: rows.map((r) => ({ at: r.hour.toISOString(), cpu: r.cpuAvg, mem: r.memMax, cpuMax: r.cpuMax })),
  }
}

export async function metricas(serverId: string, rango: Rango): Promise<{ puntos: Punto[]; procesos: Proceso[] | null }> {
  return rango === '14d' || rango === '30d' ? delRangoPorHoras(serverId, rango) : delRangoDeMuestras(serverId, rango)
}
