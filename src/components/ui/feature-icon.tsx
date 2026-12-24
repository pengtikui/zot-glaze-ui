import * as React from 'react'
import { cn } from 'cn'
import { HUE_PALETTES, TILE_THEMES, type Hue, type TileTone, glass } from '@/lib/tokens'
import { useTileTheme } from '@/components/ui/tile'

export type FeatureIconSurface = 'none' | 'soft' | 'tinted' | 'solid'
export type FeatureIconSize = 'sm' | 'md' | 'lg' | 'xl' | '2xl'

export interface FeatureIconProps extends Omit<React.ComponentProps<'span'>, 'color'> {
  /** Icon color */
  hue?: Hue | 'neutral'
  /** Backplate style: `solid` is a solid fill with a white icon, for alerts that need emphasis; `none` has no backplate and the icon fills the whole size */
  surface?: FeatureIconSurface
  /** Side length: sm 32px, md 40px, lg 48px, xl 64px, 2xl 80px; the icon scales with it, also when `className` sets another `size-*` */
  size?: FeatureIconSize
  /** Number in the top-right corner, e.g. unread count; hidden when 0 or omitted */
  count?: number
  /** Background of the enclosing card; reads the tone of the outer <Tile> by default */
  onTone?: TileTone
}

const SIZE_CLASSES: Record<FeatureIconSize, string> = {
  sm: 'size-8 text-sm',
  md: 'size-10 text-base',
  lg: 'size-12 text-xl',
  xl: 'size-16 text-2xl',
  '2xl': 'size-20 text-3xl',
}

const RADIUS_CLASSES: Record<FeatureIconSize, string> = {
  sm: 'rounded-control',
  md: 'rounded-control',
  lg: 'rounded-control',
  xl: 'rounded-inner',
  '2xl': 'rounded-tile',
}

// The svg covers the whole backplate and is inset with padding, so a Kubai icon plays its hover motion
// anywhere on the backplate. Layered Kubai icons keep room for badges and motion inside their canvas and are
// drawn 1.15x larger to match the others; Kubai marks duotone and line icons with a class on the svg.
const ICON_CLASSES =
  '[&>svg]:size-full [&>svg]:shrink-0 [&>.kubai-icon:not(.kubai-duotone,.kubai-line)]:text-(--feature-icon-layered)'
const ICON_INSET_CLASSES =
  '[&>svg]:p-[23cqmin] [&>.kubai-icon:not(.kubai-duotone,.kubai-line)]:p-[19cqmin]'
const ICON_BARE_CLASSES = '[&>.kubai-icon:not(.kubai-duotone,.kubai-line)]:size-[115%]'

interface ResolvedColors {
  /** Color of duotone, line and single-color icons, and of text */
  accent: string
  /** Seed color of layered Kubai icons */
  layered: string
  surfaceBg: string
  /** Opaque color behind the icon; the lighter tone of duotone and line icons is mixed from it */
  behind: string
  /** Icon sits on a dark background: the root gets `glaze-on-dark`, icon and text use the light-on-dark coloring */
  onDark: boolean
}

function resolveColors(
  hue: Hue | 'neutral',
  tone: TileTone,
  surface: FeatureIconSurface,
): ResolvedColors {
  const theme = TILE_THEMES[tone]

  if (hue === 'neutral') {
    const onDark = theme.dark || surface === 'solid'
    const surfaceBg =
      surface === 'none'
        ? 'transparent'
        : surface === 'solid'
          ? 'var(--glaze-ink)'
          : theme.dark
            ? glass(0.12)
            : theme.id !== 'white'
              ? glass(0.72)
              : surface === 'soft'
                ? 'var(--glaze-n25)'
                : 'var(--glaze-n50)'
    return {
      accent: onDark ? 'var(--glaze-n0)' : 'var(--glaze-n700)',
      layered: onDark ? 'var(--glaze-n300)' : 'var(--glaze-n600)',
      surfaceBg,
      behind:
        surface === 'solid'
          ? 'var(--glaze-ink)'
          : theme.dark || surface === 'none'
            ? theme.bg
            : 'var(--glaze-n0)',
      onDark,
    }
  }

  const palette = HUE_PALETTES[hue]

  if (surface === 'solid') {
    return {
      accent: 'var(--glaze-n0)',
      layered: palette[300],
      surfaceBg: palette[500],
      behind: palette[500],
      onDark: true,
    }
  }

  if (theme.dark) {
    return {
      accent: surface === 'none' ? 'var(--glaze-n0)' : palette[500],
      layered: palette[500],
      surfaceBg: surface === 'none' ? 'transparent' : glass(0.12),
      behind: theme.bg,
      onDark: true,
    }
  }

  const isPastelTile = theme.id !== 'white'
  const sameTintAsTile = palette[100] === theme.bg

  return {
    // Without a backplate on pastel cards, darken the main color for contrast
    accent: isPastelTile && surface === 'none' ? palette[700] : palette[500],
    layered: palette[500],
    surfaceBg:
      surface === 'none'
        ? 'transparent'
        : surface === 'soft'
          ? isPastelTile
            ? glass(0.72)
            : 'var(--glaze-n25)'
          : sameTintAsTile
            ? glass(0.72)
            : palette[50],
    behind: surface === 'none' ? theme.bg : 'var(--glaze-n0)',
    onDark: false,
  }
}

/**
 * Large icons for card headers, feature entries, app icons, empty states and result pages.
 * Put the icon in `children`: a Kubai icon such as `<WalletIcon />` from `kubai-icons-react/icons/wallet`, an icon from any
 * single-color library, or one or two characters. Color and size come from the backplate; other props such as `variant`,
 * `trigger` or `aria-label` go on the icon itself.
 * Use ItemIcon for small icons in list rows and next to titles.
 */
export function FeatureIcon({
  hue = 'accent',
  surface = 'soft',
  size = 'lg',
  count,
  onTone,
  className,
  style,
  children,
  ...props
}: FeatureIconProps) {
  const tileTheme = useTileTheme()
  const tone = onTone ?? tileTheme.id
  const colors = resolveColors(hue, tone, surface)

  return (
    <span
      data-slot="feature-icon"
      data-hue={hue}
      data-surface={surface}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center bg-(--feature-icon-bg) leading-none font-semibold text-(--feature-icon-accent) select-none [container-type:size]',
        SIZE_CLASSES[size],
        ICON_CLASSES,
        surface === 'none' ? ICON_BARE_CLASSES : [ICON_INSET_CLASSES, RADIUS_CLASSES[size]],
        colors.onDark && 'glaze-on-dark',
        className,
      )}
      style={
        {
          '--feature-icon-bg': colors.surfaceBg,
          '--feature-icon-accent': colors.accent,
          '--feature-icon-layered': colors.layered,
          // Resolved here, outside the badge's glaze-on-dark scope
          '--feature-icon-ring': TILE_THEMES[tone].bg,
          // Lighter tone of duotone Kubai icons, and the background line ones are drawn on
          '--kd-b': `color-mix(in srgb, currentColor 40%, ${colors.behind})`,
          '--kl-bg': colors.behind,
          ...style,
        } as React.CSSProperties
      }
      {...props}
    >
      {children}
      {count !== undefined && count > 0 && (
        <span
          data-slot="feature-icon-count"
          className="glaze-on-dark absolute -top-1.5 -right-1.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-glaze-coral-500 px-1.5 text-xs font-medium text-glaze-n0 tabular-nums"
          style={{ boxShadow: '0 0 0 2px var(--feature-icon-ring)' }}
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </span>
  )
}
