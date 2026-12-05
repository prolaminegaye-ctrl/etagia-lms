import Link from 'next/link'
import type { ReactNode } from 'react'

type Feature = { title: string; description: string; href: string; label: string }

export default function SeoAudiencePage({ audience, heading, intro, features, children }: {
  audience: string
  heading: string
  intro: string
  features: Feature[]
  children: ReactNode
}) {
  return (
    <main className="min-h-screen bg-[#FAF7F0] px-5 pb-16 text-[#14202E] sm:px-8">
      <div className="mx-auto max-w-5xl">
        <nav aria-label="Navigation principale" className="flex flex-wrap justify-between gap-3 py-6 text-sm font-semibold text-[#145E63]">
          <Link className="underline underline-offset-4" href="/">EtagIA Académie</Link>
          <Link className="underline underline-offset-4" href="/catalogue-ia">Catalogue formation IA</Link>
        </nav>
        <header className="rounded-3xl bg-[#0F343C] px-6 py-9 text-white sm:px-12 sm:py-14">
          <p className="mb-4 text-sm font-bold uppercase tracking-widest text-[#B6E9DC]">{audience}</p>
          <h1 className="max-w-3xl text-4xl font-semibold leading-tight sm:text-5xl">{heading}</h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[#E3F0EB]">{intro}</p>
        </header>
        <section aria-label="Outils et ressources" className="my-8 grid gap-4 md:grid-cols-3">
          {features.map((feature) => (
            <article key={feature.href} className="flex flex-col rounded-2xl border border-[#D7E4DD] bg-white p-5 sm:p-6">
              <h2 className="text-xl font-semibold">{feature.title}</h2>
              <p className="mb-5 mt-3 leading-relaxed">{feature.description}</p>
              <Link className="mt-auto self-start font-semibold text-[#145E63] underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4" href={feature.href}>{feature.label}</Link>
            </article>
          ))}
        </section>
        <div className="space-y-7 rounded-2xl bg-[#E3F0EB] p-5 sm:p-8">{children}</div>
      </div>
    </main>
  )
}
