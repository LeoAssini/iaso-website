'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import { createClient } from '@/lib/supabase/client'

type Profile = { display_name: string | null; email: string | null; is_admin: boolean }

function initials(profile: Profile): string {
  const name = profile.display_name ?? profile.email ?? '?'
  return name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()
}

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { language, t, toggleLanguage } = useLanguage()
  const [userId, setUserId] = useState<string | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)

  // Bug fix: auth detection and profile fetch must be split into two effects.
  // Supabase's onAuthStateChange fires DURING _initialize(), so calling
  // getUser()/getSession() or making DB queries inside the callback deadlocks
  // (they internally wait for _initialize() to finish). By extracting the userId
  // into state first, the profile fetch runs in a separate React cycle after
  // initialization has completed.

  useEffect(() => {
    const supabase = createClient()
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!userId) { setProfile(null); return }
    const supabase = createClient()
    supabase
      .from('profiles')
      .select('display_name, email, is_admin')
      .eq('id', userId)
      .single()
      .then(({ data }) => setProfile(data ?? null))
  }, [userId])

  const profileHref = profile?.is_admin ? '/admin' : '/profile'

  const links = [
    { href: '/', label: t.nav.home },
    { href: '/about', label: t.nav.about },
    { href: '/competitions', label: t.nav.competitions },
    { href: '/leaderboard', label: t.nav.winners },
  ]

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/90 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 font-bold text-iaso-950 text-lg tracking-tight">
          <span className="bg-iaso-600 text-white text-sm font-bold px-2 py-0.5 rounded">
            IASO
          </span>
          <span className="hidden sm:inline text-slate-600 font-normal text-sm">
            {t.nav.subtitle}
          </span>
        </Link>

        {/* Desktop nav + language toggle + profile */}
        <div className="hidden md:flex items-center gap-6">
          <ul className="flex items-center gap-6">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-slate-600 hover:text-iaso-600 transition-colors font-medium"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>

          {/* Language toggle */}
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-1 text-sm font-semibold border border-slate-200 rounded-md px-3 py-1.5 text-slate-600 hover:border-iaso-400 hover:text-iaso-600 transition-colors"
            aria-label="Toggle language"
          >
            <span className={language === 'fr' ? 'text-iaso-600' : 'text-slate-400'}>FR</span>
            <span className="text-slate-300">|</span>
            <span className={language === 'en' ? 'text-iaso-600' : 'text-slate-400'}>EN</span>
          </button>

          {/* Profile avatar */}
          {profile ? (
            <Link
              href={profileHref}
              className="w-8 h-8 rounded-full bg-iaso-600 text-white text-xs font-bold flex items-center justify-center hover:bg-iaso-800 transition-colors"
              title={profile.display_name ?? profile.email ?? ''}
            >
              {initials(profile)}
            </Link>
          ) : (
            <Link
              href="/login"
              className="text-sm font-semibold text-slate-600 hover:text-iaso-600 transition-colors"
            >
              {t.nav.login}
            </Link>
          )}
        </div>

        {/* Mobile: language toggle + profile/login + hamburger */}
        <div className="md:hidden flex items-center gap-2">
          <button
            onClick={toggleLanguage}
            className="flex items-center gap-1 text-xs font-semibold border border-slate-200 rounded-md px-2 py-1 text-slate-600 hover:border-iaso-400 hover:text-iaso-600 transition-colors"
            aria-label="Toggle language"
          >
            <span className={language === 'fr' ? 'text-iaso-600' : 'text-slate-400'}>FR</span>
            <span className="text-slate-300">|</span>
            <span className={language === 'en' ? 'text-iaso-600' : 'text-slate-400'}>EN</span>
          </button>

          {profile ? (
            <Link
              href={profileHref}
              className="w-7 h-7 rounded-full bg-iaso-600 text-white text-xs font-bold flex items-center justify-center hover:bg-iaso-800 transition-colors"
              title={profile.display_name ?? profile.email ?? ''}
            >
              {initials(profile)}
            </Link>
          ) : (
            <Link
              href="/login"
              className="text-xs font-semibold text-slate-600 hover:text-iaso-600 transition-colors px-2 py-1"
            >
              {t.nav.login}
            </Link>
          )}

          <button
            className="p-2 rounded-md text-slate-600 hover:text-iaso-600 hover:bg-slate-100 transition-colors"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {menuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-6 py-4">
          <ul className="flex flex-col gap-3">
            {links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-sm text-slate-700 hover:text-iaso-600 font-medium transition-colors"
                  onClick={() => setMenuOpen(false)}
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </nav>
  )
}
