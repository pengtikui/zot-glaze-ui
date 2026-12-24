import * as React from 'react'
import { cn } from 'cn'
import { useTileTheme } from '@/components/ui/tile'
import { alpha } from '@/lib/tokens'

export type SkeletonVariant = 'pulse' | 'shimmer'
export type SkeletonShape = 'pill' | 'box' | 'circle' | 'tile'

export interface SkeletonProps extends React.ComponentProps<'div'> {
  /** Animation: pulse fades in and out, shimmer sweeps a highlight */
  variant?: SkeletonVariant
  /** Corner shape: pill, box inner radius, circle, tile card radius */
  shape?: SkeletonShape
}

const SHAPE_CLASSES: Record<SkeletonShape, string> = {
  pill: 'rounded-full',
  box: 'rounded-inner',
  circle: 'aspect-square rounded-full',
  tile: 'rounded-tile',
}

export function Skeleton({
  variant = 'pulse',
  shape = 'pill',
  className,
  style,
  ...props
}: SkeletonProps) {
  const theme = useTileTheme()
  const isTintedTile = theme.id !== 'white'

  return (
    <div
      data-slot="skeleton"
      data-variant={variant}
      data-shape={shape}
      aria-hidden="true"
      className={cn(
        'relative overflow-hidden',
        !isTintedTile && 'bg-glaze-n100',
        variant === 'pulse' ? 'animate-pulse' : 'animate-glaze-skeleton',
        SHAPE_CLASSES[shape],
        className,
      )}
      style={
        isTintedTile
          ? { backgroundColor: alpha(theme.ink, theme.dark ? 14 : 10), ...style }
          : style
      }
      {...props}
    />
  )
}

export interface SkeletonTextProps extends React.ComponentProps<'div'> {
  /** Number of placeholder lines */
  lines?: number
  /** Animation */
  variant?: SkeletonVariant
}

/** Multi-line text skeleton; the last line is shorter. */
export function SkeletonText({
  lines = 3,
  variant = 'pulse',
  className,
  ...props
}: SkeletonTextProps) {
  const count = Math.max(1, lines)
  return (
    <div
      data-slot="skeleton-text"
      aria-hidden="true"
      className={cn('flex w-full flex-col gap-2.5', className)}
      {...props}
    >
      {Array.from({ length: count }).map((_, index) => (
        <Skeleton
          key={index}
          variant={variant}
          className={cn('h-3.5', count > 1 && index === count - 1 ? 'w-3/5' : 'w-full')}
        />
      ))}
    </div>
  )
}
