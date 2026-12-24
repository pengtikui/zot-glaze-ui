import * as React from 'react'
import { flushSync } from 'react-dom'
import { cn } from 'cn'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

export interface OverflowListProps<Item> extends Omit<React.ComponentProps<'div'>, 'children'> {
  /** Items in display order */
  items: readonly Item[]
  /** Renders one item, both in the row and in the default popup */
  children: (item: Item, index: number) => React.ReactNode
  /** Which side folds first; `middle` keeps the first item and folds the ones after it */
  collapseFrom?: 'start' | 'middle' | 'end'
  /** Items that always stay in the row; the last one shrinks when there is no room */
  minVisible?: number
  /** Unique key of an item; the index by default */
  itemToKey?: (item: Item, index: number) => React.Key
  /** Replaces the +N button and its popup, such as with a Menu that lists the folded items */
  renderOverflow?: (hiddenItems: Item[]) => React.ReactNode
}

interface Layout {
  /** Number of items left in the row */
  visible: number
  /** False until the first measurement */
  measured: boolean
  /** Even `minVisible` items don't fit, so the last one has to shrink */
  tight: boolean
}

/** One row that never wraps: items that don't fit fold into a +N button. */
export function OverflowList<Item>({
  items,
  children,
  collapseFrom = 'end',
  minVisible = 1,
  itemToKey,
  renderOverflow,
  ref,
  className,
  ...props
}: OverflowListProps<Item>) {
  const rootRef = React.useRef<HTMLDivElement | null>(null)
  const count = items.length
  const [layout, setLayout] = React.useState<Layout>({
    visible: count,
    measured: false,
    tight: false,
  })

  // `middle` counts the first item as part of the row, so it needs one item before the fold.
  const visible = Math.min(layout.visible, count)
  const head = collapseFrom === 'end' ? visible : collapseFrom === 'middle' ? Math.min(1, visible) : 0
  const tailStart = count - (visible - head)
  const isHidden = (index: number) => index >= head && index < tailStart
  const shrinkIndex = layout.tight ? (tailStart < count ? count - 1 : head - 1) : -1

  React.useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return
    const measure = () => {
      const style = getComputedStyle(root)
      const gap = parseFloat(style.columnGap) || 0
      const available =
        root.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)
      if (available <= 0) return

      const elements = Array.from(root.children) as HTMLElement[]
      const more = elements.find((element) => element.dataset.slot === 'overflow-list-more')
      const itemWidths = elements
        .filter((element) => element !== more)
        .map((element) => {
          // Layout sizes, unlike getBoundingClientRect, ignore a popup's scale animation
          if (!element.hasAttribute('data-shrink')) return element.offsetWidth
          // A shrunk item has to stop shrinking to tell its natural width
          element.style.flexShrink = '0'
          const width = element.offsetWidth
          element.style.flexShrink = ''
          return width
        })

      const total = itemWidths.reduce((sum, width) => sum + width + gap, -gap)
      const least = Math.min(Math.max(minVisible, 0), itemWidths.length)
      let nextVisible = itemWidths.length
      let tight = false
      if (total > available + 0.5) {
        // Items in the order they are kept
        const kept = itemWidths.map((_, index) => index)
        if (collapseFrom === 'start') kept.reverse()
        else if (collapseFrom === 'middle') kept.push(...kept.splice(1).reverse())
        let used = more?.offsetWidth ?? 0
        nextVisible = 0
        for (const index of kept) {
          used += itemWidths[index] + gap
          if (used > available + 0.5) break
          nextVisible += 1
        }
        tight = nextVisible < least
        nextVisible = Math.max(nextVisible, least)
      }
      setLayout((previous) =>
        previous.measured && previous.visible === nextVisible && previous.tight === tight
          ? previous
          : { visible: nextVisible, measured: true, tight },
      )
    }

    measure()
    // Resize callbacks run before paint; flush so a narrower row never shows one overflowing frame.
    const observer = new ResizeObserver(() => flushSync(measure))
    observer.observe(root)
    for (const element of root.children) observer.observe(element)
    return () => observer.disconnect()
    // Re-measure when an item or the +N button mounts or unmounts
  }, [items, collapseFrom, minVisible, visible < count])

  // An item that folds while focused hands focus to the +N button
  React.useLayoutEffect(() => {
    const root = rootRef.current
    const folded = document.activeElement?.closest('[data-slot=overflow-list-item][data-hidden]')
    if (!folded || folded.parentElement !== root) return
    root
      ?.querySelector<HTMLElement>('[data-slot=overflow-list-more] :is(button, a[href], [tabindex])')
      ?.focus()
  }, [visible])

  const hiddenItems = items.filter((_, index) => isHidden(index))
  const more = hiddenItems.length > 0 && (
    <div key="overflow-list-more" data-slot="overflow-list-more" className="flex shrink-0">
      {renderOverflow ? (
        renderOverflow(hiddenItems)
      ) : (
        <Popover>
          <PopoverTrigger render={<OverflowListCount count={hiddenItems.length} />} />
          <PopoverContent align="end" aria-label="More items" className="flex w-auto max-w-72 flex-row flex-wrap gap-1.5 p-3">
            {items.map((item, index) =>
              isHidden(index) ? (
                <React.Fragment key={itemToKey?.(item, index) ?? index}>
                  {children(item, index)}
                </React.Fragment>
              ) : null,
            )}
          </PopoverContent>
        </Popover>
      )}
    </div>
  )

  const row: React.ReactNode[] = items.map((item, index) => {
    const hidden = isHidden(index)
    return (
      <div
        key={`item-${itemToKey?.(item, index) ?? index}`}
        data-slot="overflow-list-item"
        data-hidden={hidden ? '' : undefined}
        data-shrink={index === shrinkIndex ? '' : undefined}
        inert={hidden}
        className={cn(
          'flex',
          index === shrinkIndex ? 'min-w-0 *:min-w-0 *:truncate' : 'shrink-0',
          // Folded items stay measurable. Fixed, so they never add to a scroll area.
          hidden && 'invisible fixed top-0 left-0',
        )}
      >
        {children(item, index)}
      </div>
    )
  })
  // In reading order, so Tab reaches the +N button where it is drawn
  row.splice(head, 0, more)

  return (
    <div
      data-slot="overflow-list"
      ref={(node) => {
        rootRef.current = node
        if (typeof ref === 'function') return ref(node)
        if (ref) ref.current = node
      }}
      className={cn(
        'flex w-full min-w-0 items-center gap-1.5',
        // Until the row is measured, such as in server HTML, cut it off instead of overflowing
        !layout.measured && 'overflow-hidden',
        className,
      )}
      {...props}
    >
      {row}
    </div>
  )
}

export interface OverflowListCountProps extends React.ComponentProps<'button'> {
  /** Number of folded items */
  count: number
}

/** The +N button. In `renderOverflow`, pass it to a trigger: `<MenuTrigger render={<OverflowListCount count={n} />} />`. */
export function OverflowListCount({ count, className, children, ...props }: OverflowListCountProps) {
  return (
    <button
      type="button"
      data-slot="overflow-list-count"
      aria-label={`${count} more`}
      className={cn(
        'glaze-hit-area [--glaze-hit-size:32px] inline-flex h-6 shrink-0 cursor-pointer items-center justify-center rounded-full bg-glaze-n50 px-2 text-xs font-medium text-glaze-n700 tabular-nums outline-none transition-colors duration-150 ease-[cubic-bezier(0.2,0,0,1)] hover:bg-glaze-n100 hover:text-glaze-n900 focus-visible:ring-2 focus-visible:ring-glaze-accent-500 data-popup-open:bg-glaze-n100 data-popup-open:text-glaze-n900',
        className,
      )}
      {...props}
    >
      {children ?? `+${count}`}
    </button>
  )
}
