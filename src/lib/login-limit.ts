/**
 * Límite de intentos del login: tras MAX_FAILURES contraseñas incorrectas desde una misma dirección, esa dirección
 * queda bloqueada hasta que pasa la ventana (WINDOW_MS desde su primer fallo). Mientras dura el bloqueo no se
 * comprueba la contraseña, así que tampoco entra la correcta. Entrar bien borra la cuenta.
 *
 * La cuenta vive en la memoria del proceso «web» (uno solo en producción): se pierde al reiniciar o desplegar.
 * Nunca guarda ni registra la contraseña probada.
 */
export const MAX_FAILURES = 5
export const WINDOW_MS = 15 * 60_000
/** Tope de direcciones recordadas, para que la memoria no crezca sin fin. */
export const MAX_KEYS = 5000

type Attempts = Map<string, { start: number; count: number }>

export function createLoginLimit(now: () => number = Date.now, attempts: Attempts = new Map()) {
  function live(key: string) {
    const e = attempts.get(key)
    if (e && now() - e.start >= WINDOW_MS) {
      attempts.delete(key)
      return undefined
    }
    return e
  }

  /** Hace sitio: quita las ventanas vencidas y, si aun así no cabe, la más antigua. */
  function makeRoom() {
    if (attempts.size < MAX_KEYS) return
    const t = now()
    for (const [k, e] of attempts) if (t - e.start >= WINDOW_MS) attempts.delete(k)
    if (attempts.size >= MAX_KEYS) attempts.delete(attempts.keys().next().value!)
  }

  return {
    /** Segundos que le quedan de bloqueo a la dirección, o null si puede intentarlo. */
    blockedFor(key: string): number | null {
      const e = live(key)
      return e && e.count >= MAX_FAILURES ? Math.max(1, Math.ceil((e.start + WINDOW_MS - now()) / 1000)) : null
    },
    /** Apunta una contraseña incorrecta. */
    fail(key: string) {
      const e = live(key)
      if (e) e.count += 1
      else {
        makeRoom()
        attempts.set(key, { start: now(), count: 1 })
      }
    },
    /** Ha entrado bien: se olvidan sus fallos. */
    clear(key: string) {
      attempts.delete(key)
    },
  }
}

/**
 * Dirección desde la que llega la petición. De `x-forwarded-for` vale el último valor, que es el que añade el proxy
 * que tenemos delante: los anteriores los manda quien llama y se pueden inventar para esquivar el límite.
 * Sin proxy (en local) todas las peticiones cuentan juntas.
 */
export function clientKey(h: Headers): string {
  return h.get('x-forwarded-for')?.split(',').pop()?.trim() || h.get('x-real-ip')?.trim() || 'directo'
}

/** Una sola cuenta por proceso, en `globalThis`, para que sobreviva a las recargas de módulos en desarrollo. */
function shared(): Attempts {
  const g = globalThis as unknown as { __centralLoginAttempts?: Attempts }
  g.__centralLoginAttempts ??= new Map()
  return g.__centralLoginAttempts
}

export const loginLimit = createLoginLimit(Date.now, shared())
