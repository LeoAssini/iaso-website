'use client'

import Link from 'next/link'
import { useLanguage } from '@/contexts/LanguageContext'

export default function MemeTeaser() {
  const { t } = useLanguage()
  const m = t.memeTeaser

  return (
    <section className="py-24 bg-iaso-950">
      <div className="max-w-6xl mx-auto px-6">
        <div className="rounded-3xl bg-gradient-to-br from-iaso-800 to-violet-900 p-12 md:p-16 flex flex-col md:flex-row items-center gap-10">
          {/* Text */}
          <div className="flex-1 text-center md:text-left">
            <span className="inline-block text-iaso-400 text-sm font-semibold tracking-widest uppercase mb-3">
              {m.badge}
            </span>
            <h2 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
              {m.title}
            </h2>
            <p className="mt-4 text-slate-300 text-base leading-relaxed max-w-md">
              {m.description}
            </p>
            <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center md:justify-start">
              <Link
                href="/vote"
                className="px-7 py-3 bg-white text-iaso-950 font-semibold rounded-lg hover:bg-iaso-100 transition-colors text-sm"
              >
                {m.cta1}
              </Link>
              <Link
                href="/winners"
                className="px-7 py-3 border border-slate-600 text-slate-300 hover:text-white hover:border-slate-400 font-semibold rounded-lg transition-colors text-sm"
              >
                {m.cta2}
              </Link>
            </div>
          </div>

          {/* Decorative emoji stack */}
          <div className="flex-shrink-0 grid grid-cols-2 gap-3 text-5xl select-none">
            {['😂', '🤣', '💀', '🫠'].map((emoji) => (
              <div
                key={emoji}
                className="w-20 h-20 flex items-center justify-center bg-white/10 rounded-2xl hover:bg-white/20 transition-colors"
              >
                {emoji}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
