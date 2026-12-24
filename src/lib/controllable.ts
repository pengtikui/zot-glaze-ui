import * as React from 'react'
import type { BaseUIChangeEventDetails, BaseUIGenericEventDetails } from '@base-ui/react/types'

/**
 * Second argument of change callbacks, the same shape Base UI passes: `reason` and `event` tell what
 * caused the change, `cancel()` keeps the current state.
 */
export type ChangeEventDetails<Reason extends string = string> = BaseUIChangeEventDetails<Reason>

/** Second argument of `onValueCommitted` callbacks. A commit is final, so there is no `cancel()`. */
export type CommitEventDetails<Reason extends string = string> = BaseUIGenericEventDetails<Reason>

type EventLike = Event | React.SyntheticEvent

const toNative = (event: EventLike = new Event('glaze')) => ('nativeEvent' in event ? event.nativeEvent : event)

/** Details for a change the component starts itself. Pass the DOM or React event behind it, if there is one. */
export function createChangeEventDetails<Reason extends string>(
  reason: Reason,
  event?: EventLike,
): ChangeEventDetails<Reason> {
  let canceled = false
  let propagates = false
  const details = {
    reason,
    event: toNative(event),
    trigger: undefined,
    cancel() {
      canceled = true
    },
    allowPropagation() {
      propagates = true
    },
    get isCanceled() {
      return canceled
    },
    get isPropagationAllowed() {
      return propagates
    },
  }
  return details as unknown as ChangeEventDetails<Reason>
}

/** Details for something set off by a click or a key; `none` when code did it, without an event. */
export function createPressEventDetails(event?: EventLike) {
  const reason = !event ? 'none' : event.type.startsWith('key') ? 'keyboard' : 'trigger-press'
  return createChangeEventDetails<'trigger-press' | 'keyboard' | 'none'>(reason, event)
}

export function createCommitEventDetails<Reason extends string>(reason: Reason, event?: EventLike) {
  return { reason, event: toNative(event) } as unknown as CommitEventDetails<Reason>
}

/**
 * State that the parent may control. The setter calls `onChange` first and returns false when the
 * change was canceled there.
 */
export function useControllableState<Value, Details extends { isCanceled: boolean }>(
  controlled: Value | undefined,
  initial: Value,
  onChange?: (value: Value, eventDetails: Details) => void,
) {
  const [uncontrolled, setUncontrolled] = React.useState(initial)
  const setValue = React.useCallback(
    (next: Value, eventDetails: Details) => {
      onChange?.(next, eventDetails)
      if (eventDetails.isCanceled) return false
      setUncontrolled(() => next)
      return true
    },
    [onChange],
  )
  return [controlled === undefined ? uncontrolled : controlled, setValue] as const
}

/** One stable ref that points several refs at the same element. */
export function useMergedRefs<T>(...refs: (React.Ref<T> | undefined)[]) {
  return React.useCallback((node: T | null) => {
    const cleanups = refs.map((ref) => {
      if (typeof ref === 'function') return ref(node) ?? (() => ref(null))
      if (!ref) return undefined
      ref.current = node
      return () => {
        ref.current = null
      }
    })
    return () => cleanups.forEach((cleanup) => cleanup?.())
    // The refs themselves are the dependencies; every call passes the same number of them
  }, refs)
}
