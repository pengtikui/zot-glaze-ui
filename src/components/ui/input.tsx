import * as React from 'react'
import { Input as BaseInput } from '@base-ui/react/input'
import { cn } from 'cn'
import { CONTROL_SOFT, CONTROL_WHITE, PILL_CONTROL } from '@/lib/motion'

export type InputSize = 'sm' | 'md'
export type InputSurface = 'soft' | 'white'

export interface InputProps
  extends Omit<React.ComponentProps<typeof BaseInput>, 'className' | 'size'> {
  /** 底色：soft 放在白卡上，white 放在页面背景上 */
  surface?: InputSurface
  /** 高度：sm 36px，md 44px */
  size?: InputSize
  className?: string
}

const SIZE_CLASS: Record<InputSize, string> = {
  sm: 'h-9 text-[13px]',
  md: 'h-11 text-[14px]',
}

const SURFACE_CLASS: Record<InputSurface, string> = {
  soft: CONTROL_SOFT,
  white: CONTROL_WHITE,
}

export function Input({ surface = 'soft', size = 'md', className, ...props }: InputProps) {
  return (
    <BaseInput
      data-slot="input"
      className={cn(
        'w-full px-4 text-glaze-n900 placeholder:text-glaze-n500',
        SIZE_CLASS[size],
        PILL_CONTROL,
        SURFACE_CLASS[surface],
        'data-invalid:ring-2 data-invalid:ring-inset data-invalid:ring-glaze-coral-500',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export interface InputGroupProps extends React.ComponentProps<'div'> {
  /** 底色：soft 放在白卡上，white 放在页面背景上 */
  surface?: InputSurface
  /** 高度：sm 36px，md 44px */
  size?: InputSize
}

/** 带图标、按钮或文字的输入框外壳，里面放 InputGroupInput 和 InputGroupAddon。 */
export function InputGroup({ surface = 'soft', size = 'md', className, ...props }: InputGroupProps) {
  return (
    <div
      data-slot="input-group"
      role="group"
      className={cn(
        'relative flex w-full items-center gap-2 px-4',
        SIZE_CLASS[size],
        PILL_CONTROL,
        SURFACE_CLASS[surface],
        'has-[[data-slot=input-group-control][data-invalid]]:ring-2 has-[[data-slot=input-group-control][data-invalid]]:ring-inset has-[[data-slot=input-group-control][data-invalid]]:ring-glaze-coral-500',
        'has-[[data-slot=input-group-control]:disabled]:opacity-50',
        className,
      )}
      {...props}
    />
  )
}

export interface InputGroupAddonProps extends React.ComponentProps<'div'> {
  /** 放在输入框前面还是后面 */
  align?: 'inline-start' | 'inline-end'
}

export function InputGroupAddon({
  align = 'inline-start',
  className,
  ...props
}: InputGroupAddonProps) {
  return (
    <div
      data-slot="input-group-addon"
      data-align={align}
      className={cn(
        'flex shrink-0 items-center gap-1 text-glaze-n500',
        align === 'inline-start' ? 'order-first' : 'order-last',
        className,
      )}
      {...props}
    />
  )
}

export function InputGroupInput({
  className,
  ...props
}: Omit<React.ComponentProps<typeof BaseInput>, 'className'> & { className?: string }) {
  return (
    <BaseInput
      data-slot="input-group-control"
      className={cn(
        'h-full w-full min-w-0 flex-1 bg-transparent text-glaze-n900 outline-none placeholder:text-glaze-n500 disabled:cursor-not-allowed',
        className,
      )}
      {...props}
    />
  )
}

export function InputGroupText({ className, ...props }: React.ComponentProps<'span'>) {
  return (
    <span
      data-slot="input-group-text"
      className={cn('flex items-center gap-1 text-[12px] font-semibold text-glaze-n600', className)}
      {...props}
    />
  )
}

export function InputGroupButton({
  className,
  type = 'button',
  ...props
}: React.ComponentProps<'button'>) {
  return (
    <button
      data-slot="input-group-button"
      type={type}
      className={cn(
        'inline-flex h-6 min-w-6 shrink-0 cursor-pointer items-center justify-center gap-1 rounded-full px-1 text-glaze-n500 transition-colors duration-150 ease-[cubic-bezier(0.2,0,0,1)] outline-none hover:bg-glaze-n100 hover:text-glaze-n900 focus-visible:ring-2 focus-visible:ring-glaze-periwinkle-500 disabled:pointer-events-none disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}
