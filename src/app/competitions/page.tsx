'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/contexts/LanguageContext'

type Competition = {
  id: string
  name: string
  is_active: boolean
  created_at: string
  memes: { vote_count: number | null }[]
}

export default function CompetitionsPage() {
  const supabase = createClient()
  const router = useRouter()
  const { t, language } = useLanguage()

  const [competitions, setCompetitions] = useState<Competition[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.replace('/login?next=/competitions'); return }

      const { data: profile } = await supabase
        .from('profiles')
        .select('is_approved, is_admin')
        .eq('id', user.id)
        .single()
      if (!profile?.is_admin && !profile?.is_approved) { router.replace('/pending-approval'); return }

      const { data } = await supabase
        .from('competitions')
        .select('id, name, is_active, created_at, memes(vote_count)')
        .order('created_at', { ascending: false })

      setCompetitions((data as Competition[]) ?? [])
      setLoading(false)
    }

    load()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 pt-16 flex items-center justify-center">
        <p className="text-slate-400 text-sm">{t.competitions.loading}</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-50 pt-16 pb-16">
      <div className="max-w-3xl mx-auto px-6 py-10">

        <h1 className="text-2xl font-bold text-slate-900 mb-8">{t.competitions.title}</h1>

        {competitions.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed border-slate-200 rounded-2xl">
            <p className="text-slate-400 text-sm">{t.competitions.noCompetitions}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {competitions.map((comp) => (
              <Link
                key={comp.id}
                href={`/competitions/${comp.id}`}
                className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between hover:border-iaso-400 hover:shadow-sm transition-all"
              >
                <div>
                  <p className="font-semibold text-slate-900">{comp.name}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {new Date(comp.created_at).toLocaleDateString(language === 'fr' ? 'fr-CA' : 'en-CA', {
                      year: 'numeric',
                      month: 'long',
                    })}
                  </p>
                </div>
                {(() => {
                  const hasVotes = comp.memes.some(m => (m.vote_count ?? 0) > 0)
                  const label = comp.is_active
                    ? t.competitions.active
                    : hasVotes ? t.competitions.completed : t.competitions.closed
                  const cls = comp.is_active
                    ? 'bg-green-100 text-green-700'
                    : hasVotes ? 'bg-iaso-100 text-iaso-700' : 'bg-slate-100 text-slate-500'
                  return (
                    <span className={`text-xs font-semibold px-3 py-1 rounded-full ${cls}`}>
                      {label}
                    </span>
                  )
                })()}
              </Link>
            ))}
          </div>
        )}

      </div>
    </div>
  )
}
