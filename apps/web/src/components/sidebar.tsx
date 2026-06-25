'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard,
  Server,
  Globe,
  CreditCard,
  HeadphonesIcon,
  Mail,
  Cloud,
  LogOut,
  ChevronRight,
} from 'lucide-react'
import { cn } from '@zfxcloud/ui'
import { logout } from '../lib/auth'
import { useQuery } from '@tanstack/react-query'
import { fetchers, queryKeys } from '../lib/queries'
import { getInitials } from '@zfxcloud/ui'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/hosting', label: 'Hospedagem', icon: Server },
  { href: '/domains', label: 'Domínios', icon: Globe },
  { href: '/payments', label: 'Pagamentos', icon: CreditCard },
  { href: '/support', label: 'Suporte', icon: HeadphonesIcon },
]

export function Sidebar() {
  const pathname = usePathname()
  const router = useRouter()

  const { data: user } = useQuery({
    queryKey: queryKeys.me,
    queryFn: () => fetchers.me() as Promise<{ name: string; email: string; avatarUrl: string | null }>,
  })

  async function handleLogout() {
    await logout()
    router.replace('/login')
  }

  return (
    <aside className="flex h-screen w-64 flex-col border-r border-border bg-surface-1">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-border">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zfx-500/20 ring-1 ring-zfx-500/30">
          <Cloud className="h-4 w-4 text-zfx-400" />
        </div>
        <div>
          <p className="text-sm font-bold text-foreground">ZFX Cloud</p>
          <p className="text-xs text-muted">Painel do Cliente</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="flex flex-col gap-0.5">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href))
            return (
              <li key={href}>
                <Link
                  href={href}
                  className={cn(
                    'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all',
                    active
                      ? 'bg-zfx-500/10 text-zfx-400'
                      : 'text-muted hover:bg-surface-2 hover:text-foreground',
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                  {active && <ChevronRight className="ml-auto h-3.5 w-3.5 opacity-60" />}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      {/* User */}
      <div className="border-t border-border p-3">
        <div className="flex items-center gap-3 rounded-lg px-3 py-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zfx-500/20 text-xs font-semibold text-zfx-400">
            {user ? getInitials(user.name) : '…'}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-foreground">{user?.name ?? '…'}</p>
            <p className="truncate text-xs text-muted">{user?.email ?? '…'}</p>
          </div>
          <button
            onClick={handleLogout}
            className="shrink-0 text-muted hover:text-red-400 transition-colors"
            title="Sair"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  )
}
