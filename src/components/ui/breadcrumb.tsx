import * as React from 'react'
import { useRender } from '@base-ui/react/use-render'
import { CaretRightIcon, DotsThreeIcon } from '@phosphor-icons/react'
import { cn } from 'cn'

export interface BreadcrumbProps extends React.ComponentProps<'nav'> {
  /** Screen reader label */
  'aria-label'?: string
}

export function Breadcrumb({ 'aria-label': ariaLabel = 'Breadcrumb', ...props }: BreadcrumbProps) {
  return <nav data-slot="breadcrumb" aria-label={ariaLabel} {...props} />
}

export function BreadcrumbList({ className, ...props }: React.ComponentProps<'ol'>) {
  return (
    <ol
      data-slot="breadcrumb-list"
      className={cn(
        'm-0 flex flex-wrap items-center gap-1.5 p-0 text-sm text-glaze-n600 list-none',
        className,
      )}
      {...props}
    />
  )
}

export function BreadcrumbItem({ className, ...props }: React.ComponentProps<'li'>) {
  return (
    <li
      data-slot="breadcrumb-item"
      className={cn('inline-flex min-w-0 items-center gap-1.5', className)}
      {...props}
    />
  )
}

export interface BreadcrumbLinkProps extends useRender.ComponentProps<'a'> {}

/** Clickable breadcrumb item; with a router or button use `render={<button onClick={…} />}`. */
export function BreadcrumbLink({ render, className, ...props }: BreadcrumbLinkProps) {
  return useRender({
    defaultTagName: 'a',
    render,
    props: {
      'data-slot': 'breadcrumb-link',
      className: cn(
        'inline-flex cursor-pointer items-center gap-1.5 truncate font-medium text-glaze-n600 no-underline transition-colors duration-150 outline-none hover:text-glaze-n900 focus-visible:rounded-full focus-visible:ring-2 focus-visible:ring-glaze-accent-500',
        className,
      ),
      ...props,
    },
  })
}

export function BreadcrumbPage({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="breadcrumb-page"
      role="link"
      aria-disabled="true"
      aria-current="page"
      className={cn(
        'inline-flex min-w-0 items-center gap-1.5 truncate font-glaze-display font-semibold text-glaze-n900',
        className,
      )}
      {...props}
    />
  )
}

export function BreadcrumbSeparator({
  children,
  className,
  ...props
}: React.ComponentProps<'li'>) {
  return (
    <li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      className={cn('inline-flex shrink-0 items-center text-glaze-n300', className)}
      {...props}
    >
      {children ?? <CaretRightIcon size={14} weight="bold" />}
    </li>
  )
}

export function BreadcrumbEllipsis({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="breadcrumb-ellipsis"
      role="presentation"
      aria-hidden="true"
      className={cn(
        'inline-flex h-6 w-6 items-center justify-center rounded-full text-glaze-n500',
        className,
      )}
      {...props}
    >
      <DotsThreeIcon size={16} weight="bold" />
      <span className="sr-only">More</span>
    </span>
  )
}
