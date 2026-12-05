import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { SESSION_COOKIE, checkPassword, isHttps, signSession } from '@/lib/auth'
import { clientKey, loginLimit } from '@/lib/login-limit'
import { Field, Input, Notice, SubmitButton } from '@/components/ui'

async function login(form: FormData) {
  'use server'
  const pw = String(form.get('password') ?? '')
  const [c, h] = await Promise.all([cookies(), headers()])
  const who = clientKey(h)
  // con la dirección bloqueada no se comprueba la contraseña: tampoco entra la correcta
  const wait = loginLimit.blockedFor(who)
  if (wait !== null) redirect(`/login?espera=${Math.ceil(wait / 60)}`)
  if (!checkPassword(pw)) {
    loginLimit.fail(who)
    const blocked = loginLimit.blockedFor(who)
    redirect(blocked !== null ? `/login?espera=${Math.ceil(blocked / 60)}` : '/login?error=1')
  }
  loginLimit.clear(who)
  c.set(SESSION_COOKIE, signSession(), { httpOnly: true, sameSite: 'lax', secure: isHttps(h), path: '/', maxAge: 30 * 86400 })
  redirect('/')
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; espera?: string }> }) {
  const { error, espera } = await searchParams
  const minutes = Number.parseInt(espera ?? '', 10)
  return (
    <div className="grid min-h-[80vh] place-items-center">
      <form action={login} className="flex w-full max-w-md flex-col gap-6 rounded-3xl border border-line bg-panel p-10 shadow-sm">
        <div className="flex items-center gap-4">
          <span className="grid size-14 place-items-center rounded-2xl bg-accent text-2xl font-bold text-on-accent">C</span>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Central</h1>
            <p className="text-base text-muted">Entra con tu contraseña</p>
          </div>
        </div>
        <Field label="Contraseña" htmlFor="password">
          <Input id="password" name="password" type="password" autoFocus required autoComplete="current-password" />
        </Field>
        {minutes > 0
          ? <Notice tone="bad" title="Demasiados intentos">Vuelve a probar dentro de {minutes === 1 ? '1 minuto' : `${minutes} minutos`}.</Notice>
          : error && <Notice tone="bad" title="Contraseña incorrecta" />}
        <SubmitButton size="lg" pendingText="Entrando…">Entrar</SubmitButton>
      </form>
    </div>
  )
}
