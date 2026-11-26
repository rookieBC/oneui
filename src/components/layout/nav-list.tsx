import { NavLink, useLocation } from 'react-router'

import { navSections } from '@/app/nav'
import { cn } from '@/lib/cn'

interface NavListProps {
  onNavigate?: () => void
  className?: string
}

export function NavList({ onNavigate, className }: NavListProps) {
  const { search } = useLocation()

  return (
    <nav className={cn('flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-2', className)}>
      {navSections.map((section) => (
        <div key={section.title}>
          <p className="px-3 pb-2 text-2xs font-semibold tracking-[0.16em] text-muted-foreground/60 uppercase">
            {section.title}
          </p>
          <ul className="flex flex-col gap-0.5">
            {section.items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={{ pathname: item.to, search }}
                  end={item.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      'group relative flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium transition-colors',
                      'focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none',
                      isActive
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive ? (
                        <span className="absolute top-1/2 left-0 h-5 w-[2px] -translate-y-1/2 rounded-full bg-primary" />
                      ) : null}
                      <item.icon className="size-[18px] shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}
