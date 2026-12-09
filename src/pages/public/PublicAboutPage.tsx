import React from 'react';
import { ArrowRight, Compass, Mail, Pencil, Sparkles } from 'lucide-react';
import { Link } from 'react-router';
import { SurfaceCard } from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';

export const PublicAboutPage: React.FC = () => {
  const { state, isSuperAdmin } = useRound();
  const about = state.siteSettings.about;

  usePageSeo({
    title: 'À propos',
    description: about.subtitle,
    canonicalPath: '/about',
  });

  return (
    <div className="space-y-4 sm:space-y-6 pb-4 sm:pb-8">
      <section className="relative overflow-hidden rounded-[26px] sm:rounded-[32px] bg-[#202020] dark:bg-[#1c1c1f] text-white p-5 sm:p-8 lg:p-10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full bg-[#c9f158]/15 blur-3xl"
        />

        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#c9f158]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>À propos de Round</span>
            </span>

            {isSuperAdmin && (
              <Link
                to="/admin/support/about"
                className="h-8 px-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
              >
                <Pencil className="w-3.5 h-3.5 text-[#c9f158]" />
                <span>Modifier cette page</span>
              </Link>
            )}
          </div>

          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight leading-[1.15]">
            {about.headline}
          </h1>

          <p className="text-sm sm:text-base text-white/70 leading-relaxed max-w-2xl">
            {about.subtitle}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-2.5">
            <Link
              to="/public"
              className="h-11 px-5 rounded-full bg-[#c9f158] text-[#202020] text-sm font-bold inline-flex items-center gap-2 hover:brightness-95 active:scale-[0.98] transition-all"
            >
              <Compass className="w-4 h-4" />
              <span>Explorer les cagnottes</span>
            </Link>
            <Link
              to="/contact"
              className="h-11 px-5 rounded-full bg-white/10 text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-white/15 active:scale-[0.98] transition-all"
            >
              <Mail className="w-4 h-4" />
              <span>Nous contacter</span>
            </Link>
          </div>
        </div>
      </section>

      {about.stats.length > 0 && (
        <section aria-label="Chiffres clés">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
            {about.stats.map((stat, idx) => (
              <SurfaceCard
                key={stat.id}
                tone={idx === 0 ? 'lime' : 'white'}
                padding="md"
                className="flex flex-col justify-between min-h-[108px]"
              >
                <p
                  className={`text-2xl sm:text-3xl font-bold tracking-tight tabular-nums ${
                    idx === 0
                      ? 'text-[#202020]'
                      : 'text-[#202020] dark:text-[#f5f5f7]'
                  }`}
                >
                  {stat.value}
                </p>
                <p
                  className={`text-xs sm:text-sm mt-1.5 leading-snug ${
                    idx === 0
                      ? 'text-[#202020]/70'
                      : 'text-[#202020]/65 dark:text-[#f5f5f7]/65'
                  }`}
                >
                  {stat.label}
                </p>
              </SurfaceCard>
            ))}
          </div>
        </section>
      )}

      <SurfaceCard tone="white" padding="lg" className="space-y-2.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#202020]/45 dark:text-[#f5f5f7]/45">
          Notre mission
        </p>
        <p className="text-base sm:text-lg font-medium text-[#202020] dark:text-[#f5f5f7] leading-relaxed">
          {about.mission}
        </p>
      </SurfaceCard>

      {about.values.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7]">
              Nos engagements
            </h2>
            <span className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/50">
              {about.values.length} piliers
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {about.values.map((val, idx) => (
              <SurfaceCard
                key={val.id}
                tone="white"
                padding="md"
                className="space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <span className="w-8 h-8 rounded-xl bg-[#f2f3f5] dark:bg-[#252529] text-[#202020] dark:text-[#c9f158] text-xs font-bold inline-flex items-center justify-center tabular-nums">
                    0{idx + 1}
                  </span>
                  <h3 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7]">
                    {val.title}
                  </h3>
                  <p className="text-sm text-[#202020]/65 dark:text-[#f5f5f7]/65 leading-relaxed">
                    {val.description}
                  </p>
                </div>
              </SurfaceCard>
            ))}
          </div>
        </section>
      )}

      <SurfaceCard
        tone="lime"
        padding="md"
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5"
      >
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#202020]">
            Une question sur Round ou une cagnotte ?
          </h2>
          <p className="text-xs sm:text-sm text-[#202020]/70 mt-0.5">
            Notre équipe dédiée répond rapidement par téléphone, WhatsApp ou
            e-mail.
          </p>
        </div>
        <Link
          to="/contact"
          className="h-11 px-5 rounded-full bg-[#202020] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#323232] active:scale-[0.98] transition-all shrink-0"
        >
          <span>Écrire à l’équipe</span>
          <ArrowRight className="w-4 h-4 text-[#c9f158]" />
        </Link>
      </SurfaceCard>
    </div>
  );
};
