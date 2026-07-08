import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './store/auth'
import { Layout } from './components/Layout'
import { SystemAdminLayout } from './components/SystemAdminLayout'
import { LoginPage } from './pages/LoginPage'
import { SearchPage } from './pages/SearchPage'
import { KnowledgePage } from './pages/KnowledgePage'
import { FeedPage } from './pages/FeedPage'
import { NotificationsPage } from './pages/NotificationsPage'
import { OrgAdminPage } from './pages/OrgAdminPage'
import { SystemAdminRolesPage } from './pages/SystemAdminRolesPage'
import { SystemAdminOrgsPage } from './pages/SystemAdminOrgsPage'
import type { JSX } from 'react'

function RequireAuth({ children }: { children: JSX.Element }) {
  const authed = useAuth((s) => s.authed)
  return authed ? children : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      {/* Org shell — Search/Knowledge/Notifications/Org Settings, scoped to
          the current orgId. */}
      <Route
        element={
          <RequireAuth>
            <Layout />
          </RequireAuth>
        }
      >
        <Route path="/" element={<Navigate to="/search" replace />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/knowledge" element={<KnowledgePage />} />
        <Route path="/feed" element={<FeedPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
        <Route path="/admin" element={<OrgAdminPage />} />
      </Route>

      {/* System Admin shell — platform-wide, no org context. Separate login
          mode (see LoginPage), separate layout (see SystemAdminLayout). */}
      <Route
        element={
          <RequireAuth>
            <SystemAdminLayout />
          </RequireAuth>
        }
      >
        <Route path="/system-admin" element={<Navigate to="/system-admin/roles" replace />} />
        <Route path="/system-admin/roles" element={<SystemAdminRolesPage />} />
        <Route path="/system-admin/orgs" element={<SystemAdminOrgsPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/search" replace />} />
    </Routes>
  )
}
