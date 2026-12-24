import * as React from 'react'
import { Autocomplete as BaseAutocomplete } from '@base-ui/react/autocomplete'
import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react'
import { cn } from 'cn'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  type InputSize,
  type InputSurface,
} from '@/components/ui/input'
import { POPUP_SURFACE, POPUP_TRANSITION_CLASS } from '@/lib/motion'

export interface AutocompleteInputProps
  extends Omit<React.ComponentProps<typeof BaseAutocomplete.Input>, 'className' | 'size'> {
  /** Goes on the input shell */
  className?: string
  /** Background: soft on white cards, white on the page background */
  surface?: InputSurface
  /** Height: sm 32px, md 40px */
  size?: InputSize
  /** Search icon on the left */
  showIcon?: boolean
  /** Clear button on the right when there is input */
  showClear?: boolean
}

/** Autocomplete root; renders no DOM. */
export const Autocomplete = BaseAutocomplete.Root

/** Input with a search icon. `className` goes on the shell, other props go on the input. */
export function AutocompleteInput({
  className,
  surface = 'soft',
  size = 'md',
  showIcon = true,
  showClear = false,
  children,
  disabled,
  ...props
}: AutocompleteInputProps) {
  return (
    <BaseAutocomplete.InputGroup
      render={
        <InputGroup
          data-slot="autocomplete-input"
          surface={surface}
          size={size}
          className={className}
        />
      }
    >
      {showIcon && (
        <InputGroupAddon>
          <MagnifyingGlassIcon size={15} />
        </InputGroupAddon>
      )}
      <BaseAutocomplete.Input render={<InputGroupInput />} disabled={disabled} {...props} />
      {showClear && (
        <InputGroupAddon align="inline-end">
          <AutocompleteClear disabled={disabled} />
        </InputGroupAddon>
      )}
      {children}
    </BaseAutocomplete.InputGroup>
  )
}

export function AutocompleteClear({
  className,
  children,
  ...props
}: React.ComponentProps<typeof BaseAutocomplete.Clear>) {
  return (
    <BaseAutocomplete.Clear
      data-slot="autocomplete-clear"
      aria-label="Clear"
      className={cn(
        'glaze-hit-area [--glaze-hit-size:32px] inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-glaze-n500 transition-colors duration-150 ease-[cubic-bezier(0.2,0,0,1)] hover:bg-glaze-n100 hover:text-glaze-n900 disabled:pointer-events-none disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {children ?? <XIcon size={14} weight="bold" />}
    </BaseAutocomplete.Clear>
  )
}

export interface AutocompleteContentProps
  extends React.ComponentProps<typeof BaseAutocomplete.Popup>,
    Pick<
      React.ComponentProps<typeof BaseAutocomplete.Positioner>,
      'side' | 'sideOffset' | 'align' | 'alignOffset' | 'anchor'
    > {}

/** Suggestion panel. `className` goes on the panel. */
export function AutocompleteContent({
  side,
  sideOffset = 8,
  align,
  alignOffset,
  anchor,
  className,
  ...props
}: AutocompleteContentProps) {
  return (
    <BaseAutocomplete.Portal>
      <BaseAutocomplete.Positioner
        side={side}
        sideOffset={sideOffset}
        align={align}
        alignOffset={alignOffset}
        anchor={anchor}
        className="z-50"
      >
        <BaseAutocomplete.Popup
          data-slot="autocomplete-content"
          className={cn(
            POPUP_SURFACE,
            POPUP_TRANSITION_CLASS,
            'w-(--anchor-width) overflow-hidden p-1.5',
            className,
          )}
          {...props}
        />
      </BaseAutocomplete.Positioner>
    </BaseAutocomplete.Portal>
  )
}

export function AutocompleteList({
  className,
  ...props
}: React.ComponentProps<typeof BaseAutocomplete.List>) {
  return (
    <BaseAutocomplete.List
      data-slot="autocomplete-list"
      className={cn('max-h-55 overflow-y-auto', className)}
      {...props}
    />
  )
}

export function AutocompleteEmpty({
  className,
  ...props
}: React.ComponentProps<typeof BaseAutocomplete.Empty>) {
  return (
    <BaseAutocomplete.Empty
      data-slot="autocomplete-empty"
      className={cn('px-3 py-4 text-center text-sm text-glaze-n600 empty:hidden', className)}
      {...props}
    />
  )
}

export function AutocompleteItem({
  className,
  ...props
}: React.ComponentProps<typeof BaseAutocomplete.Item>) {
  return (
    <BaseAutocomplete.Item
      data-slot="autocomplete-item"
      className={cn(
        'cursor-pointer rounded-item px-3 py-2 text-sm text-glaze-n900 select-none outline-none transition-colors duration-150 ease-[cubic-bezier(0.2,0,0,1)] data-highlighted:bg-glaze-n50 data-disabled:pointer-events-none data-disabled:opacity-40',
        className,
      )}
      {...props}
    />
  )
}

export function AutocompleteGroup({
  className,
  ...props
}: React.ComponentProps<typeof BaseAutocomplete.Group>) {
  return <BaseAutocomplete.Group data-slot="autocomplete-group" className={className} {...props} />
}

export function AutocompleteLabel({
  className,
  ...props
}: React.ComponentProps<typeof BaseAutocomplete.GroupLabel>) {
  return (
    <BaseAutocomplete.GroupLabel
      data-slot="autocomplete-label"
      className={cn(
        'px-3 py-1.5 text-xs font-medium tracking-wide text-glaze-n600 uppercase',
        className,
      )}
      {...props}
    />
  )
}

export function AutocompleteSeparator({
  className,
  ...props
}: React.ComponentProps<typeof BaseAutocomplete.Separator>) {
  return (
    <BaseAutocomplete.Separator
      data-slot="autocomplete-separator"
      className={cn('my-1 h-px bg-glaze-n150', className)}
      {...props}
    />
  )
}

export function AutocompleteCollection(
  props: React.ComponentProps<typeof BaseAutocomplete.Collection>,
) {
  return <BaseAutocomplete.Collection {...props} />
}
