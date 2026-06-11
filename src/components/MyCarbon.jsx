import React from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend 
} from 'recharts';
import { Flame, Award, ShieldAlert, Check, HelpCircle, Activity } from 'lucide-react';

const CATEGORY_COLORS = {
  Transport: '#3b82f6', // blue
  Food: '#f59e0b',      // amber
  Energy: '#8b5cf6',    // purple
  Shopping: '#ec4899',  // pink
};

export default function MyCarbon({ logs, streak, badges }) {
  // 1. Calculate Daily Emissions for the past 7 days (including today)
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    last7Days.push(d.toISOString().split('T')[0]);
  }

  const dailyEmissions = last7Days.map(dateStr => {
    const dayLogs = logs.filter(log => log.date === dateStr);
    const totalCO2 = dayLogs.reduce((sum, log) => sum + log.co2, 0);
    const dateObj = new Date(dateStr);
    const label = dateObj.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
    return {
      date: dateStr,
      label,
      CO2: parseFloat(totalCO2.toFixed(2))
    };
  });

  // 2. Calculate Category Breakdown
  const categories = ['Transport', 'Food', 'Energy', 'Shopping'];
  const categoryBreakdown = categories.map(cat => {
    const total = logs.filter(log => log.category === cat).reduce((sum, log) => sum + log.co2, 0);
    return {
      name: cat,
      value: parseFloat(total.toFixed(2))
    };
  }).filter(item => item.value > 0);

  // 3. Stat Card Calculations
  const thisWeekTotal = dailyEmissions.reduce((sum, day) => sum + day.CO2, 0);
  const thisWeekDailyAvg = thisWeekTotal / 7;
  const monthlyAverage = thisWeekDailyAvg * 30;
  const globalAverage = 4.0; // 4kg/day

  // Style helper based on footprint comparison
  const getFootprintColor = (avg) => {
    if (avg < 3.5) return { text: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', textBadge: 'below avg' };
    if (avg >= 3.5 && avg <= 4.5) return { text: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', textBadge: 'on par' };
    return { text: 'text-rose-700', bg: 'bg-rose-50', border: 'border-rose-200', textBadge: 'above avg' };
  };

  const statusStyles = getFootprintColor(thisWeekDailyAvg);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Gamification & Streak Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Green Streak Card */}
        <div className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm flex items-center space-x-5">
          <div className={`p-4 rounded-full ${streak > 0 ? 'bg-orange-50 text-orange-500 animate-pulse' : 'bg-stone-50 text-stone-400'}`}>
            <Flame className="w-8 h-8 fill-current" />
          </div>
          <div>
            <div className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Green Streak</div>
            <div className="text-2xl font-bold text-stone-900 flex items-baseline space-x-1">
              <span>{streak}</span>
              <span className="text-sm font-medium text-stone-500">days</span>
            </div>
            <p className="text-xs text-stone-500 mt-1">
              Consecutive days under 3.5kg CO₂
            </p>
          </div>
        </div>

        {/* Badges Display Card */}
        <div className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm md:col-span-2 flex flex-col justify-center">
          <div className="text-xs font-semibold text-stone-500 uppercase tracking-wider mb-3 flex items-center space-x-1.5">
            <Award className="w-4 h-4 text-emerald-800" />
            <span>Earned Achievements</span>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {badges.length === 0 ? (
              <span className="text-xs text-stone-400 italic">No badges earned yet. Start logging low-emission activities to unlock achievements!</span>
            ) : (
              badges.map((badge, idx) => (
                <span 
                  key={idx} 
                  className={`inline-flex items-center px-3.5 py-1.5 rounded-full text-xs font-semibold border ${
                    badge === 'First Log' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                    badge === '3-Day Streak' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                    'bg-emerald-50 text-emerald-700 border-emerald-200'
                  }`}
                >
                  <Award className="w-3.5 h-3.5 mr-1.5 shrink-0" />
                  {badge}
                </span>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Stat Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm">
          <div className="text-xs font-semibold text-stone-500 uppercase tracking-wider">This Week (Last 7 Days)</div>
          <div className="text-3xl font-bold text-emerald-950 mt-2">{thisWeekTotal.toFixed(1)} <span className="text-base font-normal text-stone-500">kg CO₂</span></div>
          <p className="text-xs text-stone-500 mt-2">Sum of carbon impact from logged activities this week.</p>
        </div>

        <div className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm">
          <div className="text-xs font-semibold text-stone-500 uppercase tracking-wider">Projected Monthly Avg</div>
          <div className="text-3xl font-bold text-emerald-950 mt-2">{monthlyAverage.toFixed(1)} <span className="text-base font-normal text-stone-500">kg CO₂</span></div>
          <p className="text-xs text-stone-500 mt-2">Extrapolated 30-day footprint based on current week's logs.</p>
        </div>

        <div className={`border rounded-2xl p-6 shadow-sm transition ${statusStyles.bg} ${statusStyles.border}`}>
          <div className="flex justify-between items-start">
            <span className="text-xs font-semibold text-stone-600 uppercase tracking-wider">vs Global Average</span>
            <span className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full ${
              thisWeekDailyAvg < 3.5 ? 'bg-emerald-100 text-emerald-800' : 
              thisWeekDailyAvg <= 4.5 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
            }`}>
              {statusStyles.textBadge}
            </span>
          </div>
          <div className={`text-3xl font-bold mt-2 ${statusStyles.text}`}>
            {thisWeekDailyAvg.toFixed(1)} <span className="text-base font-normal text-stone-500">/ 4.0 kg/day</span>
          </div>
          <p className="text-xs text-stone-600 mt-2">
            {thisWeekDailyAvg < 3.5 ? '🎉 Amazing job! Your average footprint is below the global target.' :
             thisWeekDailyAvg <= 4.5 ? '👍 You are close to the global average. A few minor changes can lower it further!' :
             '⚠️ Your carbon footprint is currently above the global average. Check the AI Advisor for optimization ideas.'}
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Daily Emissions Bar Chart */}
        <div className="lg:col-span-2 bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm flex flex-col">
          <h3 className="text-lg font-semibold text-emerald-950 mb-6 flex items-center space-x-2">
            <Activity className="w-5 h-5 text-emerald-800" />
            <span>Daily CO₂ Footprint (Past 7 Days)</span>
          </h3>
          <div className="w-full h-80">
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
                      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
                    }} 
                    labelStyle={{ fontWeight: 'bold', color: '#111827' }}
                  />
                  <Bar dataKey="CO2" fill="#12372A" radius={[6, 6, 0, 0]} maxBarSize={45} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Category Breakdown Donut Chart */}
        <div className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm flex flex-col">
          <h3 className="text-lg font-semibold text-emerald-950 mb-6 flex items-center space-x-2">
            <span>CO₂ Breakdown by Category</span>
          </h3>
          <div className="flex-1 flex flex-col justify-center items-center h-80 relative">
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
                          boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                {/* Custom Legend to make it look premium */}
                <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 mt-4">
                  {categoryBreakdown.map((entry, index) => (
                    <div key={index} className="flex items-center space-x-1.5 text-xs text-stone-600">
                      <span 
                        className="w-2.5 h-2.5 rounded-full inline-block" 
                        style={{ backgroundColor: CATEGORY_COLORS[entry.name] }}
                      ></span>
                      <span className="font-medium">{entry.name}:</span>
                      <span className="font-semibold text-stone-900">{entry.value.toFixed(1)}kg</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
