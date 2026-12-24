import * as React from 'react'
import { ToggleGroup as BaseToggleGroup } from '@base-ui/react/toggle-group'
import { cn } from 'cn'
import { Toggle, type ToggleProps } from '@/components/ui/toggle'

export interface ToggleGroupProps extends React.ComponentProps<typeof BaseToggleGroup> {
  /** Default size of buttons in the group */
  size?: 'sm' | 'md'
}

const ToggleGroupSizeContext = React.createContext<'sm' | 'md' | undefined>(undefined)

export function ToggleGroup({ size, className, ...props }: ToggleGroupProps) {
  return (
    <ToggleGroupSizeContext.Provider value={size}>
      <BaseToggleGroup
        data-slot="toggle-group"
        data-size={size}
        className={cn('inline-flex items-center gap-1 rounded-full bg-glaze-n50 p-1', className)}
        {...props}
      />
    </ToggleGroupSizeContext.Provider>
  )
}

/** A button in the group; `size` defaults to the ToggleGroup setting. */
export function ToggleGroupItem({ size, ...props }: ToggleProps) {
  const groupSize = React.useContext(ToggleGroupSizeContext)
  return <Toggle data-slot="toggle-group-item" size={size ?? groupSize} {...props} />
}
