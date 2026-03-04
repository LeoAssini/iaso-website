'use client'

import Link from 'next/link'
import { useLanguage } from '@/contexts/LanguageContext'

export default function Hero() {
  const { t } = useLanguage()
  const h = t.hero

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-iaso-950 pt-16">
      {/* Subtle grid background */}
      <div
        className="absolute inset-0 opacity-10"
        style={{
          backgroundImage:
            'linear-gradient(rgba(129,140,248,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(129,140,248,0.3) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />

      {/* Glow blobs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-iaso-600 rounded-full blur-3xl opacity-20 -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-violet-600 rounded-full blur-3xl opacity-15 translate-x-1/2 translate-y-1/2" />

      {/* Content */}
      <div className="relative z-10 max-w-4xl mx-auto px-6 text-center">
        <span className="inline-block mb-6 text-iaso-400 text-sm font-semibold tracking-widest uppercase">
          {h.badge}
        </span>

        <h1 className="text-5xl sm:text-6xl md:text-7xl font-bold text-white leading-tight mb-4">
          {h.titleStart}{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-iaso-400 to-violet-400">
            {h.titleAccent}
          </span>
          <br />
          {h.titleEnd}
        </h1>

        <p className="mt-6 text-lg sm:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
          {h.description}
        </p>

        <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/about"
            className="px-8 py-3 bg-iaso-600 hover:bg-iaso-800 text-white font-semibold rounded-lg transition-colors text-sm"
          >
            {h.cta1}
          </Link>
          <Link
            href="/vote"
            className="px-8 py-3 border border-slate-600 hover:border-iaso-400 text-slate-300 hover:text-iaso-400 font-semibold rounded-lg transition-colors text-sm"
          >
            {h.cta2}
          </Link>
        </div>
      </div>

      {/* Scroll hint */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 text-slate-600 animate-bounce">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>
    </section>
  )
}
