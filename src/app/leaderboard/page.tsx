'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/contexts/LanguageContext'

type SortKey = 'wins' | 'memes' | 'votes'
type SortDir = 'desc' | 'asc'

type MemeRow = {
  owner_name: string | null
  vote_count: number | null
  competition_id: string | null
  competitions: { is_active: boolean }[] | null
}

type UserStats = {
  name: string
  memes: number
  wins: number
  votes: number
}

function computeLeaderboard(rows: MemeRow[]): UserStats[] {
  // Group memes by owner_name
  const byUser = new Map<string, MemeRow[]>()
  for (const row of rows) {
    if (!row.owner_name) continue
    const list = byUser.get(row.owner_name) ?? []
    list.push(row)
    byUser.set(row.owner_name, list)
  }

  // For each closed competition (is_active=false, has at least one vote), find winner
  const competitionWinner = new Map<string, string>() // competition_id -> owner_name
  const byComp = new Map<string, MemeRow[]>()
  for (const row of rows) {
    if (!row.competition_id) continue
    const list = byComp.get(row.competition_id) ?? []
    list.push(row)
    byComp.set(row.competition_id, list)
  }
  for (const [compId, memes] of byComp) {
    const isClosed = memes.some(m => m.competitions?.[0]?.is_active === false)
    const hasVotes = memes.some(m => (m.vote_count ?? 0) > 0)
    if (!isClosed || !hasVotes) continue
    // Top 3 memes by vote_count are considered winners
    const sorted = [...memes].sort((a, b) => (b.vote_count ?? 0) - (a.vote_count ?? 0))
    for (const podiumMeme of sorted.slice(0, 3)) {
      if (podiumMeme.owner_name) {
        competitionWinner.set(`${compId}:${podiumMeme.owner_name}`, podiumMeme.owner_name)
      }
    }
  }

  // Count podium appearances per user
  const winsPerUser = new Map<string, number>()
  for (const ownerName of competitionWinner.values()) {
    winsPerUser.set(ownerName, (winsPerUser.get(ownerName) ?? 0) + 1)
  }

  // Build stats
  const stats: UserStats[] = []
  for (const [name, memes] of byUser) {
    stats.push({
      name,
      memes: memes.length,
      wins: winsPerUser.get(name) ?? 0,
      votes: memes.reduce((sum, m) => sum + (m.vote_count ?? 0), 0),
    })
  }
  return stats
}

const MEDAL = ['🥇', '🥈', '🥉']

export default function LeaderboardPage() {
  const supabase = createClient()
  const router = useRouter()
  const { t } = useLanguage()
  const lb = t.leaderboard

  const [rows, setRows] = useState<MemeRow[]>([])
  const [loading, setLoading] = useState(true)
  const [sortKey, setSortKey] = useState<SortKey>('wins')
  const [sortDir, setSortDir] = useState<SortDir>('desc')

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.replace('/login?next=/leaderboard'); return }

      const { data: profile } = await supabase
        .from('profiles')
        .select('is_approved, is_admin')
        .eq('id', user.id)
        .single()
      if (!profile?.is_admin && !profile?.is_approved) { router.replace('/pending-approval'); return }

      const { data } = await supabase
        .from('memes')
        .select('owner_name, vote_count, competition_id, competitions(is_active)')

      setRows((data as MemeRow[]) ?? [])
      setLoading(false)
    }
    load()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const stats = useMemo(() => computeLeaderboard(rows), [rows])

  const sorted = useMemo(() => {
    const multiplier = sortDir === 'desc' ? -1 : 1
    return [...stats].sort((a, b) => {
      const diff = a[sortKey] - b[sortKey]
      return diff * multiplier
    })
  }, [stats, sortKey, sortDir])

  function handleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDir(d => d === 'desc' ? 'asc' : 'desc')
    } else {
      setSortKey(key)
      setSortDir('desc')
    }
  }

  function arrow(key: SortKey) {
    if (key !== sortKey) return <span className="ml-1 text-slate-300">↕</span>
    return <span className="ml-1">{sortDir === 'desc' ? '↓' : '↑'}</span>
  }

  const rowBg = (i: number) => {
    if (i === 0) return 'bg-amber-50'
    if (i === 1) return 'bg-slate-100'
    if (i === 2) return 'bg-orange-50'
    return i % 2 === 0 ? 'bg-white' : 'bg-slate-50'
  }

  return (
    <main className="min-h-screen bg-slate-50 pt-24 pb-16 px-4">
      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold text-iaso-950 mb-8">{lb.title}</h1>

        {loading ? (
          <p className="text-slate-500">{lb.loading}</p>
        ) : sorted.length === 0 ? (
          <p className="text-slate-500">{lb.noData}</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 shadow-sm">
            <table className="w-full text-sm">
              <thead className="bg-white border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-slate-500 w-10">{lb.rank}</th>
                  <th className="px-4 py-3 text-left font-semibold text-slate-700">{lb.name}</th>
                  <th
                    className="px-4 py-3 text-right font-semibold text-slate-700 cursor-pointer select-none hover:text-iaso-600 transition-colors"
                    onClick={() => handleSort('memes')}
                  >
                    {lb.memesUploaded}{arrow('memes')}
                  </th>
                  <th
                    className="px-4 py-3 text-right font-semibold text-slate-700 cursor-pointer select-none hover:text-iaso-600 transition-colors"
                    onClick={() => handleSort('wins')}
                  >
                    {lb.competitionsWon}{arrow('wins')}
                  </th>
                  <th
                    className="px-4 py-3 text-right font-semibold text-slate-700 cursor-pointer select-none hover:text-iaso-600 transition-colors"
                    onClick={() => handleSort('votes')}
                  >
                    {lb.totalVotes}{arrow('votes')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((user, i) => (
                  <tr key={user.name} className={`${rowBg(i)} border-b border-slate-100 last:border-0`}>
                    <td className="px-4 py-3 text-center text-slate-400 font-mono text-xs">
                      {i < 3 ? MEDAL[i] : i + 1}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">{user.name}</td>
                    <td className="px-4 py-3 text-right text-slate-600 tabular-nums">{user.memes}</td>
                    <td className="px-4 py-3 text-right text-slate-600 tabular-nums font-semibold">{user.wins}</td>
                    <td className="px-4 py-3 text-right text-slate-600 tabular-nums">{user.votes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  )
}
