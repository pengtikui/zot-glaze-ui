import * as React from 'react'
import { useRender } from '@base-ui/react/use-render'
import {
  CaretDoubleLeftIcon,
  CaretDoubleRightIcon,
  CaretLeftIcon,
  CaretRightIcon,
  DotsThreeIcon,
} from '@phosphor-icons/react'
import { cn } from 'cn'
import { PRESS_CLASS } from '@/lib/motion'

export type PaginationSize = 'sm' | 'md'

export interface PaginationProps extends React.ComponentProps<'nav'> {
  /** Page button size */
  size?: PaginationSize
}

const PaginationContext = React.createContext<PaginationSize>('sm')

export function Pagination({
  size = 'sm',
  'aria-label': ariaLabel = 'Pagination',
  className,
  ...props
}: PaginationProps) {
  return (
    <PaginationContext.Provider value={size}>
      <nav
        data-slot="pagination"
        data-size={size}
        role="navigation"
        aria-label={ariaLabel}
        className={cn('flex items-center justify-center', className)}
        {...props}
      />
    </PaginationContext.Provider>
  )
}

export function PaginationContent({ className, ...props }: React.ComponentProps<'ul'>) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn('m-0 flex flex-row flex-wrap items-center justify-center gap-1 p-0 list-none', className)}
      {...props}
    />
  )
}

export function PaginationItem({ className, ...props }: React.ComponentProps<'li'>) {
  return <li data-slot="pagination-item" className={cn('inline-flex', className)} {...props} />
}

export interface PaginationLinkProps extends useRender.ComponentProps<'button'> {
  /** Whether this is the current page */
  active?: boolean
  /** Overrides the size of the parent Pagination */
  size?: PaginationSize
}

const LINK_SIZE_CLASSES: Record<PaginationSize, string> = {
  sm: 'h-8 min-w-8 px-2 text-xs',
  md: 'h-9 min-w-9 px-2.5 text-sm',
}

/** Page button; for links pass `render={<a href="…" />}`. */
export function PaginationLink({
  active = false,
  size: sizeProp,
  render,
  className,
  ...props
}: PaginationLinkProps) {
  const ctxSize = React.useContext(PaginationContext)
  const size = sizeProp ?? ctxSize

  return useRender({
    defaultTagName: 'button',
    render,
    props: {
      type: render ? undefined : 'button',
      'data-slot': 'pagination-link',
      'data-active': active ? '' : undefined,
      'aria-current': active ? 'page' : undefined,
      className: cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full font-sans font-medium tabular-nums no-underline select-none outline-none',
        PRESS_CLASS,
        'focus-visible:ring-2 focus-visible:ring-glaze-accent-500',
        'disabled:pointer-events-none disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-40',
        LINK_SIZE_CLASSES[size],
        active
          ? 'bg-glaze-inverse text-glaze-on-inverse'
          : 'bg-transparent text-glaze-n700 hover:bg-glaze-n50 hover:text-glaze-n900',
        className,
      ),
      ...props,
    },
  })
}

const NAV_BUTTON_BASE = cn(
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full bg-glaze-n25 font-sans font-medium text-glaze-n700 no-underline select-none outline-none',
  PRESS_CLASS,
  'hover:bg-glaze-n100 hover:text-glaze-n900 focus-visible:ring-2 focus-visible:ring-glaze-accent-500',
  'disabled:pointer-events-none disabled:opacity-40 aria-disabled:pointer-events-none aria-disabled:opacity-40',
)

export interface PaginationNavButtonProps extends useRender.ComponentProps<'button'> {
  /** Button size; follows Pagination's size when omitted */
  size?: PaginationSize
}

function renderNavButton(
  slot: string,
  defaultLabel: string,
  icon: React.ReactNode,
  { size: sizeProp, render, className, children, ...props }: PaginationNavButtonProps,
  iconAfter = false,
) {
  const ctxSize = React.useContext(PaginationContext)
  const size = sizeProp ?? ctxSize
  const hasLabel = children !== undefined && children !== null && children !== false
  const iconOnlyClass = size === 'md' ? 'h-9 w-9 p-0' : 'h-8 w-8 p-0'
  const labeledClass = size === 'md' ? 'h-9 px-3 text-sm' : 'h-8 px-2.5 text-xs'

  return useRender({
    defaultTagName: 'button',
    render,
    props: {
      type: render ? undefined : 'button',
      'data-slot': slot,
      'aria-label': hasLabel ? undefined : defaultLabel,
      className: cn(NAV_BUTTON_BASE, hasLabel ? labeledClass : iconOnlyClass, className),
      children: hasLabel ? (
        iconAfter ? (
          <>
            {children}
            {icon}
          </>
        ) : (
          <>
            {icon}
            {children}
          </>
        )
      ) : (
        icon
      ),
      ...props,
    },
  })
}

export function PaginationPrevious(props: PaginationNavButtonProps) {
  return renderNavButton(
    'pagination-previous',
    'Previous page',
    <CaretLeftIcon size={14} weight="bold" />,
    props,
  )
}

export function PaginationNext(props: PaginationNavButtonProps) {
  return renderNavButton(
    'pagination-next',
    'Next page',
    <CaretRightIcon size={14} weight="bold" />,
    props,
    true,
  )
}

export function PaginationFirst(props: PaginationNavButtonProps) {
  return renderNavButton(
    'pagination-first',
    'First page',
    <CaretDoubleLeftIcon size={14} weight="bold" />,
    props,
  )
}

export function PaginationLast(props: PaginationNavButtonProps) {
  return renderNavButton(
    'pagination-last',
    'Last page',
    <CaretDoubleRightIcon size={14} weight="bold" />,
    props,
    true,
  )
}

export function PaginationEllipsis({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="pagination-ellipsis"
      aria-hidden="true"
      className={cn(
        'inline-flex h-8 w-7 items-center justify-center text-glaze-n500 select-none',
        className,
      )}
      {...props}
    >
      <DotsThreeIcon size={16} weight="bold" />
      <span className="sr-only">More pages</span>
    </span>
  )
}

/**
 * Computes the visible page sequence with ellipses (1-based), e.g. `[1, 'ellipsis', 4, 5, 6, 'ellipsis', 12]`.
 */
export function getPaginationRange(
  page: number,
  totalPages: number,
  siblingCount = 1,
): (number | 'ellipsis')[] {
  const total = Math.max(1, totalPages)
  const current = Math.min(Math.max(1, page), total)
  const maxVisible = siblingCount * 2 + 3

  if (total <= maxVisible) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }

  const items: (number | 'ellipsis')[] = [1]
  const start = Math.max(2, current - siblingCount)
  const end = Math.min(total - 1, current + siblingCount)

  if (start > 2) items.push('ellipsis')
  for (let p = start; p <= end; p++) items.push(p)
  if (end < total - 1) items.push('ellipsis')
  items.push(total)

  return items
}
