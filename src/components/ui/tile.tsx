import * as React from 'react'
import { useRender } from '@base-ui/react/use-render'
import { cn } from 'cn'
import {
  TILE_THEMES,
  type TileSize,
  type TileTheme,
  type TileTone,
} from '@/lib/tokens'

export interface TileProps extends useRender.ComponentProps<'div'> {
  /** Background */
  tone?: TileTone
  /** Grid size: s 1×1, w 2×1, t 1×2, l 2×2, f full width */
  size?: TileSize
  /** Lifts slightly on hover. For a card that is a link or a button, together with `render` */
  interactive?: boolean
}

/** Base Tile props for all cards; omits native events and attributes that often clash with card props. */
export type CardTileProps = Omit<
  TileProps,
  | 'children'
  | 'title'
  | 'color'
  | 'defaultValue'
  | 'onChange'
  | 'onSelect'
  | 'onSubmit'
  | 'onCopy'
  | 'onPlay'
  | 'onToggle'
>

const TileContext = React.createContext<TileTheme>(TILE_THEMES.white)

/** Colors of the outer `<Tile>`; returns the white card colors outside a card. */
export function useTileTheme() {
  return React.useContext(TileContext)
}

const SIZE_CLASSES: Record<TileSize, string> = {
  s: 'glaze-size-s',
  w: 'glaze-size-w',
  t: 'glaze-size-t',
  l: 'glaze-size-l',
  f: 'glaze-size-f',
}

/**
 * Card container. Background, text and hairline border colors are set via `--tile-bg` / `--tile-ink` / `--tile-border`;
 * `bg-*`, `text-*` and `border-*` in `className` override them directly.
 * Children can follow the card colors with `--tile-bg`, `--tile-ink`, `--tile-soft`, `--tile-accent`, `--tile-track`.
 */
export function Tile({
  tone = 'white',
  size = 's',
  interactive = false,
  render,
  className,
  style,
  ...props
}: TileProps) {
  const theme = TILE_THEMES[tone]

  const tile = useRender({
    defaultTagName: 'div',
    render,
    props: {
      'data-slot': 'tile',
      'data-tone': tone,
      'data-size': size,
      className: cn(
        'relative flex flex-col justify-between overflow-hidden rounded-tile border border-(--tile-border) bg-(--tile-bg) p-6 text-(--tile-ink) contain-[layout_style]',
        SIZE_CLASSES[size],
        // Dark cards stay dark in both color modes; their content uses the light-on-dark variable set
        theme.dark && 'glaze-on-dark',
        interactive &&
          'glaze-focus cursor-pointer transition-[translate,filter] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:brightness-[0.985]',
        className,
      ),
      style: {
        '--tile-bg': theme.bg,
        '--tile-ink': theme.ink,
        '--tile-soft': theme.soft,
        '--tile-accent': theme.accent,
        '--tile-track': theme.track,
        // A hairline one step off the card background: light gray on white cards,
        // a slightly deeper shade of the tone on tinted ones
        '--tile-border':
          tone === 'white'
            ? 'var(--glaze-n50)'
            : 'color-mix(in oklab, var(--tile-bg) 97.5%, var(--glaze-n900))',
        ...style,
      } as React.CSSProperties,
      ...props,
    },
  })

  return <TileContext.Provider value={theme}>{tile}</TileContext.Provider>
}
