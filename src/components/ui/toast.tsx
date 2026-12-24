import * as React from 'react'
import { Toast as BaseToast } from '@base-ui/react/toast'
import type {
  ToastManager,
  ToastManagerAddOptions,
  ToastManagerPositionerProps,
  ToastManagerUpdateOptions,
  ToastObject,
} from '@base-ui/react/toast'
import {
  CheckCircleIcon,
  CircleNotchIcon,
  InfoIcon,
  WarningIcon,
  WarningCircleIcon,
  XIcon,
} from '@phosphor-icons/react'
import { cn } from 'cn'
import { SEMANTIC_TOKENS, type Status } from '@/lib/tokens'
import { PRESS_CLASS } from '@/lib/motion'

/** The 6 docking positions of the toast viewport on screen (follows Base UI's "Custom position" pattern, CSS driven by `data-position`). */
export type ToastPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'

export type ToastSwipeDirection = 'up' | 'down' | 'left' | 'right'

/** Side of the anchored toast relative to its anchor element */
export type ToastAnchorSide = 'top' | 'bottom' | 'left' | 'right'

/** Alignment of the anchored toast relative to its anchor element */
export type ToastAnchorAlign = 'start' | 'center' | 'end'

/** 5 semantic statuses + `loading` (shows a spinner and pauses the auto-close timer). */
export type ToastStatus = Status | 'loading'

export interface ToastData {
  status?: ToastStatus
  /** Whether clicking the action button closes the toast, `true` by default */
  closeOnAction?: boolean
  /** Goes on this toast's root element */
  className?: string
}

export const TOAST_POSITIONS: ToastPosition[] = [
  'top-left',
  'top-center',
  'top-right',
  'bottom-left',
  'bottom-center',
  'bottom-right',
]

const DEFAULT_SWIPE: Record<ToastPosition, ToastSwipeDirection[]> = {
  'top-left': ['up', 'left'],
  'top-center': ['up'],
  'top-right': ['up', 'right'],
  'bottom-left': ['down', 'left'],
  'bottom-center': ['down'],
  'bottom-right': ['down', 'right'],
}

type ManagerLike = Pick<ToastManager<ToastData>, 'add' | 'close' | 'update' | 'promise'>

const ToasterContext = React.createContext<Toaster | null>(null)
const AnchoredToastContext = React.createContext<Toaster | null>(null)

interface ViewportRegistryEntry {
  owner: symbol | null
  listeners: Map<symbol, (isOwner: boolean) => void>
}

const managerViewportRegistry = new WeakMap<ToastManager<any>, ViewportRegistryEntry>()
let nextViewportLayer = 60

function useIsViewportOwner(manager?: ToastManager<any>) {
  const tokenRef = React.useRef<symbol | null>(null)
  if (!tokenRef.current) tokenRef.current = Symbol('toast-viewport')
  const [isOwner, setIsOwner] = React.useState(!manager)

  React.useEffect(() => {
    if (!manager) {
      setIsOwner(true)
      return
    }
    const token = tokenRef.current!
    let entry = managerViewportRegistry.get(manager)
    if (!entry) {
      entry = { owner: null, listeners: new Map() }
      managerViewportRegistry.set(manager, entry)
    }
    entry.listeners.set(token, setIsOwner)
    if (entry.owner === null) {
      entry.owner = token
    }
    setIsOwner(entry.owner === token)

    return () => {
      entry!.listeners.delete(token)
      if (entry!.owner === token) {
        const nextEntry = entry!.listeners.entries().next()
        if (!nextEntry.done) {
          const [nextToken, notifyNext] = nextEntry.value
          entry!.owner = nextToken
          notifyNext(true)
        } else {
          entry!.owner = null
          managerViewportRegistry.delete(manager)
        }
      }
    }
  }, [manager])

  return isOwner
}

export interface ToastProviderProps {
  /** App content that can show toasts */
  children?: React.ReactNode
  /**
   * Docking position of the toast viewport; also sets the enter direction, stacking direction and default swipe-to-close direction.
   * @default 'bottom-right'
   */
  position?: ToastPosition
  /**
   * Max number of visible toasts; older ones beyond that get `data-limited` and fade out.
   * @default 4
   */
  limit?: number
  /**
   * Default auto-close duration (ms); `0` disables auto-close.
   * @default 4200
   */
  timeout?: number
  /** Custom swipe-to-close directions; derived from `position` by default (e.g. `top-right` → `['up', 'right']`). */
  swipeDirection?: ToastSwipeDirection | ToastSwipeDirection[]
  /** Global toaster created by `createToaster()`, for triggering toasts outside components */
  toastManager?: GlobalToaster
  /** Accessible name of the close button */
  closeLabel?: string
  /** Goes on the toast viewport */
  className?: string
}

