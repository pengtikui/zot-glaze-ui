import * as React from 'react'
import { cn } from 'cn'
import { SEMANTIC_TOKENS, type Status } from '@/lib/tokens'

export interface StatusPillProps extends React.ComponentProps<'span'> {
  /** Status, which sets the color and the default label */
  status: Status
  /** Dot before the text */
  showDot?: boolean
  /** Padding of the pill; sm is narrower */
  size?: 'sm' | 'md'
}

const STATUS_CLASSES: Record<Status, { pill: string; dot: string }> = {
  normal: { pill: 'bg-glaze-mint-100 text-glaze-mint-700', dot: 'bg-glaze-mint-500' },
  warning: { pill: 'bg-glaze-peach-100 text-glaze-peach-700', dot: 'bg-glaze-peach-500' },
  error: { pill: 'bg-glaze-coral-100 text-glaze-coral-700', dot: 'bg-glaze-coral-500' },
  info: { pill: 'bg-glaze-sky-100 text-glaze-sky-700', dot: 'bg-glaze-sky-500' },
  disabled: { pill: 'bg-glaze-n50 text-glaze-n700', dot: 'bg-glaze-n300' },
}

/** Status pill. Shows the status's default label when children is omitted (Chinese labels for normal, warning, error, in progress, disabled). */
export function StatusPill({
  status,
  showDot = true,
  size = 'md',
  className,
  children,
  ...props
}: StatusPillProps) {
  const classes = STATUS_CLASSES[status]
  return (
    <span
      data-slot="status-pill"
      data-status={status}
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full font-medium whitespace-nowrap select-none',
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-xs',
        classes.pill,
        className,
      )}
      {...props}
    >
      {showDot && (
        <span
          data-slot="status-pill-dot"
          className={cn('h-1.5 w-1.5 shrink-0 rounded-full', classes.dot)}
        />
      )}
      {children ?? SEMANTIC_TOKENS[status].label}
    </span>
  )
}
