import { describe, expect, test } from 'bun:test'
import { MAX_FAILURES, MAX_KEYS, WINDOW_MS, clientKey, createLoginLimit } from './login-limit'

function setup() {
  let t = 1_000_000
  const attempts = new Map<string, { start: number; count: number }>()
  return { limit: createLoginLimit(() => t, attempts), attempts, advance: (ms: number) => { t += ms } }
}

const failTimes = (limit: ReturnType<typeof createLoginLimit>, key: string, n: number) => { for (let i = 0; i < n; i++) limit.fail(key) }

describe('límite de intentos del login', () => {
  test('no bloquea por debajo del máximo de fallos', () => {
    const { limit } = setup()
    failTimes(limit, 'a', MAX_FAILURES - 1)
    expect(limit.blockedFor('a')).toBeNull()
  })

  test('bloquea al llegar al máximo y dice los segundos que quedan', () => {
    const { limit, advance } = setup()
    failTimes(limit, 'a', MAX_FAILURES)
    expect(limit.blockedFor('a')).toBe(WINDOW_MS / 1000)
    advance(60_000)
    expect(limit.blockedFor('a')).toBe(WINDOW_MS / 1000 - 60)
  })

  test('el bloqueo se levanta al pasar la ventana y la cuenta empieza de cero', () => {
    const { limit, advance } = setup()
    failTimes(limit, 'a', MAX_FAILURES)
    advance(WINDOW_MS)
    expect(limit.blockedFor('a')).toBeNull()
    limit.fail('a')
    expect(limit.blockedFor('a')).toBeNull()
  })

  test('los fallos viejos no se suman a los de una ventana nueva', () => {
    const { limit, advance } = setup()
    failTimes(limit, 'a', MAX_FAILURES - 1)
    advance(WINDOW_MS)
    failTimes(limit, 'a', MAX_FAILURES - 1)
    expect(limit.blockedFor('a')).toBeNull()
  })

  test('cada dirección tiene su cuenta', () => {
    const { limit } = setup()
    failTimes(limit, 'a', MAX_FAILURES)
    expect(limit.blockedFor('a')).not.toBeNull()
    expect(limit.blockedFor('b')).toBeNull()
  })

  test('entrar bien borra los fallos', () => {
    const { limit } = setup()
    failTimes(limit, 'a', MAX_FAILURES - 1)
    limit.clear('a')
    failTimes(limit, 'a', MAX_FAILURES - 1)
    expect(limit.blockedFor('a')).toBeNull()
  })

  test('no recuerda más direcciones que el tope: cae la más antigua', () => {
    const { limit, attempts } = setup()
    for (let i = 0; i < MAX_KEYS + 10; i++) limit.fail(`ip-${i}`)
    expect(attempts.size).toBe(MAX_KEYS)
    expect(attempts.has('ip-0')).toBe(false)
    expect(attempts.has(`ip-${MAX_KEYS + 9}`)).toBe(true)
  })
})

describe('dirección de quien llama', () => {
  test('usa el último valor de x-forwarded-for, el que pone el proxy', () => {
    expect(clientKey(new Headers({ 'x-forwarded-for': '1.1.1.1, 203.0.113.7' }))).toBe('203.0.113.7')
  })

  test('un valor inventado por quien llama no cambia su cuenta', () => {
    const a = clientKey(new Headers({ 'x-forwarded-for': '9.9.9.9, 203.0.113.7' }))
    const b = clientKey(new Headers({ 'x-forwarded-for': '8.8.8.8, 203.0.113.7' }))
    expect(a).toBe(b)
  })

  test('sin x-forwarded-for usa x-real-ip y, si tampoco, una cuenta común', () => {
    expect(clientKey(new Headers({ 'x-real-ip': '203.0.113.9' }))).toBe('203.0.113.9')
    expect(clientKey(new Headers())).toBe('directo')
  })
})
