'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard, Users, Server, Globe, CreditCard,
  HeadphonesIcon, ShieldCheck, LogOut, ChevronRight,
} from 'lucide-react'
import { cn } from '@zfxcloud/ui'
import { api } from '../lib/api'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/clients', label: 'Clientes', icon: Users },
  { href: '/hosting', label: 'Hospedagem', icon: Server },
  { href: '/domains', label: 'Domínios', icon: Globe },
  { href: '/payments', label: 'Pagamentos', icon: CreditCard },
  { href: '/support', label: 'Suporte', icon: HeadphonesIcon },
]

export function AdminSidebar() {
  const pathname = usePathname()
  const router = useRouter()

  async function handleLogout() {
    await api.post('/auth/logout')
    router.replace('/login')
  }

  return (
    <aside className="flex h-screen w-64 flex-col border-r border-border bg-surface-1">
      <div className="flex items-center gap-3 px-6 py-5 border-b border-border">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zfx-500/20 ring-1 ring-zfx-500/30">
          <ShieldCheck className="h-4 w-4 text-zfx-400" />
        </div>
        <div>
          <p className="text-sm font-bold text-foreground">ZFX Admin</p>
          <p className="text-xs text-muted">Painel Administrativo</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="flex flex-col gap-0.5">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || (href !== '/dashboard' && pathname.startsWith(href))
            return (
              <li key={href}>
                <Link href={href} className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all',
                  active ? 'bg-zfx-500/10 text-zfx-400' : 'text-muted hover:bg-surface-2 hover:text-foreground',
                )}>
                  <Icon className="h-4 w-4 shrink-0" />
                  {label}
                  {active && <ChevronRight className="ml-auto h-3.5 w-3.5 opacity-60" />}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="border-t border-border p-3">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted hover:bg-red-500/10 hover:text-red-400 transition-all"
        >
          <LogOut className="h-4 w-4" />
          Sair
        </button>
      </div>
    </aside>
  )
}
