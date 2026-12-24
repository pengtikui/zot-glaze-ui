import * as React from 'react'
import { mergeProps } from '@base-ui/react/merge-props'
import { CheckIcon, CopyIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { cn } from 'cn'
import { Button, type ButtonProps } from '@/components/ui/button'

/** Text to copy, or a function that returns it (sync or async) when the copy starts. */
export type CopySource = string | (() => string | Promise<string>)

export type CopyStatus = 'idle' | 'copying' | 'copied' | 'failed'

/** What the button shows: while copying it keeps the resting content, under a spinner if the copy is slow. */
export type CopyButtonStatus = Exclude<CopyStatus, 'copying'>

export interface CopyButtonProps extends Omit<ButtonProps, 'value' | 'children'> {
  /** Text to copy, or a function that returns it (sync or async) when clicked */
  value: CopySource
  /** Content at rest, or a function that gets the status and returns the content; `undefined` keeps the default */
  children?: React.ReactNode | ((status: CopyButtonStatus) => React.ReactNode)
  /** How long the copied or failed state lasts (ms) */
  timeout?: number
  /** Called after the text has been written to the clipboard */
  onCopied?: (text: string) => void
  /** Called when resolving `value` or writing to the clipboard fails */
  onCopyError?: (error: unknown) => void
}

function copyWithExecCommand(text: string): boolean {
  if (typeof document === 'undefined') return false
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  try {
    textarea.select()
    return document.execCommand('copy')
  } catch {
    return false
  } finally {
    document.body.removeChild(textarea)
  }
}

async function writeText(text: string): Promise<void> {
  let clipboardError: unknown
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return
    } catch (error) {
      // Permissions policy or an insecure context; try the legacy path below.
      clipboardError = error
    }
  }
  if (copyWithExecCommand(text)) return
  throw clipboardError ?? new Error('Clipboard is not available')
}

/**
 * Writes `source` to the clipboard and resolves with the copied text.
 * Rejects when the source function throws or the browser refuses the write.
 */
export async function writeToClipboard(source: CopySource): Promise<string> {
  const result = typeof source === 'function' ? source() : source
  if (typeof result === 'string') {
    await writeText(result)
    return result
  }

  // Async source: settle it once so a rejection is reported as the source's own error.
  const settled = result.then(
    (text) => ({ ok: true as const, text }),
    (error: unknown) => ({ ok: false as const, error }),
  )
  // Safari drops the click's user activation across `await`, so hand the pending text
  // to ClipboardItem, which keeps the write attached to the click.
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard?.write &&
    typeof ClipboardItem !== 'undefined'
  ) {
    try {
      const blob = settled.then((s) => {
        if (!s.ok) throw s.error
        return new Blob([s.text], { type: 'text/plain' })
      })
      // The browser may give up on the item before reading it; the failure is handled below.
      blob.catch(() => {})
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': blob })])
      const s = await settled
      if (s.ok) return s.text
    } catch {
      // Fall through: report the source error, or retry with writeText.
    }
  }
  const s = await settled
  if (!s.ok) throw s.error
  await writeText(s.text)
  return s.text
}

export interface UseCopyToClipboardOptions {
  /** How long `copied` / `failed` lasts before going back to `idle` (ms) */
  timeout?: number
}

export type CopyResult = { ok: true; text: string } | { ok: false; error: unknown }

/**
 * Copy state for custom triggers. `copy` never throws: it resolves with
 * `{ ok: true, text }` or `{ ok: false, error }`, and the error is also kept in `error`.
 */
export function useCopyToClipboard({ timeout = 1600 }: UseCopyToClipboardOptions = {}) {
  const [status, setStatus] = React.useState<CopyStatus>('idle')
  const [error, setError] = React.useState<unknown>(null)
  const timerRef = React.useRef<number | null>(null)
  const runRef = React.useRef(0)

  const clearTimer = React.useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  React.useEffect(() => clearTimer, [clearTimer])

  const reset = React.useCallback(() => {
    runRef.current += 1
    clearTimer()
    setStatus('idle')
    setError(null)
  }, [clearTimer])

  const copy = React.useCallback(
    async (source: CopySource): Promise<CopyResult> => {
      const run = ++runRef.current
      clearTimer()
      setStatus('copying')
      setError(null)

      let result: CopyResult
      try {
        result = { ok: true, text: await writeToClipboard(source) }
      } catch (err) {
        result = { ok: false, error: err ?? new Error('Copy failed') }
      }

      // A newer copy or a reset took over while this one was pending.
      if (run !== runRef.current) return result
      setStatus(result.ok ? 'copied' : 'failed')
      setError(result.ok ? null : result.error)
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null
        setStatus('idle')
        setError(null)
      }, timeout)
      return result
    },
    [clearTimer, timeout],
  )

  return {
    status,
    copied: status === 'copied',
    failed: status === 'failed',
    error,
    copy,
    reset,
  }
}

const LABELS: Record<CopyButtonStatus, string> = {
  idle: 'Copy',
  copied: 'Copied',
  failed: 'Copy failed',
}

const ICONS: Record<CopyButtonStatus, typeof CopyIcon> = {
  idle: CopyIcon,
  copied: CheckIcon,
  failed: WarningCircleIcon,
}

/** Copies that finish sooner than this show no spinner */
const SPINNER_DELAY = 150

export function CopyButton({
  value,
  timeout = 1600,
  onCopied,
  onCopyError,
  variant = 'secondary',
  size = 'sm',
  className,
  children,
  ...props
}: CopyButtonProps) {
  const { status, copy } = useCopyToClipboard({ timeout })
  const copying = status === 'copying'
  const [slow, setSlow] = React.useState(false)

  React.useEffect(() => {
    if (!copying) return
    const timer = window.setTimeout(() => setSlow(true), SPINNER_DELAY)
    return () => {
      window.clearTimeout(timer)
      setSlow(false)
    }
  }, [copying])

  const shown: CopyButtonStatus = copying ? 'idle' : status
  const content =
    typeof children === 'function' ? children(shown) : shown === 'idle' ? children : undefined
  const Icon = ICONS[shown]

  return (
    <Button
      data-slot="copy-button"
      data-status={status}
      variant={variant}
      size={size}
      loading={copying && slow}
      aria-busy={copying || undefined}
      className={cn(className)}
      {...mergeProps<typeof Button>(
        {
          async onClick() {
            if (copying) return
            const result = await copy(value)
            if (result.ok) onCopied?.(result.text)
            else onCopyError?.(result.error)
          },
        },
        props,
      )}
    >
      <span
        data-slot="copy-button-content"
        aria-live="polite"
        className="inline-flex [flex-direction:inherit] items-center justify-center gap-[inherit]"
      >
        {content === undefined ? (
          <>
            <Icon size={size === 'lg' ? 16 : 14} weight="bold" />
            {/* An icon button shows no text; the label is still its accessible name */}
            <span className={size === 'icon' ? 'sr-only' : undefined}>{LABELS[shown]}</span>
          </>
        ) : (
          content
        )}
      </span>
    </Button>
  )
}
