'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/contexts/LanguageContext'

type Profile = { display_name: string | null; email: string | null; is_admin: boolean; is_approved: boolean }

type Meme = {
  id: string
  title: string | null
  image_url: string
  owner_name: string | null
  competition_id: string
  vote_count: number | null
  competitions: { name: string; is_active: boolean } | null
}

function initials(profile: Profile): string {
  const name = profile.display_name ?? profile.email ?? '?'
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

export default function ProfilePage() {
  const supabase = createClient()
  const router = useRouter()
  const { t } = useLanguage()

  const [profile, setProfile] = useState<Profile | null>(null)
  const [memes, setMemes] = useState<Meme[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.replace('/login'); return }

      const { data: prof } = await supabase
        .from('profiles')
        .select('display_name, email, is_admin, is_approved')
        .eq('id', user.id)
        .single()

      if (!prof) { setLoading(false); return }

      // Admins belong in /admin
      if (prof.is_admin) { router.replace('/admin'); return }

      if (!prof.is_approved) { router.replace('/pending-approval'); return }

      setProfile(prof)

      // Fetch memes attributed to this user by display_name
      if (prof.display_name) {
        const { data: memesData } = await supabase
          .from('memes')
          .select('id, title, image_url, owner_name, competition_id, vote_count, competitions(name, is_active)')
          .eq('owner_name', prof.display_name)
          .order('created_at', { ascending: false })
        setMemes((memesData as unknown as Meme[]) ?? [])
      }

      setLoading(false)
    }

    load()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function handleSignOut() {
    await supabase.auth.signOut()
    router.push('/')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 pt-16 flex items-center justify-center">
        <p className="text-slate-400 text-sm">{t.profile.loading}</p>
      </div>
    )
  }

  if (!profile) return null

  return (
    <div className="min-h-screen bg-slate-50 pt-16 pb-16">
      <div className="max-w-3xl mx-auto px-6 py-10">

        {/* Profile card */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-10 flex items-center gap-5">
          <div className="w-14 h-14 rounded-full bg-iaso-600 text-white text-lg font-bold flex items-center justify-center flex-shrink-0">
            {initials(profile)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-lg font-semibold text-slate-900 truncate">
              {profile.display_name ?? profile.email}
            </p>
            {profile.display_name && (
              <p className="text-sm text-slate-400 truncate">{profile.email}</p>
            )}
          </div>
          <button
            onClick={handleSignOut}
            className="text-sm text-slate-500 hover:text-slate-900 border border-slate-200 rounded-lg px-4 py-2 transition-colors flex-shrink-0"
          >
            {t.profile.signOut}
          </button>
        </div>

        {/* Memes section */}
        <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">
          {t.profile.memes}
        </h2>

        {memes.length === 0 ? (
          <div className="text-center py-16 border-2 border-dashed border-slate-200 rounded-2xl">
            <p className="text-slate-400 text-sm">{t.profile.noMemes}</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {memes.map((meme) => (
              <div key={meme.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="aspect-square overflow-hidden bg-slate-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={meme.image_url}
                    alt={meme.title ?? 'Mème'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3">
                  <p className="text-sm font-medium text-slate-700 truncate">
                    {meme.title ?? <span className="text-slate-400 italic font-normal">{t.profile.untitled}</span>}
                  </p>
                  {meme.competitions?.name && (
                    <p className="text-xs text-slate-400 mt-0.5 truncate">{meme.competitions.name}</p>
                  )}
                  {meme.vote_count !== null && (
                    <p className="text-xs font-semibold text-slate-500 mt-1">
                      {t.competitions.voteCount(meme.vote_count)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  )
}
