import React, { useState, useEffect } from 'react';
import { Leaf, Flame, Activity, Award, Cpu, Menu, X } from 'lucide-react';
import LogActivity from './components/LogActivity';
import MyCarbon from './components/MyCarbon';
import AIAdvisor from './components/AIAdvisor';

// Helper to generate ISO date strings relative to today
const getRelativeDateStr = (daysAgo) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
};

const INITIAL_DUMMY_LOGS = [
  {
    id: 'dummy-1',
    date: getRelativeDateStr(6),
    category: 'Transport',
    activity: 'drove 15km to office',
    co2: 3.15
  },
  {
    id: 'dummy-2',
    date: getRelativeDateStr(6),
    category: 'Energy',
    activity: 'used AC for 2 hours',
    co2: 2.4
  },
  {
    id: 'dummy-3',
    date: getRelativeDateStr(5),
    category: 'Food',
    activity: 'ate beef burger (0.3kg beef)',
    co2: 8.1
  },
  {
    id: 'dummy-4',
    date: getRelativeDateStr(4),
    category: 'Transport',
    activity: 'drove 6km to grocery store',
    co2: 1.26
  },
  {
    id: 'dummy-5',
    date: getRelativeDateStr(3),
    category: 'Energy',
    activity: 'used AC for 2 hours',
    co2: 2.4
  },
  {
    id: 'dummy-6',
    date: getRelativeDateStr(2),
    category: 'Transport',
    activity: 'drove 10km to market',
    co2: 2.1
  },
  {
    id: 'dummy-7',
    date: getRelativeDateStr(1),
    category: 'Energy',
    activity: 'used AC for 1 hour',
    co2: 1.2
  },
  {
    id: 'dummy-8',
    date: getRelativeDateStr(1),
    category: 'Transport',
    activity: 'drove 4km',
    co2: 0.84
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState('log-activity');
  const [logs, setLogs] = useState(() => {
    const saved = localStorage.getItem('ecotrace_logs');
    return saved ? JSON.parse(saved) : INITIAL_DUMMY_LOGS;
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sync logs to localStorage
  useEffect(() => {
    localStorage.setItem('ecotrace_logs', JSON.stringify(logs));
  }, [logs]);

  // Handle adding log
  const handleAddLog = (newLog) => {
    setLogs(prev => [newLog, ...prev]);
  };

  // Handle deleting log
  const handleDeleteLog = (id) => {
    setLogs(prev => prev.filter(log => log.id !== id));
  };

  // Dynamic Streak Calculation (Consecutive Days under 3.5kg CO2)
  const calculateStreak = () => {
    // 1. Group logs by date
    const dailyTotals = {};
    logs.forEach(log => {
      dailyTotals[log.date] = (dailyTotals[log.date] || 0) + log.co2;
    });

    const todayStr = getRelativeDateStr(0);
    const yesterdayStr = getRelativeDateStr(1);

    // Determine where to start checking
    let dateToCheck = todayStr;
    if (dailyTotals[todayStr] === undefined && dailyTotals[yesterdayStr] !== undefined) {
      // If nothing logged today but logged yesterday, start from yesterday
      dateToCheck = yesterdayStr;
    } else if (dailyTotals[todayStr] === undefined && dailyTotals[yesterdayStr] === undefined) {
      // No logs today or yesterday means streak is broken (0)
      return 0;
    }

    let currentCheck = new Date(dateToCheck);
    let streakCount = 0;

    while (true) {
      const dateStr = currentCheck.toISOString().split('T')[0];
      const dayTotal = dailyTotals[dateStr];

      // A streak continues if there is a log on that day and total emissions are < 3.5kg
      if (dayTotal !== undefined && dayTotal < 3.5) {
        streakCount++;
        // Decrement by 1 day
        currentCheck.setDate(currentCheck.getDate() - 1);
      } else {
        break;
      }
    }

    return streakCount;
  };

  const streak = calculateStreak();

  // Dynamic Badges Calculation
  const calculateBadges = () => {
    const earned = [];

    // 1. First Log
    if (logs.length > 0) {
      earned.push('First Log');
    }

    // 2. 3-Day Streak
    if (streak >= 3) {
      earned.push('3-Day Streak');
    }

    // 3. Low Emission Day (< 2.0kg CO2 logged on a day, and day had entries)
    const dailyTotals = {};
    logs.forEach(log => {
      dailyTotals[log.date] = (dailyTotals[log.date] || 0) + log.co2;
    });
    
    const hasLowEmissionDay = Object.values(dailyTotals).some(total => total > 0 && total < 2.0);
    if (hasLowEmissionDay) {
      earned.push('Low Emission Day');
    }

    return earned;
  };

  const badges = calculateBadges();

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-emerald-950">
      {/* Navigation Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200/60 shadow-sm transition-all duration-300">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-emerald-900 text-white rounded-xl shadow-sm">
              <Leaf className="w-5 h-5 fill-current" />
            </div>
            <span className="text-xl font-bold tracking-tight text-emerald-950">EcoTrace</span>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex space-x-1.5 bg-stone-100 p-1.5 rounded-xl border border-stone-200/50">
            <button
              onClick={() => setActiveTab('log-activity')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
                activeTab === 'log-activity'
                  ? 'bg-white text-emerald-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
              }`}
            >
              <Activity className="w-4 h-4" />
              <span>Log Activity</span>
            </button>
            <button
              onClick={() => setActiveTab('my-carbon')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
                activeTab === 'my-carbon'
                  ? 'bg-white text-emerald-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>My Carbon</span>
            </button>
            <button
              onClick={() => setActiveTab('ai-advisor')}
              className={`px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
                activeTab === 'ai-advisor'
                  ? 'bg-white text-emerald-900 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
              }`}
            >
              <Cpu className="w-4 h-4" />
              <span>AI Advisor</span>
            </button>
          </nav>

          {/* Header Right Streak Badge & Mobile Toggle */}
          <div className="flex items-center space-x-3">
            {streak > 0 && (
              <div className="inline-flex items-center px-3 py-1.5 bg-orange-50 border border-orange-200 text-orange-700 rounded-full text-xs font-bold shadow-sm animate-pulse-subtle">
                <Flame className="w-3.5 h-3.5 mr-1 fill-current" />
                <span>{streak} Day Streak</span>
              </div>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 md:hidden text-stone-600 hover:text-emerald-950 hover:bg-stone-50 rounded-lg transition"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-t border-stone-200 px-4 py-3 space-y-1 shadow-inner">
            <button
              onClick={() => {
                setActiveTab('log-activity');
                setMobileMenuOpen(false);
              }}
              className={`w-full px-4 py-3 rounded-xl text-left text-sm font-bold flex items-center space-x-2.5 transition ${
                activeTab === 'log-activity' ? 'bg-emerald-50 text-emerald-900 border-l-4 border-emerald-900' : 'text-stone-600 hover:bg-stone-50'
              }`}
            >
              <Activity className="w-4.5 h-4.5 text-emerald-800" />
              <span>Log Activity</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('my-carbon');
                setMobileMenuOpen(false);
              }}
              className={`w-full px-4 py-3 rounded-xl text-left text-sm font-bold flex items-center space-x-2.5 transition ${
                activeTab === 'my-carbon' ? 'bg-emerald-50 text-emerald-900 border-l-4 border-emerald-900' : 'text-stone-600 hover:bg-stone-50'
              }`}
            >
              <Award className="w-4.5 h-4.5 text-emerald-800" />
              <span>My Carbon</span>
            </button>
            <button
              onClick={() => {
                setActiveTab('ai-advisor');
                setMobileMenuOpen(false);
              }}
              className={`w-full px-4 py-3 rounded-xl text-left text-sm font-bold flex items-center space-x-2.5 transition ${
                activeTab === 'ai-advisor' ? 'bg-emerald-50 text-emerald-900 border-l-4 border-emerald-900' : 'text-stone-600 hover:bg-stone-50'
              }`}
            >
              <Cpu className="w-4.5 h-4.5 text-emerald-800" />
              <span>AI Advisor</span>
            </button>
          </div>
        )}
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 md:px-6 py-8">
        {activeTab === 'log-activity' && (
          <LogActivity 
            logs={logs} 
            onAddLog={handleAddLog} 
            onDeleteLog={handleDeleteLog} 
          />
        )}
        {activeTab === 'my-carbon' && (
          <MyCarbon 
            logs={logs} 
            streak={streak} 
            badges={badges} 
          />
        )}
        {activeTab === 'ai-advisor' && (
          <AIAdvisor 
            logs={logs} 
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-stone-200/60 bg-white py-6">
        <div className="max-w-6xl mx-auto px-4 text-center text-xs font-semibold text-stone-400">
          <p>© {new Date().getFullYear()} EcoTrace. Supporting India's sustainability goals.</p>
        </div>
      </footer>
    </div>
  );
}
