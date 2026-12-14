import * as React from 'react'
import { Button as BaseButton } from '@base-ui/react/button'
import { cn } from 'cn'
import type { Hue } from '@/lib/tokens'
import { PRESS_CLASS, useIsPopupTrigger } from '@/lib/motion'

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'soft'
  | 'danger'
  | 'dark-surface'
  | 'dark-on-coral'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

export interface ButtonProps
  extends Omit<React.ComponentProps<typeof BaseButton>, 'className'> {
  variant?: ButtonVariant
  size?: ButtonSize
  /** `soft` 样式的颜色 */
  hue?: Hue
  /** 按下时缩小到 0.97；作为浮层触发器时自动关闭 */
  pressScale?: boolean
  className?: string
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3.5 text-[12px]',
  md: 'h-11 px-5 text-[14px]',
  lg: 'h-12 px-6 text-[15px]',
  icon: 'h-10 w-10 p-0',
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

const VARIANT_CLASSES: Record<Exclude<ButtonVariant, 'soft'>, string> = {
  primary:
    'bg-glaze-inverse text-glaze-on-inverse hover:bg-glaze-inverse-hover data-popup-open:bg-glaze-inverse-hover',
  secondary: 'bg-glaze-n50 text-glaze-n900 hover:bg-glaze-n100 data-popup-open:bg-glaze-n100',
  ghost:
    'bg-transparent text-glaze-n700 hover:bg-glaze-n50 hover:text-glaze-n900 data-popup-open:bg-glaze-n50 data-popup-open:text-glaze-n900',
  danger:
    'bg-glaze-coral-100 text-glaze-coral-700 hover:bg-glaze-coral-300/70 data-popup-open:bg-glaze-coral-300/70',
  'dark-surface':
    'glaze-on-dark bg-glaze-n0/15 text-glaze-n0 hover:bg-glaze-n0/25 data-popup-open:bg-glaze-n0/25',
  'dark-on-coral':
    'bg-glaze-coral-900 text-glaze-on-inverse hover:brightness-90 data-popup-open:brightness-90',
}

export function Button({
  variant = 'primary',
  size = 'md',
  hue = 'periwinkle',
  pressScale = true,
  className,
  disabled,
  ...props
}: ButtonProps) {
  const isPopupTrigger = useIsPopupTrigger()
  const enablePressScale = !disabled && pressScale && !isPopupTrigger

  return (
    <BaseButton
      data-slot="button"
      data-variant={variant}
      data-size={size}
      disabled={disabled}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap select-none outline-none',
        enablePressScale
          ? PRESS_CLASS
          : 'transition-[background-color,color,filter,box-shadow] duration-150 ease-[cubic-bezier(0.2,0,0,1)]',
        'focus-visible:ring-2 focus-visible:ring-glaze-periwinkle-500 focus-visible:ring-offset-2',
        'data-disabled:pointer-events-none data-disabled:opacity-45',
        SIZE_CLASSES[size],
        variant === 'soft'
          ? cn(SOFT_CLASSES[hue], 'hover:brightness-[0.96] data-popup-open:brightness-[0.96]')
          : VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  )
}
