import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { SignInIcon, SignOutIcon } from '@phosphor-icons/react'
import { Alert, AlertContent, AlertDescription, AlertIcon } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { PasswordField, PasswordFieldGroup, PasswordFieldInput, PasswordFieldToggle } from '@/components/ui/password-field'
import { Tile } from '@/components/ui/tile'
import { allowsPassword, signIn, signOut, type RegistryAuth } from './api'
import { RegistryError } from './errors'
import { useLanguage } from './i18n/Language'
import { ErrorAlert, useNotify } from './shared'

export function SessionButton({ user }: { user: string }) {
  const { t } = useLanguage()
  const notify = useNotify()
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
  if (!user) return <Button nativeButton={false} render={<Link to="/login" />} variant="secondary" size="icon"
    title={t.signIn} aria-label={t.signIn} className="session-link size-9 bg-glaze-n0">
    <SignInIcon size={19} />
  </Button>
  return <Button variant="secondary" size="icon" aria-label={t.signOut} title={user + ' · ' + t.signOut}
    loading={pending} className="size-9" onClick={logout}><SignOutIcon size={19} /></Button>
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
        <Field name="username">
          <FieldLabel>{t.account}</FieldLabel>
          <Input autoComplete="username" required />
        </Field>
        <Field name="password">
          <FieldLabel>{t.password}</FieldLabel>
          <PasswordField>
            <PasswordFieldGroup>
              <PasswordFieldInput autoComplete="current-password" required />
              <PasswordFieldToggle aria-label={t.showPassword} />
            </PasswordFieldGroup>
          </PasswordField>
        </Field>
        {error && <ErrorAlert error={error} />}
        <Button type="submit" loading={pending}>{t.signIn}</Button>
      </form> : <Alert status="warning"><AlertIcon />
        <AlertContent><AlertDescription>{t.errors.secureLogin}</AlertDescription></AlertContent>
      </Alert>)}
    {Object.entries(auth.openid?.providers ?? {}).map(([id, provider]) =>
      <a key={id} className="link" href={'/zot/auth/login?' + new URLSearchParams({ provider: id, callback_ui: '/' })}>
        {t.signInVia(provider.name || id)}
      </a>)}
    {location.pathname === '/login' && <Link className="link" to="/">{t.goHome}</Link>}
  </Tile>
}
