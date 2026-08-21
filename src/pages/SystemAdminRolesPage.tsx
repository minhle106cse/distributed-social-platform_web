import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '../lib/api'

interface Role {
  code: string
  nameRole: string
  description: string | null
  createdAt: string
  permissions: string[]
}

interface Permission {
  code: string
}

// Platform-wide System RBAC (auth-service /roles + /permissions) — not scoped
// to any org. See .ai/memory/conventions.jsonl 2026-07-05 for why this is
// split from org-scoped admin (OrgAdminPage, reachable via the normal org
// shell instead).
export function SystemAdminRolesPage() {
  const qc = useQueryClient()
  const [error, setError] = useState<string | null>(null)

  const roles = useQuery({
    queryKey: ['system-admin', 'roles'],
    queryFn: () => api.get<Role[]>('/roles'),
  })
  const permissions = useQuery({
    queryKey: ['system-admin', 'permissions'],
    queryFn: () => api.get<Permission[]>('/permissions'),
  })

  const [roleForm, setRoleForm] = useState({ code: '', nameRole: '', description: '' })
  const createRole = useMutation({
    mutationFn: () =>
      api.post('/roles', {
        code: roleForm.code,
        nameRole: roleForm.nameRole,
        description: roleForm.description || undefined,
      }),
    onSuccess: () => {
      setRoleForm({ code: '', nameRole: '', description: '' })
      qc.invalidateQueries({ queryKey: ['system-admin', 'roles'] })
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Create role failed'),
  })

  const assignPermissions = useMutation({
    mutationFn: ({ roleCode, permissionCodes }: { roleCode: string; permissionCodes: string[] }) =>
      api.post(`/roles/${roleCode}/permissions`, { permissionCodes }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['system-admin', 'roles'] }),
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Assign permissions failed'),
  })

  const [assignForm, setAssignForm] = useState({ userId: '', roleCode: '' })
  const assignRole = useMutation({
    mutationFn: () => api.post('/roles/assign', assignForm),
    onSuccess: () => setAssignForm({ userId: '', roleCode: '' }),
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Assign role failed'),
  })

  return (
    <div>
      <h1 className="text-xl font-semibold text-slate-800">Roles & Permissions</h1>
      <p className="mb-5 text-sm text-slate-400">
        Platform-wide System RBAC (auth-service) — who can call which API at all, independent of any
        organization.
      </p>

      {error && <p className="mb-3 text-xs text-rose-600">{error}</p>}

      <div className="space-y-8">
        <div className="max-w-md">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="mb-3 text-sm font-semibold text-slate-700">Create role</h2>
            <input
              className="mb-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
              placeholder="code (e.g. support-agent)"
              value={roleForm.code}
              onChange={(e) => setRoleForm({ ...roleForm, code: e.target.value })}
            />
            <input
              className="mb-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
              placeholder="display name"
              value={roleForm.nameRole}
              onChange={(e) => setRoleForm({ ...roleForm, nameRole: e.target.value })}
            />
            <input
              className="mb-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
              placeholder="description (optional)"
              value={roleForm.description}
              onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
            />
            <button
              disabled={createRole.isPending || !roleForm.code || !roleForm.nameRole}
              onClick={() => {
                setError(null)
                createRole.mutate()
              }}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {createRole.isPending ? 'Creating…' : 'Create role'}
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-700">Assign role to user</h2>
          <div className="grid grid-cols-2 gap-2">
            <input
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
              placeholder="user id (uuid)"
              value={assignForm.userId}
              onChange={(e) => setAssignForm({ ...assignForm, userId: e.target.value })}
            />
            <input
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
              placeholder="role code"
              value={assignForm.roleCode}
              onChange={(e) => setAssignForm({ ...assignForm, roleCode: e.target.value })}
            />
          </div>
          <button
            disabled={assignRole.isPending || !assignForm.userId || !assignForm.roleCode}
            onClick={() => {
              setError(null)
              assignRole.mutate()
            }}
            className="mt-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {assignRole.isPending ? 'Assigning…' : 'Assign'}
          </button>
        </div>

        <div>
          <h2 className="mb-3 text-sm font-semibold text-slate-700">Roles</h2>
          {roles.isError && <p className="text-sm text-rose-600">Could not load roles.</p>}
          <div className="space-y-3">
            {roles.data?.map((role) => (
              <RoleRow
                key={role.code}
                role={role}
                allPermissions={permissions.data ?? []}
                onSave={(codes) =>
                  assignPermissions.mutate({ roleCode: role.code, permissionCodes: codes })
                }
                saving={assignPermissions.isPending}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function RoleRow({
  role,
  allPermissions,
  onSave,
  saving,
}: {
  role: Role
  allPermissions: Permission[]
  onSave: (permissionCodes: string[]) => void
  saving: boolean
}) {
  const [selected, setSelected] = useState<string[]>(role.permissions)

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-2 flex items-center justify-between">
        <div>
          <div className="text-sm font-medium text-slate-800">{role.nameRole}</div>
          <div className="text-[11px] text-slate-400">{role.code}</div>
        </div>
        <button
          disabled={saving}
          onClick={() => onSave(selected)}
          className="rounded-lg border border-brand-200 px-3 py-1.5 text-xs font-medium text-brand-600 hover:bg-brand-50 disabled:opacity-50"
        >
          Save permissions
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {allPermissions.map((p) => (
          <label
            key={p.code}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2 py-1 text-[11px] text-slate-600"
          >
            <input
              type="checkbox"
              checked={selected.includes(p.code)}
              onChange={(e) =>
                setSelected(
                  e.target.checked ? [...selected, p.code] : selected.filter((c) => c !== p.code),
                )
              }
            />
            {p.code}
          </label>
        ))}
      </div>
    </div>
  )
}
