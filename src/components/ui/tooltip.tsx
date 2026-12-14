import * as React from 'react'
import { Tooltip as BaseTooltip } from '@base-ui/react/tooltip'
import { cn } from 'cn'
import { POPUP_TRANSITION_CLASS, PopupTriggerScope } from '@/lib/motion'

type TooltipPositionerProps = React.ComponentProps<typeof BaseTooltip.Positioner>

export interface TooltipContentProps
  extends React.ComponentProps<typeof BaseTooltip.Popup>,
    Pick<
      TooltipPositionerProps,
      'side' | 'sideOffset' | 'align' | 'alignOffset' | 'anchor' | 'collisionPadding' | 'sticky'
    > {}

/** 放在应用根部，统一悬停延迟（默认 180ms）。 */
export function TooltipProvider({
  delay = 180,
  ...props
}: React.ComponentProps<typeof BaseTooltip.Provider>) {
  return <BaseTooltip.Provider delay={delay} {...props} />
}

export function Tooltip(props: React.ComponentProps<typeof BaseTooltip.Root>) {
  return <BaseTooltip.Root {...props} />
}

export function TooltipTrigger(props: React.ComponentProps<typeof BaseTooltip.Trigger>) {
  return (
    <PopupTriggerScope>
      <BaseTooltip.Trigger data-slot="tooltip-trigger" {...props} />
    </PopupTriggerScope>
  )
}

/** 提示气泡，定位参数（`side`、`align`、`sideOffset`……）直接写在这里。 */
export function TooltipContent({
  className,
  side = 'top',
  sideOffset = 8,
  align,
  alignOffset,
  anchor,
  collisionPadding,
  sticky,
  ...props
}: TooltipContentProps) {
  return (
    <BaseTooltip.Portal>
      <BaseTooltip.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        collisionPadding={collisionPadding}
        sticky={sticky}
        className="z-50"
      >
        <BaseTooltip.Popup
          data-slot="tooltip-content"
          className={cn(
            POPUP_TRANSITION_CLASS,
            'rounded-item bg-glaze-inverse px-3 py-1.5 text-[12px] font-medium text-glaze-on-inverse shadow-glaze-overlay',
            className,
          )}
          {...props}
        />
      </BaseTooltip.Positioner>
    </BaseTooltip.Portal>
  )
}
