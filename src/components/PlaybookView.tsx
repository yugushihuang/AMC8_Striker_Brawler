import { ExternalLink } from 'lucide-react';
import { PLAYBOOK_SECTIONS, STUDY_RESOURCES } from '../data/questions';

export function PlaybookView() {
  return (
    <div className="space-y-10">
      <div className="border-b border-white/10 pb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
          AMC 8 Tactical Playbook &amp; Study Hub
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-slate-400">
          High-leverage AMC 8 formulas and match-pacing strategies alongside the top verified free past-paper archives online.
        </p>
      </div>

      {/* 4 Formula Playbook Sections */}
      <section aria-label="AMC 8 Formulas" className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {PLAYBOOK_SECTIONS.map((sec) => (
          <div
            key={sec.title}
            className="rounded-xl border border-white/10 bg-[#121C25] p-6"
          >
            <h2 className="font-display text-2xl font-bold text-white">
              {sec.category}. {sec.title}
            </h2>
            <dl className="mt-4 divide-y divide-white/10">
              {sec.formulas.map((f) => (
                <div key={f.label} className="py-3.5 first:pt-1 last:pb-0">
                  <dt className="text-sm font-semibold text-slate-100">{f.label}</dt>
                  <dd className="mt-1 font-mono text-xs font-medium text-emerald-300">
                    {f.expression}
                  </dd>
                  <dd className="mt-1 text-xs leading-relaxed text-slate-400">{f.note}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </section>

      {/* Verified Free Past-Paper Resources */}
      <section aria-labelledby="resources-heading" className="border-t border-white/10 pt-8">
        <div className="mb-5">
          <h2 id="resources-heading" className="font-display text-2xl font-bold text-white">
            Verified Free Online AMC 8 Archives
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Continue training with thousands of official past AMC 8 exams and free adaptive problem sets.
          </p>
        </div>

        <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#121C25]">
          {STUDY_RESOURCES.map((res) => (
            <a
              key={res.url}
              href={res.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-4 p-5 transition-colors hover:bg-white/[0.03] focus-visible:outline-2 focus-visible:outline-emerald-400"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 text-sm font-semibold text-white group-hover:text-emerald-300">
                  <span>{res.name}</span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{res.description}</p>
                <p className="mt-1 font-mono text-[11px] text-slate-500">{res.host}</p>
              </div>
              <ExternalLink
                className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-amber-400"
                aria-hidden="true"
              />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
