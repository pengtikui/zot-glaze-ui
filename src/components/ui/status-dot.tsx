import * as React from 'react'
import { cn } from 'cn'
import type { Status } from '@/lib/tokens'

export interface StatusDotProps extends React.ComponentProps<'span'> {
  /** Status that sets the color of the dot */
  status?: Status
  /** Animation: static, ripple spreads outward, blink */
  mode?: 'static' | 'ripple' | 'blink'
  /** Diameter: sm 7px, md 9px, lg 12px; 8px when omitted */
  size?: 'sm' | 'md' | 'lg'
}

const STATUS_CLASSES: Record<Status, string> = {
  normal: 'text-glaze-mint-500',
  warning: 'text-glaze-peach-500',
  error: 'text-glaze-coral-500',
  info: 'text-glaze-sky-500',
  disabled: 'text-glaze-n300',
}

const SIZE_CLASSES = {
  sm: 'size-[7px]',
  md: 'size-[9px]',
  lg: 'size-3',
}

/** Status dot. Color comes from the text color: set `text-*` in `className` to change it, `size-*` to change the diameter. */
export function StatusDot({
  status = 'normal',
  mode = 'static',
  size,
  className,
  ...props
}: StatusDotProps) {
  return (
    <span
      data-slot="status-dot"
      data-status={status}
      className={cn(
        'relative inline-flex size-2 shrink-0',
        size && SIZE_CLASSES[size],
        STATUS_CLASSES[status],
        className,
      )}
      {...props}
    >
      {mode === 'ripple' && (
        <span className="animate-glaze-ripple absolute inset-0 rounded-full bg-current" />
      )}
      <span
        className={cn(
          'relative size-full rounded-full bg-current',
          mode === 'blink' && 'animate-glaze-blink',
        )}
      />
    </span>
  )
}
