import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../store/auth'

type Mode = 'org' | 'system-admin'

export function LoginPage() {
  const navigate = useNavigate()
  const { loginWithCookie, setToken, setOrgId } = useAuth()
  const [mode, setMode] = useState<Mode>('org')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  // No "list my orgs" endpoint yet — the user pastes their org id at sign-in.
  const [orgIdInput, setOrgIdInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // Dev token fallback — paste an RS256 JWT (sent as Bearer) when you don't
  // have a registered account (e.g. smoke-test tokens).
  const [showDev, setShowDev] = useState(false)
  const [devToken, setDevToken] = useState('')
  const [devOrg, setDevOrg] = useState('')

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      // Same /auth/login call for both modes — auth-service doesn't have a
      // separate admin-login endpoint. The mode toggle only decides where we
      // navigate afterward and whether we need an orgId at all: a system
      // admin isn't a member of any particular org, they operate platform-wide.
      await api.post('/auth/login', { email, password })
      loginWithCookie(email)

      if (mode === 'system-admin') {
        navigate('/system-admin')
        return
      }

      if (orgIdInput.trim()) {
        setOrgId(orgIdInput.trim())
      } else {
        // Auto-discover: first org from GET /orgs (membership-scoped).
        const orgs = await api
          .get<{ orgId: string; name: string }[]>('/orgs')
          .catch(() => [] as { orgId: string; name: string }[])
        if (orgs.length > 0) setOrgId(orgs[0].orgId)
      }
      navigate('/search')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : (err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function handleDev(e: React.FormEvent) {
    e.preventDefault()
    if (!devToken.trim()) return
    if (mode === 'org' && !devOrg.trim()) return
    setToken(devToken.trim())
    if (mode === 'org') {
      setOrgId(devOrg.trim())
      navigate('/search')
    } else {
      navigate('/system-admin')
    }
  }

  return (
    <div className="flex h-full items-center justify-center bg-gradient-to-br from-brand-50 to-slate-100">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <div className="text-2xl font-bold text-brand-600">Cortex</div>
          <div className="text-sm text-slate-400">Team Knowledge Hub</div>
        </div>

        <div className="mb-5 flex rounded-lg border border-slate-200 p-1 text-xs font-medium">
          <button
            onClick={() => setMode('org')}
            className={`flex-1 rounded-md py-1.5 transition ${
              mode === 'org' ? 'bg-brand-600 text-white' : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            Đăng nhập vào tổ chức
          </button>
          <button
            onClick={() => setMode('system-admin')}
            className={`flex-1 rounded-md py-1.5 transition ${
              mode === 'system-admin'
                ? 'bg-slate-800 text-white'
                : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            Quản trị hệ thống
          </button>
        </div>

        <form onSubmit={handleLogin} className="space-y-3">
          <input
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
            placeholder="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
            placeholder="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {mode === 'org' && (
            <input
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs outline-none focus:border-brand-500"
              placeholder="Org ID (tuỳ chọn — tự lấy org đầu tiên nếu bỏ trống)"
              value={orgIdInput}
              onChange={(e) => setOrgIdInput(e.target.value)}
            />
          )}
          <button
            disabled={busy}
            className={`w-full rounded-lg py-2 text-sm font-medium text-white disabled:opacity-50 ${
              mode === 'system-admin'
                ? 'bg-slate-800 hover:bg-slate-900'
                : 'bg-brand-600 hover:bg-brand-700'
            }`}
          >
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        {error && <p className="mt-3 text-xs text-rose-600">{error}</p>}

        <button
          onClick={() => setShowDev((v) => !v)}
          className="mt-5 w-full text-center text-xs text-slate-400 hover:text-slate-600"
        >
          {showDev ? 'Hide dev token' : 'Use dev token (demo)'}
        </button>

        {showDev && (
          <form onSubmit={handleDev} className="mt-3 space-y-2 rounded-lg bg-slate-50 p-3">
            <textarea
              className="h-20 w-full rounded border border-slate-300 px-2 py-1 font-mono text-[10px] outline-none"
              placeholder="paste RS256 JWT"
              value={devToken}
              onChange={(e) => setDevToken(e.target.value)}
            />
            {mode === 'org' && (
              <input
                className="w-full rounded border border-slate-300 px-2 py-1 font-mono text-[11px] outline-none"
                placeholder="X-Org-Id (uuid)"
                value={devOrg}
                onChange={(e) => setDevOrg(e.target.value)}
              />
            )}
            <button className="w-full rounded bg-slate-700 py-1.5 text-xs font-medium text-white hover:bg-slate-800">
              Enter with dev token
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
