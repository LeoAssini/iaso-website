'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useLanguage } from '@/contexts/LanguageContext'

const images = [
  {
    src: 'https://picsum.photos/seed/neural-network/800/500',
    alt: 'Neural network visualization',
  },
  {
    src: 'https://picsum.photos/seed/ai-society/800/500',
    alt: 'AI and society',
  },
  {
    src: 'https://picsum.photos/seed/ethics-ai/800/500',
    alt: 'Ethics and AI research',
  },
]

const content = {
  fr: {
    badge: 'À propos du programme',
    title: "Intelligence artificielle et société",
    subtitle: "Un programme de maîtrise interdisciplinaire à l'Université de Montréal",
    intro: "Le programme IASO forme la prochaine génération de professionnels capables de comprendre, analyser et agir sur les transformations induites par l'intelligence artificielle. À la croisée de l'informatique, des sciences sociales et de la philosophie, IASO offre une formation unique qui allie rigueur académique et pertinence pratique.",
    sections: [
      {
        title: "Notre mission",
        body: "Former des professionnels capables de naviguer la complexité des enjeux liés à l'IA — techniques, sociaux, éthiques et politiques — et d'y contribuer de manière responsable et éclairée.",
      },
      {
        title: "Approche pédagogique",
        body: "Les cours combinent analyse théorique, études de cas réels et projets de recherche appliquée. Les étudiant·e·s travaillent en collaboration avec des partenaires industriels, gouvernementaux et de la société civile.",
      },
      {
        title: "Débouchés",
        body: "Nos diplômé·e·s occupent des postes dans des organismes de réglementation, des entreprises technologiques, des ONG, des institutions académiques et des gouvernements à travers le monde.",
      },
    ],
    cta: 'Voir les compétitions',
  },
  en: {
    badge: 'About the program',
    title: "Artificial intelligence and society",
    subtitle: "An interdisciplinary master's program at Université de Montréal",
    intro: "The IASO program trains the next generation of professionals capable of understanding, analysing, and acting on the transformations brought about by artificial intelligence. At the intersection of computer science, social sciences, and philosophy, IASO offers a unique education combining academic rigour with practical relevance.",
    sections: [
      {
        title: "Our mission",
        body: "Train professionals capable of navigating the complexity of AI-related issues — technical, social, ethical, and political — and contributing to them in a responsible and informed way.",
      },
      {
        title: "Pedagogical approach",
        body: "Courses combine theoretical analysis, real-world case studies, and applied research projects. Students work in collaboration with industry, government, and civil society partners.",
      },
      {
        title: "Career outcomes",
        body: "Our graduates hold positions in regulatory bodies, technology companies, NGOs, academic institutions, and governments around the world.",
      },
    ],
    cta: 'See competitions',
  },
}

export default function AboutPage() {
  const { language, t } = useLanguage()
  const c = content[language]

  return (
    <div className="min-h-screen bg-white pt-16">

      {/* Hero */}
      <section className="bg-gradient-to-br from-iaso-950 to-iaso-700 text-white py-20 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <span className="inline-block bg-white/10 text-white text-xs font-semibold tracking-widest uppercase px-4 py-1.5 rounded-full mb-6">
            {c.badge}
          </span>
          <h1 className="text-4xl sm:text-5xl font-bold leading-tight mb-4">{c.title}</h1>
          <p className="text-iaso-200 text-lg">{c.subtitle}</p>
        </div>
      </section>

      {/* Intro */}
      <section className="max-w-3xl mx-auto px-6 py-16">
        <p className="text-slate-600 text-lg leading-relaxed">{c.intro}</p>
      </section>

      {/* Image grid */}
      <section className="max-w-5xl mx-auto px-6 pb-16 grid grid-cols-1 sm:grid-cols-3 gap-4">
        {images.map((img) => (
          <div key={img.src} className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-md">
            <Image
              src={img.src}
              alt={img.alt}
              fill
              className="object-cover"
              sizes="(max-width: 640px) 100vw, 33vw"
            />
          </div>
        ))}
      </section>

      {/* Three content sections */}
      <section className="bg-slate-50 py-16 px-6">
        <div className="max-w-3xl mx-auto flex flex-col gap-12">
          {c.sections.map((section, i) => (
            <div key={i} className="flex gap-6 items-start">
              <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-iaso-600 text-white font-bold text-sm flex items-center justify-center">
                {i + 1}
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900 mb-2">{section.title}</h2>
                <p className="text-slate-600 leading-relaxed">{section.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Program highlights from translations */}
      <section className="max-w-5xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {t.about.highlights.map((h) => (
            <div key={h.title} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
              <div className="text-3xl mb-3">{h.icon}</div>
              <h3 className="font-bold text-slate-900 mb-2">{h.title}</h3>
              <p className="text-slate-500 text-sm leading-relaxed">{h.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-iaso-950 text-white py-16 px-6 text-center">
        <Link
          href="/competitions"
          className="inline-block bg-white text-iaso-950 font-semibold px-8 py-3 rounded-xl hover:bg-iaso-100 transition-colors"
        >
          {c.cta} →
        </Link>
      </section>

    </div>
  )
}
