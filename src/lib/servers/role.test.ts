import { expect, test } from 'bun:test'
import { roleOf } from './role'

test('los nextjs por el nombre son aplicación', () => {
  expect(roleOf(null, 'bloom_bloommarbella-nextjs')).toBe('app')
  expect(roleOf('easypanel/bloom/bloommarbella-nextjs:latest', 'bloom_bloommarbella-nextjs')).toBe('app')
  expect(roleOf(null, 'ciclyo-app-u1lzyd-nextjs-1')).toBe('app')
})

test('los de base datos, caché y proxy por nombre e imagen', () => {
  expect(roleOf(null, 'ciclyo-app-u1lzyd-postgres-1')).toBe('database')
  expect(roleOf(null, 'proyecto-redis-1')).toBe('cache')
  expect(roleOf('postgres:17', 'lo_que_sea')).toBe('database')
  expect(roleOf('traefik:3.6.7', 'proxy')).toBe('proxy')
})

test('una app de Easypanel por nombre genérico sigue siendo aplicación', () => {
  expect(roleOf('easypanel/bloom/mi-app:latest', 'bloom_mi-app')).toBe('app')
  expect(roleOf('easypanel/easypanel:latest', 'easypanel')).toBe('panel')
})

test('lo que no se reconoce sale otro', () => {
  expect(roleOf(null, 'cosa-rara')).toBe('other')
})
