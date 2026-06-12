import { useState, useEffect, useRef, useCallback } from 'react';
import { Send, Trash2, Cpu, Sparkles, AlertCircle, FileText, CheckCircle, TrendingDown, Calendar, AlertTriangle } from 'lucide-react';
import { sanitizeChatMessage, sanitizeApiResponse, safeLocalStorageParse } from '../utils/inputSanitizer';
import { GEMINI_CONFIG, STORAGE_KEYS, INPUT_LIMITS } from '../utils/constants';

/**
 * @typedef {Object} ChatMessage
 * @property {'user'|'model'} role - The sender role.
 * @property {{ text: string }[]} parts - Message content parts.
 */

/**
 * @typedef {Object} WeeklyReport
 * @property {string} summary - One-sentence summary.
 * @property {string} top_emitter - Highest-emission category.
 * @property {string} best_day - Date with lowest emissions.
 * @property {string[]} three_actions - Recommended actions.
 * @property {number} weekly_total_kg - Total weekly CO₂ in kg.
 * @property {string} vs_average - Comparison to global average.
 */

/**
 * Simple rate limiter to prevent API abuse.
 * Tracks request timestamps and enforces a max per time window.
 * Uses a sliding window algorithm for smooth rate limiting.
 */
const rateLimiter = {
  /** @type {number[]} Array of request timestamps */
  timestamps: [],

  /**
   * Check if a new request is allowed under the rate limit.
   * @returns {boolean} True if the request is within limits.
   */
  canMakeRequest() {
    const now = Date.now();
    // Remove timestamps outside the current window
    this.timestamps = this.timestamps.filter(
      ts => now - ts < GEMINI_CONFIG.RATE_LIMIT_WINDOW_MS
    );
    return this.timestamps.length < GEMINI_CONFIG.RATE_LIMIT_MAX_REQUESTS;
  },

  /** Record a new request timestamp. */
  recordRequest() {
    this.timestamps.push(Date.now());
  },
};

/**
 * Extract text from a Gemini API response with defensive validation.
 * @param {Object} data - Raw API response JSON.
 * @returns {string|null} Extracted text or null if response is invalid.
 */
function extractResponseText(data) {
  if (
    data &&
    data.candidates &&
    Array.isArray(data.candidates) &&
    data.candidates.length > 0 &&
    data.candidates[0]?.content?.parts &&
    Array.isArray(data.candidates[0].content.parts) &&
    data.candidates[0].content.parts.length > 0 &&
    typeof data.candidates[0].content.parts[0].text === 'string'
  ) {
    return data.candidates[0].content.parts[0].text;
  }
  return null;
}

/**
 * Build the system instruction prompt with user's activity data.
 * @param {Array} logs - User's activity logs.
 * @returns {string} System instruction prompt.
 */
function buildSystemPrompt(logs) {
  const logsJsonStr = JSON.stringify(logs);
  return `You are EcoTrace AI Advisor, an expert environmental consultant specializing in personal carbon footprint reduction. The user's complete carbon activity log is: ${logsJsonStr}. 

Your guidelines:
- Provide short, personalized, actionable advice based on their actual logged data.
- Be encouraging and supportive — celebrate low-emission days.
- Give practical tips specifically for someone living in India (e.g., Indian Railways, metro systems, local alternatives).
- Reference specific activities from their logs when making suggestions.
- Use bullet points for clarity.
- Keep responses concise (under 200 words unless detailed analysis is requested).`;
}

/**
 * Build the weekly report prompt with filtered log data.
 * @param {string} logsJsonStr - JSON string of filtered weekly logs.
 * @returns {string} Report generation prompt.
 */
function buildReportPrompt(logsJsonStr) {
  return `Analyze this carbon footprint data for the past 7 days: ${logsJsonStr}. Return ONLY a valid JSON object with no markdown, no backticks, no explanation. Use this exact format:
{
  "summary": "one sentence summarizing the week's carbon performance",
  "top_emitter": "category name with highest total emissions",
  "best_day": "date string of lowest emission day (YYYY-MM-DD)",
  "three_actions": ["specific actionable tip 1 for India context", "specific actionable tip 2", "specific actionable tip 3"],
  "weekly_total_kg": number,
  "vs_average": "above/below/on par"
}`;
}

