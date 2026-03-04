'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

type Competition = {
  id: string
  name: string
  is_active: boolean
  created_at: string
}

type Profile = { id: string; display_name: string | null; email: string | null }

type Meme = {
  id: string
  competition_id: string
  owner_name: string | null
  title: string | null
  image_url: string
  storage_path: string
  created_at: string
}

export default function AdminPage() {
  const supabase = createClient()
  const router = useRouter()

  const [userEmail, setUserEmail] = useState('')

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

  // Upload state
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [title, setTitle] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [uploadSuccess, setUploadSuccess] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user?.email) setUserEmail(user.email)
    })
    fetchCompetitions()
    supabase.from('profiles').select('id, display_name, email').order('display_name')
      .then(({ data }) => setProfiles(data ?? []))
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

  async function deleteCompetition(comp: Competition) {
    if (!confirm(`Supprimer la compétition « ${comp.name} » et tous ses mèmes ?`)) return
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
    if (!confirm(`Supprimer le mème${meme.owner_name ? ` de ${meme.owner_name}` : ''} ?`)) return
    await supabase.from('memes').delete().eq('id', meme.id)
    await supabase.storage.from('memes').remove([meme.storage_path])
    if (selectedComp) fetchMemes(selectedComp.id)
  }

  return (
    <div className="min-h-screen bg-slate-50 pt-16 pb-16">
      <div className="max-w-5xl mx-auto px-6 py-10">

        {/* Header */}
        <div className="flex items-center justify-between mb-10">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Administration</h1>
            <p className="text-sm text-slate-400 mt-0.5">{userEmail}</p>
          </div>
          <button
            onClick={async () => { await supabase.auth.signOut(); router.push('/') }}
            className="text-sm text-slate-500 hover:text-slate-900 border border-slate-200 rounded-lg px-4 py-2 transition-colors"
          >
            Déconnexion
          </button>
        </div>

        {/* Competitions section */}
        <div className="mb-12">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <h2 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">
              Compétitions
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCompName}
                onChange={(e) => setNewCompName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && createCompetition()}
                placeholder="ex. Mars 2026"
                className="border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-iaso-400 focus:border-transparent w-48"
              />
              <button
                onClick={createCompetition}
                disabled={!newCompName.trim() || creating}
                className="px-4 py-2 bg-iaso-600 hover:bg-iaso-800 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {creating ? '…' : 'Créer'}
              </button>
            </div>
          </div>

          {loadingComps ? (
            <p className="text-slate-400 text-sm">Chargement…</p>
          ) : competitions.length === 0 ? (
            <div className="text-center py-14 border-2 border-dashed border-slate-200 rounded-2xl">
              <p className="text-slate-400 text-sm">Aucune compétition. Créez-en une ci-dessus.</p>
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
                      {comp.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      onClick={() => setSelectedComp(comp)}
                      className="text-xs font-semibold text-iaso-600 hover:text-iaso-800 border border-iaso-200 hover:border-iaso-400 rounded-md px-3 py-1.5 transition-colors"
                    >
                      Gérer les mèmes
                    </button>
                    <button
                      onClick={() => toggleActive(comp)}
                      className="text-xs font-semibold text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-400 rounded-md px-3 py-1.5 transition-colors"
                    >
                      {comp.is_active ? 'Désactiver' : 'Activer'}
                    </button>
                    <button
                      onClick={() => deleteCompetition(comp)}
                      className="text-xs text-red-400 hover:text-red-600 transition-colors ml-auto"
                    >
                      Supprimer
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
                  Gérer les mèmes
                </h2>
                <p className="text-sm font-medium text-slate-700 mt-0.5">{selectedComp.name}</p>
              </div>
              <span className="text-sm text-slate-400">{memes.length} mème{memes.length !== 1 ? 's' : ''}</span>
            </div>

            {/* Upload form */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-8">
              <h3 className="text-sm font-semibold text-slate-700 mb-4">Ajouter un mème</h3>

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
                  <img src={preview} alt="Aperçu" className="max-h-48 rounded-lg object-contain" />
                ) : (
                  <>
                    <p className="text-sm text-slate-500">Glissez une image ici ou cliquez pour parcourir</p>
                    <p className="text-xs text-slate-400 mt-1">PNG, JPG, GIF…</p>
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
                placeholder="Titre (optionnel)"
                className="mt-4 w-full border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-iaso-400 focus:border-transparent"
              />

              {/* Author dropdown */}
              <select
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="mt-3 w-full border border-slate-200 rounded-lg px-4 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-iaso-400 focus:border-transparent bg-white"
              >
                <option value="">— Auteur (optionnel) —</option>
                {profiles.map((p) => (
                  <option key={p.id} value={p.display_name ?? p.email ?? p.id}>
                    {p.display_name ?? p.email}
                  </option>
                ))}
              </select>

              {/* Error / Success */}
              {uploadError && <p className="mt-3 text-sm text-red-500">{uploadError}</p>}
              {uploadSuccess && <p className="mt-3 text-sm text-emerald-600">Mème ajouté avec succès !</p>}

              {/* Buttons */}
              <div className="flex gap-3 mt-4">
                <button
                  onClick={handleUpload}
                  disabled={!file || uploading}
                  className="px-5 py-2 bg-iaso-600 hover:bg-iaso-800 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  {uploading ? 'Envoi…' : 'Envoyer'}
                </button>
                {file && (
                  <button
                    onClick={clearForm}
                    className="px-5 py-2 text-sm text-slate-500 hover:text-slate-900 border border-slate-200 hover:border-slate-400 rounded-lg transition-colors"
                  >
                    Annuler
                  </button>
                )}
              </div>
            </div>

            {loadingMemes ? (
              <p className="text-slate-400 text-sm">Chargement…</p>
            ) : memes.length === 0 ? (
              <div className="text-center py-16 border-2 border-dashed border-slate-200 rounded-2xl">
                <p className="text-slate-400 text-sm">Aucun mème pour cette compétition.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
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
                      <p className="text-sm text-slate-700 font-medium truncate">
                        {meme.title ?? <span className="text-slate-400 italic font-normal">Sans titre</span>}
                      </p>
                      {meme.owner_name && (
                        <p className="text-xs text-slate-400 truncate mt-0.5">{meme.owner_name}</p>
                      )}
                      <button
                        onClick={() => handleDeleteMeme(meme)}
                        className="mt-2 text-xs text-red-400 hover:text-red-600 transition-colors"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  )
}
