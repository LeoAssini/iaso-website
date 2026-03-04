'use client'

import Link from 'next/link'
import { useState } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const { language, t, toggleLanguage } = useLanguage()

  const links = [
    { href: '/', label: t.nav.home },
    { href: '/about', label: t.nav.about },
    { href: '/vote', label: t.nav.vote },
    { href: '/winners', label: t.nav.winners },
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
            Intelligence artificielle et société
          </span>
        </Link>

        {/* Desktop nav + language toggle */}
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
        </div>

        {/* Mobile: language toggle + hamburger */}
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
