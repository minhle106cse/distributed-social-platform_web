import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '../lib/api'

interface OrgSummary {
  id: string
  name: string
  slug: string
  seatLimit: number
  createdAt: string
  memberCount: number
}

interface ProvisionOrgResult {
  orgId: string
  ownerUserId: string
  temporaryPassword: string
}

// Platform-wide org listing (core-api GET /admin/orgs, SystemPermissionGuard —
// requires 'org:read' in the JWT).
export function SystemAdminOrgsPage() {
  const qc = useQueryClient()
  const [form, setForm] = useState({ orgName: '', slug: '', ownerEmail: '' })
  const [error, setError] = useState<string | null>(null)
  const [provisioned, setProvisioned] = useState<ProvisionOrgResult | null>(null)

  const orgs = useQuery({
    queryKey: ['system-admin', 'all-orgs'],
    queryFn: () => api.get<OrgSummary[]>('/admin/orgs?limit=100'),
  })

  const provision = useMutation({
    mutationFn: () => api.post<ProvisionOrgResult>('/admin/orgs', form),
    onSuccess: (result) => {
      setProvisioned(result)
      setForm({ orgName: '', slug: '', ownerEmail: '' })
      qc.invalidateQueries({ queryKey: ['system-admin', 'all-orgs'] })
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Provisioning failed'),
  })

  return (
    <div>
      <h1 className="text-xl font-semibold text-slate-800">Organizations</h1>
      <p className="mb-5 text-sm text-slate-400">Every organization on the platform.</p>

      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="text-xs font-medium text-slate-500">Provision organization</div>
        <p className="mb-2 text-[11px] text-slate-400">
          Creates the org and its owner account together (post-contract onboarding).
        </p>
        <div className="grid grid-cols-3 gap-2">
          <input
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
            placeholder="org name"
            value={form.orgName}
            onChange={(e) => setForm({ ...form, orgName: e.target.value })}
          />
          <input
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
            placeholder="slug (lowercase-hyphen)"
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
          />
          <input
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
            placeholder="owner email"
            value={form.ownerEmail}
            onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
          />
        </div>
        <button
          disabled={provision.isPending || !form.orgName || !form.slug || !form.ownerEmail}
          onClick={() => {
            setError(null)
            setProvisioned(null)
            provision.mutate()
          }}
          className="mt-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {provision.isPending ? 'Provisioning…' : 'Provision'}
        </button>
        {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
        {provisioned && (
          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            Org created. Temporary password for the owner (shown once, relay it now):{' '}
            <span className="font-mono font-semibold">{provisioned.temporaryPassword}</span>
          </div>
        )}
      </div>

      {orgs.isError && (
        <p className="text-sm text-rose-600">
          Could not load organizations (need org:read permission).
        </p>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-[11px] uppercase text-slate-400">
            <tr>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Slug</th>
              <th className="px-4 py-2">Seat limit</th>
              <th className="px-4 py-2">Members</th>
              <th className="px-4 py-2">Created</th>
            </tr>
          </thead>
          <tbody>
            {orgs.data?.map((org) => (
              <tr key={org.id} className="border-t border-slate-100">
                <td className="px-4 py-2 font-medium text-slate-800">{org.name}</td>
                <td className="px-4 py-2 font-mono text-xs text-slate-500">{org.slug}</td>
                <td className="px-4 py-2 text-slate-600">{org.seatLimit}</td>
                <td className="px-4 py-2 text-slate-600">{org.memberCount}</td>
                <td className="px-4 py-2 text-slate-400">
                  {new Date(org.createdAt).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orgs.data?.length === 0 && (
          <p className="p-4 text-sm text-slate-400">No organizations yet.</p>
        )}
      </div>
    </div>
  )
}
