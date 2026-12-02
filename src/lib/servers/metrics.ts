/**
 * Historial de rendimiento de un servidor para las gráficas de la ficha:
 * muestras (cada lectura, ~5 min; se conservan 7 días) para 24 h y 7 días, y los
 * agregados por hora (se conservan 90 días) para 14 y 30.
 */
import { prisma } from '../prisma'
import type { Punto, Rango } from './metrics-types'

export { RANGOS } from './metrics-types'
export type { Punto, Rango } from './metrics-types'

const MS: Record<Rango, number> = { '24h': 86_400_000, '7d': 7 * 86_400_000, '14d': 14 * 86_400_000, '30d': 30 * 86_400_000 }
/** A partir de qué rango se baja la resolución de las muestras (minutos por punto). */
const BUCKET_MIN: Record<Rango, number> = { '24h': 1, '7d': 10, '14d': 1440, '30d': 1440 }

/** Media de un conjunto, a un decimal. */
const media = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null)

type MuestraRow = { at: Date; cpu: number | null; mem: number | null }

function puntosDeMuestras(rows: MuestraRow[], bucketMin: number): Punto[] {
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
  return [...pts.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([b, x]) => ({ at: new Date(b * bucket).toISOString(), cpu: media(x.cpu), mem: media(x.mem), cpuMax: x.cpuMax.length ? Math.round(Math.max(...x.cpuMax) * 10) / 10 : null }))
}

/** Muestras del rango, bajando la resolución si hace falta. */
async function delRangoDeMuestras(serverId: string, rango: Rango): Promise<Punto[]> {
  const rows = await prisma.serverSample.findMany({
    where: { serverId, at: { gte: new Date(Date.now() - MS[rango]) } },
    orderBy: { at: 'asc' },
    select: { at: true, cpu: true, mem: true },
  })
  return puntosDeMuestras(rows, BUCKET_MIN[rango])
}

/** Agregados por hora del rango. */
async function delRangoPorHoras(serverId: string, rango: Rango): Promise<Punto[]> {
  const rows = await prisma.serverHour.findMany({
    where: { serverId, hour: { gte: new Date(Date.now() - MS[rango]) } },
    orderBy: { hour: 'asc' },
    select: { hour: true, cpuAvg: true, cpuMax: true, memMax: true },
  })
  return rows.map((r) => ({ at: r.hour.toISOString(), cpu: r.cpuAvg, mem: r.memMax, cpuMax: r.cpuMax }))
}

export async function metricas(serverId: string, rango: Rango): Promise<Punto[]> {
  return rango === '14d' || rango === '30d' ? delRangoPorHoras(serverId, rango) : delRangoDeMuestras(serverId, rango)
}
