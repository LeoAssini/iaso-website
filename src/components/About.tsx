'use client'

import { useLanguage } from '@/contexts/LanguageContext'

export default function About() {
  const { t } = useLanguage()
  const a = t.about

  return (
    <section id="about" className="py-24 bg-white">
      <div className="max-w-6xl mx-auto px-6">
        {/* Header */}
        <div className="max-w-2xl mb-16">
          <span className="text-iaso-600 text-sm font-semibold tracking-widest uppercase">
            {a.badge}
          </span>
          <h2 className="mt-2 text-4xl font-bold text-slate-900 leading-tight">
            {a.title}
          </h2>
          <p className="mt-4 text-slate-500 text-lg leading-relaxed">
            {a.description}
          </p>
        </div>

        {/* Highlight cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {a.highlights.map((item) => (
            <div
              key={item.title}
              className="p-8 rounded-2xl border border-slate-100 bg-slate-50 hover:border-iaso-100 hover:bg-iaso-100/30 transition-colors"
            >
              <span className="text-3xl">{item.icon}</span>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-slate-500 text-sm leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
