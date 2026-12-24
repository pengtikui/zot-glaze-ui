import * as React from 'react'
import { Popover as BasePopover } from '@base-ui/react/popover'
import { cn } from 'cn'
import { POPUP_SURFACE, POPUP_TRANSITION_CLASS, PopupTriggerScope } from '@/lib/motion'

type PopoverPositionerProps = React.ComponentProps<typeof BasePopover.Positioner>

export interface PopoverContentProps
  extends React.ComponentProps<typeof BasePopover.Popup>,
    Pick<
      PopoverPositionerProps,
      | 'side'
      | 'sideOffset'
      | 'align'
      | 'alignOffset'
      | 'anchor'
      | 'collisionPadding'
      | 'collisionAvoidance'
      | 'sticky'
      | 'positionMethod'
    > {}

export function Popover(props: React.ComponentProps<typeof BasePopover.Root>) {
  return <BasePopover.Root {...props} />
}

export function PopoverTrigger(props: React.ComponentProps<typeof BasePopover.Trigger>) {
  return (
    <PopupTriggerScope>
      <BasePopover.Trigger data-slot="popover-trigger" {...props} />
    </PopupTriggerScope>
  )
}

export function PopoverClose(props: React.ComponentProps<typeof BasePopover.Close>) {
  return <BasePopover.Close data-slot="popover-close" {...props} />
}

/** Popup panel; positioning props (`side`, `align`, `sideOffset`, ...) go here directly. */
export function PopoverContent({
  className,
  side = 'bottom',
  sideOffset = 8,
  align = 'center',
  alignOffset,
  anchor,
  collisionPadding,
  collisionAvoidance,
  sticky,
  positionMethod,
  ...props
}: PopoverContentProps) {
  return (
    <BasePopover.Portal>
      <BasePopover.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        collisionPadding={collisionPadding}
        collisionAvoidance={collisionAvoidance}
        sticky={sticky}
        positionMethod={positionMethod}
        className="z-50"
      >
        <BasePopover.Popup
          data-slot="popover-content"
          className={cn(POPUP_SURFACE, POPUP_TRANSITION_CLASS, 'flex w-75 flex-col gap-3.5 p-5', className)}
          {...props}
        />
      </BasePopover.Positioner>
    </BasePopover.Portal>
  )
}

export function PopoverHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="popover-header"
      className={cn('flex flex-col gap-1', className)}
      {...props}
    />
  )
}

export function PopoverTitle({
  className,
  ...props
}: React.ComponentProps<typeof BasePopover.Title>) {
  return (
    <BasePopover.Title
      data-slot="popover-title"
      className={cn('font-glaze-display text-base font-semibold text-glaze-n900', className)}
      {...props}
    />
  )
}

export function PopoverDescription({
  className,
  ...props
}: React.ComponentProps<typeof BasePopover.Description>) {
  return (
    <BasePopover.Description
      data-slot="popover-description"
      className={cn('text-sm leading-relaxed text-glaze-n600', className)}
      {...props}
    />
  )
}
