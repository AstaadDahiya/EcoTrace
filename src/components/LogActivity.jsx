import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Calendar, Tag, Activity, FileText, Trash2, CheckCircle, Lightbulb } from 'lucide-react';
import { analyzeActivity } from '../utils/carbonCalculator';
import { sanitizeActivityInput } from '../utils/inputSanitizer';
import { FALLBACK_CO2, CATEGORIES } from '../utils/constants';

/**
 * @typedef {Object} LogEntry
 * @property {string} id - Unique log identifier.
 * @property {string} date - ISO date string (YYYY-MM-DD).
 * @property {string} category - Activity category.
 * @property {string} activity - Activity description.
 * @property {number} co2 - Estimated CO₂ in kg.
 */

/**
 * @typedef {Object} Suggestion
 * @property {string} text - The suggested activity text.
 * @property {string} category - The category for this suggestion.
 */

/** Predefined activity suggestions for autocomplete */
const SUGGESTIONS = Object.freeze([
  { text: 'drove 10km', category: 'Transport' },
  { text: 'drove 25km to work', category: 'Transport' },
  { text: 'flew 1200km', category: 'Transport' },
  { text: 'took bus 15km', category: 'Transport' },
  { text: 'metro 8km to office', category: 'Transport' },
  { text: 'ate beef burger (0.2kg)', category: 'Food' },
  { text: 'ate 0.5kg beef', category: 'Food' },
  { text: 'used AC for 4 hours', category: 'Energy' },
  { text: 'used AC for 8 hours', category: 'Energy' },
  { text: 'bought 2 shirts', category: 'Shopping' },
  { text: 'ordered online delivery', category: 'Shopping' },
]);

/** Duration (ms) to show the success feedback message. */
const SUCCESS_FEEDBACK_DURATION_MS = 4000;

/**
 * Get Tailwind CSS classes for a category badge.
 * @param {string} cat - The category name.
 * @returns {string} Tailwind CSS class string.
 */
function getCategoryStyles(cat) {
  switch (cat) {
    case 'Transport': return 'bg-blue-50 text-blue-800 border-blue-200';
    case 'Food': return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Energy': return 'bg-purple-50 text-purple-800 border-purple-200';
    case 'Shopping': return 'bg-pink-50 text-pink-800 border-pink-200';
    default: return 'bg-stone-50 text-stone-800 border-stone-200';
  }
}

/**
 * Get emoji icon for a category.
 * @param {string} cat - The category name.
 * @returns {string} Emoji character.
 */
function getCategoryEmoji(cat) {
  const emojiMap = { Transport: '🚗', Food: '🍔', Energy: '⚡', Shopping: '🛍️' };
  return emojiMap[cat] || '📦';
}

/**
 * Format a date string for display using Indian locale.
 * @param {string} dateStr - ISO date string.
 * @returns {string} Formatted date string.
 */
function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * LogActivity component — handles activity logging with NLP parsing,
 * autocomplete suggestions, and a scrollable activity log table.
 *
 * Features:
 * - Natural Language Processing for auto-detecting category and CO₂ estimate
 * - Autocomplete dropdown with keyboard navigation (ArrowUp/Down/Enter/Escape)
 * - Real-time parsing preview showing detected category and estimated impact
 * - Accessible form with combobox pattern (ARIA 1.1 compliant)
 *
 * @param {Object} props
 * @param {LogEntry[]} props.logs - Array of activity log objects.
 * @param {Function} props.onAddLog - Callback to add a new log entry.
 * @param {Function} props.onDeleteLog - Callback to delete a log entry by ID.
 * @returns {React.JSX.Element} Rendered LogActivity component.
 */
