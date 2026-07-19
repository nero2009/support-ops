import { NavLink, Outlet } from 'react-router'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/tickets',   label: 'Tickets' },
  { to: '/runs',      label: 'Runs' },
  { to: '/approvals', label: 'Approvals' },
  { to: '/docs',      label: 'Docs' },
]

export default function Layout() {
  return (
    <div className="flex h-screen bg-background text-foreground">
      <aside className="w-56 shrink-0 border-r flex flex-col">
        <div className="h-14 flex items-center px-5 border-b">
          <span className="font-semibold text-sm tracking-tight">Support Ops</span>
        </div>
        <nav className="flex-1 p-3 space-y-0.5">
          {navItems.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors',
                  isActive
                    ? 'bg-accent text-accent-foreground font-medium'
                    : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                )
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