export function ToastProvider({
  children,
  position = 'bottom-right',
  limit = 4,
  timeout = 4200,
  swipeDirection,
  toastManager,
  closeLabel = 'Dismiss notification',
  className,
}: ToastProviderProps) {
  const manager = toastManager?.manager
  const isViewportOwner = useIsViewportOwner(manager)
  const sharedToaster = React.useMemo(
    () => (manager ? buildToaster(manager) : null),
    [manager],
  )
  const anchoredToaster = React.useMemo(() => createToaster(), [])

  return (
    <BaseToast.Provider
      limit={limit}
      timeout={timeout}
      toastManager={isViewportOwner ? manager : undefined}
    >
      <ToasterContext.Provider value={sharedToaster}>
        <AnchoredToastContext.Provider value={anchoredToaster}>
          {children}
        </AnchoredToastContext.Provider>
      </ToasterContext.Provider>
      {isViewportOwner && (
        <ToastViewport
          position={position}
          swipeDirection={swipeDirection ?? DEFAULT_SWIPE[position]}
          closeLabel={closeLabel}
          className={className}
        />
      )}
      <AnchoredToastProvider toastManager={anchoredToaster} />
    </BaseToast.Provider>
  )
}

export interface AnchoredToastProviderProps {
  /** Content that shows toasts through this provider */
  children?: React.ReactNode
  /**
   * Max number of visible anchored toasts.
   * @default 3
   */
  limit?: number
  /**
   * Default auto-close duration of anchored toasts (ms); `0` disables auto-close.
   * @default 2600
   */
  timeout?: number
  /** Standalone anchored toaster created by `createToaster()` */
  toastManager?: GlobalToaster
  /** Goes on the anchored toast viewport */
  className?: string
}

/**
 * Standalone anchored toast provider (follows Base UI Anchored Toasts, built on `Toast.Positioner`).
 * `<ToastProvider>` already includes a default instance, so usually just use `useAnchoredToast()`; mount this separately for a custom timeout, limit or global instance.
 */
export function AnchoredToastProvider({
  children,
  limit = 3,
  timeout = 2600,
  toastManager,
  className,
}: AnchoredToastProviderProps) {
  const fallbackToaster = React.useMemo(() => createToaster(), [])
  const resolvedToaster = toastManager ?? fallbackToaster

  return (
    <BaseToast.Provider limit={limit} timeout={timeout} toastManager={resolvedToaster.manager}>
      {children ? (
        <AnchoredToastContext.Provider value={resolvedToaster}>
          {children}
        </AnchoredToastContext.Provider>
      ) : null}
      <AnchoredToastViewport className={className} />
    </BaseToast.Provider>
  )
}

function resolveStatus(toast: ToastObject<ToastData>): ToastStatus {
  if (toast.type === 'loading') return 'loading'
  return toast.data?.status ?? 'info'
}

function resolveBump(toast: ToastObject<ToastData>, status: ToastStatus): 'a' | 'b' | undefined {
  if (!toast.updateKey || toast.updateKey <= 0 || status === 'loading') return undefined
  return toast.updateKey % 2 === 1 ? 'a' : 'b'
}

const STATUS_ICON = {
  normal: CheckCircleIcon,
  warning: WarningIcon,
  error: WarningCircleIcon,
  info: InfoIcon,
  disabled: InfoIcon,
} as const

