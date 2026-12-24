import * as React from 'react'
import { cn } from 'cn'
import type { Hue } from '@/lib/tokens'

export interface CountBadgeProps extends React.ComponentProps<'span'> {
  /** Number or short text in the badge */
  count: number | string
  /** Color; ink is inverse, neutral is a gray background */
  hue?: Hue | 'ink' | 'neutral'
}

const HUE_CLASSES: Record<Hue | 'ink' | 'neutral', string> = {
  ink: 'bg-glaze-inverse text-glaze-on-inverse',
  neutral: 'bg-glaze-n50 text-glaze-n700',
  // Text on solid fills is white in both color modes
  sky: 'glaze-on-dark bg-glaze-sky-500 text-glaze-n0',
  mint: 'glaze-on-dark bg-glaze-mint-500 text-glaze-n0',
  peach: 'glaze-on-dark bg-glaze-peach-500 text-glaze-n0',
  lilac: 'glaze-on-dark bg-glaze-lilac-500 text-glaze-n0',
  rose: 'glaze-on-dark bg-glaze-rose-500 text-glaze-n0',
  lemon: 'glaze-on-dark bg-glaze-lemon-500 text-glaze-n0',
  aqua: 'glaze-on-dark bg-glaze-aqua-500 text-glaze-n0',
  periwinkle: 'glaze-on-dark bg-glaze-periwinkle-500 text-glaze-n0',
  accent: 'glaze-on-dark bg-glaze-accent-500 text-glaze-n0',
  coral: 'glaze-on-dark bg-glaze-coral-500 text-glaze-n0',
}

export function CountBadge({ count, hue = 'coral', className, ...props }: CountBadgeProps) {
  return (
    <span
      data-slot="count-badge"
      className={cn(
        'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-medium tabular-nums',
        HUE_CLASSES[hue],
        className,
      )}
      {...props}
    >
      {count}
    </span>
  )
}
