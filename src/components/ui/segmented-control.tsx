import * as React from 'react'
import { Tabs as BaseTabs } from '@base-ui/react/tabs'
import { cn } from 'cn'

export interface SegmentedControlProps<T extends string = string>
  extends Omit<
    React.ComponentProps<typeof BaseTabs.Root>,
    'value' | 'defaultValue' | 'onValueChange' | 'className'
  > {
  /** 选项数据；也可以直接把 SegmentedControlItem 写成 children */
  options?: SegmentedOption<T>[]
  value?: T
  defaultValue?: T
  onValueChange?: (value: T) => void
  size?: 'sm' | 'md'
  /** 放在深色背景上 */
  dark?: boolean
  /** 加在胶囊轨道上，可改宽度、底色、圆角 */
  className?: string
}

export interface SegmentedOption<T extends string = string> {
  value: T
  label: React.ReactNode
  icon?: React.ReactNode
  badge?: React.ReactNode
}

const SegmentedControlContext = React.createContext<{ size: 'sm' | 'md'; dark: boolean }>({
  size: 'md',
  dark: false,
})

/**
 * 分段选择。`options` 生成选项，或者在 children 里写 SegmentedControlItem。
 * 选中项下方的浮起胶囊会自动渲染（`data-slot="segmented-control-indicator"`）。
 */
export function SegmentedControl<T extends string = string>({
  options,
  onValueChange,
  size = 'md',
  dark = false,
  className,
  children,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...props
}: SegmentedControlProps<T>) {
  const context = React.useMemo(() => ({ size, dark }), [size, dark])
  return (
    <SegmentedControlContext.Provider value={context}>
      <BaseTabs.Root
        data-slot="segmented-control-root"
        className="contents"
        onValueChange={onValueChange ? (value) => onValueChange(value as T) : undefined}
        {...props}
      >
        <BaseTabs.List
          data-slot="segmented-control"
          data-size={size}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          className={cn(
            'relative isolate inline-flex w-fit items-center rounded-full p-1',
            dark ? 'glaze-on-dark bg-glaze-n0/12' : 'bg-glaze-n50',
            className,
          )}
        >
          {options?.map((option) => (
            <SegmentedControlItem key={option.value} value={option.value}>
              {option.icon}
              <span>{option.label}</span>
              {option.badge !== undefined && (
                <SegmentedControlBadge>{option.badge}</SegmentedControlBadge>
              )}
            </SegmentedControlItem>
          ))}
          {children}
          <SegmentedControlIndicator />
        </BaseTabs.List>
      </BaseTabs.Root>
    </SegmentedControlContext.Provider>
  )
}

export function SegmentedControlItem({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.Tab>) {
  const { size, dark } = React.useContext(SegmentedControlContext)
  return (
    <BaseTabs.Tab
      data-slot="segmented-control-item"
      className={cn(
        'relative z-10 inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full font-semibold whitespace-nowrap select-none outline-none',
        'transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
        size === 'sm' ? 'h-7 px-3 text-[12px]' : 'h-8 px-4 text-[13px]',
        dark
          ? 'text-glaze-n0/75 hover:text-glaze-n0 data-active:text-glaze-n900'
          : 'text-glaze-n700 hover:text-glaze-n900 data-active:text-glaze-n900',
        className,
      )}
      {...props}
    />
  )
}

/** 选项右侧的计数 */
export function SegmentedControlBadge({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="segmented-control-badge"
      className={cn(
        'rounded-full bg-glaze-n50 px-1.5 py-0.5 text-[10px] font-bold text-glaze-n700',
        className,
      )}
      {...props}
    />
  )
}

function SegmentedControlIndicator() {
  return (
    <BaseTabs.Indicator
      data-slot="segmented-control-indicator"
      className={cn(
        'pointer-events-none absolute top-0 left-0 z-0 rounded-full bg-glaze-raised shadow-glaze-subtle',
        'h-(--active-tab-height) w-(--active-tab-width)',
        '[transform:translate3d(var(--active-tab-left),var(--active-tab-top),0)]',
        'will-change-[transform,width] transition-[transform,width,height] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
      )}
    />
  )
}