function ToastViewport({
  position,
  swipeDirection,
  closeLabel,
  className,
}: {
  position: ToastPosition
  swipeDirection: ToastSwipeDirection | ToastSwipeDirection[]
  closeLabel: string
  className?: string
}) {
  const { toasts, close } = BaseToast.useToastManager<ToastData>()
  const [layer, setLayer] = React.useState(60)
  const frontKey = toasts[0] ? `${toasts[0].id}:${toasts[0].updateKey ?? 0}` : null
  const prevFrontKeyRef = React.useRef<string | null>(null)

  React.useEffect(() => {
    if (frontKey && frontKey !== prevFrontKeyRef.current) {
      nextViewportLayer += 1
      setLayer(nextViewportLayer)
    }
    prevFrontKeyRef.current = frontKey
  }, [frontKey])

  return (
    <BaseToast.Portal>
      <BaseToast.Viewport
        data-slot="toast-viewport"
        data-position={position}
        style={{ zIndex: layer }}
        className={cn('glaze-toast-viewport', className)}
      >
        {toasts.map((toast) => {
          const status = resolveStatus(toast)
          const token = SEMANTIC_TOKENS[status === 'loading' ? 'info' : status]
          const Icon = status === 'loading' ? CircleNotchIcon : STATUS_ICON[status]
          const bump = resolveBump(toast, status)
          const { onClick: onActionClick, ...actionProps } = toast.actionProps ?? {}
          const hasDetails = Boolean(toast.description || toast.actionProps)

          return (
            <BaseToast.Root
              key={toast.id}
              toast={toast}
              swipeDirection={swipeDirection}
              data-slot="toast"
              data-status={status}
              data-bump={bump}
              className={cn('glaze-toast-root', toast.data?.className)}
            >
              <BaseToast.Content
                data-slot="toast-content"
                className={cn(
                  'glaze-toast-content flex gap-3',
                  hasDetails ? 'items-start' : 'items-center',
                )}
              >
                <span
                  data-slot="toast-icon"
                  className={cn(
                    'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full',
                    hasDetails && 'mt-0.5',
                  )}
                  style={{ backgroundColor: token.pillBg, color: token.ink }}
                >
                  <Icon
                    size={17}
                    weight={status === 'loading' ? 'bold' : 'fill'}
                    className={status === 'loading' ? 'animate-spin' : undefined}
                  />
                </span>
                <div className="min-w-0 flex-1">
                  {toast.title && (
                    <BaseToast.Title
                      data-slot="toast-title"
                      className="text-sm font-semibold leading-snug text-glaze-n900"
                    >
                      {toast.title}
                    </BaseToast.Title>
                  )}
                  {toast.description && (
                    <BaseToast.Description
                      data-slot="toast-description"
                      className={cn(
                        'text-xs leading-relaxed text-glaze-n600',
                        toast.title && 'mt-0.5',
                      )}
                    >
                      {toast.description}
                    </BaseToast.Description>
                  )}
                  {toast.actionProps && (
                    <BaseToast.Action
                      data-slot="toast-action"
                      {...actionProps}
                      onClick={(event) => {
                        onActionClick?.(event)
                        if (toast.data?.closeOnAction !== false) close(toast.id)
                      }}
                      className={cn(
                        'mt-2 inline-flex cursor-pointer items-center rounded-full bg-glaze-n50 px-3 py-1 text-xs font-medium text-glaze-n900 hover:bg-glaze-n100',
                        PRESS_CLASS,
                      )}
                    />
                  )}
                </div>
                <BaseToast.Close
                  data-slot="toast-close"
                  aria-label={closeLabel}
                  className={cn(
                    'glaze-hit-area inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-glaze-n500 hover:bg-glaze-n50 hover:text-glaze-n900',
                    PRESS_CLASS,
                  )}
                >
                  <XIcon size={14} weight="bold" />
                </BaseToast.Close>
              </BaseToast.Content>
            </BaseToast.Root>
          )
        })}
      </BaseToast.Viewport>
    </BaseToast.Portal>
  )
}

function AnchoredToastViewport({ className }: { className?: string }) {
  const { toasts, close } = BaseToast.useToastManager<ToastData>()

  return (
    <BaseToast.Portal>
      <BaseToast.Viewport
        data-slot="toast-viewport"
        className={cn('glaze-toast-anchored-viewport', className)}
      >
        {toasts.map((toast) => {
          const status = resolveStatus(toast)
          const token = SEMANTIC_TOKENS[status === 'loading' ? 'info' : status]
          const Icon = status === 'loading' ? CircleNotchIcon : STATUS_ICON[status]
          const bump = resolveBump(toast, status)
          const { onClick: onActionClick, ...actionProps } = toast.actionProps ?? {}
          const sideOffset = toast.positionerProps?.sideOffset ?? 8

          return (
            <BaseToast.Positioner
              key={toast.id}
              toast={toast}
              sideOffset={sideOffset}
              className="glaze-toast-positioner"
            >
              <BaseToast.Root
                toast={toast}
                data-slot="toast"
                data-status={status}
                data-bump={bump}
                className={cn('glaze-toast-anchored-root', toast.data?.className)}
              >
                <BaseToast.Content data-slot="toast-content" className="glaze-toast-content flex items-center gap-2.5">
                  <span
                    data-slot="toast-icon"
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                    style={{ backgroundColor: token.pillBg, color: token.ink }}
                  >
                    <Icon
                      size={14}
                      weight={status === 'loading' ? 'bold' : 'fill'}
                      className={status === 'loading' ? 'animate-spin' : undefined}
                    />
                  </span>
                  <div className="min-w-0 flex-1">
                    {toast.title && (
                      <BaseToast.Title data-slot="toast-title" className="text-sm font-semibold leading-snug text-glaze-n900">
                        {toast.title}
                      </BaseToast.Title>
                    )}
                    {toast.description && (
                      <BaseToast.Description data-slot="toast-description" className="mt-0.5 text-xs leading-snug text-glaze-n600">
                        {toast.description}
                      </BaseToast.Description>
                    )}
                  </div>
                  {toast.actionProps && (
                    <BaseToast.Action
                      data-slot="toast-action"
                      {...actionProps}
                      onClick={(event) => {
                        onActionClick?.(event)
                        if (toast.data?.closeOnAction !== false) close(toast.id)
                      }}
                      className={cn(
                        'inline-flex shrink-0 cursor-pointer items-center rounded-full bg-glaze-n50 px-2.5 py-1 text-xs font-medium text-glaze-n900 hover:bg-glaze-n100',
                        PRESS_CLASS,
                      )}
                    />
                  )}
                </BaseToast.Content>
              </BaseToast.Root>
            </BaseToast.Positioner>
          )
        })}
      </BaseToast.Viewport>
    </BaseToast.Portal>
  )
}

