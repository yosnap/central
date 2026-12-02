/** Periodos y formatos de las gráficas de rendimiento, sin dependencia de la BD (los usa la interfaz). */
export const RANGOS = ['24h', '7d', '14d', '30d'] as const
export type Rango = (typeof RANGOS)[number]

export type Punto = { at: string; cpu: number | null; mem: number | null; cpuMax?: number | null }
export type Proceso = { name: string; cpu: number; mem: number; n: number }

/** Consumo de un servicio (Docker/Swarm) en la última lectura de root. */
export type ConsumoServicio = { name: string; cpu: number; mem: number }
