import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, Star, UtensilsCrossed } from 'lucide-react';
import { BusinessDataset, SynthesizedFeedback, TimeframeKey } from '../types';
import { averageRating, countByPlatform } from '../utils/reviewSynthesis';

interface DashboardViewProps {
  dataset: BusinessDataset;
  timeframe: TimeframeKey;
  onTimeframeChange: (tf: TimeframeKey) => void;
  feedback: SynthesizedFeedback;
  onNavigateReviews: () => void;
  onAskSuggested: (question: string) => void;
}

const TIMEFRAME_OPTIONS: Array<{ key: TimeframeKey; label: string }> = [
  { key: '7d', label: '7 Days' },
  { key: '30d', label: '30 Days' },
  { key: '90d', label: '90 Days' },
];

export function DashboardView({
  dataset,
  timeframe,
  onTimeframeChange,
  feedback,
  onNavigateReviews,
  onAskSuggested,
}: DashboardViewProps) {
  const tfData = dataset.timeframes[timeframe];
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const repeatPercent =
    tfData.totalVisits > 0
      ? ((tfData.returningCustomers / tfData.totalVisits) * 100).toFixed(1)
      : '0.0';
  const avgRating = averageRating(dataset.reviews);
  const platformCounts = countByPlatform(dataset.reviews);

  const topProduct = tfData.products[0];
  const topStrength = feedback.positive[0];
  const topComplaint = feedback.negative[0];

  const keyInsights = [
    {
      title: topProduct
        ? `${topProduct.name} drives ${topProduct.sharePercent}% of volume`
        : 'Repeat orders anchor steady demand',
      detail: topProduct
        ? `${topProduct.orders.toLocaleString()} orders with a ${topProduct.repeatOrderRate}% repeat rate and ${topProduct.avgRating.toFixed(1)} rating.`
        : 'Track top-performing menu items by uploading POS order summaries.',
      prompt: 'Which products are popular?',
    },
    {
      title: topStrength
        ? `Strongest praise: ${topStrength.title}`
        : 'Positive sentiment leads review volume',
      detail: topStrength
        ? `Highlighted in ${topStrength.mentionCount} of ${dataset.reviews.length} reviews across ${topStrength.platforms.join(', ')}.`
        : 'Check the Reviews tab for consolidated feedback details.',
      prompt: 'What do customers like most about my business?',
    },
    {
      title: topComplaint
        ? `Priority fix: ${topComplaint.title}`
        : 'Watch recurring service trends',
      detail: topComplaint
        ? `Flagged in ${topComplaint.mentionCount} reviews (${topComplaint.platforms.join(', ')}). Addressing it can lift repeat orders.`
        : 'No major recurring complaints were detected in the current reviews.',
      prompt: 'What are the common complaints?',
    },
  ];

  return (
    <div className="space-y-8 animate-page-in">
      {/* Page Heading & Timeframe Control */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#0D1B2A]">
            Business Overview
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-slate-500">
            <span className="font-medium text-slate-700">{dataset.businessName}</span>
            <span aria-hidden="true">·</span>
            <span>{dataset.isDemo ? 'Sample demo data' : 'Uploaded review data'}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{tfData.periodNote}</span>
          </div>
        </div>

        {/* Interactive segmented control */}
        <div
          className="inline-flex items-center p-1 bg-[#EFE7D8] rounded-xl self-start sm:self-auto"
          role="group"
          aria-label="Select dashboard timeframe"
        >
          {TIMEFRAME_OPTIONS.map((option) => {
            const active = timeframe === option.key;
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => onTimeframeChange(option.key)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#0D1B2A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0D1B2A]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary KPI Strip (single clean surface with hairline dividers) */}
      <section
        aria-label="Key business metrics"
        className="grid grid-cols-2 lg:grid-cols-4 surface-card rounded-2xl overflow-hidden divide-y divide-[#F1E9DB] lg:divide-y-0 lg:divide-x"
      >
        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">Total customer visits</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-[#0D1B2A] tabular-nums">
            {tfData.totalVisits.toLocaleString()}
          </p>
          <p className="mt-1.5 inline-flex items-center gap-0.5 text-xs font-medium text-[#0F766E] tabular-nums">
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{tfData.totalVisitsChange}</span>
          </p>
        </div>

        <div className="p-5 sm:p-6 border-l border-[#F1E9DB] lg:border-l-0">
          <p className="text-xs font-medium text-slate-500">Returning customers</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-[#0D1B2A] tabular-nums">
            {tfData.returningCustomers.toLocaleString()}
          </p>
          <p className="mt-1.5 inline-flex items-center gap-0.5 text-xs font-medium text-[#0F766E] tabular-nums">
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{tfData.returningChange}</span>
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium text-slate-500">Repeat customer rate</p>
          <p className="mt-2 font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-[#0D1B2A] tabular-nums">
            {repeatPercent}%
          </p>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {tfData.repeatPercentChange} vs prior period
          </p>
        </div>

        <div className="p-5 sm:p-6 border-l border-[#F1E9DB] lg:border-l-0">
          <p className="text-xs font-medium text-slate-500">Combined rating</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl sm:text-3xl font-semibold tracking-tight text-[#0D1B2A] tabular-nums">
              {avgRating.toFixed(1)}
            </span>
            <Star className="w-4 h-4 fill-[#0D9488] text-[#0D9488]" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {dataset.reviews.length} reviews · G:{platformCounts.Google} Z:{platformCounts.Zomato} S:{platformCounts.Swiggy}
          </p>
        </div>
      </section>

      {/* Main Chart + Actionable Insights Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Visit Trends Chart */}
        <section className="lg:col-span-8 surface-card rounded-2xl p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="font-display text-base sm:text-lg font-semibold text-[#0D1B2A]">
                Customer visit trends
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Total visits compared against returning guests ({tfData.label.toLowerCase()})
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0D1B2A]" aria-hidden="true" />
                Total visits
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0D9488]" aria-hidden="true" />
                Returning
              </span>
            </div>
          </div>

          <div className="w-full h-64 sm:h-72 mt-auto">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={tfData.trends} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id="totalVisitsFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D1B2A" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="#0D1B2A" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="returningFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE7D8" vertical={false} />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  dy={8}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E8DFCE',
                    borderRadius: '10px',
                    boxShadow: '0 12px 32px rgba(13, 27, 42, 0.08)',
                    fontSize: '12px',
                  }}
                  formatter={(value, name) => [
                    Number(value).toLocaleString(),
                    name === 'totalVisits' ? 'Total visits' : 'Returning customers',
                  ]}
                />
                <Area
                  type="monotone"
                  dataKey="totalVisits"
                  stroke="#0D1B2A"
                  strokeWidth={2.2}
                  fill="url(#totalVisitsFill)"
                  activeDot={{ r: 5, fill: '#0D1B2A', strokeWidth: 0 }}
                />
                <Area
                  type="monotone"
                  dataKey="returningCustomers"
                  stroke="#0D9488"
                  strokeWidth={2.2}
                  fill="url(#returningFill)"
                  activeDot={{ r: 5, fill: '#0D9488', strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Performance Insights Panel */}
        <section className="lg:col-span-4 surface-card rounded-2xl p-6 flex flex-col">
          <div className="mb-5">
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#0D1B2A]">
              Performance insights
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Key takeaways from visits and review themes
            </p>
          </div>

          <div className="divide-y divide-[#F1E9DB] flex-1">
            {keyInsights.map((insight, idx) => (
              <div key={idx} className={idx === 0 ? 'pb-4' : 'py-4'}>
                <p className="text-sm font-semibold text-[#0D1B2A] leading-snug">
                  {insight.title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {insight.detail}
                </p>
                <button
                  type="button"
                  onClick={() => onAskSuggested(insight.prompt)}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:text-[#0D1B2A] transition-colors cursor-pointer"
                >
                  <span>Explore this</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onNavigateReviews}
            className="mt-4 w-full py-2.5 px-4 text-xs font-medium rounded-xl border border-[#E3D8C5] text-[#0D1B2A] hover:bg-[#FDFBF7] hover:border-[#CFC1A9] transition-colors cursor-pointer"
          >
            Open merged review insights
          </button>
        </section>
      </div>

      {/* Popular Products Section */}
      <section className="surface-card rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#0D1B2A]">
              Popular products
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Order volume, repeat order percentage, and customer ratings for {tfData.label.toLowerCase()}
            </p>
          </div>
          {dataset.isDemo && (
            <span className="text-xs text-slate-400">Illustrative sample figures</span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Compact Horizontal Bar Visual */}
          <div className="lg:col-span-5 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={tfData.products}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE7D8" horizontal={false} />
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={156}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#334155', fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: '#FAF6EE' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E8DFCE',
                    borderRadius: '10px',
                    boxShadow: '0 12px 32px rgba(13, 27, 42, 0.08)',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`${Number(value).toLocaleString()} orders`, 'Volume']}
                />
                <Bar dataKey="orders" fill="#0D9488" radius={[0, 6, 6, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* High-Density Product Table */}
          <div className="lg:col-span-7 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8DFCE] text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Product</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Orders</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Share</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Repeat</th>
                  <th className="py-2.5 pl-3 font-semibold text-right">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1E9DB] text-sm">
                {tfData.products.map((product) => (
                  <tr key={product.id} className="hover:bg-[#FDFBF7] transition-colors">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-[#EFE5D2] bg-[#FAF1E1] ring-1 ring-inset ring-[#0D1B2A]/6 flex items-center justify-center">
                          {product.imageUrl && !failedImages[product.id] ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              onError={() =>
                                setFailedImages((prev) => ({ ...prev, [product.id]: true }))
                              }
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <UtensilsCrossed
                              className="w-4 h-4 text-slate-400"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[#0D1B2A] truncate">{product.name}</p>
                          <p className="text-xs text-slate-500">{product.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums">
                      {product.orders.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-600 tabular-nums">
                      {product.sharePercent}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-[#0F766E] tabular-nums">
                      {product.repeatOrderRate}%
                    </td>
                    <td className="py-3 pl-3 text-right font-mono text-[#0D1B2A] tabular-nums">
                      {product.avgRating.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Least Ordered Products Section */}
      <section className="surface-card rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#0D1B2A]">
              Least ordered products
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Lowest-volume menu items to review for combos, pricing, or refresh ({tfData.label.toLowerCase()})
            </p>
          </div>
          {dataset.isDemo && (
            <span className="text-xs text-slate-400">Illustrative sample figures</span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Compact Horizontal Bar Visual */}
          <div className="lg:col-span-5 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={tfData.leastOrderedProducts}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE7D8" horizontal={false} />
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={156}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#334155', fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: '#FAF6EE' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E8DFCE',
                    borderRadius: '10px',
                    boxShadow: '0 12px 32px rgba(13, 27, 42, 0.08)',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`${Number(value).toLocaleString()} orders`, 'Volume']}
                />
                <Bar dataKey="orders" fill="#D97706" radius={[0, 6, 6, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* High-Density Least Ordered Product Table */}
          <div className="lg:col-span-7 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8DFCE] text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Product</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Orders</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Share</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Repeat</th>
                  <th className="py-2.5 pl-3 font-semibold text-right">Rating</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1E9DB] text-sm">
                {tfData.leastOrderedProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-[#FDFBF7] transition-colors">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-[#EFE5D2] bg-[#FAF1E1] ring-1 ring-inset ring-[#0D1B2A]/6 flex items-center justify-center">
                          {product.imageUrl && !failedImages[product.id] ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              onError={() =>
                                setFailedImages((prev) => ({ ...prev, [product.id]: true }))
                              }
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <UtensilsCrossed
                              className="w-4 h-4 text-slate-400"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[#0D1B2A] truncate">{product.name}</p>
                          <p className="text-xs text-slate-500">{product.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums">
                      {product.orders.toLocaleString()}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-600 tabular-nums">
                      {product.sharePercent}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-amber-700 tabular-nums">
                      {product.repeatOrderRate}%
                    </td>
                    <td className="py-3 pl-3 text-right font-mono text-[#0D1B2A] tabular-nums">
                      {product.avgRating.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Trending Nearby (Not On Menu) Section */}
      <section aria-label="Trending in your locality" className="surface-card rounded-2xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <h2 className="font-display text-base sm:text-lg font-semibold text-[#0D1B2A]">
              Trending in your locality (not on your menu)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              High-demand dishes searched nearby that are not currently on your menu
            </p>
          </div>
          <span className="text-xs text-slate-400">
            Illustrative local trend data
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Compact Horizontal Bar Visual */}
          <div className="lg:col-span-5 h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dataset.trendingNearby.map((item) => ({
                  ...item,
                  growthValue: Number(item.demandGrowth.replace(/[^0-9.]/g, '')) || 0,
                }))}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE7D8" horizontal={false} />
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={156}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#334155', fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: '#FAF6EE' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E8DFCE',
                    borderRadius: '10px',
                    boxShadow: '0 12px 32px rgba(13, 27, 42, 0.08)',
                    fontSize: '12px',
                  }}
                  formatter={(value) => [`+${Number(value)}% local searches`, 'Growth']}
                />
                <Bar dataKey="growthValue" fill="#0D1B2A" radius={[0, 6, 6, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* High-Density Trending Dishes Table */}
          <div className="lg:col-span-7 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E8DFCE] text-[11px] font-semibold uppercase tracking-[0.04em] text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Product</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Growth</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Demand</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Peak time</th>
                  <th className="py-2.5 pl-3 font-semibold text-right">Est. price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1E9DB] text-sm">
                {dataset.trendingNearby.map((item) => (
                  <tr key={item.id} className="hover:bg-[#FDFBF7] transition-colors">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-[#EFE5D2] bg-[#FAF1E1] ring-1 ring-inset ring-[#0D1B2A]/6 flex items-center justify-center">
                          {item.imageUrl && !failedImages[item.id] ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              onError={() =>
                                setFailedImages((prev) => ({ ...prev, [item.id]: true }))
                              }
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <UtensilsCrossed
                              className="w-4 h-4 text-slate-400"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-[#0D1B2A] truncate">{item.name}</p>
                          <p className="text-xs text-slate-500">{item.category}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-medium text-[#0F766E] tabular-nums whitespace-nowrap">
                      {item.demandGrowth}
                    </td>
                    <td className="py-3 px-3 text-right text-xs font-medium text-slate-700 whitespace-nowrap">
                      {item.demandLevel}
                    </td>
                    <td className="py-3 px-3 text-right text-xs text-slate-600 whitespace-nowrap">
                      {item.peakWindow}
                    </td>
                    <td className="py-3 pl-3 text-right font-mono text-xs text-[#0D1B2A] tabular-nums whitespace-nowrap">
                      {item.suggestedPriceRange}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
