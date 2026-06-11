import React, { useState, useEffect, useRef } from 'react';
import { Calendar, Tag, Activity, FileText, Trash2, CheckCircle, Lightbulb } from 'lucide-react';

const SUGGESTIONS = [
  { text: 'drove 10km', category: 'Transport' },
  { text: 'drove 25km to work', category: 'Transport' },
  { text: 'flew 1200km', category: 'Transport' },
  { text: 'ate beef burger (0.2kg)', category: 'Food' },
  { text: 'ate 0.5kg beef', category: 'Food' },
  { text: 'used AC for 4 hours', category: 'Energy' },
  { text: 'used AC for 8 hours', category: 'Energy' },
  { text: 'bought 2 shirts', category: 'Shopping' },
  { text: 'ordered online delivery', category: 'Shopping' }
];

export default function LogActivity({ logs, onAddLog, onDeleteLog }) {
  const [category, setCategory] = useState('Transport');
  const [activityText, setActivityText] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  
  // Autocomplete state
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [filteredSuggestions, setFilteredSuggestions] = useState([]);
  const autocompleteRef = useRef(null);

  // Parsing Preview state
  const [parsedCO2, setParsedCO2] = useState(0);
  const [isParsed, setIsParsed] = useState(false);

  // Custom alert state
  const [successMsg, setSuccessMsg] = useState('');

  // Close autocomplete on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (autocompleteRef.current && !autocompleteRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Natural Language Regex Parsing
  useEffect(() => {
    if (!activityText.trim()) {
      setParsedCO2(0);
      setIsParsed(false);
      return;
    }

    const text = activityText.toLowerCase();
    let estimatedCO2 = 0;
    let detectedCategory = null;
    let foundMatch = false;

    // 1. Transport parsing (Flight vs Car/Other)
    // Examples: "drove 15km", "flew 500km", "flight of 2000km"
    const kmMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:km|kms|kilometers|kilometer)/);
    const milesMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:mi|miles|mile)/);
    let distance = 0;
    
    if (kmMatch) {
      distance = parseFloat(kmMatch[1]);
    } else if (milesMatch) {
      distance = parseFloat(milesMatch[1]) * 1.60934; // convert miles to km
    }

    if (distance > 0) {
      detectedCategory = 'Transport';
      // Flight factor = 0.255 kg/km, Car factor = 0.21 kg/km
      if (text.includes('flight') || text.includes('fly') || text.includes('flew') || text.includes('plane') || text.includes('flight')) {
        estimatedCO2 = distance * 0.255;
      } else {
        estimatedCO2 = distance * 0.21;
      }
      foundMatch = true;
    }

    // 2. Food parsing (Beef vs general food)
    // Examples: "ate beef", "0.2kg beef", "beef burger", "steak"
    if (!foundMatch && (text.includes('beef') || text.includes('steak') || text.includes('cow'))) {
      detectedCategory = 'Food';
      // Check for weight in kg or grams
      const kgMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:kg|kgs|kilograms|kilogram)/);
      const gMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:g|gm|gms|grams|gram)/);
      let beefWeight = 0.15; // default to 150g for a standard portion/burger

      if (kgMatch) {
        beefWeight = parseFloat(kgMatch[1]);
      } else if (gMatch) {
        beefWeight = parseFloat(gMatch[1]) / 1000; // convert grams to kg
      }
      
      estimatedCO2 = beefWeight * 27;
      foundMatch = true;
    }

    // 3. Energy parsing (AC vs electricity)
    // Examples: "used AC for 4 hours", "ac 2 hrs"
    if (!foundMatch && (text.includes('ac') || text.includes('air con') || text.includes('air conditioning') || text.includes('air conditioner') || text.includes('cooling'))) {
      detectedCategory = 'Energy';
      const hoursMatch = text.match(/(\d+(?:\.\d+)?)\s*(?:hour|hours|hr|hrs)/);
      let hours = 2; // default to 2 hours if not specified

      if (hoursMatch) {
        hours = parseFloat(hoursMatch[1]);
      }
      
      estimatedCO2 = hours * 1.2;
      foundMatch = true;
    }

    // 4. Shopping parsing
    // Examples: "bought a shirt", "shopped 2 clothes"
    if (!foundMatch && (text.includes('buy') || text.includes('bought') || text.includes('shop') || text.includes('shopped') || text.includes('clothes') || text.includes('shoes') || text.includes('shirt') || text.includes('jacket'))) {
      detectedCategory = 'Shopping';
      // Simple parse for quantity
      const qtyMatch = text.match(/(\d+)\s*(?:shirt|shirts|shoe|shoes|clothes|item|items|jacket|jackets)/);
      let qty = 1;
      if (qtyMatch) {
        qty = parseInt(qtyMatch[1], 10);
      }
      estimatedCO2 = qty * 4.5; // assumption: 4.5kg per clothing item (typical textile average)
      foundMatch = true;
    }

    // Fallbacks if keywords match but no quantity
    if (!foundMatch) {
      if (text.includes('car') || text.includes('drive') || text.includes('taxi') || text.includes('uber')) {
        detectedCategory = 'Transport';
        estimatedCO2 = 2.1; // fallback to 10km drive = 2.1kg
        foundMatch = true;
      } else if (text.includes('food') || text.includes('eat') || text.includes('ate') || text.includes('burger') || text.includes('meat')) {
        detectedCategory = 'Food';
        estimatedCO2 = 1.8; // default food fallback
        foundMatch = true;
      } else if (text.includes('electricity') || text.includes('power') || text.includes('heater') || text.includes('charge')) {
        detectedCategory = 'Energy';
        estimatedCO2 = 0.8; // default energy fallback
        foundMatch = true;
      }
    }

    if (foundMatch) {
      setParsedCO2(parseFloat(estimatedCO2.toFixed(2)));
      setIsParsed(true);
      if (detectedCategory) {
        setCategory(detectedCategory);
      }
    } else {
      // Custom fallback based on current selected category if they just typed text
      setIsParsed(false);
      // We don't auto-reset category here to allow manual override
    }
  }, [activityText]);

  // Handle autocomplete input change
  const handleActivityChange = (e) => {
    const val = e.target.value;
    setActivityText(val);
    if (val.trim()) {
      const filtered = SUGGESTIONS.filter(item => 
        item.text.toLowerCase().includes(val.toLowerCase())
      );
      setFilteredSuggestions(filtered);
      setShowSuggestions(filtered.length > 0);
    } else {
      setShowSuggestions(false);
    }
  };

  const selectSuggestion = (suggestion) => {
    setActivityText(suggestion.text);
    setCategory(suggestion.category);
    setShowSuggestions(false);
  };

  // Submit Logger Form
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!activityText.trim()) return;

    let finalCO2 = parsedCO2;

    // If NLP didn't parse a value, use a reasonable fallback based on the category
    if (!isParsed || finalCO2 === 0) {
      if (category === 'Transport') finalCO2 = 2.1; // standard car commute
      else if (category === 'Food') finalCO2 = 1.5; // standard meal
      else if (category === 'Energy') finalCO2 = 2.4; // 2 hours AC
      else if (category === 'Shopping') finalCO2 = 4.5; // average item
    }

    const newLog = {
      id: Date.now().toString(),
      date,
      category,
      activity: activityText,
      co2: finalCO2
    };

    onAddLog(newLog);

    // Reset Form
    setActivityText('');
    setParsedCO2(0);
    setIsParsed(false);

    // Show Success Feedback
    setSuccessMsg(`Logged: "${activityText}" (~${finalCO2.toFixed(2)} kg CO₂)`);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  // Helper for Category Colors
  const getCategoryStyles = (cat) => {
    switch(cat) {
      case 'Transport': return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'Food': return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'Energy': return 'bg-purple-50 text-purple-800 border-purple-200';
      case 'Shopping': return 'bg-pink-50 text-pink-800 border-pink-200';
      default: return 'bg-stone-50 text-stone-800 border-stone-200';
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Input Form Column */}
        <div className="lg:col-span-1 bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center space-x-2 mb-6">
            <div className="p-2 bg-emerald-50 text-emerald-800 rounded-lg">
              <Activity className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-semibold tracking-tight text-emerald-950">Log New Activity</h2>
          </div>

          {successMsg && (
            <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-sm flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Category Dropdown */}
            <div>
              <label htmlFor="category-select" className="block text-xs font-semibold text-stone-500 uppercase tracking-wider mb-2">Category</label>
              <div className="relative">
                <select
                  id="category-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-transparent transition appearance-none font-medium"
                >
                  <option value="Transport">🚗 Transport</option>
                  <option value="Food">🍔 Food</option>
                  <option value="Energy">⚡ Energy</option>
                  <option value="Shopping">🛍️ Shopping</option>
                </select>
                <Tag className="absolute left-3.5 top-3.5 w-4 h-4 text-stone-400 pointer-events-none" />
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
                  onFocus={() => {
                    const filtered = SUGGESTIONS.filter(item => 
                      item.text.toLowerCase().includes(activityText.toLowerCase())
                    );
                    setFilteredSuggestions(filtered);
                    setShowSuggestions(true);
                  }}
                  className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 placeholder-stone-400 focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-transparent transition font-medium"
                  autoComplete="off"
                />
                <FileText className="absolute left-3.5 top-3.5 w-4 h-4 text-stone-400 pointer-events-none" />
              </div>

              {/* Suggestions Dropdown */}
              {showSuggestions && filteredSuggestions.length > 0 && (
                <div className="absolute z-10 w-full mt-1.5 bg-white border border-stone-200 rounded-xl shadow-lg max-h-60 overflow-y-auto overflow-hidden divide-y divide-stone-100">
                  {filteredSuggestions.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => selectSuggestion(item)}
                      className="w-full px-4 py-2.5 text-left text-sm hover:bg-stone-50 text-stone-700 transition flex items-center justify-between"
                    >
                      <span>{item.text}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full border bg-stone-100 text-stone-500 font-semibold">{item.category}</span>
                    </button>
                  ))}
                </div>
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
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-stone-50 border border-stone-200 rounded-xl text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-transparent transition font-medium"
                />
                <Calendar className="absolute left-3.5 top-3.5 w-4 h-4 text-stone-400 pointer-events-none" />
              </div>
            </div>

            {/* Real-time Parser Preview */}
            <div className="bg-stone-50 rounded-xl p-4 border border-stone-100 flex items-start space-x-3">
              <Lightbulb className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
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
            <span className="text-xs px-3 py-1 bg-stone-100 border border-stone-200 text-stone-600 rounded-full font-semibold">
              {logs.length} entries total
            </span>
          </div>

          {logs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 bg-stone-50 border border-dashed border-stone-200 rounded-xl">
              <Activity className="w-12 h-12 text-stone-300 mb-3" />
              <h3 className="text-sm font-semibold text-stone-700">No activities logged yet</h3>
              <p className="text-xs text-stone-500 mt-1 max-w-xs">
                Use the logger form on the left to start recording your daily carbon footprint.
              </p>
            </div>
          ) : (
            <div className="flex-1 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-100 text-xs font-semibold text-stone-500 uppercase tracking-wider">
                    <th className="pb-3 pl-2">Date</th>
                    <th className="pb-3">Category</th>
                    <th className="pb-3">Activity</th>
                    <th className="pb-3 text-right">CO₂ (kg)</th>
                    <th className="pb-3 text-center w-12">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-50 text-sm">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-stone-50/50 transition">
                      <td className="py-3.5 pl-2 font-medium text-stone-600 whitespace-nowrap">
                        {new Date(log.date).toLocaleDateString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </td>
                      <td className="py-3.5">
                        <span className={`inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-full border ${getCategoryStyles(log.category)}`}>
                          {log.category === 'Transport' && '🚗'}
                          {log.category === 'Food' && '🍔'}
                          {log.category === 'Energy' && '⚡'}
                          {log.category === 'Shopping' && '🛍️'}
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
                          className="p-1.5 text-stone-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition"
                          title="Delete entry"
                        >
                          <Trash2 className="w-4 h-4" />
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
