import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../store/auth'

const nav = [
  { to: '/system-admin/roles', label: 'Roles & Permissions', icon: '🔑' },
  { to: '/system-admin/orgs', label: 'Organizations', icon: '🏢' },
]

// Separate shell from the org app's Layout.tsx on purpose — a platform admin
// isn't inside any single org, so this sidebar has no org-scoped nav (Search/
// Knowledge/Notifications/Org Settings) at all. See conventions.jsonl 2026-07-05.
export function SystemAdminLayout() {
  const navigate = useNavigate()
  const { email, logout } = useAuth()

  return (
    <div className="flex h-full">
      <aside className="flex w-60 flex-col border-r border-slate-200 bg-slate-900">
        <div className="px-5 py-5">
          <div className="text-lg font-bold text-white">Cortex</div>
          <div className="text-xs text-slate-400">System Admin</div>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive ? 'bg-slate-800 text-white' : 'text-slate-300 hover:bg-slate-800'
                }`
              }
            >
              <span>{n.icon}</span>
              {n.label}
            </NavLink>
          ))}
          <div className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-500">
            <span>📊</span>
            Reports
            <span className="ml-auto text-[10px] text-slate-600">soon</span>
          </div>
        </nav>
        <div className="border-t border-slate-800 px-5 py-4 text-xs">
          <div className="truncate text-slate-400">{email ?? 'system admin'}</div>
          <button
            onClick={() => {
              logout()
              navigate('/login')
            }}
            className="mt-2 text-slate-500 hover:text-slate-300"
          >
            Sign out
          </button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto p-8">
        <Outlet />
      </main>
    </div>
  )
}
