import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Loader2,
  Sparkles,
  Star,
  ThumbsUp,
  Upload,
} from 'lucide-react';
import { BusinessDataset, Platform, SynthesizedFeedback } from '../types';
import { averageRating, countByPlatform } from '../utils/reviewSynthesis';
import { PLATFORM_COLORS, PlatformMark } from './PlatformIcons';

interface ReviewsViewProps {
  dataset: BusinessDataset;
  feedback: SynthesizedFeedback;
  onReanalyze: () => void;
  isReanalyzing: boolean;
  reanalyzeError: string | null;
  onOpenUpload: () => void;
}

const PLATFORMS: Platform[] = ['Google', 'Zomato', 'Swiggy'];

export function ReviewsView({
  dataset,
  feedback,
  onReanalyze,
  isReanalyzing,
  reanalyzeError,
  onOpenUpload,
}: ReviewsViewProps) {
  const [showSourceReviews, setShowSourceReviews] = useState(false);
  const [sourceFilter, setSourceFilter] = useState<'All' | Platform>('All');

  const counts = useMemo(() => countByPlatform(dataset.reviews), [dataset.reviews]);
  const totalReviews = dataset.reviews.length;
  const overallRating = useMemo(() => averageRating(dataset.reviews), [dataset.reviews]);

  const platformAverages = useMemo(() => {
    const map: Record<Platform, number> = { Google: 0, Zomato: 0, Swiggy: 0 };
    for (const p of PLATFORMS) {
      const subset = dataset.reviews.filter((r) => r.platform === p);
      map[p] = averageRating(subset);
    }
    return map;
  }, [dataset.reviews]);

  const totalPositiveMentions = feedback.positive.reduce((acc, t) => acc + t.mentionCount, 0);
  const totalNegativeMentions = feedback.negative.reduce((acc, t) => acc + t.mentionCount, 0);

  const filteredReviews = useMemo(() => {
    if (sourceFilter === 'All') return dataset.reviews;
    return dataset.reviews.filter((r) => r.platform === sourceFilter);
  }, [dataset.reviews, sourceFilter]);

  return (
    <div className="space-y-8 animate-page-in">
      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0D1B2A]">
            Consolidated Reviews
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-slate-500">
            <span className="font-medium text-slate-700">{dataset.businessName}</span>
            <span aria-hidden="true">·</span>
            <span>{dataset.isDemo ? 'Sample data (not live-connected)' : dataset.sourceLabel}</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={onReanalyze}
            disabled={isReanalyzing || dataset.reviews.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E3D8C5] bg-white text-[#0D1B2A] shadow-[0_1px_2px_rgba(13,27,42,0.03)] hover:bg-[#FDFBF7] hover:border-[#CFC1A9] disabled:opacity-50 transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isReanalyzing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0D9488]" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#0D9488]" />
            )}
            <span>{isReanalyzing ? 'Synthesizing...' : 'Re-synthesize with AI'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenUpload}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#0D1B2A] text-white shadow-[0_1px_2px_rgba(13,27,42,0.14)] hover:bg-[#16283D] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-teal-300" />
            <span>Import CSV / JSON</span>
          </button>
        </div>
      </div>

      {reanalyzeError && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {reanalyzeError}
        </div>
      )}

      {/* A. Review Source Overview */}
      <section aria-label="Review source overview" className="surface-card rounded-2xl overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#F1E9DB]">
          {/* Total Summary Block */}
          <div className="lg:col-span-4 p-6 sm:p-7 flex flex-col justify-between bg-[#0D1B2A] text-white ring-1 ring-inset ring-white/8">
            <div>
              <p className="text-xs font-medium text-slate-300">Total reviews collected</p>
              <div className="mt-2.5 flex items-baseline gap-3">
                <span className="font-mono text-4xl sm:text-5xl font-semibold tracking-tight tabular-nums">
                  {totalReviews}
                </span>
                <span className="inline-flex items-center gap-1 text-sm font-medium text-teal-300 tabular-nums">
                  <Star className="w-4 h-4 fill-teal-300 text-teal-300" aria-hidden="true" />
                  {overallRating.toFixed(1)} avg
                </span>
              </div>
            </div>

            {/* Proportional Source Bar */}
            <div className="mt-7">
              <div className="h-2 w-full rounded-full overflow-hidden flex bg-white/10 gap-px">
                {PLATFORMS.map((platform) => {
                  const pct = totalReviews > 0 ? (counts[platform] / totalReviews) * 100 : 0;
                  if (pct === 0) return null;
                  return (
                    <div
                      key={platform}
                      style={{ width: `${pct}%`, backgroundColor: PLATFORM_COLORS[platform] }}
                      title={`${platform}: ${counts[platform]} (${pct.toFixed(0)}%)`}
                    />
                  );
                })}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-300 tabular-nums">
                {PLATFORMS.map((platform) => (
                  <span key={platform} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-xs shrink-0"
                      style={{ backgroundColor: PLATFORM_COLORS[platform] }}
                      aria-hidden="true"
                    />
                    {platform} {counts[platform]}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Platform Breakdown */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#F1E9DB]">
            {PLATFORMS.map((platform) => {
              const count = counts[platform];
              const share = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
              return (
                <div key={platform} className="p-6 sm:p-7 flex flex-col justify-between hover:bg-[#FDFBF7] transition-colors">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <PlatformMark platform={platform} className="w-6 h-6 shrink-0" />
                      <span className="font-display text-base font-semibold text-[#0D1B2A]">
                        {platform}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
                      {share}%
                    </span>
                  </div>

                  <div className="mt-7">
                    <p className="font-mono text-3xl sm:text-[34px] font-semibold tracking-tight text-[#0D1B2A] tabular-nums">
                      {count}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                      <span>reviews</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {count > 0 ? `${platformAverages[platform].toFixed(1)} avg rating` : 'No entries'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* B. Merged Customer Feedback */}
      <section aria-label="Merged customer feedback" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#0D1B2A]">
              Merged customer feedback
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Recurring themes synthesized from all {totalReviews} reviews so you can act without reading each entry individually.
            </p>
          </div>
          <span className="text-xs text-slate-500">
            {feedback.mode === 'ai' ? 'AI-consolidated summary' : 'Topic-matched summary'}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* 1. Positive Feedback */}
          <div className="surface-card rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E8DFCE] flex items-center justify-between gap-3 bg-[#F2FBF9]">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-[#0D9488]/12 text-[#0F766E] flex items-center justify-center">
                  <ThumbsUp className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-display text-base font-bold text-[#0D1B2A]">
                    Positive Feedback
                  </h3>
                  <p className="text-xs text-slate-500">What customers appreciate most</p>
                </div>
              </div>
              <div className="text-right">
                <span className="font-mono text-sm font-semibold text-[#0F766E] tabular-nums">
                  {totalPositiveMentions}
                </span>
                <p className="text-[11px] text-slate-500">mentions</p>
              </div>
            </div>

            <div className="divide-y divide-[#F1E9DB]">
              {feedback.positive.map((theme) => {
                const barWidth =
                  totalReviews > 0 ? Math.min(100, Math.round((theme.mentionCount / totalReviews) * 100)) : 0;
                return (
                  <article key={theme.id} className="p-6 hover:bg-[#FDFBF7] transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <h4 className="font-display text-[15px] font-semibold text-[#0D1B2A]">
                        {theme.title}
                      </h4>
                      <span className="font-mono text-xs font-semibold text-[#0F766E] tabular-nums whitespace-nowrap shrink-0 mt-0.5">
                        {theme.mentionCount} {theme.mentionCount === 1 ? 'review' : 'reviews'}
                      </span>
                    </div>

                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {theme.summary}
                    </p>

                    <div className="mt-3.5 h-1.5 w-full rounded-full bg-[#F3ECE0] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#0D9488] transition-all duration-300"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span>{theme.platforms.join(' · ')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{barWidth}% of all reviews</span>
                    </div>
                  </article>
                );
              })}

              {feedback.positive.length === 0 && (
                <div className="p-6 text-sm text-slate-500">
                  No positive recurring themes identified in the current dataset.
                </div>
              )}
            </div>
          </div>

          {/* 2. Negative Feedback */}
          <div className="surface-card rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E8DFCE] flex items-center justify-between gap-3 bg-[#FDF5F4]">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-rose-600/10 text-rose-700 flex items-center justify-center">
                  <AlertCircle className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="font-display text-base font-bold text-[#0D1B2A]">
                    Negative Feedback
                  </h3>
                  <p className="text-xs text-slate-500">Recurring complaints & improvement areas</p>
                </div>
              </div>
              <div className="text-right">
                <span className="font-mono text-sm font-semibold text-rose-700 tabular-nums">
                  {totalNegativeMentions}
                </span>
                <p className="text-[11px] text-slate-500">mentions</p>
              </div>
            </div>

            <div className="divide-y divide-[#F1E9DB]">
              {feedback.negative.map((theme) => {
                const barWidth =
                  totalReviews > 0 ? Math.min(100, Math.round((theme.mentionCount / totalReviews) * 100)) : 0;
                return (
                  <article key={theme.id} className="p-6 hover:bg-[#FDFBF7] transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <h4 className="font-display text-[15px] font-semibold text-[#0D1B2A]">
                        {theme.title}
                      </h4>
                      <span className="font-mono text-xs font-semibold text-rose-700 tabular-nums whitespace-nowrap shrink-0 mt-0.5">
                        {theme.mentionCount} {theme.mentionCount === 1 ? 'review' : 'reviews'}
                      </span>
                    </div>

                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {theme.summary}
                    </p>

                    <div className="mt-3.5 h-1.5 w-full rounded-full bg-[#F3ECE0] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-rose-500 transition-all duration-300"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                      <span>{theme.platforms.join(' · ')}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{barWidth}% of all reviews</span>
                    </div>
                  </article>
                );
              })}

              {feedback.negative.length === 0 && (
                <div className="p-6 text-sm text-slate-500">
                  No recurring negative themes identified in the current dataset.
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* C. Discreet Collapsible Source Reviews Verification Table */}
      <section className="surface-card rounded-2xl overflow-hidden">
        <button
          type="button"
          onClick={() => setShowSourceReviews((prev) => !prev)}
          className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#FDFBF7] transition-colors cursor-pointer"
        >
          <div>
            <p className="text-sm font-semibold text-[#0D1B2A]">
              Inspect underlying reviews ({totalReviews})
            </p>
            <p className="text-xs text-slate-500">
              Collapsed by default so summaries stay front and center
            </p>
          </div>
          {showSourceReviews ? (
            <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          )}
        </button>

        {showSourceReviews && (
          <div className="border-t border-[#F1E9DB] animate-soft-in">
            <div className="px-6 py-3 flex flex-wrap items-center justify-between gap-3 bg-[#FAF6EE] border-b border-[#F1E9DB]">
              <div className="inline-flex items-center gap-1 p-1 bg-[#EFE7D8] rounded-lg">
                {(['All', ...PLATFORMS] as const).map((item) => {
                  const active = sourceFilter === item;
                  const count = item === 'All' ? totalReviews : counts[item];
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setSourceFilter(item)}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active ? 'bg-white text-[#0D1B2A] shadow-xs' : 'text-slate-600 hover:text-[#0D1B2A]'
                      }`}
                    >
                      {item} ({count})
                    </button>
                  );
                })}
              </div>
              <span className="text-xs text-slate-500 tabular-nums">
                Showing {filteredReviews.length} entries
              </span>
            </div>

            <div className="divide-y divide-[#F1E9DB] max-h-[420px] overflow-y-auto">
              {filteredReviews.map((review) => (
                <div key={review.id} className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-start gap-3 hover:bg-[#FDFBF7] transition-colors">
                  <div className="flex items-center gap-2 sm:w-36 shrink-0">
                    <PlatformMark platform={review.platform} className="w-4 h-4 shrink-0" />
                    <span className="text-xs font-medium text-slate-700">{review.platform}</span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="font-mono text-xs font-medium text-[#0D1B2A] tabular-nums">
                      {review.rating}.0
                    </span>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-700 leading-relaxed">{review.text}</p>
                    <p className="mt-1 text-xs text-slate-400 tabular-nums">
                      {review.author} · {review.date}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
