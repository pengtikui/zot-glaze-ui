import * as React from 'react'
import { AlertDialog as BaseAlertDialog } from '@base-ui/react/alert-dialog'
import { cn } from 'cn'
import { Button } from '@/components/ui/button'

export type AlertDialogActionProps = React.ComponentProps<typeof Button>

export function AlertDialog(props: React.ComponentProps<typeof BaseAlertDialog.Root>) {
  return <BaseAlertDialog.Root {...props} />
}

export function AlertDialogTrigger(props: React.ComponentProps<typeof BaseAlertDialog.Trigger>) {
  return <BaseAlertDialog.Trigger data-slot="alert-dialog-trigger" {...props} />
}

export function AlertDialogPortal(props: React.ComponentProps<typeof BaseAlertDialog.Portal>) {
  return <BaseAlertDialog.Portal data-slot="alert-dialog-portal" {...props} />
}

export function AlertDialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof BaseAlertDialog.Backdrop>) {
  return (
    <BaseAlertDialog.Backdrop
      data-slot="alert-dialog-overlay"
      className={cn('glaze-dialog-backdrop fixed inset-0 z-50 bg-glaze-scrim', className)}
      {...props}
    />
  )
}

/** Alert dialog panel, 420px max width by default; clicking the backdrop doesn't close it. */
export function AlertDialogContent({
  className,
  ...props
}: React.ComponentProps<typeof BaseAlertDialog.Popup>) {
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <BaseAlertDialog.Viewport
        data-slot="alert-dialog-viewport"
        className="fixed inset-0 z-50 flex flex-col overflow-y-auto p-4"
      >
        <BaseAlertDialog.Popup
          data-slot="alert-dialog-content"
          className={cn(
            'glaze-dialog-popup m-auto w-full max-w-105 shrink-0 rounded-tile bg-glaze-n0 p-6 shadow-glaze-modal outline-none',
            className,
          )}
          {...props}
        />
      </BaseAlertDialog.Viewport>
    </AlertDialogPortal>
  )
}

export function AlertDialogHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div data-slot="alert-dialog-header" className={cn('flex flex-col gap-2', className)} {...props} />
  )
}

export function AlertDialogFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn('mt-6 flex items-center justify-end gap-2', className)}
      {...props}
    />
  )
}

export function AlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof BaseAlertDialog.Title>) {
  return (
    <BaseAlertDialog.Title
      data-slot="alert-dialog-title"
      className={cn('font-glaze-display text-xl font-semibold text-glaze-n900', className)}
      {...props}
    />
  )
}

export function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof BaseAlertDialog.Description>) {
  return (
    <BaseAlertDialog.Description
      data-slot="alert-dialog-description"
      className={cn('text-sm leading-relaxed text-glaze-n700', className)}
      {...props}
    />
  )
}

/** Confirm button; closes the dialog on click. Pass `variant="danger"` for destructive actions. */
export function AlertDialogAction({ variant = 'primary', ...props }: AlertDialogActionProps) {
  return (
    <BaseAlertDialog.Close
      data-slot="alert-dialog-action"
      render={<Button variant={variant} {...props} />}
    />
  )
}

export function AlertDialogCancel({ variant = 'secondary', ...props }: AlertDialogActionProps) {
  return (
    <BaseAlertDialog.Close
      data-slot="alert-dialog-cancel"
      render={<Button variant={variant} {...props} />}
    />
  )
}
