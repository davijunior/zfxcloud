import * as React from 'react'
import { cn } from '../lib/utils'
import { Card, CardContent } from './card'

interface StatCardProps {
  title: string
  value: string | number
  description?: string
  icon?: React.ReactNode
  trend?: {
    value: number
    label: string
  }
  className?: string
}

export function StatCard({ title, value, description, icon, trend, className }: StatCardProps) {
  return (
    <Card className={cn('', className)}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex flex-col gap-1">
            <span className="text-sm text-muted font-medium">{title}</span>
            <span className="text-2xl font-bold text-foreground tracking-tight">{value}</span>
            {description && <span className="text-xs text-muted">{description}</span>}
          </div>
          {icon && (
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zfx-500/10 text-zfx-400">
              {icon}
            </div>
          )}
        </div>
        {trend && (
          <div className="mt-4 flex items-center gap-1.5">
            <span
              className={cn(
                'text-xs font-medium',
                trend.value >= 0 ? 'text-green-400' : 'text-red-400',
              )}
            >
              {trend.value >= 0 ? '+' : ''}{trend.value}%
            </span>
            <span className="text-xs text-muted">{trend.label}</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