export default function LogActivity({ logs, onAddLog, onDeleteLog }) {
  const [category, setCategory] = useState('Transport');
  const [activityText, setActivityText] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  
  // Autocomplete state
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredSuggestions, setFilteredSuggestions] = useState([]);
  const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(-1);
  const autocompleteRef = useRef(null);

  // Parsing Preview state
  const [parsedCO2, setParsedCO2] = useState(0);
  const [isParsed, setIsParsed] = useState(false);

  // Custom alert state
  const [successMsg, setSuccessMsg] = useState('');

  /** ID for the suggestions listbox element (ARIA linkage). */
  const suggestionsListId = 'activity-suggestions-list';

  // Close autocomplete on click outside
  useEffect(() => {
    /** @param {MouseEvent} event */
    function handleClickOutside(event) {
      if (autocompleteRef.current && !autocompleteRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  /**
   * Run NLP analysis on activity text and update parsed state.
   * Called synchronously during input change — not in a useEffect.
   * @param {string} text - The activity text to analyze.
   */
  const runNLPAnalysis = useCallback((text) => {
    if (!text.trim()) {
      setParsedCO2(0);
      setIsParsed(false);
      return;
    }

    const result = analyzeActivity(text);

    if (result.parsed) {
      setParsedCO2(result.co2);
      setIsParsed(true);
      if (result.category) {
        setCategory(result.category);
      }
    } else {
      setIsParsed(false);
    }
  }, []);

  /**
   * Filter suggestions based on input text.
   * @param {string} inputValue - Current input text.
   * @returns {Suggestion[]} Matching suggestions.
   */
  const filterSuggestions = useCallback((inputValue) => {
    if (!inputValue.trim()) return [];
    const lowerVal = inputValue.toLowerCase();
    return SUGGESTIONS.filter(item =>
      item.text.toLowerCase().includes(lowerVal)
    );
  }, []);

  /** Handle autocomplete input change — also triggers NLP parsing. */
  const handleActivityChange = useCallback((e) => {
    const val = e.target.value;
    setActivityText(val);
    setActiveSuggestionIndex(-1);

    // Run NLP analysis inline (not in useEffect to avoid cascading renders)
    runNLPAnalysis(val);

    const filtered = filterSuggestions(val);
    setFilteredSuggestions(filtered);
    setShowSuggestions(filtered.length > 0);
  }, [filterSuggestions, runNLPAnalysis]);

  /**
   * Select an autocomplete suggestion.
   * @param {Suggestion} suggestion - The selected suggestion.
   */
  const selectSuggestion = useCallback((suggestion) => {
    setActivityText(suggestion.text);
    setCategory(suggestion.category);
    setShowSuggestions(false);
    setActiveSuggestionIndex(-1);
    // Run NLP analysis on the selected suggestion text
    runNLPAnalysis(suggestion.text);
  }, [runNLPAnalysis]);

  /** Handle keyboard navigation in autocomplete dropdown. */
  const handleInputKeyDown = useCallback((e) => {
    if (!showSuggestions || filteredSuggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveSuggestionIndex(prev =>
        prev < filteredSuggestions.length - 1 ? prev + 1 : 0
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveSuggestionIndex(prev =>
        prev > 0 ? prev - 1 : filteredSuggestions.length - 1
      );
    } else if (e.key === 'Enter' && activeSuggestionIndex >= 0) {
      e.preventDefault();
      selectSuggestion(filteredSuggestions[activeSuggestionIndex]);
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  }, [showSuggestions, filteredSuggestions, activeSuggestionIndex, selectSuggestion]);

  /** Handle focus on the activity input field. */
  const handleInputFocus = useCallback(() => {
    if (activityText.trim()) {
      const filtered = filterSuggestions(activityText);
      setFilteredSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
    }
  }, [activityText, filterSuggestions]);

  /** Submit the activity log form. */
  const handleSubmit = useCallback((e) => {
    e.preventDefault();
    const sanitized = sanitizeActivityInput(activityText);
    if (!sanitized) return;

    let finalCO2 = parsedCO2;

    // Use category-based fallback if NLP didn't parse a value
    if (!isParsed || finalCO2 === 0) {
      finalCO2 = FALLBACK_CO2[category] || 2.0;
    }

    /** @type {LogEntry} */
    const newLog = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
      date,
      category,
      activity: sanitized,
      co2: finalCO2,
    };

    onAddLog(newLog);

    // Reset Form
    setActivityText('');
    setParsedCO2(0);
    setIsParsed(false);

    // Show Success Feedback
    setSuccessMsg(`Logged: "${sanitized}" (~${finalCO2.toFixed(2)} kg CO₂)`);
    setTimeout(() => setSuccessMsg(''), SUCCESS_FEEDBACK_DURATION_MS);
  }, [activityText, parsedCO2, isParsed, category, date, onAddLog]);

  /** Memoized max date for the date input (today). */
  const maxDate = useMemo(() => new Date().toISOString().split('T')[0], []);

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Input Form Column */}
        <div className="lg:col-span-1 bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center space-x-2 mb-6">
            <div className="p-2 bg-emerald-50 text-emerald-800 rounded-lg">
              <Activity className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-emerald-950">Log New Activity</h2>
          </div>

          {/* Success Feedback */}
          {successMsg && (
            <div
              role="status"
              aria-live="polite"
              className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm flex items-center space-x-2"
            >
              <CheckCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" aria-label="Log a carbon activity">
            {/* Category Dropdown */}
            <div>
              <label htmlFor="category-select" className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2">Category</label>
              <div className="relative">
                <select
                  id="category-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  aria-label="Select activity category"
                  className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-transparent transition appearance-none font-medium"
                >
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{getCategoryEmoji(cat)} {cat}</option>
                  ))}
                </select>
                <Tag className="absolute left-3.5 top-3.5 w-4 h-4 text-stone-400 pointer-events-none" aria-hidden="true" />
              </div>
            </div>

            {/* Activity Input with Autocomplete */}
            <div className="relative" ref={autocompleteRef}>
              <label htmlFor="activity-input" className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2">Activity Description</label>
              <div className="relative">
                <input
                  id="activity-input"
                  type="text"
                  placeholder="e.g. drove 15km to work"
                  value={activityText}
                  onChange={handleActivityChange}
                  onKeyDown={handleInputKeyDown}
                  onFocus={handleInputFocus}
                  maxLength={500}
                  role="combobox"
                  aria-expanded={showSuggestions}
                  aria-controls={suggestionsListId}
                  aria-activedescendant={activeSuggestionIndex >= 0 ? `suggestion-${activeSuggestionIndex}` : undefined}
                  aria-autocomplete="list"
                  aria-describedby="nlp-preview"
                  className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-transparent transition font-medium"
                  autoComplete="off"
                />
                <FileText className="absolute left-3.5 top-3.5 w-4 h-4 text-stone-400 pointer-events-none" aria-hidden="true" />
              </div>

              {/* Suggestions Dropdown */}
              {showSuggestions && filteredSuggestions.length > 0 && (
                <ul
                  id={suggestionsListId}
                  role="listbox"
                  aria-label="Activity suggestions"
                  className="absolute z-10 w-full mt-1.5 bg-white border border-stone-200 rounded-xl shadow-lg max-h-60 overflow-y-auto overflow-hidden divide-y divide-stone-100"
                >
                  {filteredSuggestions.map((item, idx) => (
                    <li
                      key={idx}
                      id={`suggestion-${idx}`}
                      role="option"
                      aria-selected={idx === activeSuggestionIndex}
                      onClick={() => selectSuggestion(item)}
                      className={`w-full px-4 py-2.5 text-left text-sm hover:bg-stone-50 text-stone-700 transition flex items-center justify-between cursor-pointer ${
                        idx === activeSuggestionIndex ? 'bg-stone-100' : ''
                      }`}
                    >
                      <span>{item.text}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full border bg-stone-100 text-stone-500 font-semibold">{item.category}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Date Input */}
            <div>
              <label htmlFor="date-input" className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2">Date</label>
              <div className="relative">
                <input
                  id="date-input"
                  type="date"
                  value={date}
                  max={maxDate}
                  onChange={(e) => setDate(e.target.value)}
                  aria-label="Select activity date"
                  className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-transparent transition font-medium"
                />
                <Calendar className="absolute left-3.5 top-3.5 w-4 h-4 text-stone-400 pointer-events-none" aria-hidden="true" />
              </div>
            </div>

            {/* Real-time Parser Preview */}
            <div
              id="nlp-preview"
              aria-live="polite"
              className="bg-stone-50 rounded-xl p-4 border border-stone-100 flex items-start space-x-3"
            >
              <Lightbulb className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs">
                <div className="font-semibold text-stone-800 mb-1">
                  {isParsed ? '✨ Natural Language Parsed!' : '💡 Smart NLP Engine'}
                </div>
                <div className="text-stone-500 leading-relaxed">
                  {isParsed ? (
                    <span>
                      Detected <strong className="text-emerald-950">{category}</strong> category. Estimated impact is <strong className="text-emerald-950 text-sm">{parsedCO2} kg CO₂</strong>.
                    </span>
                  ) : (
                    'Type descriptions like "drove 15km", "ate 200g beef", or "AC for 4 hours" to auto-fill details!'
                  )}
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={!activityText.trim()}
              aria-label={isParsed ? `Log activity with estimated ${parsedCO2} kg CO2` : 'Log activity entry'}
              className="w-full py-3.5 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl font-semibold text-sm transition shadow-sm hover:shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              <span>Log Entry</span>
              {isParsed && <span>(~{parsedCO2} kg)</span>}
            </button>
          </form>
        </div>

        {/* Log Table Column */}
        <div className="lg:col-span-2 bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm flex flex-col h-full min-h-[450px]">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold tracking-tight text-emerald-950">Activity Logs</h2>
            <span className="text-xs px-3 py-1 bg-stone-100 border border-stone-200 text-stone-600 rounded-full font-semibold" aria-label={`${logs.length} total entries`}>
              {logs.length} entries total
            </span>
          </div>

          {logs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-stone-50 border border-dashed border-stone-200 rounded-xl">
              <Activity className="w-12 h-12 text-stone-300 mb-3" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-stone-700">No activities logged yet</h3>
              <p className="text-xs text-stone-500 mt-1 max-w-xs">
                Use the logger form on the left to start recording your daily carbon footprint.
              </p>
            </div>
          ) : (
            <div className="flex-1 overflow-x-auto" role="region" aria-label="Activity log entries">
              <table className="w-full text-left border-collapse" aria-label="Carbon activity log">
                <caption className="sr-only">Your logged carbon activities sorted by most recent</caption>
                <thead>
                  <tr className="border-b border-stone-100 text-xs font-semibold text-stone-500 uppercase tracking-wider">
                    <th scope="col" className="pb-3 pl-2">Date</th>
                    <th scope="col" className="pb-3">Category</th>
                    <th scope="col" className="pb-3">Activity</th>
                    <th scope="col" className="pb-3 text-right">CO₂ (kg)</th>
                    <th scope="col" className="pb-3 text-center w-12"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-50 text-sm">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-stone-50/50 transition">
                      <td className="py-3.5 pl-2 font-medium text-stone-600 whitespace-nowrap">
                        {formatDate(log.date)}
                      </td>
                      <td className="py-3.5">
                        <span className={`inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-full border ${getCategoryStyles(log.category)}`}>
                          {getCategoryEmoji(log.category)}
                          <span className="ml-1">{log.category}</span>
                        </span>
                      </td>
                      <td className="py-3.5 text-stone-800 font-medium max-w-[200px] truncate" title={log.activity}>
                        {log.activity}
                      </td>
                      <td className="py-3.5 text-right font-semibold text-stone-900">
                        {log.co2.toFixed(2)}
                      </td>
                      <td className="py-3.5 text-center">
                        <button
                          onClick={() => onDeleteLog(log.id)}
                          className="p-1.5 text-stone-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition cursor-pointer"
                          aria-label={`Delete activity: ${log.activity}`}
                          title={`Delete: ${log.activity}`}
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
