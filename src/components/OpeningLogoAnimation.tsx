import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { LogOut } from 'lucide-react';

type RevealPhase = 'initial' | 'separate' | 'apart' | 'merge' | 'tagline' | 'exit';

interface OpeningLogoAnimationProps {
  onComplete: () => void;
  onSignOut?: () => void;
}

const EASE_LUXURY = 'cubic-bezier(0.22, 1, 0.36, 1)';

export function OpeningLogoAnimation({ onComplete, onSignOut }: OpeningLogoAnimationProps) {
  const [phase, setPhase] = useState<RevealPhase>('initial');
  const [entered, setEntered] = useState(false);
  const [middleWidth, setMiddleWidth] = useState(0);
  const [isSignedOut, setIsSignedOut] = useState(false);
  const [runKey, setRunKey] = useState(0);

  const stageRef = useRef<HTMLHeadingElement>(null);
  const plusRef = useRef<HTMLSpanElement>(null);
  const necessRef = useRef<HTMLSpanElement>(null);

  const measureBridge = useCallback(() => {
    const plusW = plusRef.current?.offsetWidth ?? 0;
    const necessW = necessRef.current?.offsetWidth ?? 0;
    if (plusW + necessW > 0) {
      setMiddleWidth(plusW + necessW);
    }
  }, []);

  // Measure immediately, on font load, and on resize so BUSINESS and ARY always align seamlessly
  useLayoutEffect(() => {
    if (isSignedOut) return;
    measureBridge();
    const raf = window.requestAnimationFrame(() => {
      measureBridge();
      setEntered(true);
    });

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(measureBridge).catch(() => {});
    }

    const observer =
      typeof ResizeObserver !== 'undefined' && stageRef.current
        ? new ResizeObserver(measureBridge)
        : null;

    if (observer && stageRef.current) {
      observer.observe(stageRef.current);
    }
    window.addEventListener('resize', measureBridge);

    return () => {
      window.cancelAnimationFrame(raf);
      observer?.disconnect();
      window.removeEventListener('resize', measureBridge);
    };
  }, [measureBridge, isSignedOut, runKey]);

  const exitTimerRef = useRef<number | null>(null);

  const handleProceed = useCallback(() => {
    if (exitTimerRef.current !== null || isSignedOut) return;
    setPhase('exit');
    exitTimerRef.current = window.setTimeout(onComplete, 800);
  }, [onComplete, isSignedOut]);

  const handleSignOut = useCallback(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    onSignOut?.();
    setIsSignedOut(true);
  }, [onSignOut]);

  const handleSignInAgain = useCallback(() => {
    onComplete();
  }, [onComplete]);

  const handleReplayIntro = useCallback(() => {
    setIsSignedOut(false);
    setEntered(false);
    setPhase('initial');
    setRunKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    if (isSignedOut) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setPhase('tagline');
      return;
    }

    // Unhurried brand reveal (~8.4s animation), then hold tagline for 2 minutes
    const timers: number[] = [
      // Step 1 (0.0s - 1.9s): Hold BUSINESSARY cleanly in the center
      window.setTimeout(() => setPhase('separate'), 1900),
      // Step 2 (1.9s - 4.1s): Smoothly separate into BUSINESS + NECESSARY
      window.setTimeout(() => setPhase('apart'), 4100),
      // Step 3 (4.1s - 6.3s): Both words move apart slightly with breathing room
      window.setTimeout(() => setPhase('merge'), 6300),
      // Step 4 (6.3s - 8.4s): Smoothly move back together and transform into BUSINESSARY
      window.setTimeout(() => setPhase('tagline'), 8400),
      // Step 5 (8.4s - 128.4s): Hold tagline "your business need us" for 2 minutes
      window.setTimeout(() => handleProceed(), 128400),
    ];

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      if (exitTimerRef.current !== null) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, [handleProceed, isSignedOut, runKey]);

  useEffect(() => {
    if (phase !== 'tagline' || isSignedOut) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleProceed();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleProceed, isSignedOut]);

  const isCollapsed =
    phase === 'initial' || phase === 'merge' || phase === 'tagline' || phase === 'exit';
  const isSeparated = phase === 'separate' || phase === 'apart';
  const isApart = phase === 'apart';
  const showTagline = phase === 'tagline' || phase === 'exit';

  const halfBridge = middleWidth / 2;

  // Dynamic transition durations matched to each step for silky GPU-composited motion
  const moveDuration = phase === 'separate' ? 1400 : phase === 'apart' ? 1100 : phase === 'merge' ? 1450 : 900;

  const businessTransform = isCollapsed
    ? `translateX(${halfBridge}px)`
    : isApart
      ? 'translateX(-0.55em)'
      : 'translateX(0px)';

  const necessTransform = isApart ? 'translateX(0.55em)' : 'translateX(0px)';

  const aryTransform = isCollapsed
    ? `translateX(-${halfBridge}px)`
    : isApart
      ? 'translateX(0.55em)'
      : 'translateX(0px)';

  // Subtle step indicator opacity only before fonts finish measuring
  const readyToShow = middleWidth > 0 && entered;

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#FFF9EF] select-none overflow-hidden"
      style={{
        opacity: phase === 'exit' ? 0 : 1,
        transform: phase === 'exit' ? 'scale(1.015)' : 'scale(1)',
        pointerEvents: phase === 'exit' ? 'none' : 'auto',
        transition: `opacity 800ms ${EASE_LUXURY}, transform 800ms ${EASE_LUXURY}`,
      }}
      aria-label="BUSINESSARY brand reveal"
    >
      {/* Subtle ambient architectural lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          opacity: showTagline ? 1 : 0.72,
          transition: `opacity 1200ms ${EASE_LUXURY}`,
          background:
            'radial-gradient(ellipse 60% 44% at 50% 48%, rgba(255, 252, 245, 0.55), rgba(13, 148, 136, 0.045) 48%, transparent 78%)',
        }}
      />

      {/* Top-right Sign out action */}
      {!isSignedOut && (
        <button
          type="button"
          onClick={handleSignOut}
          className="absolute top-6 right-6 sm:top-8 sm:right-8 z-10 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#E3D8C5] bg-white/75 backdrop-blur-sm text-slate-600 hover:text-[#0D1B2A] hover:bg-white hover:border-[#CFC1A9] shadow-[0_1px_2px_rgba(13,27,42,0.04)] transition-all cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      )}

      {isSignedOut ? (
        <div className="relative z-10 w-full max-w-md px-6">
          <div className="surface-card rounded-2xl p-8 sm:p-10 text-center animate-soft-in">
            <p className="font-display text-2xl font-extrabold tracking-[-0.04em] text-[#0D1B2A]">
              BUSINESS<span className="text-[#0F766E]">ARY</span>
            </p>
            <div aria-hidden="true" className="h-[2px] w-12 bg-[#0D9488] rounded-full mx-auto mt-4" />
            <h2 className="mt-6 font-display text-xl font-semibold tracking-[-0.02em] text-[#0D1B2A]">
              You’re signed out
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Your session has ended safely. Sign back in anytime to access your reviews and dashboard.
            </p>
            <div className="mt-8 flex flex-col gap-3">
              <button
                type="button"
                onClick={handleSignInAgain}
                className="w-full px-5 py-2.5 text-sm font-medium rounded-lg bg-[#0D1B2A] text-white hover:bg-[#16283D] shadow-[0_1px_2px_rgba(13,27,42,0.16)] transition-colors cursor-pointer"
              >
                Sign in again
              </button>
              <button
                type="button"
                onClick={handleReplayIntro}
                className="w-full px-5 py-2 text-xs font-medium text-slate-500 hover:text-[#0D1B2A] transition-colors cursor-pointer"
              >
                Replay intro
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Centered animation stage */}
          <div className="relative flex flex-col items-center justify-center w-full px-4 sm:px-8">
        <div
          style={{
            opacity: readyToShow ? 1 : 0,
            transform: readyToShow ? 'translateY(0)' : 'translateY(10px)',
            transition: `opacity 850ms ${EASE_LUXURY}, transform 850ms ${EASE_LUXURY}`,
          }}
        >
          {/*
            Single continuous 60fps GPU-composited word morph:
            - Collapsed:  [BUSINESS] + [ARY]        => BUSINESSARY
            - Separated:  [BUSINESS] [ + ] [NECESSARY] => BUSINESS + NECESSARY
            - Apart:      BUSINESS moves left, NECESSARY moves right, "+" breathes dead-center
          */}
          <h1
            ref={stageRef}
            aria-label="BUSINESSARY — from BUSINESS plus NECESSARY"
            className="font-display font-extrabold tracking-[-0.03em] text-[#0D1B2A] inline-flex items-center justify-center whitespace-nowrap"
            style={{
              fontSize: 'clamp(1.18rem, 4.3vw, 4.2rem)',
              transform: showTagline
                ? 'scale(1.06)'
                : isSeparated
                  ? 'scale(0.96)'
                  : 'scale(1)',
              transition: `transform ${moveDuration}ms ${EASE_LUXURY}`,
              willChange: 'transform',
            }}
          >
            {/* Left word: BUSINESS */}
            <span
              className="inline-block"
              style={{
                transform: businessTransform,
                transition: `transform ${moveDuration}ms ${EASE_LUXURY}`,
                willChange: 'transform',
              }}
            >
              BUSINESS
            </span>

            {/* Center bridge: " + " */}
            <span
              ref={plusRef}
              aria-hidden={!isSeparated}
              className="inline-block font-semibold text-[#0D9488] px-[0.28em]"
              style={{
                opacity: isSeparated ? 1 : 0,
                transform: isApart
                  ? 'scale(1.14)'
                  : isSeparated
                    ? 'scale(1)'
                    : 'scale(0.45)',
                transition: `opacity ${phase === 'merge' ? 900 : 1000}ms ${EASE_LUXURY}, transform ${moveDuration}ms ${EASE_LUXURY}`,
                willChange: 'transform, opacity',
              }}
            >
              +
            </span>

            {/* Right word prefix: "NECESS" (moves together with "ARY" as one solid word) */}
            <span
              ref={necessRef}
              aria-hidden={!isSeparated}
              className="inline-block text-[#0D1B2A]"
              style={{
                opacity: isSeparated ? 1 : 0,
                clipPath: isSeparated ? 'inset(0 0% 0 0%)' : 'inset(0 45% 0 45%)',
                transform: isSeparated
                  ? necessTransform
                  : `${necessTransform} scale(0.92)`,
                transition: `opacity ${phase === 'merge' ? 850 : 1150}ms ${EASE_LUXURY}, clip-path ${moveDuration}ms ${EASE_LUXURY}, transform ${moveDuration}ms ${EASE_LUXURY}`,
                willChange: 'transform, opacity, clip-path',
              }}
            >
              NECESS
            </span>

            {/* Shared right anchor suffix: "ARY" */}
            <span
              className="inline-block"
              style={{
                color: showTagline ? '#0F766E' : '#0D1B2A',
                transform: aryTransform,
                transition: `transform ${moveDuration}ms ${EASE_LUXURY}, color 1100ms ${EASE_LUXURY}`,
                willChange: 'transform, color',
              }}
            >
              ARY
            </span>
          </h1>
        </div>

        {/* Fine teal accent divider revealed strictly after merge completes */}
        <div
          aria-hidden="true"
          className="h-[2px] w-20 bg-[#0D9488] rounded-full mt-5"
          style={{
            opacity: showTagline ? 1 : 0,
            transform: showTagline ? 'scaleX(1)' : 'scaleX(0.1)',
            transition: `opacity 900ms ${EASE_LUXURY} 150ms, transform 1000ms ${EASE_LUXURY} 150ms`,
          }}
        />

        {/* Tagline: displayed only once the BUSINESSARY transformation is complete */}
        <p
          className="mt-4 text-base sm:text-xl font-medium tracking-[0.07em] text-[#334155]"
          style={{
            opacity: showTagline ? 1 : 0,
            transform: showTagline ? 'translateY(0)' : 'translateY(14px)',
            transition: `opacity 950ms ${EASE_LUXURY} 280ms, transform 950ms ${EASE_LUXURY} 280ms`,
          }}
        >
          your business need us
        </p>

        {/* Clean action to proceed whenever ready while holding on the tagline */}
        <button
          type="button"
          onClick={handleProceed}
          tabIndex={showTagline ? 0 : -1}
          aria-hidden={!showTagline}
          className="mt-10 px-6 py-2.5 text-sm font-medium rounded-lg bg-[#0D1B2A] text-white hover:bg-[#16283D] transition-colors cursor-pointer whitespace-nowrap"
          style={{
            opacity: showTagline ? 1 : 0,
            transform: showTagline ? 'translateY(0)' : 'translateY(12px)',
            pointerEvents: showTagline ? 'auto' : 'none',
            transition: `opacity 900ms ${EASE_LUXURY} 950ms, transform 900ms ${EASE_LUXURY} 950ms, background-color 180ms ease`,
          }}
        >
          Continue
        </button>
      </div>

          {/* Discreet skip button during the animation */}
          {!showTagline && (
            <button
              type="button"
              onClick={handleProceed}
              className="absolute bottom-8 right-8 px-4 py-2 text-xs font-medium text-slate-500 hover:text-[#0D1B2A] transition-colors cursor-pointer"
            >
              Skip intro
            </button>
          )}
        </>
      )}
    </div>
  );
}
