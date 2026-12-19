import { useCallback, useEffect, useMemo, useState } from 'react';
import { Upload } from 'lucide-react';
import {
  ActiveTab,
  AskResult,
  BusinessDataset,
  ReviewItem,
  SynthesizedFeedback,
  TimeframeKey,
} from './types';
import { SAMPLE_DATASET } from './data/sampleData';
import {
  averageRating,
  countByPlatform,
  synthesizeReviewsLocally,
} from './utils/reviewSynthesis';
import { OpeningLogoAnimation } from './components/OpeningLogoAnimation';
import { PersistentSearchBar } from './components/PersistentSearchBar';
import { DashboardView } from './components/DashboardView';
import { ReviewsView } from './components/ReviewsView';
import { UploadDataModal } from './components/UploadDataModal';

const STORAGE_KEY = 'businessary_uploaded_dataset_v1';

export default function App() {
  const [showIntro, setShowIntro] = useState(true);
  const [activeTab, setActiveTab] = useState<ActiveTab>('reviews');
  const [timeframe, setTimeframe] = useState<TimeframeKey>('30d');
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  const [dataset, setDataset] = useState<BusinessDataset>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as {
          businessName: string;
          sourceLabel: string;
          reviews: ReviewItem[];
        };
        if (Array.isArray(parsed.reviews) && parsed.reviews.length > 0) {
          return {
            ...SAMPLE_DATASET,
            businessName: parsed.businessName || 'Uploaded Business',
            sourceLabel: parsed.sourceLabel || 'Uploaded Review Data',
            isDemo: false,
            reviews: parsed.reviews,
          };
        }
      }
    } catch {
      // Ignore storage errors and fall back to sample dataset
    }
    return SAMPLE_DATASET;
  });

  const baseFeedback = useMemo(() => synthesizeReviewsLocally(dataset.reviews), [dataset.reviews]);
  const [aiFeedback, setAiFeedback] = useState<SynthesizedFeedback | null>(null);
  const [isReanalyzing, setIsReanalyzing] = useState(false);
  const [reanalyzeError, setReanalyzeError] = useState<string | null>(null);

  const activeFeedback = aiFeedback ?? baseFeedback;

  // Persistent AI search bar state
  const [searchQuery, setSearchQuery] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [askResult, setAskResult] = useState<AskResult | null>(null);

  useEffect(() => {
    setAiFeedback(null);
    setReanalyzeError(null);
  }, [dataset.reviews]);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
  }, []);

  const handleSignOut = useCallback(() => {
    setSearchQuery('');
    setAskResult(null);
    setAskError(null);
    setActiveTab('reviews');
  }, []);

  const handleImportReviews = (
    businessName: string,
    reviews: ReviewItem[],
    sourceLabel: string
  ) => {
    const updated: BusinessDataset = {
      ...SAMPLE_DATASET,
      businessName,
      sourceLabel,
      isDemo: false,
      reviews,
    };
    setDataset(updated);
    setAskResult(null);
    setAskError(null);
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ businessName, sourceLabel, reviews })
      );
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleResetToSample = () => {
    setDataset(SAMPLE_DATASET);
    setAskResult(null);
    setAskError(null);
    setAiFeedback(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  const handleAsk = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question) return;

    setSearchQuery(question);
    setIsAsking(true);
    setAskError(null);

    const tf = dataset.timeframes[timeframe];
    const counts = countByPlatform(dataset.reviews);
    const repeatRate =
      tf.totalVisits > 0 ? Number(((tf.returningCustomers / tf.totalVisits) * 100).toFixed(1)) : 0;

    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          dataSource: dataset.isDemo ? 'Sample Demo Data' : dataset.sourceLabel,
          businessContext: {
            businessName: dataset.businessName,
            timeframe: tf.label,
            totalVisits: tf.totalVisits,
            returningCustomers: tf.returningCustomers,
            repeatCustomerPercent: repeatRate,
            topProducts: tf.products.map((p) => ({
              name: p.name,
              orders: p.orders,
              repeatOrderRate: p.repeatOrderRate,
              avgRating: p.avgRating,
            })),
            leastOrderedProducts: tf.leastOrderedProducts.map((p) => ({
              name: p.name,
              orders: p.orders,
              repeatOrderRate: p.repeatOrderRate,
              avgRating: p.avgRating,
            })),
            trendingNotOnMenu: dataset.trendingNearby.map((item) => ({
              name: item.name,
              category: item.category,
              demandGrowth: item.demandGrowth,
              demandLevel: item.demandLevel,
              suggestedPriceRange: item.suggestedPriceRange,
            })),
          },
          reviewsSummary: {
            totalReviews: dataset.reviews.length,
            overallAvgRating: averageRating(dataset.reviews),
            platformCounts: counts,
            positiveThemes: activeFeedback.positive.map((t) => ({
              title: t.title,
              mentionCount: t.mentionCount,
              platforms: t.platforms,
            })),
            negativeThemes: activeFeedback.negative.map((t) => ({
              title: t.title,
              mentionCount: t.mentionCount,
              platforms: t.platforms,
            })),
          },
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Could not analyze your question right now.');
      }

      setAskResult({
        question,
        answer: data.answer,
        highlights: Array.isArray(data.highlights) ? data.highlights : [],
        suggestedFollowUps: Array.isArray(data.suggestedFollowUps) ? data.suggestedFollowUps : [],
        dataSource: dataset.isDemo ? 'Sample Demo Data' : 'Uploaded Data',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } catch (err) {
      setAskResult(null);
      setAskError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the analysis service. Please try again.'
      );
    } finally {
      setIsAsking(false);
    }
  };

  const handleReanalyzeReviews = async () => {
    setIsReanalyzing(true);
    setReanalyzeError(null);
    try {
      const response = await fetch('/api/analyze-reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reviews: dataset.reviews }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || 'Unable to re-synthesize reviews.');
      }

      setAiFeedback({
        positive: (data.positive ?? []).map(
          (item: { title: string; summary: string; mentionCount: number; platforms: string[]; keywords: string[] }, idx: number) => ({
            id: `ai-pos-${idx}`,
            title: item.title,
            summary: item.summary,
            mentionCount: item.mentionCount,
            platforms: item.platforms,
            keywords: item.keywords ?? [],
          })
        ),
        negative: (data.negative ?? []).map(
          (item: { title: string; summary: string; mentionCount: number; platforms: string[]; keywords: string[] }, idx: number) => ({
            id: `ai-neg-${idx}`,
            title: item.title,
            summary: item.summary,
            mentionCount: item.mentionCount,
            platforms: item.platforms,
            keywords: item.keywords ?? [],
          })
        ),
        mode: 'ai',
        updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    } catch (err) {
      setReanalyzeError(
        err instanceof Error ? err.message : 'Unable to re-synthesize reviews right now.'
      );
    } finally {
      setIsReanalyzing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9EF] text-[#0D1B2A]">
      {showIntro && (
        <OpeningLogoAnimation
          onComplete={handleIntroComplete}
          onSignOut={handleSignOut}
        />
      )}

      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-[#FFF9EF]/90 backdrop-blur-lg border-b border-[#E8DFCE]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6 sm:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            className="font-display text-[19px] sm:text-[21px] font-extrabold tracking-[-0.045em] text-[#0D1B2A] whitespace-nowrap shrink-0 cursor-pointer"
          >
            BUSINESSARY
          </button>

          {/* Zone 2: Exactly Two Main Navigation Options (Reviews first, then Dashboard) */}
          <nav aria-label="Main navigation" className="flex items-center gap-6 sm:gap-8 h-full">
            <button
              type="button"
              onClick={() => setActiveTab('reviews')}
              className={`relative h-full inline-flex items-center text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'reviews'
                  ? 'text-[#0D1B2A] font-semibold'
                  : 'text-slate-500 hover:text-[#0D1B2A]'
              }`}
            >
              <span>Reviews</span>
              {activeTab === 'reviews' && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 inset-x-0 h-[2px] bg-[#0D9488] rounded-full"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`relative h-full inline-flex items-center text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'dashboard'
                  ? 'text-[#0D1B2A] font-semibold'
                  : 'text-slate-500 hover:text-[#0D1B2A]'
              }`}
            >
              <span>Dashboard</span>
              {activeTab === 'dashboard' && (
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 inset-x-0 h-[2px] bg-[#0D9488] rounded-full"
                />
              )}
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setIsUploadOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs font-semibold rounded-lg bg-[#0D1B2A] text-white shadow-[0_1px_2px_rgba(13,27,42,0.16)] hover:bg-[#16283D] active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-teal-300" />
              <span className="hidden sm:inline">Upload Data</span>
              <span className="sm:hidden">Upload</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 space-y-8">
        {/* Persistent AI Search Bar (Always visible on both Dashboard and Reviews) */}
        <PersistentSearchBar
          query={searchQuery}
          onQueryChange={setSearchQuery}
          onSubmit={handleAsk}
          isLoading={isAsking}
          error={askError}
          result={askResult}
          onClearResult={() => {
            setAskResult(null);
            setAskError(null);
          }}
          isDemoData={dataset.isDemo}
        />

        {/* Active Page View */}
        {activeTab === 'reviews' ? (
          <ReviewsView
            dataset={dataset}
            feedback={activeFeedback}
            onReanalyze={handleReanalyzeReviews}
            isReanalyzing={isReanalyzing}
            reanalyzeError={reanalyzeError}
            onOpenUpload={() => setIsUploadOpen(true)}
          />
        ) : (
          <DashboardView
            dataset={dataset}
            timeframe={timeframe}
            onTimeframeChange={setTimeframe}
            feedback={activeFeedback}
            onNavigateReviews={() => setActiveTab('reviews')}
            onAskSuggested={handleAsk}
          />
        )}
      </main>

      {/* Minimal, Quiet Footer */}
      <footer className="border-t border-[#E8DFCE] bg-[#FBF3E4]/70 mt-14">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span className="font-display font-bold tracking-[-0.02em] text-[#0D1B2A]">
              BUSINESSARY
            </span>
            <span aria-hidden="true">·</span>
            <span>your business need us</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setIsUploadOpen(true)}
              className="hover:text-[#0D1B2A] transition-colors cursor-pointer"
            >
              Manage data
            </button>
            <button
              type="button"
              onClick={() => setShowIntro(true)}
              className="hover:text-[#0D1B2A] transition-colors cursor-pointer"
            >
              Replay intro
            </button>
          </div>
        </div>
      </footer>

      <UploadDataModal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onImportReviews={handleImportReviews}
        onResetToSample={handleResetToSample}
        isDemo={dataset.isDemo}
        currentBusinessName={dataset.businessName}
      />
    </div>
  );
}
