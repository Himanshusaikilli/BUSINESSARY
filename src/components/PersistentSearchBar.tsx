import { FormEvent, useEffect, useRef } from 'react';
import { ArrowRight, Loader2, Search, Sparkles, X } from 'lucide-react';
import { AskResult } from '../types';

const SUGGESTED_QUESTIONS = [
  'What do customers like most about my business?',
  'What are the common complaints?',
  'How can I improve customer retention?',
  'Which products are popular?',
];

interface PersistentSearchBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmit: (question: string) => void;
  isLoading: boolean;
  error: string | null;
  result: AskResult | null;
  onClearResult: () => void;
  isDemoData: boolean;
}

export function PersistentSearchBar({
  query,
  onQueryChange,
  onSubmit,
  isLoading,
  error,
  result,
  onClearResult,
  isDemoData,
}: PersistentSearchBarProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim() || isLoading) return;
    onSubmit(query.trim());
  };

  const handlePromptClick = (prompt: string) => {
    onQueryChange(prompt);
    onSubmit(prompt);
  };

  return (
    <section aria-label="Ask about your business" className="w-full">
      <form
        onSubmit={handleFormSubmit}
        className="group relative flex items-center bg-white border border-[#E3D8C5] rounded-2xl shadow-[0_1px_2px_rgba(13,27,42,0.03),0_10px_28px_-12px_rgba(13,27,42,0.08)] transition-all duration-200 hover:border-[#CFC1A9] focus-within:border-[#0D9488] focus-within:shadow-[0_0_0_3px_rgba(13,148,136,0.10),0_10px_28px_-12px_rgba(13,148,136,0.18)]"
      >
        <div className="pl-4 sm:pl-5 pr-3 flex items-center text-slate-400 group-focus-within:text-[#0D9488] transition-colors">
          {isLoading ? (
            <Loader2 className="w-[18px] h-[18px] animate-spin text-[#0D9488]" />
          ) : (
            <Search className="w-[18px] h-[18px]" />
          )}
        </div>

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Ask about your business"
          aria-label="Ask about your business"
          className="w-full py-3.5 sm:py-4 pr-3 bg-transparent text-[15px] text-[#0D1B2A] placeholder:text-slate-400 focus:outline-none"
        />

        {!query && !isLoading && (
          <kbd
            aria-hidden="true"
            className="hidden sm:inline-flex items-center px-1.5 py-0.5 mr-2 font-mono text-[11px] font-medium text-slate-400 bg-[#FAF6EE] border border-[#E8DFCE] rounded"
          >
            ⌘K
          </kbd>
        )}

        {query && !isLoading && (
          <button
            type="button"
            onClick={() => {
              onQueryChange('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="p-2 text-slate-400 hover:text-[#0D1B2A] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        <div className="pr-2 sm:pr-2.5 shrink-0">
          <button
            type="submit"
            disabled={!query.trim() || isLoading}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-xl bg-[#0D1B2A] text-white hover:bg-[#16283D] disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-teal-300" />
            <span>Ask</span>
          </button>
        </div>
      </form>

      {/* Subtle clickable example questions */}
      {!result && !isLoading && !error && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 px-1 text-xs text-slate-500">
          <span className="text-slate-400 font-medium">Try asking:</span>
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handlePromptClick(q)}
              className="text-slate-600 hover:text-[#0F766E] underline decoration-transparent hover:decoration-[#0D9488]/50 underline-offset-4 transition-colors text-left cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="mt-3 flex items-start justify-between gap-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 animate-soft-in">
          <div>
            <p className="font-medium text-rose-900">Unable to complete analysis</p>
            <p className="mt-0.5 text-rose-700">{error}</p>
          </div>
          <button
            type="button"
            onClick={onClearResult}
            className="p-1 text-rose-500 hover:text-rose-800 cursor-pointer shrink-0"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Loading skeleton */}
      {isLoading && (
        <div className="mt-3 p-5 rounded-2xl surface-card animate-soft-in">
          <div className="flex items-center gap-2 text-xs font-medium text-[#0F766E]">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Analyzing {isDemoData ? 'sample business data' : 'uploaded business data'}</span>
          </div>
          <div className="mt-3 space-y-2">
            <div className="h-3.5 w-3/4 rounded bg-[#F5EFE4] animate-pulse" />
            <div className="h-3.5 w-1/2 rounded bg-[#F5EFE4] animate-pulse" />
          </div>
        </div>
      )}

      {/* AI Answer Panel */}
      {result && !isLoading && (
        <div className="mt-3 p-5 sm:p-6 rounded-2xl surface-card animate-soft-in">
          <div className="flex items-start justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className="font-semibold text-[#0F766E]">Insight Answer</span>
              <span aria-hidden="true">·</span>
              <span>{result.dataSource}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{result.timestamp}</span>
            </div>
            <button
              type="button"
              onClick={onClearResult}
              className="p-1 -mt-1 -mr-1 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer shrink-0"
              aria-label="Close answer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="mt-1.5 text-sm font-medium text-slate-500">“{result.question}”</p>
          <p className="mt-3 text-[15px] leading-relaxed text-[#0D1B2A]">{result.answer}</p>

          {result.highlights.length > 0 && (
            <ul className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2.5 pt-4 border-t border-[#F1E9DB]">
              {result.highlights.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700 leading-snug">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#0D9488] shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          )}

          {result.suggestedFollowUps.length > 0 && (
            <div className="mt-4 pt-3.5 border-t border-[#F1E9DB] flex flex-wrap items-center gap-x-5 gap-y-2">
              <span className="text-xs font-medium text-slate-400">Follow up:</span>
              {result.suggestedFollowUps.map((followUp) => (
                <button
                  key={followUp}
                  type="button"
                  onClick={() => handlePromptClick(followUp)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#0D1B2A] hover:text-[#0F766E] transition-colors cursor-pointer"
                >
                  <span>{followUp}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
