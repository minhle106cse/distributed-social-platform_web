import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '../lib/api'
import { useAuth } from '../store/auth'

interface Member {
  userId: string
  role: 'OWNER' | 'ADMIN' | 'MEMBER' | 'GUEST'
  joinedAt: string
}

type RolePermissionsMap = Record<'OWNER' | 'ADMIN' | 'MEMBER' | 'GUEST', string[]>

// Fixed catalog — mirrors apps/core-api/src/modules/tenant/domain/org-permissions.ts.
// No endpoint returns just the catalog, so it's kept in sync here by hand.
const ORG_PERMISSIONS = [
  'knowledge:read',
  'knowledge:write',
  'knowledge:verify',
  'engagement:vote',
  'engagement:bookmark',
  'engagement:follow',
  'engagement:accept_answer',
  'ai:query',
  'credit:read',
  'credit:spend',
  'credit:grant',
  'org:manage_members',
  'org:manage_spaces',
  'org:manage_billing',
  'org:manage_roles',
] as const

const ORG_ROLES = ['ADMIN', 'MEMBER', 'GUEST'] as const

// Org-scoped admin (core-api) — lives inside the normal org shell, for whoever
// manages THIS org (OWNER/ADMIN with org:manage_members / org:manage_roles).
// Not to be confused with /system-admin, which is platform-wide and unrelated
// to any single org — see .ai/memory/conventions.jsonl 2026-07-05.
export function OrgAdminPage() {
  const qc = useQueryClient()
  const orgId = useAuth((s) => s.orgId)
  const [error, setError] = useState<string | null>(null)

  const members = useQuery({
    queryKey: ['org-admin', 'members', orgId],
    queryFn: () => api.get<Member[]>(`/orgs/${orgId}/members?limit=50`),
    enabled: !!orgId,
  })

  const rolePermissions = useQuery({
    queryKey: ['org-admin', 'role-permissions', orgId],
    queryFn: () => api.get<RolePermissionsMap>(`/orgs/${orgId}/role-permissions`),
    enabled: !!orgId,
  })

  const updateMemberRole = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: string }) =>
      api.patch(`/orgs/${orgId}/members/${userId}`, { role }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['org-admin', 'members', orgId] }),
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Update member role failed'),
  })

  const updateRolePermissions = useMutation({
    mutationFn: ({ role, permissions }: { role: string; permissions: string[] }) =>
      api.patch(`/orgs/${orgId}/role-permissions/${role}`, { permissions }),
    onSuccess: () =>
      qc.invalidateQueries({ queryKey: ['org-admin', 'role-permissions', orgId] }),
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Update role permissions failed'),
  })

  if (!orgId) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-8">
        <h1 className="text-xl font-semibold text-slate-800">Org Settings</h1>
        <p className="mt-3 text-sm text-slate-400">
          No org selected — set an org id at login first (see the login form's "Org ID" field).
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-8">
      <h1 className="text-xl font-semibold text-slate-800">Org Settings</h1>
      <p className="mb-5 text-sm text-slate-400">
        Members and role→permission mapping for this organization.
      </p>

      {error && <p className="mb-3 text-xs text-rose-600">{error}</p>}

      <div className="space-y-8">
        <div>
          <h2 className="mb-3 text-sm font-semibold text-slate-700">Members</h2>
          {members.isError && (
            <p className="text-sm text-rose-600">
              Could not load members (need org:manage_members permission).
            </p>
          )}
          <div className="space-y-2">
            {members.data?.map((m) => (
              <div
                key={m.userId}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <div className="font-mono text-xs text-slate-700">{m.userId}</div>
                  <div className="text-[11px] text-slate-400">
                    joined {new Date(m.joinedAt).toLocaleDateString()}
                  </div>
                </div>
                {m.role === 'OWNER' ? (
                  <span className="text-xs font-medium text-slate-400">OWNER</span>
                ) : (
                  <select
                    className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs outline-none focus:border-brand-500"
                    value={m.role}
                    onChange={(e) =>
                      updateMemberRole.mutate({ userId: m.userId, role: e.target.value })
                    }
                  >
                    {ORG_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="mb-3 text-sm font-semibold text-slate-700">Role → permissions</h2>
          {rolePermissions.isError && (
            <p className="text-sm text-rose-600">
              Could not load role permissions (need org:manage_roles permission).
            </p>
          )}
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <div className="mb-1 text-sm font-medium text-slate-500">OWNER</div>
              <div className="text-[11px] text-slate-400">
                Implicit all permissions — not editable.
              </div>
            </div>
            {ORG_ROLES.map((role) => (
              <OrgRoleRow
                key={role}
                role={role}
                current={rolePermissions.data?.[role] ?? []}
                onSave={(perms) => updateRolePermissions.mutate({ role, permissions: perms })}
                saving={updateRolePermissions.isPending}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function OrgRoleRow({
  role,
  current,
  onSave,
  saving,
}: {
  role: string
  current: string[]
  onSave: (permissions: string[]) => void
  saving: boolean
}) {
  const [selected, setSelected] = useState<string[]>(current)

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-2 flex items-center justify-between">
        <div className="text-sm font-medium text-slate-800">{role}</div>
        <button
          disabled={saving}
          onClick={() => onSave(selected)}
          className="rounded-lg border border-brand-200 px-3 py-1.5 text-xs font-medium text-brand-600 hover:bg-brand-50 disabled:opacity-50"
        >
          Save
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {ORG_PERMISSIONS.map((p) => (
          <label
            key={p}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2 py-1 text-[11px] text-slate-600"
          >
            <input
              type="checkbox"
              checked={selected.includes(p)}
              onChange={(e) =>
                setSelected(e.target.checked ? [...selected, p] : selected.filter((c) => c !== p))
              }
            />
            {p}
          </label>
        ))}
      </div>
    </div>
  )
}
