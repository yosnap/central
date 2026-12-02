'use client'
import { useMemo, useState } from 'react'
import { Search, X } from 'lucide-react'
import { Card, Pill, Select, type Option } from '@/components/ui'
import { cn } from '@/components/ui/cn'
import { Input } from '@/components/ui/field'
import { ContainersTable, type ContainerRow } from './containers-table'
import { contadores, filtrar, CPU_ALTO, type Chip, type Consume } from '@/lib/servers/containers-filter'

const svc = (n: number) => `${n} ${n === 1 ? 'servicio' : 'servicios'}`
const opciones = (grupo: string, chips: Chip[], n: number): Option[] =>
  chips.map((c) => ({ value: c.key, label: c.key ? c.label : `Todos los ${grupo}`, hint: c.key ? svc(c.n) : `${n} servicios` }))

/** Servicios Docker o Swarm del servidor: busca y filtra al instante (sin navegar) por estado, tipo, proyecto, consumo o texto, siempre con su contador. */
export function ContainersCard({ containers, options, consume }: { containers: ContainerRow[]; options: Option[]; consume?: Consume }) {
  const consumeMap: Consume = consume ?? {}
  const [q, setQ] = useState('')
  const [estado, setEstado] = useState('')
  const [tipo, setTipo] = useState('')
  const [proyecto, setProyecto] = useState('')
  const [consumoAlto, setConsumoAlto] = useState(false)
  const hayFiltro = q.trim() !== '' || estado !== '' || tipo !== '' || proyecto !== '' || consumoAlto
  const limpiar = () => { setQ(''); setEstado(''); setTipo(''); setProyecto(''); setConsumoAlto(false) }

  const counts = useMemo(() => contadores(containers, consumeMap), [containers, consumeMap])
  const filas = useMemo(
    () => filtrar(containers, consumeMap, { q, estado: estado || null, tipo: tipo || null, proyecto: proyecto || null, consumo: consumoAlto ? 'alto' : null }),
    [containers, consumeMap, q, estado, tipo, proyecto, consumoAlto],
  )
  const caidos = counts.estado.find((c) => c.key === 'down')
  const enMarcha = counts.estado.find((c) => c.key === 'ok')
  const cpuAlto = counts.consumo.find((c) => c.key === 'alto')
  const hayConsumo = Object.keys(consumeMap).length > 0

  return (
    <Card
      title="Servicios Docker"
      note="Central reconoce el proyecto por el dominio y el nombre, y el panel con su base de datos, su caché y su proxy como infraestructura del servidor. Si no lo encuentra o se equivoca, pulsa el lápiz y busca el proyecto: si aún no tiene ese servicio, se crea con su dominio."
      action={containers.length > 0 && <div className="flex flex-wrap gap-2">
        {caidos && <Pill tone="bad">{caidos.n} caídos</Pill>}
        {enMarcha && <Pill tone="ok">{enMarcha.n} en marcha</Pill>}
      </div>}
    >
      {containers.length === 0 ? (
        <p className="text-muted">Sin datos: hace falta la lectura de root para ver Docker.</p>
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-3" role="group" aria-label="Filtros de servicios">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative w-full lg:max-w-xs">
                <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
                <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filtrar por nombre, imagen o dominio…" aria-label="Buscar servicio" className="pl-12" />
              </div>
              <Select options={opciones('estados', counts.estado, counts.total)} defaultValue="" onValueChange={setEstado} aria-label="Filtrar por estado" className="w-full lg:w-52" />
              <Select options={opciones('tipos', counts.tipo, counts.total)} defaultValue="" onValueChange={setTipo} aria-label="Filtrar por tipo" className="w-full lg:w-52" />
              <Select options={opciones('proyectos', counts.proyecto, counts.total)} defaultValue="" onValueChange={setProyecto} aria-label="Filtrar por proyecto" className="w-full lg:w-52" />
              {hayConsumo && (
                <button
                  type="button"
                  aria-pressed={consumoAlto}
                  onClick={() => setConsumoAlto((v) => !v)}
                  className={cn(
                    'flex h-12 items-center gap-2 rounded-xl border border-line bg-panel px-4 text-base transition hover:border-accent/50 lg:w-44',
                    consumoAlto ? 'border-accent bg-accent-soft font-medium text-accent-strong' : 'text-ink',
                  )}
                >
                  CPU ≥ {CPU_ALTO} %
                  {cpuAlto && <span className="num ml-auto text-sm text-muted">{cpuAlto.n}</span>}
                </button>
              )}
              <div className="flex items-center gap-3 lg:ml-auto">
                <span className="num whitespace-nowrap text-sm text-muted" aria-live="polite">{filas.length} de {counts.total} servicios</span>
                {hayFiltro && (
                  <button
                    type="button"
                    onClick={limpiar}
                    className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-muted transition-colors hover:bg-ground hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <X className="size-4" aria-hidden />Limpiar
                  </button>
                )}
              </div>
            </div>
          </div>
          <ContainersTable containers={filas} options={options} consume={hayConsumo ? consumeMap : undefined} />
          {filas.length === 0 && (
            <div className="mt-3 flex items-center gap-3 text-sm text-muted">
              Ningún servicio pasa el filtro{hayFiltro && <button type="button" onClick={limpiar} className="text-accent-strong hover:underline focus-visible:outline-2 focus-visible:outline-accent">Quitar filtros</button>}
            </div>
          )}
        </>
      )}
    </Card>
  )
}
