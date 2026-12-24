import * as React from 'react'
import { cn } from 'cn'
import { useTileTheme } from '@/components/ui/tile'
import { alpha } from '@/lib/tokens'

export type KbdVariant = 'soft' | 'raised' | 'ghost'
export type KbdSize = 'sm' | 'md'

export interface KbdProps extends React.ComponentProps<'kbd'> {
  /** Appearance: soft soft background, raised slightly raised key, ghost no background */
  variant?: KbdVariant
  /** Size */
  size?: KbdSize
}

const SIZE_CLASSES: Record<KbdSize, string> = {
  sm: 'h-5 min-w-5 px-1.5 text-2xs',
  md: 'h-6 min-w-6 px-2 text-xs',
}

const VARIANT_CLASSES: Record<KbdVariant, string> = {
  soft: 'bg-glaze-n50 text-glaze-n700',
  raised: 'bg-glaze-raised text-glaze-n700 shadow-glaze-subtle',
  ghost: 'bg-transparent text-glaze-n600',
}

export function Kbd({
  variant = 'soft',
  size = 'sm',
  className,
  style,
  ...props
}: KbdProps) {
  const theme = useTileTheme()
  const isTinted = theme.id !== 'white' && variant !== 'ghost'

  return (
    <kbd
      data-slot="kbd"
      data-variant={variant}
      data-size={size}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-thumb font-glaze-mono font-medium leading-none tracking-wide whitespace-nowrap select-none',
        SIZE_CLASSES[size],
        !isTinted && VARIANT_CLASSES[variant],
        className,
      )}
      style={
        isTinted
          ? {
              backgroundColor: alpha(theme.ink, theme.dark ? 16 : 10),
              color: theme.ink,
              ...style,
            }
          : style
      }
      {...props}
    />
  )
}

export function KbdGroup({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="kbd-group"
      className={cn('inline-flex items-center gap-1', className)}
      {...props}
    />
  )
}
