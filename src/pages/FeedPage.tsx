import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ApiError } from '../lib/api'

interface FeedItem {
  itemId: string
  spaceId: string
  type: string
  title: string
  createdByUserId: string
  createdAt: string
}

export function FeedPage() {
  const qc = useQueryClient()
  const [spaceId, setSpaceId] = useState('')
  const [error, setError] = useState<string | null>(null)

  const feed = useQuery({
    queryKey: ['feed'],
    queryFn: () => api.get<FeedItem[]>('/feed?limit=50'),
  })

  const follow = useMutation({
    mutationFn: () => api.post('/follows', { targetType: 'SPACE', targetId: spaceId }),
    onSuccess: () => {
      setSpaceId('')
      qc.invalidateQueries({ queryKey: ['feed'] })
    },
    onError: (e) => setError(e instanceof ApiError ? e.message : 'Follow failed'),
  })

  return (
    <div className="mx-auto max-w-2xl px-6 py-8">
      <h1 className="text-xl font-semibold text-slate-800">Feed</h1>
      <p className="mb-5 text-sm text-slate-400">
        Published items from spaces you follow, newest first.
      </p>

      <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="text-xs font-medium text-slate-500">Follow a space</div>
        <div className="mt-2 flex gap-2">
          <input
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500"
            placeholder="space id (uuid)"
            value={spaceId}
            onChange={(e) => setSpaceId(e.target.value)}
          />
          <button
            disabled={follow.isPending || !spaceId}
            onClick={() => {
              setError(null)
              follow.mutate()
            }}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {follow.isPending ? 'Following…' : 'Follow'}
          </button>
        </div>
        {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
      </div>

      {feed.isError && (
        <p className="text-sm text-rose-600">
          Could not load feed{' '}
          {feed.error instanceof ApiError && feed.error.status === 403
            ? '(need org membership — this endpoint uses OrgGuard).'
            : '.'}
        </p>
      )}

      <div className="space-y-2">
        {feed.data?.map((it) => (
          <div key={it.itemId} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-sm font-medium text-slate-800">{it.title}</div>
            <div className="mt-0.5 text-[11px] text-slate-400">
              {it.type} · space {it.spaceId.slice(0, 8)}… ·{' '}
              {new Date(it.createdAt).toLocaleString()}
            </div>
          </div>
        ))}
        {feed.data?.length === 0 && (
          <p className="text-sm text-slate-400">
            Nothing yet. Follow a space above, then publish an item in Knowledge to see it here.
          </p>
        )}
      </div>
    </div>
  )
}
