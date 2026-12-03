import { memo } from 'react'
import { Home, BarChart2, Settings } from 'lucide-react'

const navItems = [
  { id: 'home',      icon: Home,      label: 'Home' },
  { id: 'analytics', icon: BarChart2, label: 'Analytics' },
  { id: 'settings',  icon: Settings,  label: 'Settings' },
]

const NavButton = memo(function NavButton({ icon: Icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={`
        p-3 rounded-xl transition-transform duration-150 ease-out active:scale-95 cursor-pointer
        ${active
          ? 'btn-3d-accent text-on-accent scale-[1.03]'
          : 'text-[var(--color-text-muted)] hover:bg-[var(--color-primary-soft)]/35 hover:text-[var(--color-text-main)]'}
      `}
    >
      <Icon size={22} strokeWidth={2} />
    </button>
  )
})

function Sidebar({ activePage, setActivePage }) {
  return (
    <>
      {/* Desktop Vertical Sidebar (hidden on mobile, visible on md+) */}
      <aside className="
        hidden md:flex
        fixed left-4 top-4 bottom-4 z-20
        w-16 flex-col items-center
        card-3d rounded-2xl py-6 gap-2
      ">
        <nav className="flex flex-col items-center gap-1 flex-1">
          {navItems.map(({ id, icon, label }) => (
            <NavButton
              key={id}
              icon={icon}
              label={label}
              active={activePage === id}
              onClick={() => setActivePage(id)}
            />
          ))}
        </nav>
      </aside>

      {/* Mobile Bottom Navigation Bar (solid surface — no live backdrop-blur during scroll) */}
      <nav className="
        md:hidden
        fixed bottom-0 left-0 right-0 z-30
        bg-[var(--color-surface)] border-t border-[var(--color-border)]
        shadow-[0_-4px_12px_rgba(0,0,0,0.12)]
        px-6 py-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]
        flex items-center justify-around
      ">
        {navItems.map(({ id, icon, label }) => (
          <NavButton
            key={id}
            icon={icon}
            label={label}
            active={activePage === id}
            onClick={() => setActivePage(id)}
          />
        ))}
      </nav>
    </>
  )
}

export default memo(Sidebar)
