import { FeedbackTheme, Platform, ReviewItem, SynthesizedFeedback } from '../types';

interface TopicRule {
  id: string;
  polarity: 'positive' | 'negative';
  title: string;
  summary: string;
  topicTags: string[];
  keywords: string[];
}

const TOPIC_RULES: TopicRule[] = [
  {
    id: 'pos-food-quality',
    polarity: 'positive',
    title: 'Authentic Flavors & Food Quality',
    summary: 'Guests repeatedly praise velvety butter chicken, fragrant Hyderabadi biryani, smoky paneer tikka masala, soft garlic naan, and crisp masala dosa.',
    topicTags: ['food-quality'],
    keywords: ['fresh', 'taste', 'tasty', 'delicious', 'quality', 'flavor', 'biryani', 'butter chicken', 'paneer', 'naan', 'dosa', 'aromatic', 'spices', 'authentic'],
  },
  {
    id: 'pos-service',
    polarity: 'positive',
    title: 'Warm Indian Hospitality & Service',
    summary: 'Diners appreciate courteous hosts, accommodating spice and Jain dietary requests, and prompt counter handovers.',
    topicTags: ['service'],
    keywords: ['staff', 'service', 'friendly', 'polite', 'courteous', 'helpful', 'hospitality', 'attentive', 'jain', 'spice request', 'quick'],
  },
  {
    id: 'pos-value',
    polarity: 'positive',
    title: 'Reasonable Pricing & Generous Portions',
    summary: 'Customers highlight hearty curry handis, shareable biryani portions, and fair weekday thali and family combo pricing.',
    topicTags: ['value'],
    keywords: ['reasonable', 'fair', 'value', 'worth', 'portion', 'combo', 'thali', 'honest'],
  },
  {
    id: 'pos-atmosphere',
    polarity: 'positive',
    title: 'Warm Dining Room & Experience',
    summary: 'Dine-in and delivery guests enjoy the inviting warm lighting, hygienic tandoor kitchen, and dependable family dining atmosphere.',
    topicTags: ['atmosphere'],
    keywords: ['overall', 'clean', 'warm', 'spotless', 'hygienic', 'ambiance', 'family', 'relaxing', 'favorite', 'go-to'],
  },
  {
    id: 'neg-wait-time',
    polarity: 'negative',
    title: 'Peak-Hour & Tandoor Wait Times',
    summary: 'Several diners and weekend delivery buyers experienced 15–25 minute delays during peak Friday–Sunday dinner rushes.',
    topicTags: ['wait-time'],
    keywords: ['delay', 'delayed', 'wait', 'waited', 'queue', 'longer', 'behind schedule', 'minutes', 'late'],
  },
  {
    id: 'neg-packaging',
    polarity: 'negative',
    title: 'Curry Leakage & Delivery Packaging',
    summary: 'Multiple Zomato and Swiggy orders reported butter chicken/sambar lid leaks, missing mint chutney, soggy dosas, or loose sharbat seals.',
    topicTags: ['packaging'],
    keywords: ['leak', 'leaked', 'lid', 'seal', 'spill', 'spilled', 'soggy', 'limp', 'crushed', 'soaked', 'packaging', 'missing'],
  },
  {
    id: 'neg-consistency',
    polarity: 'negative',
    title: 'Spice & Texture Consistency',
    summary: 'A few returning customers noted varying spice heat, slightly chewy naan, or lukewarm curries during busy dinner slots.',
    topicTags: ['consistency'],
    keywords: ['lukewarm', 'varies', 'inconsistent', 'sharper', 'spicier', 'chewy', 'saltier', 'less char', 'reheating'],
  },
  {
    id: 'neg-pricing',
    polarity: 'negative',
    title: 'Higher Add-On & Dessert Pricing',
    summary: 'Some customers felt standalone gulab jamun, sharbat drinks, and delivery bread add-ons felt steep relative to nearby eateries.',
    topicTags: ['pricing'],
    keywords: ['pricey', 'overpriced', 'steep', 'higher', 'expensive'],
  },
];

export function countByPlatform(reviews: ReviewItem[]): Record<Platform, number> {
  const counts: Record<Platform, number> = { Google: 0, Zomato: 0, Swiggy: 0 };
  for (const r of reviews) {
    if (r.platform === 'Google' || r.platform === 'Zomato' || r.platform === 'Swiggy') {
      counts[r.platform] += 1;
    }
  }
  return counts;
}

export function averageRating(reviews: ReviewItem[]): number {
  if (reviews.length === 0) return 0;
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  return Math.round((sum / reviews.length) * 10) / 10;
}

