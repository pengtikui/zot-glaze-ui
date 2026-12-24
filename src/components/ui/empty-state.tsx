import * as React from 'react'
import { cn } from 'cn'
import InboxIcon from 'kubai-icons-react/icons/inbox'
import { FeatureIcon, type FeatureIconProps, type FeatureIconSize } from '@/components/ui/feature-icon'
import { useTileTheme } from '@/components/ui/tile'

export type EmptyStateSize = 'sm' | 'md' | 'lg'
export type EmptyStateSurface = 'transparent' | 'soft'

export interface EmptyStateProps extends React.ComponentProps<'div'> {
  /** Size: sm for tables or compact cards, md default, lg for full pages */
  size?: EmptyStateSize
  /** Surface: transparent blends into the container, soft has a light gray background */
  surface?: EmptyStateSurface
}

const EmptyStateContext = React.createContext<EmptyStateSize>('md')

const ROOT_SIZE_CLASSES: Record<EmptyStateSize, string> = {
  sm: 'gap-2 px-4 py-6',
  md: 'gap-3 px-6 py-10',
  lg: 'gap-3.5 px-6 py-14',
}

export function EmptyState({
  size = 'md',
  surface = 'transparent',
  className,
  ...props
}: EmptyStateProps) {
  return (
    <EmptyStateContext.Provider value={size}>
      <div
        data-slot="empty-state"
        data-size={size}
        data-surface={surface}
        className={cn(
          'mx-auto flex w-full flex-col items-center justify-center text-center',
          ROOT_SIZE_CLASSES[size],
          surface === 'soft' && 'rounded-inner bg-glaze-n25',
          className,
        )}
        {...props}
      />
    </EmptyStateContext.Provider>
  )
}

const ICON_SIZE: Record<EmptyStateSize, FeatureIconSize> = {
  sm: 'lg',
  md: 'xl',
  lg: '2xl',
}

/** FeatureIcon sized by the empty state; shows an inbox when there are no children. */
export function EmptyStateIcon({ surface = 'tinted', children, ...props }: FeatureIconProps) {
  const size = React.useContext(EmptyStateContext)
  return (
    <FeatureIcon data-slot="empty-state-icon" surface={surface} size={ICON_SIZE[size]} {...props}>
      {children ?? <InboxIcon />}
    </FeatureIcon>
  )
}

const TITLE_SIZE_CLASSES: Record<EmptyStateSize, string> = {
  sm: 'text-base leading-5',
  md: 'text-lg leading-6',
  lg: 'text-xl',
}

export function EmptyStateTitle({ className, style, ...props }: React.ComponentProps<'h3'>) {
  const size = React.useContext(EmptyStateContext)
  const theme = useTileTheme()
  const isTinted = theme.id !== 'white'

  return (
    <h3
      data-slot="empty-state-title"
      className={cn(
        'm-0 max-w-md font-glaze-display font-semibold',
        !isTinted && 'text-glaze-n900',
        TITLE_SIZE_CLASSES[size],
        className,
      )}
      style={isTinted ? { color: theme.ink, ...style } : style}
      {...props}
    />
  )
}

const DESC_SIZE_CLASSES: Record<EmptyStateSize, string> = {
  sm: 'text-xs leading-5',
  md: 'text-sm leading-relaxed',
  lg: 'text-sm leading-relaxed',
}

export function EmptyStateDescription({ className, style, ...props }: React.ComponentProps<'p'>) {
  const size = React.useContext(EmptyStateContext)
  const theme = useTileTheme()
  const isTinted = theme.id !== 'white'

  return (
    <p
      data-slot="empty-state-description"
      className={cn(
        'm-0 max-w-sm',
        !isTinted && 'text-glaze-n600',
        DESC_SIZE_CLASSES[size],
        className,
      )}
      style={isTinted ? { color: theme.soft, ...style } : style}
      {...props}
    />
  )
}

export function EmptyStateActions({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="empty-state-actions"
      className={cn('mt-1 flex flex-wrap items-center justify-center gap-2 empty:hidden', className)}
      {...props}
    />
  )
}
