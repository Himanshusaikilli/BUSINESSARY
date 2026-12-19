export type Platform = 'Google' | 'Zomato' | 'Swiggy';

export type TimeframeKey = '7d' | '30d' | '90d';

export type ActiveTab = 'dashboard' | 'reviews';

export interface ReviewItem {
  id: string;
  platform: Platform;
  author: string;
  rating: number;
  date: string;
  text: string;
  topics: string[];
}

export interface VisitTrendPoint {
  label: string;
  totalVisits: number;
  returningCustomers: number;
  newCustomers: number;
}

export interface ProductMetric {
  id: string;
  name: string;
  category: string;
  orders: number;
  repeatOrderRate: number;
  avgRating: number;
  sharePercent: number;
  imageUrl?: string;
}

export interface TimeframeDataset {
  label: string;
  periodNote: string;
  totalVisits: number;
  totalVisitsChange: string;
  returningCustomers: number;
  returningChange: string;
  repeatPercentChange: string;
  trends: VisitTrendPoint[];
  products: ProductMetric[];
  leastOrderedProducts: ProductMetric[];
}

export interface FeedbackTheme {
  id: string;
  title: string;
  summary: string;
  mentionCount: number;
  platforms: Platform[];
  keywords: string[];
}

export interface SynthesizedFeedback {
  positive: FeedbackTheme[];
  negative: FeedbackTheme[];
  mode: 'computed' | 'ai';
  updatedAt?: string;
}

export interface LocalTrendItem {
  id: string;
  name: string;
  category: string;
  description: string;
  demandGrowth: string;
  peakWindow: string;
  demandLevel: 'High' | 'Rising';
  suggestedPriceRange: string;
  imageUrl?: string;
}

export interface BusinessDataset {
  businessName: string;
  sourceLabel: string;
  isDemo: boolean;
  timeframes: Record<TimeframeKey, TimeframeDataset>;
  reviews: ReviewItem[];
  trendingNearby: LocalTrendItem[];
}

export interface AskResult {
  question: string;
  answer: string;
  highlights: string[];
  suggestedFollowUps: string[];
  dataSource: string;
  timestamp: string;
}