export function synthesizeReviewsLocally(reviews: ReviewItem[]): SynthesizedFeedback {
  const positive: FeedbackTheme[] = [];
  const negative: FeedbackTheme[] = [];

  for (const rule of TOPIC_RULES) {
    const matchedReviews = reviews.filter((r) => {
      if (r.topics && r.topics.length > 0 && rule.topicTags.some((t) => r.topics.includes(t))) {
        return true;
      }
      const lower = r.text.toLowerCase();
      const hasKeyword = rule.keywords.some((kw) => lower.includes(kw));
      if (!hasKeyword) return false;
      return rule.polarity === 'positive' ? r.rating >= 4 : r.rating <= 3;
    });

    if (matchedReviews.length > 0) {
      const platformSet = new Set<Platform>();
      for (const m of matchedReviews) {
        platformSet.add(m.platform);
      }

      const foundKeywords = rule.keywords.filter((kw) =>
        matchedReviews.some((m) => m.text.toLowerCase().includes(kw))
      ).slice(0, 3);

      const theme: FeedbackTheme = {
        id: rule.id,
        title: rule.title,
        summary: rule.summary,
        mentionCount: matchedReviews.length,
        platforms: Array.from(platformSet),
        keywords: foundKeywords,
      };

      if (rule.polarity === 'positive') {
        positive.push(theme);
      } else {
        negative.push(theme);
      }
    }
  }

  // Fallback for custom uploaded reviews with non-matching wording
  if (positive.length === 0) {
    const posReviews = reviews.filter((r) => r.rating >= 4);
    if (posReviews.length > 0) {
      positive.push({
        id: 'pos-general',
        title: 'Positive Overall Ratings',
        summary: `${posReviews.length} uploaded reviews rated your business 4 stars or higher.`,
        mentionCount: posReviews.length,
        platforms: Array.from(new Set(posReviews.map((r) => r.platform))),
        keywords: ['4–5 stars'],
      });
    }
  }

  if (negative.length === 0) {
    const negReviews = reviews.filter((r) => r.rating <= 3);
    if (negReviews.length > 0) {
      negative.push({
        id: 'neg-general',
        title: 'Areas Mentioned in Lower Ratings',
        summary: `${negReviews.length} uploaded reviews rated 3 stars or lower and merit a closer look.`,
        mentionCount: negReviews.length,
        platforms: Array.from(new Set(negReviews.map((r) => r.platform))),
        keywords: ['1–3 stars'],
      });
    }
  }

  positive.sort((a, b) => b.mentionCount - a.mentionCount);
  negative.sort((a, b) => b.mentionCount - a.mentionCount);

  return {
    positive,
    negative,
    mode: 'computed',
  };
}

function normalizePlatform(raw: string): Platform {
  const lower = raw.trim().toLowerCase();
  if (lower.includes('zomato')) return 'Zomato';
  if (lower.includes('swiggy')) return 'Swiggy';
  return 'Google';
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      fields.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current.trim());
  return fields;
}

export function parseUploadedReviews(content: string, fileName: string): ReviewItem[] {
  const trimmed = content.trim();
  if (!trimmed) return [];

  if (fileName.toLowerCase().endsWith('.json') || trimmed.startsWith('[')) {
    const parsed = JSON.parse(trimmed);
    const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.reviews) ? parsed.reviews : [];
    return list
      .filter((item: Record<string, unknown>) => item && (item.text || item.review || item.comment))
      .map((item: Record<string, unknown>, idx: number) => ({
        id: `up-json-${idx + 1}`,
        platform: normalizePlatform(String(item.platform ?? item.source ?? 'Google')),
        author: String(item.author ?? item.customer ?? `Customer ${idx + 1}`),
        rating: Math.min(5, Math.max(1, Number(item.rating ?? item.stars ?? 4) || 4)),
        date: String(item.date ?? new Date().toISOString().slice(0, 10)),
        text: String(item.text ?? item.review ?? item.comment ?? '').trim(),
        topics: Array.isArray(item.topics) ? item.topics.map(String) : [],
      }));
  }

  // Parse CSV: platform,author,rating,date,text (with or without header)
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];

  const firstRow = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const hasHeader =
    firstRow.includes('platform') ||
    firstRow.includes('text') ||
    firstRow.includes('review') ||
    firstRow.includes('rating');

  const startIndex = hasHeader ? 1 : 0;
  const colIndex = (names: string[], fallback: number) => {
    if (!hasHeader) return fallback;
    const idx = firstRow.findIndex((h) => names.some((n) => h.includes(n)));
    return idx >= 0 ? idx : fallback;
  };

  const pIdx = colIndex(['platform', 'source'], 0);
  const aIdx = colIndex(['author', 'name', 'customer'], 1);
  const rIdx = colIndex(['rating', 'star', 'score'], 2);
  const dIdx = colIndex(['date', 'time'], 3);
  const tIdx = colIndex(['text', 'review', 'comment', 'feedback'], 4);

  const items: ReviewItem[] = [];
  for (let i = startIndex; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    const text = (cols[tIdx] ?? cols[cols.length - 1] ?? '').trim();
    if (!text) continue;
    const ratingRaw = Number(cols[rIdx]);
    items.push({
      id: `up-csv-${i}`,
      platform: normalizePlatform(cols[pIdx] ?? 'Google'),
      author: (cols[aIdx] || `Customer ${items.length + 1}`).trim(),
      rating: Number.isFinite(ratingRaw) ? Math.min(5, Math.max(1, Math.round(ratingRaw))) : 4,
      date: (cols[dIdx] || new Date().toISOString().slice(0, 10)).trim(),
      text,
      topics: [],
    });
  }
  return items;
}
