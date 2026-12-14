import { useContext, useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { SignIn, SignOut } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tile } from '@/components/ui/tile'
import { allowsPassword, signIn, signOut, type RegistryAuth } from './api'
import { RegistryError, errorText } from './errors'
import { useLanguage } from './i18n/Language'
import { Notify } from './shared'

export function SessionButton({ user }: { user: string }) {
  const { t } = useLanguage()
  const notify = useContext(Notify)
  const [pending, setPending] = useState(false)
  async function logout() {
    setPending(true)
    try {
      await signOut()
      window.location.replace('/')
    } catch (error) {
      notify(error as Error)
      setPending(false)
    }
  }
  if (!user) return <Link to="/login" title={t.signIn} aria-label={t.signIn} className="session-link">
    <SignIn size={19} />
  </Link>
  return <Button variant="secondary" size="icon" aria-label={t.signOut} title={user + ' · ' + t.signOut}
    disabled={pending} className="size-9" onClick={logout}><SignOut size={19} /></Button>
}

export function Login({ auth }: { auth: RegistryAuth }) {
  const { t } = useLanguage()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<Error>()
  const secure = allowsPassword(new URL(location.href))
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const form = event.currentTarget
    const fields = new FormData(form)
    setError(undefined)
    setPending(true)
    try {
      await signIn(String(fields.get('username')), String(fields.get('password')))
      if (location.pathname === '/login') window.location.replace('/')
      else window.location.reload()
    } catch (cause) {
      setError(cause instanceof RegistryError && cause.code === 'forbidden' ? new RegistryError('login') : cause as Error)
      form.reset()
      setPending(false)
    }
  }
  return <Tile size="f" className="login-panel">
    <h1>{t.signIn}</h1>
    {(auth.htpasswd || auth.ldap) && (secure ?
      <form onSubmit={submit} method="post" className="grid gap-4">
        <label>{t.account}<Input className="mt-1" name="username" autoComplete="username" required /></label>
        <label>{t.password}<Input className="mt-1" name="password" type="password" autoComplete="current-password" required /></label>
        {error && <p role="alert">{errorText(error, t)}</p>}
        <Button type="submit" disabled={pending}>{t.signIn}</Button>
      </form> : <p>{t.errors.secureLogin}</p>)}
    {Object.entries(auth.openid?.providers ?? {}).map(([id, provider]) =>
      <a key={id} className="link" href={'/zot/auth/login?' + new URLSearchParams({ provider: id, callback_ui: '/' })}>
        {t.signInVia(provider.name || id)}
      </a>)}
    {location.pathname === '/login' && <Link className="link" to="/">{t.goHome}</Link>}
  </Tile>
}
