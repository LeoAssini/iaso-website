'use client'

import { useLanguage } from '@/contexts/LanguageContext'

export default function Footer() {
  const { t } = useLanguage()

  return (
    <footer className="bg-iaso-950 border-t border-white/10">
      <div className="max-w-6xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
        <p>
          © {new Date().getFullYear()}{' '}
          <span className="text-slate-400 font-medium">IASO</span> —{' '}
          {t.footer.programName}
        </p>
        <p>{t.footer.subtitle}</p>
      </div>
    </footer>
  )
}
