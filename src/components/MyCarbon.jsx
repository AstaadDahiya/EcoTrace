import { useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell 
} from 'recharts';
import { Flame, Award, Activity } from 'lucide-react';
import { CATEGORY_COLORS, GLOBAL_DAILY_AVERAGE_KG, CATEGORIES } from '../utils/constants';

/**
 * @typedef {Object} DailyEmission
 * @property {string} date - ISO date string.
 * @property {string} label - Formatted display label.
 * @property {number} CO2 - Total CO₂ for the day (kg).
 */

/**
 * @typedef {Object} CategoryData
 * @property {string} name - Category name.
 * @property {number} value - Total CO₂ for the category (kg).
 */

/** Number of past days to display in the bar chart. */
const CHART_DAYS = 7;

/**
 * Generate an array of ISO date strings for the past N days (inclusive of today).
 * @param {number} days - Number of days to look back.
 * @returns {string[]} Array of date strings in chronological order.
 */
function getLast7DayDates(days = CHART_DAYS) {
  const dates = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

/**
 * Get visual styling properties based on daily average comparison to global target.
 * @param {number} avg - User's daily average CO₂ (kg).
 * @returns {{ text: string, bg: string, border: string, textBadge: string }} Style classes and label.
 */
function getFootprintColor(avg) {
  if (avg < 3.5) return { text: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', textBadge: 'below avg' };
  if (avg <= 4.5) return { text: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', textBadge: 'on par' };
  return { text: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-200', textBadge: 'above avg' };
}

/**
 * Get a contextual message based on the user's daily average emissions.
 * @param {number} avg - Daily average CO₂ (kg).
 * @returns {string} Encouragement or warning message.
 */
function getComparisonMessage(avg) {
  if (avg < 3.5) return '🎉 Amazing job! Your average footprint is below the global target.';
  if (avg <= 4.5) return '👍 You are close to the global average. A few minor changes can lower it further!';
  return '⚠️ Your carbon footprint is currently above the global average. Check the AI Advisor for optimization ideas.';
}

/**
 * MyCarbon component — dashboard displaying carbon statistics,
 * streak/badge gamification, and interactive charts.
 *
 * Features:
 * - 7-day emission bar chart with daily totals
 * - Category breakdown donut chart
 * - Streak tracker with gamified badges
 * - Statistical comparison to global averages
 * - Responsive grid layout
 *
 * @param {Object} props
 * @param {Array} props.logs - Activity log array.
 * @param {number} props.streak - Current green streak count.
 * @param {string[]} props.badges - Array of earned badge names.
 * @returns {React.JSX.Element} Rendered MyCarbon component.
 */
export default function MyCarbon({ logs, streak, badges }) {
  // Calculate Daily Emissions for the past 7 days (including today) — memoized
  const dailyEmissions = useMemo(() => {
    const last7Days = getLast7DayDates();
    return last7Days.map(dateStr => {
      const dayLogs = logs.filter(log => log.date === dateStr);
      const totalCO2 = dayLogs.reduce((sum, log) => sum + log.co2, 0);
      const dateObj = new Date(dateStr);
      const label = dateObj.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
      return {
        date: dateStr,
        label,
        CO2: parseFloat(totalCO2.toFixed(2)),
      };
    });
  }, [logs]);

  // Calculate Category Breakdown — memoized
  const categoryBreakdown = useMemo(() => {
    return CATEGORIES.map(cat => {
      const total = logs.filter(log => log.category === cat).reduce((sum, log) => sum + log.co2, 0);
      return { name: cat, value: parseFloat(total.toFixed(2)) };
    }).filter(item => item.value > 0);
  }, [logs]);

  // Stat Card Calculations — memoized
  const { thisWeekTotal, thisWeekDailyAvg, monthlyAverage } = useMemo(() => {
    const total = dailyEmissions.reduce((sum, day) => sum + day.CO2, 0);
    const avg = total / CHART_DAYS;
    return {
      thisWeekTotal: total,
      thisWeekDailyAvg: avg,
      monthlyAverage: avg * 30,
    };
  }, [dailyEmissions]);

  const statusStyles = getFootprintColor(thisWeekDailyAvg);
  const comparisonMessage = getComparisonMessage(thisWeekDailyAvg);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Gamification & Streak Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Green Streak Card */}
        <section
          className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm flex items-center space-x-5"
          aria-label="Green streak status"
        >
          <div className={`p-4 rounded-full ${streak > 0 ? 'bg-orange-50 text-orange-500 animate-pulse' : 'bg-stone-50 text-stone-400'}`}>
            <Flame className="w-8 h-8 fill-current" aria-hidden="true" />
          </div>
          <div>
            <div className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Green Streak</div>
            <div className="text-2xl font-bold text-stone-900 flex items-baseline space-x-1" aria-live="polite">
              <span>{streak}</span>
              <span className="text-sm font-medium text-stone-500">days</span>
            </div>
            <p className="text-xs text-stone-500 mt-1">
              Consecutive days under 3.5kg CO₂
            </p>
          </div>
        </section>

        {/* Badges Display Card */}
        <section
          className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm md:col-span-2 flex flex-col justify-center"
          aria-label="Earned achievements"
        >
          <div className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-3 flex items-center space-x-1.5">
            <Award className="w-4 h-4 text-emerald-800" aria-hidden="true" />
            <span>Earned Achievements</span>
          </div>
          <div className="flex flex-wrap gap-2.5" role="list" aria-label="Achievement badges">
            {badges.length === 0 ? (
              <span className="text-xs text-stone-400 italic">No badges earned yet. Start logging low-emission activities to unlock achievements!</span>
            ) : (
              badges.map((badge, idx) => (
                <span 
                  key={idx}
                  role="listitem"
                  className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                    badge === 'First Log' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                    badge === '3-Day Streak' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                    badge === 'Week Warrior' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                    badge === 'Eco Champion' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                    'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}
                >
                  <Award className="w-3.5 h-3.5 mr-1.5 shrink-0" aria-hidden="true" />
                  {badge}
                </span>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Stat Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6" role="region" aria-label="Carbon statistics">
        <section className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm" aria-label="Weekly total emissions">
          <div className="text-xs font-semibold text-stone-500 uppercase tracking-wider">This Week (Last 7 Days)</div>
          <div className="text-3xl font-bold text-emerald-950 mt-2" aria-live="polite">
            {thisWeekTotal.toFixed(1)} <span className="text-base font-normal text-stone-500">kg CO₂</span>
          </div>
          <p className="text-xs text-stone-500 mt-2">Sum of carbon impact from logged activities this week.</p>
        </section>

        <section className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm" aria-label="Projected monthly average">
          <div className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Projected Monthly Avg</div>
          <div className="text-3xl font-bold text-emerald-950 mt-2" aria-live="polite">
            {monthlyAverage.toFixed(1)} <span className="text-base font-normal text-stone-500">kg CO₂</span>
          </div>
          <p className="text-xs text-stone-500 mt-2">Extrapolated 30-day footprint based on current week&apos;s logs.</p>
        </section>

        <section
          className={`border rounded-2xl p-6 shadow-sm transition ${statusStyles.bg} ${statusStyles.border}`}
          aria-label="Comparison to global average"
        >
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-stone-600 uppercase tracking-wider">vs Global Average</span>
            <span
              className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${
                thisWeekDailyAvg < 3.5 ? 'bg-emerald-100 text-emerald-800' : 
                thisWeekDailyAvg <= 4.5 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
              }`}
              role="status"
            >
              {statusStyles.textBadge}
            </span>
          </div>
          <div className={`text-3xl font-bold mt-2 ${statusStyles.text}`} aria-live="polite">
            {thisWeekDailyAvg.toFixed(1)} <span className="text-base font-normal text-stone-500">/ {GLOBAL_DAILY_AVERAGE_KG} kg/day</span>
          </div>
          <p className="text-xs text-stone-600 mt-2">{comparisonMessage}</p>
        </section>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Daily Emissions Bar Chart */}
        <section className="lg:col-span-2 bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm flex flex-col" aria-label="Daily CO2 emissions chart">
          <h3 className="text-lg font-semibold text-emerald-950 mb-6 flex items-center space-x-2">
            <Activity className="w-5 h-5 text-emerald-800" aria-hidden="true" />
            <span>Daily CO₂ Footprint (Past 7 Days)</span>
          </h3>
          <div className="w-full h-80" role="img" aria-label={`Bar chart showing daily CO2 emissions for the past 7 days. Total: ${thisWeekTotal.toFixed(1)} kg`}>
            {thisWeekTotal === 0 ? (
              <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 bg-stone-50 rounded-xl border border-dashed border-stone-200">
                <p className="text-sm">No activity logs recorded for this week.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailyEmissions} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fill: '#6b7280', fontSize: 12 }} unit="kg" />
                  <Tooltip 
                    cursor={{ fill: 'rgba(16, 185, 129, 0.05)' }} 
                    contentStyle={{ 
                      backgroundColor: '#fff', 
                      borderRadius: '12px', 
                      border: '1px solid #e5e7eb', 
                      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                    }} 
                    labelStyle={{ fontWeight: 'bold', color: '#111827' }}
                  />
                  <Bar dataKey="CO2" fill="#12372A" radius={[6, 6, 0, 0]} maxBarSize={45} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </section>

        {/* Category Breakdown Donut Chart */}
        <section className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm flex flex-col" aria-label="Category breakdown chart">
          <h3 className="text-lg font-semibold text-emerald-950 mb-6 flex items-center space-x-2">
            <span>CO₂ Breakdown by Category</span>
          </h3>
          <div className="flex-1 flex flex-col justify-center items-center h-80 relative" role="img" aria-label={`Donut chart showing CO2 breakdown: ${categoryBreakdown.map(c => `${c.name} ${c.value}kg`).join(', ')}`}>
            {categoryBreakdown.length === 0 ? (
              <div className="w-full h-full flex flex-col items-center justify-center text-stone-400 bg-stone-50 rounded-xl border border-dashed border-stone-200">
                <p className="text-sm">No category distribution data.</p>
              </div>
            ) : (
              <>
                <div className="w-full h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryBreakdown}
                        cx="50%"
                        cy="50%"
                        innerRadius={65}
                        outerRadius={85}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {categoryBreakdown.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[entry.name] || '#10b981'} />
                        ))}
                      </Pie>
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#fff', 
                          borderRadius: '12px', 
                          border: '1px solid #e5e7eb',
                          boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {/* Custom Legend */}
                <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-4" role="list" aria-label="Chart legend">
                  {categoryBreakdown.map((entry, index) => (
                    <div key={index} className="flex items-center space-x-1.5 text-xs text-stone-600" role="listitem">
                      <span 
                        className="w-2.5 h-2.5 rounded-full inline-block" 
                        style={{ backgroundColor: CATEGORY_COLORS[entry.name] }}
                        aria-hidden="true"
                      ></span>
                      <span className="font-medium">{entry.name}:</span>
                      <span className="font-semibold text-stone-900">{entry.value.toFixed(1)}kg</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
