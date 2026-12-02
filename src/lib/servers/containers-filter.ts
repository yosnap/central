/**
 * Filtros de la tabla de servicios Docker (por estado, tipo, proyecto, consumo o texto), con los
 * conteadores que pintan los chips. Funciones puras: la página las usa con los contenedores y el
 * consumo de la última lectura (recoger-root v7, `Server.snapshot.consume`).
 */
import { roleOf, ROLE_LABEL } from './role'

export type Fila = {
  name: string
  image: string | null
  state: string
  role: string | null
  domains: string[]
  projectServiceId: string | null
  infra: boolean
  projectService?: { project: { id: string; name: string } } | null
}

export type Consume = Record<string, { cpu: number; mem: number }>

export type Filtrado = { q?: string | null; estado?: string | null; tipo?: string | null; proyecto?: string | null; consumo?: string | null }

/** Un servicio con esta CPU o más se considera «consumo alto». */
export const CPU_ALTO = 25

export const rolDe = (c: Pick<Fila, 'role' | 'image' | 'name'>) => c.role ?? roleOf(c.image, c.name)

export const cpuDe = (c: Pick<Fila, 'name'>, consume: Consume) => consume[c.name]?.cpu ?? null

export type Chip = { key: string; label: string; n: number }

export function contadores(rows: Fila[], consume: Consume): { estado: Chip[]; tipo: Chip[]; proyecto: Chip[]; consumo: Chip[]; total: number } {
  const total = rows.length
  const consumo: Chip[] = [{ key: '', label: 'Todos', n: total }]
  const cpuAlto = rows.filter((c) => (cpuDe(c, consume) ?? 0) >= CPU_ALTO).length
  if (cpuAlto) consumo.push({ key: 'alto', label: `CPU ≥ ${CPU_ALTO} %`, n: cpuAlto })
  const estado: Chip[] = [{ key: '', label: 'Todos', n: total }]
  for (const [key, label] of [['down', 'Caídos'], ['ok', 'En marcha'], ['done', 'Completadas'], ['scaled', 'Sin réplicas']] as const) {
    const n = rows.filter((c) => c.state === key).length
    if (n) estado.push({ key, label, n })
  }
  const porRol = new Map<string, number>()
  for (const c of rows) {
    const r = rolDe(c)
    porRol.set(r, (porRol.get(r) ?? 0) + 1)
  }
  const tipo: Chip[] = [{ key: '', label: 'Todos', n: total }]
  for (const [key, n] of [...porRol.entries()].sort((a, b) => b[1] - a[1])) tipo.push({ key, label: ROLE_LABEL[key] ?? key, n })
  const porProyecto = new Map<string, { label: string; n: number }>()
  let sin = 0, infra = 0
  for (const c of rows) {
    if (c.infra) { infra++; continue }
    if (!c.projectServiceId) { sin++; continue }
    const p = c.projectService?.project
    const x = porProyecto.get(p?.id ?? '?') ?? { label: p?.name ?? '?', n: 0 }
    x.n++
    porProyecto.set(p?.id ?? '?', x)
  }
  const proyecto: Chip[] = [{ key: '', label: 'Todos', n: total }]
  if (sin) proyecto.push({ key: 'sin', label: 'Sin proyecto', n: sin })
  if (infra) proyecto.push({ key: 'infra', label: 'Del servidor', n: infra })
  for (const [key, { label, n }] of [...porProyecto.entries()].sort((a, b) => b[1].n - a[1].n)) proyecto.push({ key, label, n })
  return { estado, tipo, proyecto, consumo, total }
}

/** Las filas que pasan el filtro, en el orden natural de la tabla. */
export function filtrar<T extends Fila>(rows: T[], consume: Consume, f: Filtrado): T[] {
  const q = (f.q ?? '').trim().toLowerCase()
  const out = rows.filter((c) => {
    if (f.estado && c.state !== f.estado) return false
    if (f.tipo && rolDe(c) !== f.tipo) return false
    if (f.consumo === 'alto' && (cpuDe(c, consume) ?? 0) < CPU_ALTO) return false
    if (f.proyecto) {
      if (f.proyecto === 'infra' && !c.infra) return false
      if (f.proyecto === 'sin' && (c.infra || c.projectServiceId)) return false
      if (f.proyecto !== 'infra' && f.proyecto !== 'sin' && c.projectService?.project.id !== f.proyecto) return false
    }
    if (q && ![c.name, c.image, ...c.domains].some((x) => x?.toLowerCase().includes(q))) return false
    return true
  })
  return out
}
