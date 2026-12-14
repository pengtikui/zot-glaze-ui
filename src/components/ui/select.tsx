import * as React from 'react'
import { Select as BaseSelect } from '@base-ui/react/select'
import { CaretUpDown, Check } from '@phosphor-icons/react'
import { cn } from 'cn'
import {
  CONTROL_SOFT,
  CONTROL_WHITE,
  PILL_CONTROL,
  POPUP_SURFACE,
  POPUP_TRANSITION_CLASS,
} from '@/lib/motion'

export interface SelectTriggerProps extends React.ComponentProps<typeof BaseSelect.Trigger> {
  /** 高度：sm 36px，md 44px */
  size?: 'sm' | 'md'
  /** 底色：soft 放在白卡上，white 放在页面背景上 */
  surface?: 'soft' | 'white'
}

/** 下拉选择的根部件，不渲染 DOM。传 `items` 后 SelectValue 会自动显示选中项的文字。 */
export const Select = BaseSelect.Root

export function SelectTrigger({
  size = 'md',
  surface = 'soft',
  className,
  children,
  ...props
}: SelectTriggerProps) {
  return (
    <BaseSelect.Trigger
      data-slot="select-trigger"
      data-size={size}
      className={cn(
        'inline-flex w-full cursor-pointer items-center justify-between gap-2 px-4 text-glaze-n900',
        PILL_CONTROL,
        surface === 'white' ? CONTROL_WHITE : CONTROL_SOFT,
        size === 'sm' ? 'h-9 text-[13px]' : 'h-11 text-[14px]',
        'data-disabled:cursor-not-allowed data-disabled:opacity-45',
        'data-invalid:ring-2 data-invalid:ring-inset data-invalid:ring-glaze-coral-500',
        className,
      )}
      {...props}
    >
      {children}
      <BaseSelect.Icon data-slot="select-icon" className="shrink-0 text-glaze-n500">
        <CaretUpDown size={15} weight="bold" />
      </BaseSelect.Icon>
    </BaseSelect.Trigger>
  )
}

export function SelectValue({
  className,
  ...props
}: React.ComponentProps<typeof BaseSelect.Value>) {
  return (
    <BaseSelect.Value
      data-slot="select-value"
      className={cn('truncate font-medium data-placeholder:text-glaze-n500', className)}
      {...props}
    />
  )
}

export interface SelectContentProps
  extends React.ComponentProps<typeof BaseSelect.Popup>,
    Pick<
      React.ComponentProps<typeof BaseSelect.Positioner>,
      'side' | 'sideOffset' | 'align' | 'alignOffset' | 'alignItemWithTrigger'
    > {}

/** 下拉面板。`className` 落在面板上；列表高度用 `[&_[data-slot=select-list]]:max-h-96` 之类覆盖。 */
export function SelectContent({
  side,
  sideOffset = 8,
  align,
  alignOffset,
  alignItemWithTrigger = false,
  className,
  children,
  ...props
}: SelectContentProps) {
  return (
    <BaseSelect.Portal>
      <BaseSelect.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        alignItemWithTrigger={alignItemWithTrigger}
        className="z-50"
      >
        <BaseSelect.Popup
          data-slot="select-content"
          className={cn(
            POPUP_SURFACE,
            POPUP_TRANSITION_CLASS,
            'min-w-(--anchor-width) overflow-hidden p-1.5',
            className,
          )}
          {...props}
        >
          <BaseSelect.List data-slot="select-list" className="max-h-70 overflow-y-auto">
            {children}
          </BaseSelect.List>
        </BaseSelect.Popup>
      </BaseSelect.Positioner>
    </BaseSelect.Portal>
  )
}

export interface SelectItemProps extends React.ComponentProps<typeof BaseSelect.Item> {
  /** 选项文字下方的一行补充信息 */
  description?: React.ReactNode
}

export function SelectItem({ className, children, description, ...props }: SelectItemProps) {
  return (
    <BaseSelect.Item
      data-slot="select-item"
      className={cn(
        'flex cursor-pointer items-center justify-between gap-3 rounded-item px-3 py-2 text-[14px] text-glaze-n900 select-none outline-none',
        'transition-colors duration-150 ease-[cubic-bezier(0.2,0,0,1)]',
        'data-highlighted:bg-glaze-n50',
        'data-selected:bg-glaze-periwinkle-100/70 data-selected:font-semibold data-selected:text-glaze-periwinkle-900',
        'data-disabled:pointer-events-none data-disabled:opacity-40',
        className,
      )}
      {...props}
    >
      <div className="flex min-w-0 flex-col">
        <BaseSelect.ItemText data-slot="select-item-text" className="truncate">
          {children}
        </BaseSelect.ItemText>
        {description != null && (
          <span
            data-slot="select-item-description"
            className="truncate text-[12px] font-normal text-glaze-n600"
          >
            {description}
          </span>
        )}
      </div>
      <BaseSelect.ItemIndicator
        data-slot="select-item-indicator"
        className="shrink-0 text-glaze-periwinkle-700"
      >
        <Check size={15} weight="bold" />
      </BaseSelect.ItemIndicator>
    </BaseSelect.Item>
  )
}

export function SelectGroup({ className, ...props }: React.ComponentProps<typeof BaseSelect.Group>) {
  return <BaseSelect.Group data-slot="select-group" className={className} {...props} />
}

export function SelectLabel({
  className,
  ...props
}: React.ComponentProps<typeof BaseSelect.GroupLabel>) {
  return (
    <BaseSelect.GroupLabel
      data-slot="select-label"
      className={cn(
        'px-3 py-1.5 text-[11px] font-bold tracking-wide text-glaze-n500 uppercase',
        className,
      )}
      {...props}
    />
  )
}

export function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof BaseSelect.Separator>) {
  return (
    <BaseSelect.Separator
      data-slot="select-separator"
      className={cn('my-1 h-px bg-glaze-n150', className)}
      {...props}
    />
  )
}
