'use client'
import Link from 'next/link'
import { Area, CartesianGrid, ComposedChart, Legend, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Card, Table } from '@/components/ui'
import { cn } from '@/components/ui/cn'
import { CPU_ALTO } from '@/lib/servers/containers-filter'
import { RANGOS, type ConsumoServicio, type Rango, type Punto } from '@/lib/servers/metrics-types'

const RANGO_LABEL: Record<Rango, string> = { '24h': '24 h', '7d': '7 días', '14d': '14 días', '30d': '30 días' }

const fmtEje = (iso: string, rango: Rango) => {
  const d = new Date(iso)
  if (rango === '24h') return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
  return d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' }) + (rango === '7d' ? ` ${d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}` : '')
}
const fmtDetalle = (iso: string) => new Date(iso).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })

/** Gráficas de rendimiento del servidor: CPU y memoria por periodo, y los servicios que más consumen ahora mismo. */
export function MetricsCard({ rango, puntos, servicios }: { rango: Rango; puntos: Punto[]; servicios: ConsumoServicio[] | null }) {
  return (
    <Card
      title="Rendimiento"
      note={rango === '14d' || rango === '30d' ? 'Por horas: la media de CPU, su pico y el pico de memoria.' : 'Muestras de cada lectura (cada ~5 min). El historial empieza con esta versión: cada lectura añade un punto.'}
      action={
        <div className="flex gap-1" aria-label="Periodo">
          {RANGOS.map((r) => (
            <Link key={r} href={`?rango=${r}`} scroll={false} className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${r === rango ? 'bg-accent text-on-accent' : 'text-muted hover:bg-ground hover:text-ink'}`}>
              {RANGO_LABEL[r]}
            </Link>
          ))}
        </div>
      }
    >
      {puntos.length < 2 ? (
        <p className="py-10 text-center text-muted">Aún sin datos suficientes en este periodo. El historial empieza a llenarse a partir de esta versión, con cada lectura del servidor.</p>
      ) : (
        <>
          <div className="h-72 w-full">
            <ResponsiveContainer>
              <ComposedChart data={puntos} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="var(--color-line)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="at" tickFormatter={(v) => fmtEje(v, rango)} tick={{ fontSize: 12, fill: 'var(--color-muted)' }} tickLine={false} axisLine={{ stroke: 'var(--color-line)' }} minTickGap={40} />
                <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 12, fill: 'var(--color-muted)' }} tickLine={false} axisLine={false} width={44} />
                <Tooltip
                  labelFormatter={(l) => fmtDetalle(String(l))}
                  formatter={(value, label) => [`${typeof value === 'number' ? value : '—'} %`, label]}
                  contentStyle={{ background: 'var(--color-panel)', border: '1px solid var(--color-line)', borderRadius: 12, fontSize: 13 }}
                />
                <Legend wrapperStyle={{ fontSize: 13 }} />
                <Area type="monotone" dataKey="cpu" name={rango === '14d' || rango === '30d' ? 'CPU (media)' : 'CPU'} stroke="var(--color-accent)" fill="var(--color-accent-soft)" strokeWidth={2} dot={false} />
                {rango === '14d' || rango === '30d' ? (
                  <>
                    <Line type="monotone" dataKey="cpuMax" name="CPU (pico)" stroke="var(--color-accent)" strokeDasharray="4 4" strokeWidth={1.5} dot={false} />
                    <Line type="monotone" dataKey="mem" name="Memoria (pico)" stroke="var(--color-ok)" strokeWidth={1.5} dot={false} />
                  </>
                ) : (
                  <Area type="monotone" dataKey="mem" name="Memoria" stroke="var(--color-ok)" fill="var(--color-ok-soft)" fillOpacity={0.5} strokeWidth={2} dot={false} />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4">
            {servicios && servicios.length > 0 ? (
              <>
                <h3 className="mb-2 text-sm font-medium">Los servicios que más consumen ahora mismo</h3>
                <Table head={['Servicio', 'CPU', 'Memoria']}>
                  {servicios.map((s) => (
                    <tr key={s.name}>
                      <td className="max-w-64 truncate font-mono text-sm" title={s.name}>{s.name}</td>
                      <td className={cn('num', s.cpu >= CPU_ALTO && 'font-medium text-bad')}>{s.cpu.toFixed(1)}%</td>
                      <td className="num">{s.mem.toFixed(1)}%</td>
                    </tr>
                  ))}
                </Table>
                <p className="mt-2 text-xs text-muted">La última lectura de root («Actualizar» arriba); se actualiza con cada lectura.</p>
              </>
            ) : (
              <p className="text-sm text-muted">Sin datos de consumo todavía: el script v7 («Actualizar» arriba) lo llena en la próxima lectura de root.</p>
            )}
          </div>
        </>
      )}
    </Card>
  )
}
