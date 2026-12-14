import * as React from 'react'
import { cn } from 'cn'
import {
  TILE_THEMES,
  type TileSize,
  type TileTheme,
  type TileTone,
} from '@/lib/tokens'

export interface TileProps extends React.ComponentProps<'div'> {
  /** 底色 */
  tone?: TileTone
  /** 栅格尺寸：s 1×1、w 2×1、t 1×2、l 2×2、f 通栏 */
  size?: TileSize
  /** 悬停时轻微上浮 */
  interactive?: boolean
  /** 点击后在新标签页打开的链接 */
  href?: string
}

const TileContext = React.createContext<TileTheme>(TILE_THEMES.white)

/** 外层 `<Tile>` 的配色；不在卡片里时返回白卡配色。 */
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
 * 卡片容器。底色和文字色通过 `--tile-bg` / `--tile-ink` 设置，`className` 里的 `bg-*`、`text-*` 可以直接覆盖；
 * 子元素可以用 `--tile-bg`、`--tile-ink`、`--tile-soft`、`--tile-accent`、`--tile-track` 跟随卡片配色。
 */
export function Tile({
  tone = 'white',
  size = 's',
  interactive = false,
  href,
  className,
  style,
  onClick,
  ...props
}: TileProps) {
  const theme = TILE_THEMES[tone]

  const handleClick: React.MouseEventHandler<HTMLDivElement> | undefined =
    href || onClick
      ? (e) => {
          onClick?.(e)
          if (href && !e.defaultPrevented) {
            window.open(href, '_blank', 'noopener,noreferrer')
          }
        }
      : undefined

  return (
    <TileContext.Provider value={theme}>
      <div
        data-slot="tile"
        data-tone={tone}
        data-size={size}
        onClick={handleClick}
        className={cn(
          'relative flex flex-col justify-between overflow-hidden rounded-tile bg-(--tile-bg) p-6 text-(--tile-ink) contain-[layout_style]',
          SIZE_CLASSES[size],
          // 深色卡片在两种模式下都保持深色，内容改用浅色那套变量
          theme.dark && 'glaze-on-dark',
          (interactive || Boolean(href)) &&
            'cursor-pointer transition-[translate,filter] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:brightness-[0.985]',
          className,
        )}
        style={
          {
            '--tile-bg': theme.bg,
            '--tile-ink': theme.ink,
            '--tile-soft': theme.soft,
            '--tile-accent': theme.accent,
            '--tile-track': theme.track,
            ...style,
          } as React.CSSProperties
        }
        {...props}
      />
    </TileContext.Provider>
  )
}
