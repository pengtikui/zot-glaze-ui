import * as React from 'react'
import { Button as BaseButton } from '@base-ui/react/button'
import { CircleNotchIcon } from '@phosphor-icons/react'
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
  /** Visual style of the button */
  variant?: ButtonVariant
  /** Height: sm 32px, md 40px, lg 44px; icon is a 40px square */
  size?: ButtonSize
  /** Color of the `soft` variant */
  hue?: Hue
  /** Scales to 0.97 when pressed; turned off automatically when used as a popup trigger */
  pressScale?: boolean
  /** Shows a spinner in place of the content; keeps the width and focus, and ignores presses */
  loading?: boolean
  /** Class names added to the root element */
  className?: string
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-11 px-5 text-base',
  icon: 'h-10 w-10 p-0',
}

const SPINNER_SIZE: Record<ButtonSize, number> = { sm: 14, md: 16, lg: 18, icon: 16 }

const SOFT_CLASSES: Record<Hue, string> = {
  sky: 'bg-glaze-sky-100 text-glaze-sky-700',
  mint: 'bg-glaze-mint-100 text-glaze-mint-700',
  peach: 'bg-glaze-peach-100 text-glaze-peach-700',
  lilac: 'bg-glaze-lilac-100 text-glaze-lilac-700',
  rose: 'bg-glaze-rose-100 text-glaze-rose-700',
  lemon: 'bg-glaze-lemon-100 text-glaze-lemon-700',
  aqua: 'bg-glaze-aqua-100 text-glaze-aqua-700',
  periwinkle: 'bg-glaze-periwinkle-100 text-glaze-periwinkle-700',
  accent: 'bg-glaze-accent-100 text-glaze-accent-700',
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

/** In a group, icon buttons have no fixed height (no fixed width when vertical); sibling buttons size them */
const GROUP_ICON_CLASSES: Record<ButtonGroupOrientation, string> = {
  horizontal: 'min-h-10 w-10 p-0',
  vertical: 'h-10 min-w-10 p-0',
}

/** Grouped buttons touch each other, so the touch target only grows across the group, never into a neighbor */
const GROUP_HIT_CLASSES: Record<ButtonGroupOrientation, string> = {
  horizontal: 'pointer-coarse:before:w-full',
  vertical: 'pointer-coarse:before:h-full',
}

const ButtonGroupContext = React.createContext<ButtonGroupOrientation | null>(null)

export function Button({
  variant = 'primary',
  size = 'md',
  hue = 'accent',
  pressScale = true,
  loading = false,
  className,
  disabled,
  focusableWhenDisabled,
  children,
  ...props
}: ButtonProps) {
  const isPopupTrigger = useIsPopupTrigger()
  const groupOrientation = React.useContext(ButtonGroupContext)
  const enablePressScale = !disabled && !loading && pressScale && !isPopupTrigger

  return (
    <BaseButton
      data-slot="button"
      data-variant={variant}
      data-size={size}
      data-loading={loading ? '' : undefined}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      // Stay focusable while loading, so keyboard focus isn't lost when the work ends
      focusableWhenDisabled={loading || focusableWhenDisabled}
      className={cn(
        'glaze-hit-area inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap select-none outline-none',
        enablePressScale
          ? PRESS_CLASS
          : 'transition-[background-color,color,filter,box-shadow] duration-150 ease-[cubic-bezier(0.2,0,0,1)]',
        'focus-visible:ring-2 focus-visible:ring-glaze-accent-500 focus-visible:ring-offset-2',
        'data-disabled:pointer-events-none',
        loading ? 'relative' : 'data-disabled:opacity-45',
        size === 'icon' && groupOrientation
          ? GROUP_ICON_CLASSES[groupOrientation]
          : SIZE_CLASSES[size],
        groupOrientation && GROUP_HIT_CLASSES[groupOrientation],
        variant === 'soft'
          ? cn(SOFT_CLASSES[hue], 'hover:brightness-[0.96] data-popup-open:brightness-[0.96]')
          : VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    >
      {loading ? (
        <>
          {/* Transparent, not removed: the label still sets the width and the accessible name */}
          <span
            data-slot="button-content"
            className="inline-flex [flex-direction:inherit] items-center justify-center gap-[inherit] opacity-0"
          >
            {children}
          </span>
          <span
            data-slot="button-spinner"
            aria-hidden="true"
            className="absolute inset-0 flex items-center justify-center"
          >
            <CircleNotchIcon size={SPINNER_SIZE[size]} weight="bold" className="animate-spin" />
          </span>
        </>
      ) : (
        children
      )}
    </BaseButton>
  )
}

export type ButtonGroupOrientation = 'horizontal' | 'vertical'

export interface ButtonGroupProps extends React.ComponentProps<'div'> {
  /** Orientation: horizontal joins buttons side by side (e.g. split dropdown buttons), vertical stacks them */
  orientation?: ButtonGroupOrientation
}

/*
 * Group members = direct children with data-slot; first and last use :nth-child(1 of [data-slot]).
 * Can't use :first-child / :last-child: when a popup opens, Base UI inserts focus guards and other
 * helper nodes around the trigger, so it's no longer first or last and its corners get flattened.
 */
const GROUP_CLASSES: Record<ButtonGroupOrientation, string> = {
  horizontal: cn(
    'flex-row',
    '[&>[data-slot]:not(:nth-child(1_of_[data-slot]))]:rounded-l-none',
    '[&>[data-slot]:not(:nth-last-child(1_of_[data-slot]))]:rounded-r-none',
    '[&>[data-slot]:not(:nth-child(1_of_[data-slot]))]:border-l',
  ),
  vertical: cn(
    'flex-col',
    '[&>[data-slot]:not(:nth-child(1_of_[data-slot]))]:rounded-t-none',
    '[&>[data-slot]:not(:nth-last-child(1_of_[data-slot]))]:rounded-b-none',
    '[&>[data-slot]:not(:nth-child(1_of_[data-slot]))]:border-t',
  ),
}

/** Joins adjacent buttons; with MenuTrigger it forms a split button with a main action and a dropdown menu. */
export function ButtonGroup({
  orientation = 'horizontal',
  className,
  ...props
}: ButtonGroupProps) {
  return (
    <ButtonGroupContext.Provider value={orientation}>
      <div
        data-slot="button-group"
        data-orientation={orientation}
        role="group"
        className={cn(
          'inline-flex items-stretch',
          // The divider follows the button's own text color, so it's visible in every variant and color mode
          '[&>[data-slot]]:border-current/15',
          // Keep the focus ring from being covered by adjacent buttons
          '[&>[data-slot]]:focus-visible:relative [&>[data-slot]]:focus-visible:z-10',
          GROUP_CLASSES[orientation],
          className,
        )}
        {...props}
      />
    </ButtonGroupContext.Provider>
  )
}
