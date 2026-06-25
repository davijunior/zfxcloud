import * as React from 'react'
import { cn } from '../lib/utils'

interface ProgressBarProps {
  value: number      // 0–100
  label?: string
  sublabel?: string
  className?: string
  showPercent?: boolean
}

export function ProgressBar({ value, label, sublabel, className, showPercent = true }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value))
  const color =
    clamped >= 90
      ? 'bg-red-500'
      : clamped >= 70
        ? 'bg-yellow-500'
        : 'bg-zfx-500'

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      {(label || showPercent) && (
        <div className="flex items-center justify-between text-sm">
          {label && <span className="text-foreground font-medium">{label}</span>}
          {showPercent && (
            <span className="text-muted">{sublabel ?? `${clamped.toFixed(0)}%`}</span>
          )}
        </div>
      )}
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-3">
        <div
          className={cn('h-full rounded-full transition-all duration-500', color)}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  )
}
