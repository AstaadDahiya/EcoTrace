import { useState, useEffect, useCallback } from 'react';
import { Leaf, Flame, Activity, Award, Cpu, Menu, X } from 'lucide-react';
import LogActivity from './components/LogActivity';
import MyCarbon from './components/MyCarbon';
import AIAdvisor from './components/AIAdvisor';
import { calculateStreak, calculateBadges, getRelativeDateStr } from './utils/streakCalculator';
import { safeLocalStorageParse, validateLogs } from './utils/inputSanitizer';
import { STORAGE_KEYS } from './utils/constants';

/** Seed data for first-time users to demonstrate app functionality */
const INITIAL_DUMMY_LOGS = [
  { id: 'dummy-1', date: getRelativeDateStr(6), category: 'Transport', activity: 'drove 15km to office', co2: 3.15 },
  { id: 'dummy-2', date: getRelativeDateStr(6), category: 'Energy', activity: 'used AC for 2 hours', co2: 2.4 },
  { id: 'dummy-3', date: getRelativeDateStr(5), category: 'Food', activity: 'ate beef burger (0.3kg beef)', co2: 8.1 },
  { id: 'dummy-4', date: getRelativeDateStr(4), category: 'Transport', activity: 'drove 6km to grocery store', co2: 1.26 },
  { id: 'dummy-5', date: getRelativeDateStr(3), category: 'Energy', activity: 'used AC for 2 hours', co2: 2.4 },
  { id: 'dummy-6', date: getRelativeDateStr(2), category: 'Transport', activity: 'drove 10km to market', co2: 2.1 },
  { id: 'dummy-7', date: getRelativeDateStr(1), category: 'Energy', activity: 'used AC for 1 hour', co2: 1.2 },
  { id: 'dummy-8', date: getRelativeDateStr(1), category: 'Transport', activity: 'drove 4km', co2: 0.84 },
];

/** Tab configuration for navigation */
const TABS = [
  { id: 'log-activity', label: 'Log Activity', icon: Activity },
  { id: 'my-carbon', label: 'My Carbon', icon: Award },
  { id: 'ai-advisor', label: 'AI Advisor', icon: Cpu },
];

export default function App() {
  const [activeTab, setActiveTab] = useState('log-activity');
  const [logs, setLogs] = useState(() => {
    const saved = safeLocalStorageParse(STORAGE_KEYS.LOGS, null);
    if (saved !== null) {
      return validateLogs(saved);
    }
    return INITIAL_DUMMY_LOGS;
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Sync logs to localStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
  }, [logs]);

  /** Add a new activity log entry */
  const handleAddLog = useCallback((newLog) => {
    setLogs(prev => [newLog, ...prev]);
  }, []);

  /** Delete an activity log entry by ID */
  const handleDeleteLog = useCallback((id) => {
    setLogs(prev => prev.filter(log => log.id !== id));
  }, []);

  /** Handle tab switch with keyboard support */
  const handleTabChange = useCallback((tabId) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
  }, []);

  /** Handle keyboard navigation on tabs */
  const handleTabKeyDown = useCallback((e, tabId) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleTabChange(tabId);
    }
  }, [handleTabChange]);

  const streak = calculateStreak(logs);
  const badges = calculateBadges(logs, streak);

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-emerald-950">
      {/* Skip Navigation Link — Accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-emerald-900 focus:text-white focus:rounded-lg focus:text-sm focus:font-semibold"
      >
        Skip to main content
      </a>

      {/* Navigation Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200/60 shadow-sm transition-all duration-300">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-emerald-900 text-white rounded-xl shadow-sm">
              <Leaf className="w-5 h-5 fill-current" aria-hidden="true" />
            </div>
            <span className="text-xl font-bold tracking-tight text-emerald-950">EcoTrace</span>
          </div>

          {/* Desktop Navigation */}
          <nav aria-label="Main navigation" className="hidden md:flex space-x-1.5 bg-stone-100 p-1.5 rounded-xl border border-stone-200/50">
            <div role="tablist" aria-label="Application sections" className="flex space-x-1.5">
              {TABS.map(tab => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={isActive}
                    aria-controls={`tabpanel-${tab.id}`}
                    id={`tab-${tab.id}`}
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => handleTabChange(tab.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, tab.id)}
                    className={`px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer flex items-center space-x-1.5 ${
                      isActive
                        ? 'bg-white text-emerald-900 shadow-sm'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-50'
                    }`}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Header Right Streak Badge & Mobile Toggle */}
          <div className="flex items-center space-x-3">
            {streak > 0 && (
              <div
                className="inline-flex items-center px-3 py-1.5 bg-orange-50 border border-orange-200 text-orange-700 rounded-full text-xs font-bold shadow-sm animate-pulse-subtle"
                role="status"
                aria-label={`${streak} day green streak`}
              >
                <Flame className="w-3.5 h-3.5 mr-1 fill-current" aria-hidden="true" />
                <span>{streak} Day Streak</span>
              </div>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="p-2 md:hidden text-stone-600 hover:text-emerald-950 hover:bg-stone-50 rounded-lg transition"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileMenuOpen && (
          <nav
            id="mobile-navigation"
            aria-label="Mobile navigation"
            className="md:hidden bg-white border-t border-stone-200 px-4 py-3 space-y-1 shadow-inner"
          >
            {TABS.map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  aria-selected={isActive}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleTabChange(tab.id)}
                  className={`w-full px-4 py-3 rounded-xl text-left text-sm font-bold flex items-center space-x-2.5 transition ${
                    isActive ? 'bg-emerald-50 text-emerald-900 border-l-4 border-emerald-900' : 'text-stone-600 hover:bg-stone-50'
                  }`}
                >
                  <Icon className="w-4.5 h-4.5 text-emerald-800" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Content Area */}
      <main id="main-content" className="flex-1 max-w-6xl w-full mx-auto px-4 md:px-6 py-8">
        <div
          role="tabpanel"
          id={`tabpanel-${activeTab}`}
          aria-labelledby={`tab-${activeTab}`}
        >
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
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-stone-200/60 bg-white py-6" role="contentinfo">
        <div className="max-w-6xl mx-auto px-4 text-center text-xs font-semibold text-stone-400">
          <p>© {new Date().getFullYear()} EcoTrace. Supporting India's sustainability goals.</p>
        </div>
      </footer>
    </div>
  );
}
