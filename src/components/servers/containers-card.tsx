import Link from 'next/link'
import { Card, Pill, type Option } from '@/components/ui'
import { ContainersTable, type ContainerRow } from './containers-table'
import { contadores, filtrar, type Chip, type Consume, type Filtrado } from '@/lib/servers/containers-filter'

const GRUPO: Record<string, keyof Filtrado> = { Estado: 'estado', Tipo: 'tipo', Proyecto: 'proyecto', Consumo: 'consumo' }

function chipHref(basePath: string, filtros: Filtrado, grupo: keyof Filtrado, key: string) {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(filtros)) if (v && k !== grupo) p.set(k, v)
  if (key) p.set(grupo, key)
  const s = p.toString()
  return s ? `${basePath}?${s}` : basePath
}

function Grupo({ label, chips, filtros, basePath }: { label: string; chips: Chip[]; filtros: Filtrado; basePath: string }) {
  const grupo = GRUPO[label]
  return (
    <div className="flex flex-wrap items-center gap-1">
      <span className="mr-1 text-sm text-muted">{label}:</span>
      {chips.map((c) => (
        <Link
          key={c.key}
          href={chipHref(basePath, filtros, grupo, c.key)}
          className={`rounded-lg px-2.5 py-1 text-sm transition-colors ${filtros[grupo] === c.key ? 'bg-accent text-on-accent' : 'text-muted hover:bg-ground hover:text-ink'}`}
        >
          {c.label} <span className="num opacity-70">{c.n}</span>
        </Link>
      ))}
    </div>
  )
}

/** Servicios Docker o Swarm del servidor y a qué proyecto pertenecen, con filtros por estado, tipo, proyecto, consumo o texto (siempre con su contador). */
export function ContainersCard({ containers, options, consume, filtros, basePath }: { containers: ContainerRow[]; options: Option[]; consume?: Consume; filtros: Filtrado; basePath: string }) {
  const consumeMap: Consume = consume ?? {}
  const { estado, tipo, proyecto, consumo, total } = contadores(containers, consumeMap)
  const filas = filtrar(containers, consumeMap, filtros)
  const caidos = estado.find((c) => c.key === 'down')
  const enMarcha = estado.find((c) => c.key === 'ok')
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
          <form action={basePath} method="get" className="mb-4 flex flex-col gap-2">
            {(Object.keys(filtros) as (keyof Filtrado)[]).filter((k) => filtros[k]).map((k) => (
              <input key={k} type="hidden" name={k} value={filtros[k] as string} />
            ))}
            <div className="flex flex-col gap-2 lg:flex-row lg:flex-wrap lg:items-center lg:gap-x-5">
              <Grupo label="Estado" chips={estado} filtros={filtros} basePath={basePath} />
              <Grupo label="Tipo" chips={tipo} filtros={filtros} basePath={basePath} />
              <Grupo label="Proyecto" chips={proyecto} filtros={filtros} basePath={basePath} />
              <Grupo label="Consumo" chips={consumo} filtros={filtros} basePath={basePath} />
              <input
                name="q"
                defaultValue={filtros.q ?? ''}
                placeholder="Buscar por nombre, imagen o dominio…"
                className="w-full rounded-lg border border-line bg-panel px-3 py-1.5 text-sm outline-none focus:border-accent lg:w-64"
              />
            </div>
          </form>
          <ContainersTable containers={filas} options={options} consume={Object.keys(consumeMap).length ? consumeMap : undefined} />
          {filas.length === 0 && <p className="mt-2 text-sm text-muted">Ningún servicio pasa el filtro{total ? ` (de ${total})` : ''}.</p>}
        </>
      )}
    </Card>
  )
}
