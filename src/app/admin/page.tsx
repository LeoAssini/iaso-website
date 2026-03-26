'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { useLanguage } from '@/contexts/LanguageContext'

type Competition = {
  id: string
  name: string
  is_active: boolean
  created_at: string
}

type Profile = { id: string; display_name: string | null; email: string | null; is_approved: boolean; is_admin: boolean }

type ProfileMeme = {
  id: string
  title: string | null
  image_url: string
  owner_name: string | null
  competition_id: string
  vote_count: number | null
  competitions: { name: string } | null
}

type Meme = {
  id: string
  competition_id: string
  owner_name: string | null
  title: string | null
  image_url: string
  storage_path: string
  created_at: string
  vote_count: number | null
}

export default function AdminPage() {
  const supabase = createClient()
  const router = useRouter()
  const { t, language } = useLanguage()
  const a = t.admin

  const [userEmail, setUserEmail] = useState('')
  const [activeTab, setActiveTab] = useState<'competitions' | 'users'>('competitions')

  // Competitions
  const [competitions, setCompetitions] = useState<Competition[]>([])
  const [loadingComps, setLoadingComps] = useState(true)
  const [newCompName, setNewCompName] = useState('')
  const [creating, setCreating] = useState(false)

  // Selected competition (for meme management)
  const [selectedComp, setSelectedComp] = useState<Competition | null>(null)

  // Memes for selected competition
  const [memes, setMemes] = useState<Meme[]>([])
  const [loadingMemes, setLoadingMemes] = useState(false)

  // Profiles (for owner attribution dropdown)
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [ownerName, setOwnerName] = useState('')

  // Preview mode (user view)
  const [previewMode, setPreviewMode] = useState(false)
  const [previewComp, setPreviewComp] = useState<Competition | null>(null)
  const [previewMemes, setPreviewMemes] = useState<Meme[]>([])
  const [loadingPreviewMemes, setLoadingPreviewMemes] = useState(false)
  const [lightbox, setLightbox] = useState<Meme | null>(null)
  const [adminDisplayName, setAdminDisplayName] = useState<string | null>(null)
  const [myMemes, setMyMemes] = useState<ProfileMeme[]>([])
  const [loadingMyMemes, setLoadingMyMemes] = useState(true)

  // Upload state
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploadSuccess, setUploadSuccess] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return
      if (user.email) setUserEmail(user.email)

      const { data: prof } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('id', user.id)
        .single()

      if (prof?.display_name) {
        setAdminDisplayName(prof.display_name)
        const { data: memesData } = await supabase
          .from('memes')
          .select('id, title, image_url, owner_name, competition_id, vote_count, competitions(name)')
          .eq('owner_name', prof.display_name)
          .order('created_at', { ascending: false })
        setMyMemes((memesData as unknown as ProfileMeme[]) ?? [])
      }
      setLoadingMyMemes(false)
    })
    fetchCompetitions()
    supabase.from('profiles').select('id, display_name, email, is_approved, is_admin').order('display_name')
      .then(({ data }) => setProfiles((data ?? []) as Profile[]))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (selectedComp) fetchMemes(selectedComp.id)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedComp])

  async function fetchCompetitions() {
    setLoadingComps(true)
    const { data } = await supabase
      .from('competitions')
      .select('*')
      .order('created_at', { ascending: false })
    setCompetitions(data ?? [])
    setLoadingComps(false)
  }

  async function fetchMemes(competitionId: string) {
    setLoadingMemes(true)
    const { data } = await supabase
      .from('memes')
      .select('*')
      .eq('competition_id', competitionId)
      .order('created_at', { ascending: true })
    setMemes(data ?? [])
    setLoadingMemes(false)
  }

  async function fetchPreviewMemes(comp: Competition) {
    setLoadingPreviewMemes(true)
    const query = supabase
      .from('memes')
      .select('*')
      .eq('competition_id', comp.id)
    const orderedQuery = comp.is_active
      ? query.order('created_at', { ascending: false })
      : query.order('vote_count', { ascending: false, nullsFirst: false })
    const { data } = await orderedQuery
    setPreviewMemes(data ?? [])
    setLoadingPreviewMemes(false)
  }

  async function createCompetition() {
    const name = newCompName.trim()
    if (!name) return
    setCreating(true)
    const { data, error } = await supabase
      .from('competitions')
      .insert({ name })
      .select()
      .single()
    setCreating(false)
    if (!error && data) {
      setNewCompName('')
      setCompetitions((prev) => [data, ...prev])
    }
  }

  async function toggleActive(comp: Competition) {
    if (!comp.is_active) {
      await supabase.from('competitions').update({ is_active: false }).neq('id', comp.id)
      await supabase.from('competitions').update({ is_active: true }).eq('id', comp.id)
    } else {
      await supabase.from('competitions').update({ is_active: false }).eq('id', comp.id)
    }
    fetchCompetitions()
  }

  async function closeCompetition(comp: Competition) {
    if (!confirm(a.confirmClose(comp.name))) return
    await supabase.from('competitions').update({ is_active: false }).eq('id', comp.id)
    fetchCompetitions()
  }

  async function deleteAllMemes() {
    if (!confirm(a.confirmDeleteAllMemes)) return
    const { data: allMemes } = await supabase.from('memes').select('id, storage_path')
    if (allMemes && allMemes.length > 0) {
      const paths = allMemes.map((m) => m.storage_path).filter(Boolean)
      if (paths.length > 0) await supabase.storage.from('memes').remove(paths)
      await supabase.from('memes').delete().not('id', 'is', null)
    }
    setMemes([])
  }

  async function deleteCompetition(comp: Competition) {
    if (!confirm(a.confirmDeleteComp(comp.name))) return
    await supabase.from('competitions').delete().eq('id', comp.id)
    if (selectedComp?.id === comp.id) setSelectedComp(null)
    fetchCompetitions()
  }

  function pickFile(f: File) {
    setFile(f)
    setPreview(URL.createObjectURL(f))
    setUploadError(null)
    setUploadSuccess(false)
  }

  function clearForm() {
    setFile(null)
    setPreview(null)
    setTitle('')
    setOwnerName('')
    setUploadError(null)
    setUploadSuccess(false)
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  async function handleUpload() {
    if (!file || !selectedComp) return
    setUploading(true)
    setUploadError(null)

    const ext = file.name.split('.').pop() ?? 'jpg'
    const path = `${selectedComp.id}/${Date.now()}.${ext}`

    const { error: storageError } = await supabase.storage
      .from('memes')
      .upload(path, file)

    if (storageError) {
      setUploadError(storageError.message)
      setUploading(false)
      return
    }

    const { data: urlData } = supabase.storage.from('memes').getPublicUrl(path)

    const { error: dbError } = await supabase.from('memes').insert({
      competition_id: selectedComp.id,
      owner_name: ownerName || null,
      title: title.trim() || null,
      image_url: urlData.publicUrl,
      storage_path: path,
    })

    if (dbError) {
      setUploadError(dbError.message)
      setUploading(false)
      return
    }

    setUploadSuccess(true)
    setUploading(false)
    clearForm()
    fetchMemes(selectedComp.id)
  }

  async function handleDeleteMeme(meme: Meme) {
    if (!confirm(a.confirmDeleteMeme(meme.owner_name))) return
    await supabase.from('memes').delete().eq('id', meme.id)
    await supabase.storage.from('memes').remove([meme.storage_path])
    if (selectedComp) fetchMemes(selectedComp.id)
  }

  async function fetchProfiles() {
    const { data } = await supabase.from('profiles').select('id, display_name, email, is_approved, is_admin').order('display_name')
    setProfiles((data ?? []) as Profile[])
  }

  async function approveUser(userId: string) {
    await supabase.from('profiles').update({ is_approved: true }).eq('id', userId)
    fetchProfiles()
  }

  async function revokeUser(userId: string) {
    await supabase.from('profiles').update({ is_approved: false }).eq('id', userId)
    fetchProfiles()
  }

  return (
    <div className="min-h-screen bg-slate-50 pt-16 pb-16">
      <div className="max-w-5xl mx-auto px-6 py-10">

        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{a.title}</h1>
            <p className="text-sm text-slate-400 mt-0.5">{userEmail}</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => { setPreviewMode((v) => !v); setPreviewComp(null); setLightbox(null) }}
              className={`text-sm font-semibold border rounded-lg px-4 py-2 transition-colors ${
                previewMode
                  ? 'bg-iaso-600 text-white border-iaso-600 hover:bg-iaso-700'
                  : 'text-iaso-600 border-iaso-200 hover:border-iaso-400'
              }`}
            >
              {previewMode ? a.adminView : a.userView}
            </button>
            <button
              onClick={deleteAllMemes}
              className="text-sm text-red-500 hover:text-red-700 border border-red-200 hover:border-red-400 rounded-lg px-4 py-2 transition-colors"
            >
              {a.deleteAllMemes}
            </button>
            <button
              onClick={async () => { await supabase.auth.signOut(); router.push('/') }}
              className="text-sm text-slate-500 hover:text-slate-900 border border-slate-200 rounded-lg px-4 py-2 transition-colors"
            >
              {a.signOut}
            </button>
          </div>
        </div>

        {/* Tab toggle */}
        {!previewMode && (
          <div className="flex gap-1 mb-8 bg-slate-100 rounded-lg p-1 w-fit">
            <button
              onClick={() => setActiveTab('competitions')}
              className={`text-sm font-semibold px-4 py-2 rounded-md transition-colors ${
                activeTab === 'competitions'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {a.competitions}
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`text-sm font-semibold px-4 py-2 rounded-md transition-colors ${
                activeTab === 'users'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {a.users}
              {profiles.filter((p) => !p.is_approved && !p.is_admin).length > 0 && (
                <span className="ml-2 bg-amber-100 text-amber-700 text-xs font-bold px-1.5 py-0.5 rounded-full">
                  {profiles.filter((p) => !p.is_approved && !p.is_admin).length}
                </span>
              )}
            </button>
          </div>
        )}

        {/* Preview mode — user view */}
        {previewMode ? (
          previewComp ? (
            /* Competition detail preview */
            <div>
              <button
                onClick={() => { setPreviewComp(null); setLightbox(null) }}
                className="text-sm text-slate-500 hover:text-slate-900 transition-colors mb-4 inline-block"
              >
                &larr; {a.backToList}
              </button>
              <div className="flex items-center gap-3 mb-6">
                <h2 className="text-2xl font-bold text-slate-900">{previewComp.name}</h2>
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-full ${
                    previewComp.is_active
                      ? 'bg-green-100 text-green-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {previewComp.is_active ? t.competitions.active : t.competitions.closed}
                </span>
              </div>

              <div className="mb-4">
                <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
                  {t.competitions.memes}
                </h3>
                <p className="text-xs text-slate-400 mt-1">{t.competitions.doubleClickHint}</p>
              </div>

              {loadingPreviewMemes ? (
                <p className="text-slate-400 text-sm">{a.loading}</p>
              ) : previewMemes.length === 0 ? (
                <div className="text-center py-16 border-2 border-dashed border-slate-200 rounded-2xl">
                  <p className="text-slate-400 text-sm">{t.competitions.noMemes}</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  {previewMemes.map((meme, index) => {
                    const isClosed = !previewComp.is_active
                    const rank = isClosed ? index + 1 : null
                    const rankStyles: Record<number, { border: string; badge: string }> = {
                      1: { border: 'border-amber-400', badge: 'bg-amber-400 text-white' },
                      2: { border: 'border-slate-400', badge: 'bg-slate-400 text-white' },
                      3: { border: 'border-orange-400', badge: 'bg-orange-400 text-white' },
                    }
                    const rankStyle = rank && rank <= 3 ? rankStyles[rank] : null

                    return (
                      <div
                        key={meme.id}
                        onDoubleClick={() => setLightbox(meme)}
                        className={`relative bg-white rounded-xl border-2 overflow-hidden transition-all duration-200 hover:scale-[1.2] hover:z-10 hover:shadow-2xl cursor-pointer ${
                          rankStyle ? rankStyle.border : 'border-slate-200'
                        }`}
                      >
                        <div className="bg-slate-100 relative">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={meme.image_url}
                            alt={meme.title ?? t.competitions.untitled}
                            className="w-full h-auto"
                          />
                          {rankStyle && (
                            <div className={`absolute top-2 left-2 w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${rankStyle.badge}`}>
                              {rank}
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
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}

              {/* Lightbox */}
              {lightbox && (
                <div
                  className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-6"
                  onClick={() => setLightbox(null)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={lightbox.image_url}
                    alt={lightbox.title ?? t.competitions.untitled}
                    className="max-w-[90vw] max-h-[90vh] object-contain rounded-xl shadow-2xl"
                    onClick={(e) => e.stopPropagation()}
                  />
                </div>
              )}
            </div>
          ) : (
            /* Competitions list + profile preview */
            <div>
              {/* Profile card — same as /profile */}
              <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-10 flex items-center gap-5">
                <div className="w-14 h-14 rounded-full bg-iaso-600 text-white text-lg font-bold flex items-center justify-center flex-shrink-0">
                  {(adminDisplayName ?? userEmail ?? '?')
                    .split(' ')
                    .map((w) => w[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-lg font-semibold text-slate-900 truncate">
                    {adminDisplayName ?? userEmail}
                  </p>
                  {adminDisplayName && (
                    <p className="text-sm text-slate-400 truncate">{userEmail}</p>
                  )}
                </div>
              </div>

              {/* My memes section */}
              <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">
                {t.profile.memes}
              </h2>

              {loadingMyMemes ? (
                <p className="text-slate-400 text-sm mb-10">{t.profile.loading}</p>
              ) : myMemes.length === 0 ? (
                <div className="text-center py-16 border-2 border-dashed border-slate-200 rounded-2xl mb-10">
                  <p className="text-slate-400 text-sm">{t.profile.noMemes}</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-10">
                  {myMemes.map((meme) => (
                    <div key={meme.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                      <div className="aspect-square overflow-hidden bg-slate-100">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={meme.image_url}
                          alt={meme.title ?? t.profile.untitled}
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

              {/* Competitions list */}
              <h2 className="text-2xl font-bold text-slate-900 mb-8">{t.competitions.title}</h2>

              {competitions.length === 0 ? (
                <div className="text-center py-16 border-2 border-dashed border-slate-200 rounded-2xl">
                  <p className="text-slate-400 text-sm">{t.competitions.noCompetitions}</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {competitions.map((comp) => (
                    <button
                      key={comp.id}
                      onClick={() => { setPreviewComp(comp); fetchPreviewMemes(comp) }}
                      className="bg-white rounded-xl border border-slate-200 p-5 flex items-center justify-between hover:border-iaso-400 hover:shadow-sm transition-all text-left"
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
                      <span
                        className={`text-xs font-semibold px-3 py-1 rounded-full ${
                          comp.is_active
                            ? 'bg-green-100 text-green-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {comp.is_active ? t.competitions.active : t.competitions.closed}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )
        ) : activeTab === 'users' ? (
        /* Users management */
        <div>
          {/* Pending users */}
          <div className="mb-10">
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">
              {a.pendingUsers}
            </h2>
            {profiles.filter((p) => !p.is_approved && !p.is_admin).length === 0 ? (
              <div className="text-center py-10 border-2 border-dashed border-slate-200 rounded-2xl">
                <p className="text-slate-400 text-sm">{a.noPendingUsers}</p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {profiles.filter((p) => !p.is_approved && !p.is_admin).map((user) => (
                  <div key={user.id} className="bg-white rounded-xl border border-amber-200 p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-700 text-xs font-bold flex items-center justify-center flex-shrink-0">
                        {(user.display_name ?? user.email ?? '?').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-800">{user.display_name ?? user.email}</p>
                        {user.display_name && <p className="text-xs text-slate-400">{user.email}</p>}
                      </div>
                    </div>
                    <button
                      onClick={() => approveUser(user.id)}
                      className="text-xs font-semibold text-emerald-600 hover:text-emerald-800 border border-emerald-200 hover:border-emerald-400 rounded-md px-3 py-1.5 transition-colors"
                    >
                      {a.approve}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Approved users */}
          <div>
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-4">
              {a.approvedUsers}
            </h2>
            {profiles.filter((p) => p.is_approved && !p.is_admin).length === 0 ? (
              <div className="text-center py-10 border-2 border-dashed border-slate-200 rounded-2xl">
                <p className="text-slate-400 text-sm">{a.noApprovedUsers}</p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {profiles.filter((p) => p.is_approved && !p.is_admin).map((user) => (
                  <div key={user.id} className="bg-white rounded-xl border border-slate-200 p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-iaso-100 text-iaso-700 text-xs font-bold flex items-center justify-center flex-shrink-0">
                        {(user.display_name ?? user.email ?? '?').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-slate-800">{user.display_name ?? user.email}</p>
                        {user.display_name && <p className="text-xs text-slate-400">{user.email}</p>}
                      </div>
                    </div>
                    <button
                      onClick={() => revokeUser(user.id)}
                      className="text-xs font-semibold text-red-400 hover:text-red-600 border border-red-200 hover:border-red-400 rounded-md px-3 py-1.5 transition-colors"
                    >
                      {a.revoke}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
        ) : (
        <>
        {/* Competitions section */}
        <div className="mb-12">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
              {a.competitions}
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCompName}
                onChange={(e) => setNewCompName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && createCompetition()}
                placeholder={a.placeholder}
                className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-iaso-400 focus:border-transparent w-48"
              />
              <button
                onClick={createCompetition}
                disabled={!newCompName.trim() || creating}
                className="px-4 py-2 bg-iaso-600 hover:bg-iaso-800 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {creating ? '…' : a.create}
              </button>
            </div>
          </div>

          {loadingComps ? (
            <p className="text-slate-400 text-sm">{a.loading}</p>
          ) : competitions.length === 0 ? (
            <div className="text-center py-14 border-2 border-dashed border-slate-200 rounded-2xl">
              <p className="text-slate-400 text-sm">{a.noCompetitions}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {competitions.map((comp) => (
                <div
                  key={comp.id}
                  className={`bg-white rounded-2xl border p-5 transition-colors ${
                    selectedComp?.id === comp.id
                      ? 'border-iaso-400 ring-1 ring-iaso-400'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-4">
                    <p className="font-semibold text-slate-800 leading-snug">{comp.name}</p>
                    <span
                      className={`text-xs font-medium px-2 py-0.5 rounded-full flex-shrink-0 ${
                        comp.is_active
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {comp.is_active ? a.active : a.inactive}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => setSelectedComp(comp)}
                      className="text-xs font-semibold text-iaso-600 hover:text-iaso-800 border border-iaso-200 hover:border-iaso-400 rounded-md px-3 py-1.5 transition-colors"
                    >
                      {a.manageMemes}
                    </button>
                    {comp.is_active ? (
                      <button
                        onClick={() => closeCompetition(comp)}
                        className="text-xs font-semibold text-red-500 hover:text-red-700 border border-red-200 hover:border-red-400 rounded-md px-3 py-1.5 transition-colors"
                      >
                        {a.close}
                      </button>
                    ) : (
                      <button
                        onClick={() => toggleActive(comp)}
                        className="text-xs font-semibold text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-400 rounded-md px-3 py-1.5 transition-colors"
                      >
                        {a.activate}
                      </button>
                    )}
                    <button
                      onClick={() => deleteCompetition(comp)}
                      className="text-xs text-red-400 hover:text-red-600 transition-colors ml-auto"
                    >
                      {a.delete}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Meme management — only shown when a competition is selected */}
        {selectedComp && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
                  {a.manageMemes}
                </h2>
                <p className="text-sm font-medium text-slate-700 mt-0.5">{selectedComp.name}</p>
              </div>
              <span className="text-sm text-slate-400">{a.memeCount(memes.length)}</span>
            </div>

            {/* Upload form */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-8">
              <h3 className="text-sm font-semibold text-slate-700 mb-4">{a.addMeme}</h3>

              {/* Drop zone */}
              <div
                className={`border-2 border-dashed rounded-xl flex flex-col items-center justify-center py-10 cursor-pointer transition-colors ${
                  file ? 'border-iaso-400 bg-iaso-50' : 'border-slate-200 hover:border-iaso-300'
                }`}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault()
                  const f = e.dataTransfer.files[0]
                  if (f) pickFile(f)
                }}
              >
                {preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt={a.preview} className="max-h-48 rounded-lg object-contain" />
                ) : (
                  <>
                    <p className="text-sm text-slate-500">{a.dropHint}</p>
                    <p className="text-xs text-slate-400 mt-1">{a.fileTypes}</p>
                  </>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) pickFile(f)
                  }}
                />
              </div>

              {/* Title input */}
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={a.titlePlaceholder}
                className="mt-4 w-full border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-iaso-400 focus:border-transparent"
              />

              {/* Author dropdown */}
              <select
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="mt-3 w-full border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-iaso-400 focus:border-transparent bg-white"
              >
                <option value="">{a.authorPlaceholder}</option>
                {profiles.map((p) => (
                  <option key={p.id} value={p.display_name ?? p.email ?? p.id}>
                    {p.display_name ?? p.email}
                  </option>
                ))}
              </select>

              {/* Error / Success */}
              {uploadError && <p className="mt-3 text-sm text-red-500">{uploadError}</p>}
              {uploadSuccess && <p className="mt-3 text-sm text-emerald-600">{a.uploadSuccess}</p>}

              {/* Buttons */}
              <div className="flex gap-3 mt-4">
                <button
                  onClick={handleUpload}
                  disabled={!file || uploading}
                  className="px-5 py-2 bg-iaso-600 hover:bg-iaso-800 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {uploading ? a.uploading : a.upload}
                </button>
                {file && (
                  <button
                    onClick={clearForm}
                    className="px-5 py-2 text-sm text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-400 rounded-lg transition-colors"
                  >
                    {a.cancel}
                  </button>
                )}
              </div>
            </div>

            {loadingMemes ? (
              <p className="text-slate-400 text-sm">{a.loading}</p>
            ) : memes.length === 0 ? (
              <div className="text-center py-16 border-2 border-dashed border-slate-200 rounded-2xl">
                <p className="text-slate-400 text-sm">{a.noMemes}</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {memes.map((meme) => (
                  <div key={meme.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                    <div className="aspect-square overflow-hidden bg-slate-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={meme.image_url}
                        alt={meme.title ?? a.untitled}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-3">
                      <p className="text-sm text-slate-700 font-medium truncate">
                        {meme.title ?? <span className="text-slate-400 italic font-normal">{a.untitled}</span>}
                      </p>
                      {meme.owner_name && (
                        <p className="text-xs text-slate-400 truncate mt-0.5">{meme.owner_name}</p>
                      )}
                      <button
                        onClick={() => handleDeleteMeme(meme)}
                        className="mt-2 text-xs text-red-400 hover:text-red-600 transition-colors"
                      >
                        {a.delete}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
        </>
        )}

      </div>
    </div>
  )
}