export interface NotifyOptions {
  /** Toast title */
  title: React.ReactNode
  /** Goes on this toast's root element */
  className?: string
  /** Toast description; any ReactNode */
  description?: React.ReactNode
  /**
   * Semantic status; `loading` shows a spinner and pauses auto-close until it is `update`d to another status.
   * @default 'info'
   */
  status?: ToastStatus
  /** Custom ID: an existing ID updates that toast in place, resets its timer and plays a scale nudge (dedupe / upsert). */
  id?: string
  /** Auto-close duration of this toast (ms); `0` keeps it until closed manually; inherits `ToastProvider.timeout` by default. */
  timeout?: number
  /**
   * Screen reader priority: `low` announces politely (polite), `high` interrupts immediately (assertive).
   * @default 'low'
   */
  priority?: 'low' | 'high'
  /** Action button label (e.g. "Undo") */
  actionLabel?: React.ReactNode
  /** Called when the action button is clicked */
  onAction?: () => void
  /**
   * Whether clicking the action button closes this toast.
   * @default true
   */
  closeOnAction?: boolean
  /** Fired when the toast starts closing (auto timeout, manual close and swipe-to-close all fire it) */
  onClose?: () => void
  /** Fired after the exit animation ends and the toast is removed from the list */
  onRemove?: () => void
  /** Target DOM element of an anchored toast (used with `useAnchoredToast()`, maps to `positionerProps.anchor`) */
  anchor?: Element | null
  /** Side of the anchored toast relative to the anchor (default `'top'`) */
  side?: ToastAnchorSide
  /** Alignment of the anchored toast relative to the anchor (default `'center'`) */
  align?: ToastAnchorAlign
  /** Pixel gap between the anchored toast and the anchor (default `8`) */
  sideOffset?: number
  /** Full positioning props passed through to Base UI `Toast.Positioner` */
  positionerProps?: ToastManagerPositionerProps
}

/** Fields that `toast.update(id, options)` can partially update */
export type ToastUpdateOptions = Partial<Omit<NotifyOptions, 'id'>>

type ToastPromiseStage<Arg> =
  | string
  | ToastUpdateOptions
  | ((value: Arg) => string | ToastUpdateOptions)

export interface ToastPromiseOptions<Value> {
  /** Content shown while the promise is pending (uses the `loading` status) */
  loading: string | ToastUpdateOptions
  /** Content shown after the promise resolves (`normal` status by default); pass a function to read the result */
  success: ToastPromiseStage<Value>
  /** Content shown after the promise rejects (`error` status by default); pass a function to read the error */
  error: ToastPromiseStage<unknown>
}

export interface Toaster {
  /** Adds a toast and returns its ID */
  (options: NotifyOptions): string
  /** Partially updates a toast (title, description, status, timer, etc.) */
  update: (id: string, options: ToastUpdateOptions) => void
  /** Closes the given toast; closes all when no ID is passed */
  close: (id?: string) => void
  /** Binds a promise: shows loading while pending, then switches to a success / failure toast */
  promise: <Value>(promise: Promise<Value>, options: ToastPromiseOptions<Value>) => Promise<Value>
}

