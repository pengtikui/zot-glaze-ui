import * as React from 'react'
import { Field as BaseField } from '@base-ui/react/field'
import { cn } from 'cn'

export interface FieldProps extends React.ComponentProps<typeof BaseField.Root> {
  /** Layout: vertical puts the label on top, horizontal puts label and control on one row (checkboxes, switches) */
  orientation?: 'vertical' | 'horizontal'
}

export function Field({ orientation = 'vertical', className, ...props }: FieldProps) {
  return (
    <BaseField.Root
      data-slot="field"
      data-orientation={orientation}
      className={cn(
        'flex w-full gap-1.5',
        orientation === 'horizontal' ? 'flex-row items-center gap-3' : 'flex-col',
        className,
      )}
      {...props}
    />
  )
}

export function FieldLabel({ className, ...props }: React.ComponentProps<typeof BaseField.Label>) {
  return (
    <BaseField.Label
      data-slot="field-label"
      className={cn('text-sm font-semibold text-glaze-n900', className)}
      {...props}
    />
  )
}

export function FieldDescription({
  className,
  ...props
}: React.ComponentProps<typeof BaseField.Description>) {
  return (
    <BaseField.Description
      data-slot="field-description"
      className={cn('text-xs text-glaze-n600', className)}
      {...props}
    />
  )
}

export function FieldError({ className, ...props }: React.ComponentProps<typeof BaseField.Error>) {
  return (
    <BaseField.Error
      data-slot="field-error"
      className={cn('text-xs font-medium text-glaze-coral-700', className)}
      {...props}
    />
  )
}

/** Unstyled native input wired to Field validation and accessibility; for a styled one, use Glaze's Input directly. */
export function FieldControl(props: React.ComponentProps<typeof BaseField.Control>) {
  return <BaseField.Control data-slot="field-control" {...props} />
}

/** A vertical stack of Fields. */
export function FieldGroup({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="field-group"
      className={cn('flex w-full flex-col gap-4', className)}
      {...props}
    />
  )
}

/** Column holding the label and description in a horizontal Field. */
export function FieldContent({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="field-content"
      className={cn('flex min-w-0 flex-1 flex-col gap-0.5', className)}
      {...props}
    />
  )
}

export function FieldSeparator({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="field-separator"
      role="separator"
      className={cn('h-px w-full bg-glaze-n150', className)}
      {...props}
    />
  )
}
