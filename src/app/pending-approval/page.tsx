'use client'

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useLanguage } from '@/contexts/LanguageContext'

export default function PendingApprovalPage() {
  const supabase = createClient()
  const router = useRouter()
  const { t } = useLanguage()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function check() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.replace('/login'); return }

      const { data: profile } = await supabase
        .from('profiles')
        .select('is_approved, is_admin')
        .eq('id', user.id)
        .single()

      if (profile?.is_admin || profile?.is_approved) {
        router.replace('/competitions')
        return
      }
      setLoading(false)
    }
    check()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (loading) return null

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
      <div className="max-w-md w-full text-center">
        <div className="bg-white rounded-2xl border border-slate-200 p-10">
          <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-600 text-2xl font-bold flex items-center justify-center mx-auto mb-6">
            ?
          </div>
          <h1 className="text-xl font-bold text-slate-900 mb-3">{t.pending.title}</h1>
          <p className="text-sm text-slate-500 mb-8">{t.pending.description}</p>
          <div className="flex flex-col gap-3">
            <Link
              href="/"
              className="text-sm font-semibold text-iaso-600 hover:text-iaso-800 border border-iaso-200 hover:border-iaso-400 rounded-lg px-4 py-2 transition-colors"
            >
              {t.pending.home}
            </Link>
            <button
              onClick={async () => { await supabase.auth.signOut(); router.push('/') }}
              className="text-sm text-slate-500 hover:text-slate-900 border border-slate-200 rounded-lg px-4 py-2 transition-colors"
            >
              {t.pending.signOut}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