/**
 * Validate the structure of a parsed weekly report.
 * @param {Object} report - Parsed report object.
 * @returns {boolean} True if report has the expected structure.
 */
function isValidReport(report) {
  return (
    typeof report === 'object' &&
    report !== null &&
    typeof report.summary === 'string' &&
    typeof report.top_emitter === 'string' &&
    typeof report.best_day === 'string' &&
    Array.isArray(report.three_actions) &&
    typeof report.weekly_total_kg === 'number' &&
    typeof report.vs_average === 'string'
  );
}

/**
 * AIAdvisor component — AI chatbot and weekly report generator
 * powered by Google Gemini 2.0 Flash API.
 *
 * Features:
 * - Multi-turn conversation with context injection
 * - Weekly carbon report generation with structured JSON output
 * - Quick action prompts for common queries
 * - Client-side rate limiting for API abuse prevention
 * - Full input/output sanitization for XSS prevention
 *
 * @param {Object} props
 * @param {Array} props.logs - Activity log array for context injection.
 * @returns {React.JSX.Element} Rendered AIAdvisor component.
 */
export default function AIAdvisor({ logs }) {
  /** @type {[ChatMessage[], Function]} */
  const [chatHistory, setChatHistory] = useState(() => {
    return safeLocalStorageParse(STORAGE_KEYS.CHAT, []);
  });
  const [userMessage, setUserMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Weekly report state
  /** @type {[WeeklyReport|null, Function]} */
  const [weeklyReport, setWeeklyReport] = useState(() => {
    return safeLocalStorageParse(STORAGE_KEYS.WEEKLY_REPORT, null);
  });
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  const messagesEndRef = useRef(null);

  /** Scroll to the latest message in the chat container. */
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  // Save chat to localStorage and scroll on update
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CHAT, JSON.stringify(chatHistory));
    scrollToBottom();
  }, [chatHistory, scrollToBottom]);

  /** Clear chat history from state and localStorage. */
  const clearChat = useCallback(() => {
    setChatHistory([]);
    localStorage.removeItem(STORAGE_KEYS.CHAT);
  }, []);

  /**
   * Get API key from environment variables.
   * @returns {string} The Gemini API key or empty string.
   */
  const getApiKey = useCallback(() => {
    return import.meta.env.VITE_GEMINI_API_KEY || '';
  }, []);

  /**
   * Build the Gemini API endpoint URL.
   * @param {string} apiKey - The API key.
   * @returns {string} Full endpoint URL.
   */
  const getEndpoint = useCallback((apiKey) => {
    return `${GEMINI_CONFIG.BASE_URL}/${GEMINI_CONFIG.MODEL}:generateContent?key=${apiKey}`;
  }, []);

  /**
   * Send a chat message to the Gemini API.
   * Includes rate limiting, input sanitization, and response validation.
   * @param {string} messageText - Raw message text from user.
   */
  const sendMessage = useCallback(async (messageText) => {
    const sanitized = sanitizeChatMessage(messageText);
    if (!sanitized) return;

    const apiKey = getApiKey();
    if (!apiKey) {
      setErrorMsg('API Key not found. Please add VITE_GEMINI_API_KEY to your .env file in the ecotrace directory.');
      return;
    }

    // Rate limit check
    if (!rateLimiter.canMakeRequest()) {
      setErrorMsg('Too many requests. Please wait a moment before sending another message.');
      return;
    }

    setErrorMsg('');

    // Append user message to history
    const newUserMsg = { role: 'user', parts: [{ text: sanitized }] };
    const updatedHistory = [...chatHistory, newUserMsg];
    setChatHistory(updatedHistory);
    setUserMessage('');
    setIsSending(true);

    try {
      rateLimiter.recordRequest();

      // Limit history to last N messages for API context window
      const slicedHistory = updatedHistory.slice(-GEMINI_CONFIG.MAX_CHAT_HISTORY);
      const systemPrompt = buildSystemPrompt(logs);
      const endpoint = getEndpoint(apiKey);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), GEMINI_CONFIG.REQUEST_TIMEOUT_MS);

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: slicedHistory,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const rawReply = extractResponseText(data);

      if (rawReply !== null) {
        const safeReply = sanitizeApiResponse(rawReply);
        const newModelMsg = { role: 'model', parts: [{ text: safeReply }] };
        setChatHistory(prev => [...prev, newModelMsg]);
      } else {
        throw new Error('Invalid response structure received from Gemini API.');
      }
    } catch (err) {
      console.error('[EcoTrace] Chat error:', err);
      const message = err.name === 'AbortError'
        ? 'Request timed out. Please try again.'
        : `Failed to get response from advisor: ${err.message}`;
      setErrorMsg(message);
    } finally {
      setIsSending(false);
    }
  }, [chatHistory, logs, getApiKey, getEndpoint]);

  /**
   * Generate a structured weekly carbon report via Gemini API.
   * Filters logs to the past 7 days and requests a JSON-structured analysis.
   */
  const generateWeeklyReport = useCallback(async () => {
    const apiKey = getApiKey();
    if (!apiKey) {
      setErrorMsg('API Key not found. Please add VITE_GEMINI_API_KEY to your .env file to generate reports.');
      return;
    }

    if (!rateLimiter.canMakeRequest()) {
      setErrorMsg('Too many requests. Please wait a moment before generating another report.');
      return;
    }

    setErrorMsg('');
    setIsGeneratingReport(true);

    try {
      rateLimiter.recordRequest();

      // Filter logs of past 7 days
      const last7Days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        last7Days.push(d.toISOString().split('T')[0]);
      }
      const weekLogs = logs.filter(log => last7Days.includes(log.date));
      const logsJsonStr = JSON.stringify(weekLogs);
      const prompt = buildReportPrompt(logsJsonStr);
      const endpoint = getEndpoint(apiKey);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), GEMINI_CONFIG.REQUEST_TIMEOUT_MS);

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const rawText = extractResponseText(data);

      if (rawText === null) {
        throw new Error('Invalid response received from Gemini.');
      }

      const cleanedText = rawText.replace(/```json|```/g, '').trim();
      const reportObj = JSON.parse(cleanedText);

      // Validate report structure
      if (!isValidReport(reportObj)) {
        throw new Error('Report response does not match expected format.');
      }

      setWeeklyReport(reportObj);
      localStorage.setItem(STORAGE_KEYS.WEEKLY_REPORT, JSON.stringify(reportObj));
    } catch (err) {
      console.error('[EcoTrace] Report error:', err);
      const message = err.name === 'AbortError'
        ? 'Report generation timed out. Please try again.'
        : `Failed to generate report: ${err.message}`;
      setErrorMsg(message);
    } finally {
      setIsGeneratingReport(false);
    }
  }, [logs, getApiKey, getEndpoint]);

  /** Handle quick action button clicks with predefined prompts. */
  const handleQuickAction = useCallback((actionType) => {
    /** @type {Record<string, string>} */
    const prompts = {
      analyze: 'Please analyze my activity log from the past week and highlight any key concerns.',
      wins: 'What are the 3 easiest changes I can make to significantly reduce my footprint, focusing on my high emitters?',
      offset: 'How can I offset my remaining emissions, specifically focusing on credible projects or initiatives in India?',
    };
    const prompt = prompts[actionType];
    if (prompt) sendMessage(prompt);
  }, [sendMessage]);

  /** Handle form submission for chat input. */
  const handleChatSubmit = useCallback((e) => {
    e.preventDefault();
    sendMessage(userMessage);
  }, [sendMessage, userMessage]);

  /** Handle chat input value changes. */
  const handleInputChange = useCallback((e) => {
    setUserMessage(e.target.value);
  }, []);

  const apiKey = getApiKey();

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Controls / Generate Report Area */}
      <section className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4" aria-label="AI Advisor controls">
        <div>
          <h2 className="text-xl font-bold text-emerald-950 flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-emerald-800" aria-hidden="true" />
            <span>AI Advisor & Weekly Insights</span>
          </h2>
          <p className="text-sm text-stone-500 mt-1">
            Get personalized advice and generate deep carbon analytics using Gemini 2.0 Flash.
          </p>
        </div>
        <button
          onClick={generateWeeklyReport}
          disabled={isGeneratingReport || logs.length === 0}
          aria-busy={isGeneratingReport}
          aria-label={isGeneratingReport ? 'Generating weekly report' : 'Generate weekly carbon report'}
          className="px-5 py-3 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl font-semibold text-sm transition shadow-sm hover:shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 self-start md:self-auto shrink-0"
        >
          {isGeneratingReport ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" role="presentation" aria-hidden="true"></div>
              <span>Generating Report...</span>
            </>
          ) : (
            <>
              <FileText className="w-4 h-4" aria-hidden="true" />
              <span>Generate Weekly Report</span>
            </>
          )}
        </button>
      </section>

      {/* Error Message */}
      {errorMsg && (
        <div role="alert" aria-live="assertive" className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-start space-x-3 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-700 mt-0.5" aria-hidden="true" />
          <div>
            <h4 className="font-semibold text-rose-950">Error Occurred</h4>
            <p className="mt-0.5 leading-relaxed">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Generated Report Insight Card */}
      {weeklyReport && (
        <section className="bg-emerald-50/50 border border-emerald-200 rounded-2xl p-6 shadow-sm animate-fade-in" aria-label="Weekly footprint insights report">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-emerald-950 flex items-center space-x-2">
              <CheckCircle className="w-5 h-5 text-emerald-800" aria-hidden="true" />
              <span>Weekly Footprint Insights Report</span>
            </h3>
            <span
              className={`text-xs uppercase font-bold px-2.5 py-1 rounded-full border ${
                weeklyReport.vs_average?.toLowerCase().includes('below') ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
                weeklyReport.vs_average?.toLowerCase().includes('above') ? 'bg-rose-100 text-rose-800 border-rose-200' :
                'bg-amber-100 text-amber-800 border-amber-200'
              }`}
              role="status"
            >
              {weeklyReport.vs_average} Average
            </span>
          </div>

          <p className="text-stone-700 font-medium mb-5 italic border-l-4 border-emerald-800 pl-3.5">
            &ldquo;{weeklyReport.summary}&rdquo;
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="bg-white border border-stone-200/50 rounded-xl p-4 flex items-center space-x-3.5">
              <div className="p-2.5 bg-rose-50 text-rose-700 rounded-lg">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Top Emitter</span>
                <p className="text-sm font-semibold text-stone-900 capitalize mt-0.5">{weeklyReport.top_emitter}</p>
              </div>
            </div>

            <div className="bg-white border border-stone-200/50 rounded-xl p-4 flex items-center space-x-3.5">
              <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-lg">
                <Calendar className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Best Day</span>
                <p className="text-sm font-semibold text-stone-900 mt-0.5">{weeklyReport.best_day}</p>
              </div>
            </div>

            <div className="bg-white border border-stone-200/50 rounded-xl p-4 flex items-center space-x-3.5">
              <div className="p-2.5 bg-blue-50 text-blue-700 rounded-lg">
                <TrendingDown className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Weekly Impact</span>
                <p className="text-sm font-semibold text-stone-900 mt-0.5">{weeklyReport.weekly_total_kg} kg CO₂</p>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-xs uppercase font-bold tracking-wider text-stone-500 mb-3">Recommended Actions (India Context)</h4>
            <ul className="grid grid-cols-1 md:grid-cols-3 gap-4" aria-label="Recommended actions to reduce carbon footprint">
              {weeklyReport.three_actions?.map((tip, index) => (
                <li key={index} className="bg-white border border-emerald-100 rounded-xl p-4 text-xs text-stone-700 leading-relaxed shadow-sm">
                  <span className="inline-flex items-center justify-center w-5 h-5 bg-emerald-800 text-white rounded-full text-[10px] font-bold mr-2" aria-hidden="true">
                    {index + 1}
                  </span>
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Chat Container */}
      <section
        className="bg-white border border-stone-200/80 rounded-2xl shadow-sm flex flex-col h-[550px] overflow-hidden"
        aria-label="AI Eco-Advisor Chat"
      >
        {/* Chat Header */}
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-emerald-50 text-emerald-800 rounded-lg">
              <Cpu className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <span className="text-sm font-bold text-stone-950">Eco-Advisor Chatbot</span>
              <span className="flex items-center text-[10px] text-emerald-700 font-semibold mt-0.5">
                <span className="w-1.5 h-1.5 bg-emerald-700 rounded-full inline-block mr-1.5 animate-pulse" aria-hidden="true"></span>
                Gemini 2.0 Flash Online
              </span>
            </div>
          </div>
          {chatHistory.length > 0 && (
            <button
              onClick={clearChat}
              aria-label="Clear chat conversation history"
              className="px-3 py-1.5 border border-stone-200 text-stone-600 hover:text-red-700 hover:bg-red-50 hover:border-red-200 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear Chat</span>
            </button>
          )}
        </div>

        {/* Messaging Area */}
        <div
          className="flex-1 overflow-y-auto p-6 space-y-4 bg-stone-50/50"
          role="log"
          aria-live="polite"
          aria-label="Chat messages"
        >
          {chatHistory.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8">
              <div className="w-14 h-14 bg-emerald-50 text-emerald-800 rounded-full flex items-center justify-center mb-4">
                <Cpu className="w-7 h-7" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-bold text-stone-800">Start a conversation with your Eco-Advisor</h3>
              <p className="text-xs text-stone-500 mt-1.5 max-w-sm leading-relaxed">
                Ask questions about your emissions, ask for tips on reducing waste, or use one of the quick actions below to kickstart the analysis.
              </p>
            </div>
          ) : (
            chatHistory.map((msg, index) => {
              const isUser = msg.role === 'user';
              return (
                <div key={index} className={`flex ${isUser ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                  <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-sm border ${
                    isUser 
                      ? 'bg-emerald-900 text-white border-emerald-950 rounded-tr-none' 
                      : 'bg-white text-stone-800 border-stone-200/60 rounded-tl-none'
                  }`}>
                    {!isUser && <span className="block text-[9px] uppercase font-bold text-emerald-800 mb-1">Advisor</span>}
                    {isUser && <span className="block text-[9px] uppercase font-bold text-emerald-200 mb-1">You</span>}
                    <div className="whitespace-pre-line font-medium">{msg.parts[0].text}</div>
                  </div>
                </div>
              );
            })
          )}
          {isSending && (
            <div className="flex justify-start animate-pulse" role="status" aria-label="Advisor is composing a response">
              <div className="bg-white text-stone-500 border border-stone-200/60 rounded-2xl rounded-tl-none px-4 py-3 text-sm flex items-center space-x-2 shadow-sm">
                <span className="text-xs font-semibold">Advisor is writing</span>
                <span className="flex space-x-1" aria-hidden="true">
                  <span className="w-1.5 h-1.5 bg-stone-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-1.5 h-1.5 bg-stone-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-1.5 h-1.5 bg-stone-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Quick Actions Panel */}
        <div className="px-6 py-3 border-t border-stone-100 bg-white">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Quick prompt actions">
            <span className="text-[10px] font-bold text-stone-400 self-center mr-1" aria-hidden="true">Quick Prompts:</span>
            <button
              onClick={() => handleQuickAction('analyze')}
              disabled={isSending || logs.length === 0}
              aria-label="Analyze my week's carbon data"
              className="px-3 py-1.5 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-lg text-xs font-semibold text-stone-700 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              📊 Analyze my week
            </button>
            <button
              onClick={() => handleQuickAction('wins')}
              disabled={isSending}
              aria-label="Suggest easiest carbon reduction wins"
              className="px-3 py-1.5 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-lg text-xs font-semibold text-stone-700 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              💡 Suggest easiest wins
            </button>
            <button
              onClick={() => handleQuickAction('offset')}
              disabled={isSending}
              aria-label="How do I offset my emissions in India"
              className="px-3 py-1.5 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-lg text-xs font-semibold text-stone-700 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              🌱 How do I offset?
            </button>
          </div>
        </div>

        {/* Input Bar */}
        <form 
          onSubmit={handleChatSubmit}
          className="px-6 py-4 border-t border-stone-100 flex items-center space-x-3 bg-white"
          aria-label="Send a message to the AI advisor"
        >
          <label htmlFor="chat-input" className="sr-only">Type your message to the eco-advisor</label>
          <input
            id="chat-input"
            type="text"
            placeholder={apiKey ? "Ask advice on carbon reduction..." : "Setup VITE_GEMINI_API_KEY in .env to use chat"}
            value={userMessage}
            onChange={handleInputChange}
            disabled={isSending || !apiKey}
            maxLength={INPUT_LIMITS.MAX_CHAT_MESSAGE_LENGTH}
            aria-label="Chat message input"
            className="flex-1 px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-transparent transition text-stone-850 font-medium disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!userMessage.trim() || isSending || !apiKey}
            aria-label="Send message"
            className="p-3 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </section>
    </div>
  );
}
