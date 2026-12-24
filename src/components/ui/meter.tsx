import * as React from 'react'
import { Meter as BaseMeter } from '@base-ui/react/meter'
import { cn } from 'cn'
import type { Hue } from '@/lib/tokens'

export interface MeterProps extends React.ComponentProps<typeof BaseMeter.Root> {
  /** Color; auto changes with the ratio: mint below 65%, peach below 85%, coral above */
  hue?: Hue | 'auto'
}

const INDICATOR_CLASSES: Record<Hue, string> = {
  sky: 'bg-glaze-sky-500',
  mint: 'bg-glaze-mint-500',
  peach: 'bg-glaze-peach-500',
  lilac: 'bg-glaze-lilac-500',
  rose: 'bg-glaze-rose-500',
  lemon: 'bg-glaze-lemon-500',
  aqua: 'bg-glaze-aqua-500',
  periwinkle: 'bg-glaze-periwinkle-500',
  accent: 'bg-glaze-accent-500',
  coral: 'bg-glaze-coral-500',
}

const MeterContext = React.createContext<{ hue: Hue; ratio: number }>({ hue: 'mint', ratio: 0 })

/** Usage bar. Put `MeterLabel` and `MeterValue` as children above the bar. */
export function Meter({
  value,
  min = 0,
  max = 100,
  hue = 'auto',
  className,
  children,
  ...props
}: MeterProps) {
  const ratio = Math.min(1, Math.max(0, (value - min) / (max - min)))
  const resolvedHue: Hue =
    hue !== 'auto' ? hue : ratio >= 0.85 ? 'coral' : ratio >= 0.65 ? 'peach' : 'mint'

  return (
    <MeterContext.Provider value={{ hue: resolvedHue, ratio }}>
      <BaseMeter.Root
        data-slot="meter"
        value={value}
        min={min}
        max={max}
        className={cn('flex w-full flex-wrap items-center gap-x-3 gap-y-1.5', className)}
        {...props}
      >
        {children}
        <MeterTrack>
          <MeterIndicator />
        </MeterTrack>
      </BaseMeter.Root>
    </MeterContext.Provider>
  )
}

export function MeterTrack({ className, ...props }: React.ComponentProps<typeof BaseMeter.Track>) {
  return (
    <BaseMeter.Track
      data-slot="meter-track"
      className={cn('h-2.5 w-full overflow-hidden rounded-full bg-glaze-track', className)}
      {...props}
    />
  )
}

export function MeterIndicator({
  className,
  ...props
}: React.ComponentProps<typeof BaseMeter.Indicator>) {
  const { hue } = React.useContext(MeterContext)
  return (
    <BaseMeter.Indicator
      data-slot="meter-indicator"
      className={cn(
        'h-full rounded-full transition-[width] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
        INDICATOR_CLASSES[hue],
        className,
      )}
      {...props}
    />
  )
}

export function MeterLabel({ className, ...props }: React.ComponentProps<typeof BaseMeter.Label>) {
  return (
    <BaseMeter.Label
      data-slot="meter-label"
      className={cn('text-sm font-semibold text-glaze-n900', className)}
      {...props}
    />
  )
}

export interface MeterValueProps
  extends Omit<React.ComponentProps<typeof BaseMeter.Value>, 'children'> {
  /** Displayed text; shows the percentage when omitted */
  children?: React.ReactNode | ((formattedValue: string, value: number) => React.ReactNode)
}

export function MeterValue({ className, children, ...props }: MeterValueProps) {
  const { ratio } = React.useContext(MeterContext)
  return (
    <BaseMeter.Value
      data-slot="meter-value"
      className={cn(
        'ms-auto font-glaze-display text-sm font-semibold text-glaze-n900 tabular-nums',
        className,
      )}
      {...props}
    >
      {typeof children === 'function'
        ? children
        : () => children ?? `${Math.round(ratio * 100)}%`}
    </BaseMeter.Value>
  )
}
