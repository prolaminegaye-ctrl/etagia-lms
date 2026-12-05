import Link from 'next/link'
import type { ReactNode } from 'react'
import { ArrowRight, BookOpen, Compass, Sparkles } from 'lucide-react'

type Feature = { title: string; description: string; href: string; label: string }

const icons = [BookOpen, Sparkles, Compass]

export default function SeoAudiencePage({ audience, heading, intro, features, exampleTitle, steps, children }: {
  audience: string
  heading: string
  intro: string
  features: Feature[]
  exampleTitle: string
  steps: string[]
  children?: ReactNode
}) {
  const primary = features[0]
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#FBF6EC] px-4 pb-20 text-[#2A1F14] sm:px-8">
      {/* halos chauds décoratifs */}
      <div aria-hidden className="pointer-events-none absolute -right-40 -top-40 size-[34rem] rounded-full bg-[#F6D9A8]/50 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -left-48 top-[38rem] size-[30rem] rounded-full bg-[#F3C9A5]/30 blur-3xl" />

      <div className="relative mx-auto max-w-5xl">
        <nav aria-label="Navigation principale" className="flex flex-wrap items-center justify-between gap-3 py-6 text-sm font-semibold">
          <Link href="/" className="inline-flex items-center gap-2 rounded-full text-[#2A1F14] no-underline hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9C4608]">
            <span aria-hidden className="grid size-8 place-items-center rounded-full bg-[#9C4608] text-white"><BookOpen size={16} /></span>
            EtagIA Académie
          </Link>
          <Link href="/catalogue-ia" className="rounded-full border border-[#E6D5B8] bg-white/70 px-4 py-2 text-[#7F3905] no-underline backdrop-blur hover:bg-white hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9C4608]">
            Catalogue formation IA
          </Link>
        </nav>

        <header className="relative overflow-hidden rounded-[2rem] border border-[#EBD9B8] bg-gradient-to-br from-[#FFF8EA] via-[#FBEBCB] to-[#F6D3A6] px-6 py-12 shadow-[0_24px_60px_-28px_rgba(156,70,8,0.45)] sm:px-14 sm:py-20">
          <div aria-hidden className="absolute -right-16 -top-16 size-64 rounded-full border-[28px] border-white/40" />
          <div aria-hidden className="absolute -bottom-24 right-24 size-56 rounded-full bg-white/30" />
          <p className="relative mb-6 inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-[#7F3905] ring-1 ring-[#E6D5B8]">
            <span aria-hidden className="size-2 rounded-full bg-[#C2610C]" />
            {audience}
          </p>
          <h1 className="relative max-w-3xl text-4xl font-semibold leading-[1.1] tracking-tight text-[#2A1F14] sm:text-6xl">{heading}</h1>
          <p className="relative mt-6 max-w-2xl text-lg leading-relaxed text-[#5B4630] sm:text-xl">{intro}</p>
          {primary && (
            <Link href={primary.href} className="relative mt-9 inline-flex items-center gap-2 rounded-full bg-[#9C4608] px-7 py-3.5 text-base font-semibold text-white no-underline shadow-lg shadow-[#9C4608]/25 transition hover:-translate-y-0.5 hover:bg-[#7F3905] hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9C4608]">
              {primary.label}
              <ArrowRight size={18} aria-hidden />
            </Link>
          )}
        </header>

        <section aria-label="Outils et ressources" className="my-10 grid gap-5 md:grid-cols-3">
          {features.map((feature, index) => {
            const Icon = icons[index % icons.length]
            return (
              <article key={feature.href} className="group flex flex-col rounded-3xl border border-[#EBDDC3] bg-white p-6 shadow-[0_10px_30px_-18px_rgba(90,55,20,0.35)] transition hover:-translate-y-1 hover:shadow-[0_22px_40px_-20px_rgba(156,70,8,0.4)] sm:p-7">
                <span aria-hidden className="mb-5 grid size-12 place-items-center rounded-2xl bg-[#FBEBCB] text-[#9C4608] ring-1 ring-[#F0D9AC]"><Icon size={22} /></span>
                <h2 className="text-2xl font-semibold leading-snug text-[#2A1F14]">{feature.title}</h2>
                <p className="mb-6 mt-3 text-base leading-relaxed text-[#5B4630]">{feature.description}</p>
                <Link className="mt-auto inline-flex items-center gap-2 self-start rounded-full bg-[#FBEBCB] px-4 py-2 text-sm font-semibold text-[#7F3905] no-underline transition group-hover:bg-[#9C4608] group-hover:text-white hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#9C4608]" href={feature.href}>
                  {feature.label}
                  <ArrowRight size={16} aria-hidden className="transition group-hover:translate-x-0.5" />
                </Link>
              </article>
            )
          })}
        </section>

        <section aria-labelledby="exemple-titre" className="rounded-[2rem] border border-[#EBD9B8] bg-[#F7EBD2]/80 p-6 sm:p-10">
          <h2 id="exemple-titre" className="text-2xl font-semibold text-[#2A1F14] sm:text-3xl">{exampleTitle}</h2>
          <ol className="mt-7 grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step} className="rounded-2xl bg-white/90 p-5 shadow-sm ring-1 ring-[#EBDDC3]">
                <span aria-hidden className="mb-3 grid size-9 place-items-center rounded-full bg-[#9C4608] text-sm font-bold text-white">{index + 1}</span>
                <p className="text-base leading-relaxed text-[#3D2E1E]">{step}</p>
              </li>
            ))}
          </ol>
        </section>

        {children && <div className="mt-8 space-y-4 rounded-3xl bg-white/70 p-6 leading-relaxed text-[#4A3825] ring-1 ring-[#EBDDC3] [&_a]:font-semibold [&_a]:text-[#7F3905] [&_a]:underline [&_a]:underline-offset-4">{children}</div>}
      </div>
    </main>
  )
}