/** Return value of `createToaster()`; pass it to `toastManager` of `ToastProvider` / `AnchoredToastProvider` */
export interface GlobalToaster extends Toaster {
  manager: ToastManager<ToastData>
}

function toManagerOptions(
  opts: ToastUpdateOptions,
  prev?: ToastData,
): ToastManagerUpdateOptions<ToastData> {
  const out: ToastManagerUpdateOptions<ToastData> = {}
  if ('title' in opts) out.title = opts.title
  if ('description' in opts) out.description = opts.description
  if (opts.timeout !== undefined) out.timeout = opts.timeout
  if (opts.priority !== undefined) out.priority = opts.priority
  if (opts.onClose) out.onClose = opts.onClose
  if (opts.onRemove) out.onRemove = opts.onRemove
  if (opts.status !== undefined) out.type = opts.status
  if (opts.status !== undefined || opts.closeOnAction !== undefined || opts.className !== undefined) {
    out.data = {
      status: opts.status ?? prev?.status,
      closeOnAction: opts.closeOnAction ?? prev?.closeOnAction,
      className: opts.className ?? prev?.className,
    }
  }
  if ('actionLabel' in opts || 'onAction' in opts) {
    out.actionProps = opts.actionLabel
      ? { children: opts.actionLabel, onClick: () => opts.onAction?.() }
      : undefined
  }
  if (
    opts.positionerProps !== undefined ||
    opts.anchor !== undefined ||
    opts.side !== undefined ||
    opts.align !== undefined ||
    opts.sideOffset !== undefined
  ) {
    out.positionerProps = {
      ...opts.positionerProps,
      ...(opts.anchor !== undefined ? { anchor: opts.anchor } : {}),
      ...(opts.side !== undefined ? { side: opts.side } : {}),
      ...(opts.align !== undefined ? { align: opts.align } : {}),
      ...(opts.sideOffset !== undefined ? { sideOffset: opts.sideOffset } : {}),
    }
  }
  return out
}

function resolveStage<Arg>(
  stage: ToastPromiseStage<Arg>,
  value: Arg,
  status: ToastStatus,
): ToastManagerUpdateOptions<ToastData> {
  const resolved = typeof stage === 'function' ? stage(value) : stage
  const opts = typeof resolved === 'string' ? { title: resolved } : resolved
  return toManagerOptions({ status, ...opts })
}

function buildToaster(manager: ManagerLike): Toaster {
  const notify = ({ id, ...opts }: NotifyOptions) =>
    manager.add({
      id,
      ...toManagerOptions({ status: 'info', ...opts }),
    } as ToastManagerAddOptions<ToastData>)

  return Object.assign(notify, {
    update: (id: string, opts: ToastUpdateOptions) =>
      manager.update(id, (prev) => toManagerOptions(opts, prev.data)),
    close: (id?: string) => manager.close(id),
    promise: <Value,>(promise: Promise<Value>, options: ToastPromiseOptions<Value>) =>
      manager.promise<Value, ToastData>(promise, {
        loading: resolveStage(options.loading, undefined, 'loading'),
        success: (result) => resolveStage(options.success, result, 'normal'),
        error: (error) => resolveStage(options.error, error, 'error'),
      }),
  })
}

/**
 * Global toaster for triggering toasts outside React components (request interceptors, stores, utilities, etc.).
 * Pass it to `<ToastProvider toastManager={toaster}>` or `<AnchoredToastProvider toastManager={toaster}>`.
 */
export function createToaster(): GlobalToaster {
  const manager = BaseToast.createToastManager<ToastData>()
  return Object.assign(buildToaster(manager), { manager })
}

/** Reads the nearest `ToastProvider` and returns the toaster: call it directly to show a toast; also has `update` / `close` / `promise`. */
export function useToast(): Toaster {
  const sharedToaster = React.useContext(ToasterContext)
  const { add, close, update, promise } = BaseToast.useToastManager<ToastData>()
  const localToaster = React.useMemo(
    () => buildToaster({ add, close, update, promise }),
    [add, close, update, promise],
  )
  return sharedToaster ?? localToaster
}

/**
 * Reads the nearest `AnchoredToastProvider` (already built into `<ToastProvider>`),
 * for showing brief toasts next to an anchor element such as a button or input (Base UI Anchored Toasts).
 */
export function useAnchoredToast(): Toaster {
  const anchored = React.useContext(AnchoredToastContext)
  if (!anchored) {
    throw new Error('useAnchoredToast must be used within ToastProvider or AnchoredToastProvider')
  }
  return anchored
}
