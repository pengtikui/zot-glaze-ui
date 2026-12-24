import * as React from 'react'
import { ArrowClockwiseIcon, CircleNotchIcon, EyeIcon, EyeSlashIcon } from '@phosphor-icons/react'
import { cn } from 'cn'
import { CopyButton } from '@/components/ui/copy-button'
import { useTileTheme } from '@/components/ui/tile'
import {
  createChangeEventDetails,
  useControllableState,
  type ChangeEventDetails,
} from '@/lib/controllable'
import { PRESS_CLASS } from '@/lib/motion'

export type KeyValueLayout = 'list' | 'grid'

export interface KeyValueListProps extends React.ComponentProps<'dl'> {
  /** Layout: list separates rows, grid is a compact two-column layout */
  layout?: KeyValueLayout
}

const KeyValueContext = React.createContext<KeyValueLayout>('list')

export function KeyValueList({ layout = 'list', className, ...props }: KeyValueListProps) {
  return (
    <KeyValueContext.Provider value={layout}>
      <dl
        data-slot="key-value-list"
        data-layout={layout}
        className={cn(
          'm-0 w-full text-sm',
          layout === 'grid'
            ? 'grid grid-cols-1 gap-x-6 gap-y-2.5 sm:grid-cols-2'
            : 'flex flex-col divide-y divide-glaze-n50',
          className,
        )}
        {...props}
      />
    </KeyValueContext.Provider>
  )
}

export function KeyValueItem({ className, ...props }: React.ComponentProps<'div'>) {
  const layout = React.useContext(KeyValueContext)
  return (
    <div
      data-slot="key-value-item"
      className={cn(
        'flex min-w-0 items-center justify-between gap-3',
        layout === 'list' && 'py-2.5 first:pt-0 last:pb-0',
        className,
      )}
      {...props}
    />
  )
}

export function KeyValueLabel({ className, style, ...props }: React.ComponentProps<'dt'>) {
  const theme = useTileTheme()
  const isTinted = theme.id !== 'white'

  return (
    <dt
      data-slot="key-value-label"
      className={cn(
        'shrink-0 whitespace-nowrap text-sm font-medium',
        !isTinted && 'text-glaze-n600',
        className,
      )}
      style={isTinted ? { color: theme.soft, ...style } : style}
      {...props}
    />
  )
}

export interface KeyValueValueProps extends React.ComponentProps<'dd'> {
  /** When passed, a copy button is shown on the right */
  copyValue?: string
  /** Uses a monospace font */
  mono?: boolean
}

export function KeyValueValue({
  copyValue,
  mono = false,
  className,
  children,
  ...props
}: KeyValueValueProps) {
  return (
    <dd
      data-slot="key-value-value"
      className={cn(
        'm-0 flex min-w-0 items-center justify-end gap-1.5 text-right font-medium',
        mono && 'font-glaze-mono text-sm',
        className,
      )}
      {...props}
    >
      <span className="truncate">{children}</span>
      {copyValue !== undefined && (
        <CopyButton
          value={copyValue}
          size="icon"
          variant="ghost"
          className="h-7 w-7 shrink-0 [--glaze-hit-size:32px] text-glaze-n500 hover:text-glaze-n900"
        />
      )}
    </dd>
  )
}

export type KeyValueSecretChangeEventDetails = ChangeEventDetails<'trigger-press'>

export interface KeyValueSecretProps extends Omit<React.ComponentProps<'dd'>, 'children'> {
  /** Plaintext secret, when it is already on the client */
  value?: string
  /** Loads the plaintext on the first reveal or copy; the result is kept until unmount */
  loadValue?: () => Promise<string>
  /** Text shown while hidden; derived from `value` and `visiblePrefix` when omitted */
  maskedValue?: string
  /** Length of the plaintext prefix kept visible when the mask is derived from `value` */
  visiblePrefix?: number
  /** Allows copying */
  copyable?: boolean
  /** Controlled shown state */
  revealed?: boolean
  /** Initial shown state (uncontrolled) */
  defaultRevealed?: boolean
  /** Called when the shown state changes */
  onRevealedChange?: (revealed: boolean, eventDetails: KeyValueSecretChangeEventDetails) => void
  /** Called when `loadValue` rejects */
  onLoadError?: (error: unknown) => void
  /** Shown in place of the value when loading fails; a `KeyValueSecretError` when omitted */
  children?: React.ReactNode
}

type SecretLoad = { status: 'idle' | 'loading' | 'error' } | { status: 'done'; value: string }

const SECRET_ICON_BUTTON =
  'glaze-hit-area [--glaze-hit-size:32px] inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-glaze-n500 outline-none hover:bg-glaze-n50 hover:text-glaze-n900 focus-visible:ring-2 focus-visible:ring-glaze-accent-500 disabled:cursor-default disabled:opacity-60'

