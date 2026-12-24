import * as React from 'react'
import { Tabs as BaseTabs } from '@base-ui/react/tabs'
import { cn } from 'cn'

export function Tabs({ className, ...props }: React.ComponentProps<typeof BaseTabs.Root>) {
  return (
    <BaseTabs.Root data-slot="tabs" className={cn('flex flex-col gap-4', className)} {...props} />
  )
}

/** Pill-shaped tab bar; a raised block under the selected tab slides with the selection. */
export function TabsList({
  className,
  children,
  ...props
}: React.ComponentProps<typeof BaseTabs.List>) {
  return (
    <BaseTabs.List
      data-slot="tabs-list"
      className={cn(
        'relative isolate inline-flex w-fit items-center gap-1 rounded-full bg-glaze-n50 p-1',
        className,
      )}
      {...props}
    >
      {children}
      <TabsIndicator />
    </BaseTabs.List>
  )
}

export function TabsIndicator({
  className,
  ...props
}: React.ComponentProps<typeof BaseTabs.Indicator>) {
  return (
    <BaseTabs.Indicator
      data-slot="tabs-indicator"
      className={cn(
        'pointer-events-none absolute top-0 left-0 z-0 rounded-full bg-glaze-raised shadow-glaze-subtle',
        'h-(--active-tab-height) w-(--active-tab-width)',
        '[transform:translate3d(var(--active-tab-left),var(--active-tab-top),0)]',
        'will-change-[transform,width] transition-[transform,width,height] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
        className,
      )}
      {...props}
    />
  )
}

export function TabsTrigger({ className, ...props }: React.ComponentProps<typeof BaseTabs.Tab>) {
  return (
    <BaseTabs.Tab
      data-slot="tabs-trigger"
      className={cn(
        'glaze-hit-area relative z-10 inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium whitespace-nowrap select-none outline-none',
        'transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
        'text-glaze-n700 hover:text-glaze-n900 data-active:text-glaze-n900',
        'focus-visible:ring-2 focus-visible:ring-glaze-accent-500',
        className,
      )}
      {...props}
    />
  )
}

export function TabsContent({ className, ...props }: React.ComponentProps<typeof BaseTabs.Panel>) {
  return (
    <BaseTabs.Panel
      data-slot="tabs-content"
      className={cn('outline-none', className)}
      {...props}
    />
  )
}
