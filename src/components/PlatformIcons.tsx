import { Platform } from '../types';

export function GoogleMark({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export function ZomatoMark({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#E23744" />
      <path
        d="M7 8.2h10v2l-6.6 5.6H17v2H7v-2l6.6-5.6H7v-2z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function SwiggyMark({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect width="24" height="24" rx="6" fill="#FC8019" />
      <path
        d="M12 4.5c-2.9 0-5.2 2.2-5.2 4.9 0 1.4.6 2.5 1.5 3.1.9.6 2.4.8 3.7.8h1.1c.6 0 1 .4 1 .9s-.5.9-1.1.9h-1.8v2.1h1.9c1.9 0 3.5-1.3 3.5-3.1 0-1.6-1.1-2.8-2.9-2.8h-1.8c-.9 0-1.8-.1-2.3-.5-.4-.3-.6-.8-.6-1.4 0-1.6 1.3-2.9 3-2.9 1.6 0 2.9 1.1 3.1 2.6h2.1C17 6.3 14.8 4.5 12 4.5z"
        fill="#FFFFFF"
      />
      <circle cx="12" cy="18.6" r="1.4" fill="#FFFFFF" />
    </svg>
  );
}

export function PlatformMark({ platform, className }: { platform: Platform; className?: string }) {
  if (platform === 'Google') return <GoogleMark className={className} />;
  if (platform === 'Zomato') return <ZomatoMark className={className} />;
  return <SwiggyMark className={className} />;
}

export const PLATFORM_COLORS: Record<Platform, string> = {
  Google: '#2563EB',
  Zomato: '#E23744',
  Swiggy: '#EA580C',
};