/** Masked secret value with a show/hide toggle and copy button; can load the plaintext on demand. */
export function KeyValueSecret({
  value,
  loadValue,
  maskedValue,
  visiblePrefix = 8,
  copyable = true,
  revealed: revealedProp,
  defaultRevealed = false,
  onRevealedChange,
  onLoadError,
  className,
  children,
  ...props
}: KeyValueSecretProps) {
  const [revealed, setRevealed] = useControllableState(revealedProp, defaultRevealed, onRevealedChange)
  const [load, setLoad] = React.useState<SecretLoad>({ status: 'idle' })
  const pendingRef = React.useRef<Promise<string> | null>(null)
  const loadValueRef = React.useRef(loadValue)
  const onLoadErrorRef = React.useRef(onLoadError)
  React.useEffect(() => {
    loadValueRef.current = loadValue
    onLoadErrorRef.current = onLoadError
  })

  const plaintext = value ?? (load.status === 'done' ? load.value : undefined)
  const canReveal = value !== undefined || loadValue !== undefined

  const resolveValue = React.useCallback((): Promise<string> => {
    if (plaintext !== undefined) return Promise.resolve(plaintext)
    const loader = loadValueRef.current
    if (!loader) return Promise.reject(new Error('No secret value to load'))
    // Reveal and copy share one in-flight request.
    if (!pendingRef.current) {
      setLoad({ status: 'loading' })
      pendingRef.current = loader().then(
        (loaded) => {
          pendingRef.current = null
          setLoad({ status: 'done', value: loaded })
          return loaded
        },
        (error: unknown) => {
          pendingRef.current = null
          setLoad({ status: 'error' })
          onLoadErrorRef.current?.(error)
          throw error
        },
      )
    }
    return pendingRef.current
  }, [plaintext])

  const toggle = (event: React.MouseEvent) => {
    const eventDetails: KeyValueSecretChangeEventDetails = createChangeEventDetails('trigger-press', event)
    if (plaintext !== undefined) {
      setRevealed(!revealed, eventDetails)
      return
    }
    // Load first (or retry after a failure), then show.
    resolveValue().then(
      () => {
        if (!revealed) setRevealed(true, eventDetails)
      },
      () => {},
    )
  }

  // A controlled `revealed` can open before the plaintext is here; load it then.
  React.useEffect(() => {
    if (revealed && plaintext === undefined && load.status === 'idle' && loadValueRef.current) {
      resolveValue().catch(() => {})
    }
  }, [revealed, plaintext, load.status, resolveValue])

  const loading = load.status === 'loading'
  const failed = load.status === 'error' && plaintext === undefined
  const masked =
    maskedValue ??
    (value !== undefined && value.length > visiblePrefix
      ? `${value.slice(0, visiblePrefix)}${'•'.repeat(Math.min(10, value.length - visiblePrefix))}`
      : '••••••••')
  const shown = revealed && plaintext !== undefined

  return (
    <dd
      data-slot="key-value-secret"
      data-revealed={shown ? '' : undefined}
      data-loading={loading ? '' : undefined}
      data-error={failed ? '' : undefined}
      aria-busy={loading || undefined}
      className={cn('m-0 flex min-w-0 items-center justify-end gap-1', className)}
      {...props}
    >
      {failed ? (
        (children ?? <KeyValueSecretError />)
      ) : (
        <span className="truncate font-glaze-mono text-sm font-medium">
          {shown ? plaintext : masked}
        </span>
      )}
      {canReveal && (
        <button
          type="button"
          aria-label={loading ? 'Loading' : failed ? 'Retry' : revealed ? 'Hide' : 'Show'}
          aria-pressed={shown}
          disabled={loading}
          onClick={toggle}
          className={cn(SECRET_ICON_BUTTON, !loading && PRESS_CLASS)}
        >
          {loading ? (
            <CircleNotchIcon size={14} weight="bold" className="animate-spin" />
          ) : failed ? (
            <ArrowClockwiseIcon size={14} weight="bold" />
          ) : shown ? (
            <EyeSlashIcon size={14} weight="bold" />
          ) : (
            <EyeIcon size={14} weight="bold" />
          )}
        </button>
      )}
      {copyable && canReveal && (
        <CopyButton
          value={plaintext ?? resolveValue}
          size="icon"
          variant="ghost"
          className="h-7 w-7 shrink-0 [--glaze-hit-size:32px] text-glaze-n500 hover:text-glaze-n900"
        />
      )}
    </dd>
  )
}

/** Message a `KeyValueSecret` shows when its value could not be loaded. */
export function KeyValueSecretError({
  className,
  children,
  ...props
}: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="key-value-secret-error"
      role="alert"
      className={cn('truncate text-sm font-medium text-glaze-coral-700', className)}
      {...props}
    >
      {children ?? 'Failed to load'}
    </span>
  )
}
