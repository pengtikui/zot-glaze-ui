import * as React from 'react'
import { Monitor, Moon, Sun } from '@phosphor-icons/react'
import { cn } from 'cn'
import { useLanguage } from '@/i18n/Language'
import { PRESS_CLASS } from '@/lib/motion'
import { useTheme, type ThemePreference } from '@/lib/theme'

export interface ThemeToggleProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange'> {
  /** icon 单个按钮在浅色、深色间切换；segmented 浅色、深色、跟随系统三选一 */
  variant?: 'icon' | 'segmented'
  size?: 'sm' | 'md'
  /** segmented 样式下在图标旁显示文字 */
  showLabels?: boolean
  /** 切换后的回调 */
  onThemeChange?: (theme: ThemePreference) => void
}

const OPTIONS = [
  { value: 'light', Icon: Sun },
  { value: 'dark', Icon: Moon },
  { value: 'system', Icon: Monitor },
] as const

/**
 * Light / dark theme switch for Glaze. Icons are swapped with the CSS `dark:` variant,
 * so the correct glyph is painted before hydration — no flash, no layout shift.
 */
export function ThemeToggle({
  variant = 'icon',
  size = 'md',
  showLabels = false,
  onThemeChange,
  className,
  ...props
}: ThemeToggleProps) {
  const { t } = useLanguage()
  const { theme, resolvedTheme, setTheme } = useTheme()

  // Avoid a hydration mismatch: the stored preference is only known on the client.
  const [mounted, setMounted] = React.useState(false)
  React.useEffect(() => setMounted(true), [])

  const change = (next: ThemePreference) => {
    setTheme(next)
    onThemeChange?.(next)
  }

  if (variant === 'segmented') {
    return (
      <div
        data-slot="theme-toggle"
        role="radiogroup"
        aria-label={t.theme}
        className={cn(
          'inline-flex shrink-0 items-center gap-0.5 rounded-full bg-glaze-n50 p-1',
          className,
        )}
        {...props}
      >
        {OPTIONS.map(({ value, Icon }) => {
          const label = t[value]
          const active = mounted && theme === value
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={label}
              title={label}
              onClick={() => change(value)}
              className={cn(
                'inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full font-semibold whitespace-nowrap outline-none select-none',
                'transition-[background-color,color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]',
                'focus-visible:ring-2 focus-visible:ring-glaze-periwinkle-500',
                size === 'sm' ? 'h-7 text-[12px]' : 'h-9 text-[13px]',
                showLabels
                  ? size === 'sm'
                    ? 'px-2.5'
                    : 'px-3.5'
                  : size === 'sm'
                    ? 'w-7'
                    : 'w-9',
                active
                  ? 'bg-glaze-raised text-glaze-n900 shadow-glaze-subtle'
                  : 'text-glaze-n600 hover:text-glaze-n900',
              )}
            >
              <Icon size={size === 'sm' ? 14 : 16} weight={active ? 'fill' : 'bold'} />
              {showLabels && <span>{label}</span>}
            </button>
          )
        })}
      </div>
    )
  }

  const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark'
  const label = mounted
    ? resolvedTheme === 'dark'
      ? t.switchLight
      : t.switchDark
    : t.switchTheme

  return (
    <button
      data-slot="theme-toggle"
      type="button"
      aria-label={label}
      title={label}
      onClick={() => change(nextTheme)}
      className={cn(
        'relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full bg-glaze-n50 text-glaze-n900 outline-none select-none hover:bg-glaze-n100',
        'focus-visible:ring-2 focus-visible:ring-glaze-periwinkle-500 focus-visible:ring-offset-2',
        PRESS_CLASS,
        size === 'sm' ? 'h-8 w-8' : 'h-10 w-10',
        className,
      )}
      {...props}
    >
      <Sun
        size={size === 'sm' ? 15 : 17}
        weight="bold"
        className="transition-[opacity,rotate,scale] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] dark:scale-50 dark:-rotate-90 dark:opacity-0"
      />
      <Moon
        size={size === 'sm' ? 15 : 17}
        weight="bold"
        className="absolute scale-50 rotate-90 opacity-0 transition-[opacity,rotate,scale] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] dark:scale-100 dark:rotate-0 dark:opacity-100"
      />
    </button>
  )
}
