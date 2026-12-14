import * as React from 'react'
import { cn } from 'cn'
import type { Hue } from '@/lib/tokens'

export interface HueTagProps extends React.ComponentProps<'span'> {
  hue?: Hue
  /** soft 浅底深字、solid 实色底白字、neutral 灰底 */
  tone?: 'soft' | 'solid' | 'neutral'
  size?: 'xs' | 'sm' | 'md'
}

const SOFT_CLASSES: Record<Hue, string> = {
  sky: 'bg-glaze-sky-100 text-glaze-sky-700',
  mint: 'bg-glaze-mint-100 text-glaze-mint-700',
  peach: 'bg-glaze-peach-100 text-glaze-peach-700',
  lilac: 'bg-glaze-lilac-100 text-glaze-lilac-700',
  rose: 'bg-glaze-rose-100 text-glaze-rose-700',
  lemon: 'bg-glaze-lemon-100 text-glaze-lemon-700',
  aqua: 'bg-glaze-aqua-100 text-glaze-aqua-700',
  periwinkle: 'bg-glaze-periwinkle-100 text-glaze-periwinkle-700',
  coral: 'bg-glaze-coral-100 text-glaze-coral-700',
}

const SOLID_CLASSES: Record<Hue, string> = {
  sky: 'bg-glaze-sky-500',
  mint: 'bg-glaze-mint-500',
  peach: 'bg-glaze-peach-500',
  lilac: 'bg-glaze-lilac-500',
  rose: 'bg-glaze-rose-500',
  lemon: 'bg-glaze-lemon-500',
  aqua: 'bg-glaze-aqua-500',
  periwinkle: 'bg-glaze-periwinkle-500',
  coral: 'bg-glaze-coral-500',
}

const SIZE_CLASSES = {
  xs: 'px-2 py-0.5 text-[10px]',
  sm: 'px-2.5 py-0.5 text-[11px]',
  md: 'px-3 py-1 text-[12px]',
}

export function HueTag({
  hue = 'periwinkle',
  tone = 'soft',
  size = 'md',
  className,
  ...props
}: HueTagProps) {
  return (
    <span
      data-slot="hue-tag"
      data-hue={hue}
      data-tone={tone}
      className={cn(
        'inline-flex items-center gap-1 rounded-full font-semibold whitespace-nowrap select-none',
        SIZE_CLASSES[size],
        tone === 'neutral' && 'bg-glaze-n50 text-glaze-n700',
        // 实色底上的字在两种模式下都是白色
        tone === 'solid' && cn('glaze-on-dark text-glaze-n0', SOLID_CLASSES[hue]),
        tone === 'soft' && SOFT_CLASSES[hue],
        className,
      )}
      {...props}
    />
  )
}
