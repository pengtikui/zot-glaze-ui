import * as React from 'react'
import { Toggle as BaseToggle } from '@base-ui/react/toggle'
import { cn } from 'cn'
import { PRESS_CLASS, useIsPopupTrigger } from '@/lib/motion'

export interface ToggleProps extends React.ComponentProps<typeof BaseToggle> {
  /** Height: sm 32px, md 40px */
  size?: 'sm' | 'md'
  /** Scales down slightly when pressed */
  pressScale?: boolean
}

export function Toggle({
  size = 'md',
  pressScale = true,
  className,
  disabled,
  ...props
}: ToggleProps) {
  const isPopupTrigger = useIsPopupTrigger()
  const enablePressScale = !disabled && pressScale && !isPopupTrigger

  return (
    <BaseToggle
      data-slot="toggle"
      data-size={size}
      disabled={disabled}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full font-medium whitespace-nowrap select-none outline-none',
        enablePressScale
          ? PRESS_CLASS
          : 'transition-[background-color,color] duration-150 ease-[cubic-bezier(0.2,0,0,1)]',
        'bg-glaze-n50 text-glaze-n700 hover:bg-glaze-n100 hover:text-glaze-n900',
        'data-pressed:bg-glaze-inverse data-pressed:text-glaze-on-inverse',
        'focus-visible:ring-2 focus-visible:ring-glaze-accent-500 focus-visible:ring-offset-2',
        'data-disabled:pointer-events-none data-disabled:opacity-45',
        size === 'sm' ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-sm',
        className,
      )}
      {...props}
    />
  )
}
