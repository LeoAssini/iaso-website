'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/contexts/LanguageContext'

type Competition = {
  id: string
  name: string
  is_active: boolean
}

type Meme = {
  id: string
  title: string | null
  image_url: string
  owner_name: string | null
  vote_count: number | null
}

export default function CompetitionGalleryPage() {
  const supabase = createClient()
  const router = useRouter()
  const params = useParams()
  const { t } = useLanguage()
  const id = params.id as string

  const [competition, setCompetition] = useState<Competition | null>(null)
  const [memes, setMemes] = useState<Meme[]>([])
  const [userId, setUserId] = useState<string | null>(null)
  const [existingVotes, setExistingVotes] = useState<Set<string>>(new Set())
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [submitting, setSubmitting] = useState(false)
  const [voteError, setVoteError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [lightbox, setLightbox] = useState<Meme | null>(null)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.replace(`/login?next=/competitions/${id}`); return }

      const { data: profile } = await supabase
        .from('profiles')
        .select('is_approved, is_admin')
        .eq('id', user.id)
        .single()
      if (!profile?.is_admin && !profile?.is_approved) { router.replace('/pending-approval'); return }

      setUserId(user.id)

      const { data: comp } = await supabase
        .from('competitions')
        .select('id, name, is_active')
        .eq('id', id)
        .single()

      if (!comp) { router.replace('/competitions'); return }

      setCompetition(comp as Competition)

      const isActive = (comp as Competition).is_active

      const memesQuery = supabase
        .from('memes')
        .select('id, title, image_url, owner_name, vote_count')
        .eq('competition_id', id)

      const orderedMemesQuery = isActive
        ? memesQuery.order('created_at', { ascending: false })
        : memesQuery.order('vote_count', { ascending: false, nullsFirst: false })

      const [{ data: memesData }, { data: votesData }] = await Promise.all([
        orderedMemesQuery,
        supabase
          .from('votes')
          .select('meme_id')
          .eq('user_id', user.id)
          .eq('competition_id', id),
      ])

      setMemes((memesData as Meme[]) ?? [])
      setExistingVotes(new Set((votesData ?? []).map((v) => v.meme_id)))
      setLoading(false)
    }

    load()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  function toggleSelect(memeId: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(memeId)) {
        next.delete(memeId)
      } else if (next.size < 3) {
        next.add(memeId)
      }
      return next
    })
  }

  async function handleSubmit() {
    if (selected.size !== 3 || !userId || !competition) return
    setSubmitting(true)
    setVoteError(null)

    const rows = Array.from(selected).map((memeId) => ({
      meme_id: memeId,
      user_id: userId,
      competition_id: competition.id,
    }))

    const { error } = await supabase.from('votes').insert(rows)

    if (error) {
      setVoteError(t.competitions.voteError)
      setSubmitting(false)
      return
    }

    setExistingVotes(new Set(selected))
    setSelected(new Set())
    setSubmitting(false)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 pt-16 flex items-center justify-center">
        <p className="text-slate-400 text-sm">{t.competitions.loading}</p>
      </div>
    )
  }

  if (!competition) return null

  const hasVoted = existingVotes.size > 0
  const canVote = competition.is_active && !hasVoted
  const isClosed = !competition.is_active
  const podium = isClosed ? memes.slice(0, 3) : []
  const rest = isClosed ? memes.slice(3) : memes

  const medalStyles: Record<number, { border: string; badge: string; bg: string }> = {
    1: { border: 'border-yellow-400', badge: 'bg-gradient-to-br from-yellow-300 to-amber-500 text-amber-900 shadow-sm', bg: 'bg-gradient-to-b from-yellow-100 to-amber-200' },
    2: { border: 'border-slate-300', badge: 'bg-gradient-to-br from-slate-200 to-slate-400 text-slate-700 shadow-sm', bg: 'bg-gradient-to-b from-slate-50 to-slate-100' },
    3: { border: 'border-stone-400', badge: 'bg-gradient-to-br from-amber-600 to-amber-900 text-amber-100 shadow-sm', bg: 'bg-gradient-to-b from-stone-50/60 to-stone-100/60' },
  }

  return (
    <div className="min-h-screen bg-slate-50 pt-16 pb-32">
      <div className="max-w-4xl mx-auto px-6 py-10">

        {/* Header */}
        <div className="mb-6">
          <Link
            href="/competitions"
            className="text-sm text-slate-500 hover:text-slate-900 transition-colors mb-4 inline-block"
          >
            ← {t.competitions.back}
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{competition.name}</h1>
            <span
              className={`text-xs font-semibold px-3 py-1 rounded-full ${
                competition.is_active
                  ? 'bg-green-100 text-green-700'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {competition.is_active ? t.competitions.active : t.competitions.closed}
            </span>
          </div>
        </div>

        {/* Congratulations banner */}
        {isClosed && memes.length > 0 && (
          <div className="rounded-2xl bg-gradient-to-br from-amber-50 to-yellow-50 border border-amber-200 px-6 py-6 mb-10 text-center">
            <p className="text-3xl mb-2">🎉</p>
            <p className="text-lg font-bold text-amber-900">{t.competitions.congrats}</p>
          </div>
        )}

        {/* Voting banner */}
        {competition.is_active && (
          <div
            className={`rounded-xl px-5 py-4 mb-8 flex items-center justify-between gap-4 ${
              hasVoted
                ? 'bg-green-50 border border-green-200'
                : 'bg-iaso-600 text-white'
            }`}
          >
            {hasVoted ? (
              <p className="text-sm font-medium text-green-700">{t.competitions.alreadyVoted}</p>
            ) : (
              <>
                <p className="text-sm font-semibold">{t.competitions.pickTop3}</p>
                <span className="text-sm font-bold tabular-nums opacity-80 flex-shrink-0">
                  {t.competitions.selectedCount(selected.size)}
                </span>
              </>
            )}
          </div>
        )}

        {memes.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed border-slate-200 rounded-2xl">
            <p className="text-slate-400 text-sm">{t.competitions.noMemes}</p>
          </div>
        ) : (
          <>
            {/* Podium — top 3 when closed */}
            {isClosed && podium.length > 0 && (
              <div className="mb-10">
                <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">
                  {t.competitions.podium}
                </h2>
                {(() => {
                  const card = (meme: Meme, rank: number) => {
                    const style = medalStyles[rank]
                    return (
                      <div
                        onDoubleClick={() => setLightbox(meme)}
                        className={`rounded-xl border-2 overflow-hidden cursor-pointer hover:shadow-lg transition-shadow ${style.border} ${style.bg}`}
                      >
                        <div className="bg-slate-100 relative h-48">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={meme.image_url} alt={meme.title ?? 'Mème'} className="w-full h-full object-cover" />
                          <div className={`absolute top-2 left-2 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${style.badge}`}>
                            {rank}
                          </div>
                        </div>
                        <div className="p-3">
                          <p className="text-sm font-medium text-slate-700 truncate">
                            {meme.title ?? <span className="text-slate-400 italic font-normal">{t.competitions.untitled}</span>}
                          </p>
                          {meme.owner_name && (
                            <p className="text-xs text-slate-400 mt-0.5 truncate">{meme.owner_name}</p>
                          )}
                          {meme.vote_count !== null && (
                            <p className="text-xs font-semibold text-slate-500 mt-1.5">
                              {t.competitions.voteCount(meme.vote_count)}
                            </p>
                          )}
                        </div>
                      </div>
                    )
                  }
                  return (
                    <div className="flex flex-col items-center gap-4">
                      {podium[0] && (
                        <div className="w-full max-w-xs">
                          {card(podium[0], 1)}
                        </div>
                      )}
                      {podium.length > 1 && (
                        <div className="w-full max-w-[656px] grid grid-cols-2 gap-4">
                          {podium[1] && card(podium[1], 2)}
                          {podium[2] && card(podium[2], 3)}
                        </div>
                      )}
                    </div>
                  )
                })()}
              </div>
            )}

            {/* All memes (active) or rest (closed) */}
            {rest.length > 0 && (
              <div>
                <div className="mb-4">
                  <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
                    {isClosed ? t.competitions.otherMemes : t.competitions.memes}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">{t.competitions.doubleClickHint}</p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {rest.map((meme) => {
                    const isVoted = existingVotes.has(meme.id)
                    const isSelected = selected.has(meme.id)
                    const isMaxed = selected.size >= 3 && !isSelected

                    return (
                      <div
                        key={meme.id}
                        onDoubleClick={() => setLightbox(meme)}
                        className={`relative bg-white rounded-xl border-2 overflow-hidden transition-all duration-200 hover:scale-[1.2] hover:z-10 hover:shadow-2xl cursor-pointer ${
                          isVoted
                            ? 'border-green-400'
                            : isSelected
                            ? 'border-iaso-500 shadow-md'
                            : 'border-slate-200'
                        }`}
                      >
                        <div className="bg-slate-100 relative">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={meme.image_url}
                            alt={meme.title ?? 'Mème'}
                            className="w-full h-auto"
                          />
                          {isVoted && !isClosed && (
                            <div className="absolute top-2 right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center">
                              <svg className="w-3.5 h-3.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                              </svg>
                            </div>
                          )}
                        </div>
                        <div className="p-3">
                          <p className="text-sm font-medium text-slate-700 truncate">
                            {meme.title ?? <span className="text-slate-400 italic font-normal">{t.competitions.untitled}</span>}
                          </p>
                          {meme.owner_name && (
                            <p className="text-xs text-slate-400 mt-0.5 truncate">{meme.owner_name}</p>
                          )}
                          {isClosed && meme.vote_count !== null && (
                            <p className="text-xs font-semibold text-slate-500 mt-1.5">
                              {t.competitions.voteCount(meme.vote_count)}
                            </p>
                          )}
                          {canVote && (
                            <button
                              onClick={() => toggleSelect(meme.id)}
                              disabled={isMaxed}
                              className={`mt-2 w-full text-xs font-semibold py-1.5 rounded-lg transition-colors ${
                                isSelected
                                  ? 'bg-iaso-600 text-white hover:bg-iaso-700'
                                  : isMaxed
                                  ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              {isSelected ? t.competitions.selected : t.competitions.select}
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </>
        )}

      </div>

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-6"
          onClick={() => setLightbox(null)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightbox.image_url}
            alt={lightbox.title ?? 'Mème'}
            className="max-w-[90vw] max-h-[90vh] object-contain rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* Fixed submit bar */}
      {canVote && selected.size > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-4">
          <div className="max-w-4xl mx-auto flex items-center justify-between gap-4">
            {voteError && <p className="text-sm text-red-500">{voteError}</p>}
            <span className="text-sm text-slate-500 ml-auto">
              {t.competitions.selectedCount(selected.size)}
            </span>
            <button
              onClick={handleSubmit}
              disabled={selected.size !== 3 || submitting}
              className="bg-iaso-600 hover:bg-iaso-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-semibold px-6 py-2.5 rounded-lg text-sm transition-colors"
            >
              {submitting ? t.competitions.submitting : t.competitions.submit}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
