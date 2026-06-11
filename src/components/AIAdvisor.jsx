import React, { useState, useEffect, useRef } from 'react';
import { Send, Trash2, Cpu, Sparkles, AlertCircle, FileText, CheckCircle, TrendingDown, Calendar, AlertTriangle } from 'lucide-react';

export default function AIAdvisor({ logs }) {
  const [chatHistory, setChatHistory] = useState(() => {
    const saved = localStorage.getItem('ecotrace_chat');
    return saved ? JSON.parse(saved) : [];
  });
  const [userMessage, setUserMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Weekly report state
  const [weeklyReport, setWeeklyReport] = useState(() => {
    const saved = localStorage.getItem('ecotrace_weekly_report');
    return saved ? JSON.parse(saved) : null;
  });
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  const messagesEndRef = useRef(null);

  // Save chat to localStorage
  useEffect(() => {
    localStorage.setItem('ecotrace_chat', JSON.stringify(chatHistory));
    scrollToBottom();
  }, [chatHistory]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const clearChat = () => {
    setChatHistory([]);
    localStorage.removeItem('ecotrace_chat');
  };

  const getApiKey = () => {
    return import.meta.env.VITE_GEMINI_API_KEY || '';
  };

  // 1. Send Message to Gemini
  const sendMessage = async (messageText) => {
    const textToSend = messageText.trim();
    if (!textToSend) return;

    const apiKey = getApiKey();
    if (!apiKey) {
      setErrorMsg('API Key not found. Please add VITE_GEMINI_API_KEY to your .env file in the ecotrace directory.');
      return;
    }
    setErrorMsg('');

    // Append user message to history
    const newUserMsg = { role: 'user', parts: [{ text: textToSend }] };
    const updatedHistory = [...chatHistory, newUserMsg];
    setChatHistory(updatedHistory);
    setUserMessage('');
    setIsSending(true);

    try {
      // Limit history to last 10 messages (including new one)
      const slicedHistory = updatedHistory.slice(-10);

      // System instruction injection
      const logsJsonStr = JSON.stringify(logs);
      const systemPrompt = `You are an eco-advisor. The user's carbon log is: ${logsJsonStr}. Give short, personalized, actionable advice. Be encouraging. Give practical tips for someone in India.`;

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: systemPrompt }]
          },
          contents: slicedHistory
        })
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.candidates && data.candidates[0] && data.candidates[0].content) {
        const replyText = data.candidates[0].content.parts[0].text;
        const newModelMsg = { role: 'model', parts: [{ text: replyText }] };
        setChatHistory(prev => [...prev, newModelMsg]);
      } else {
        throw new Error('Invalid response structure received from Gemini API.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(`Failed to get response from advisor: ${err.message}`);
    } finally {
      setIsSending(false);
    }
  };

  // 2. Generate Weekly Report
  const generateWeeklyReport = async () => {
    const apiKey = getApiKey();
    if (!apiKey) {
      setErrorMsg('API Key not found. Please add VITE_GEMINI_API_KEY to your .env file to generate reports.');
      return;
    }
    setErrorMsg('');
    setIsGeneratingReport(true);

    try {
      // Filter logs of past 7 days to pass as week data
      const last7Days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        last7Days.push(d.toISOString().split('T')[0]);
      }
      const weekLogs = logs.filter(log => last7Days.includes(log.date));
      const logsJsonStr = JSON.stringify(weekLogs);

      const prompt = `Analyze this carbon footprint data: ${logsJsonStr}. Return ONLY a valid JSON object with no markdown, no backticks, no explanation. Format:
{
  "summary": "one sentence",
  "top_emitter": "category name",
  "best_day": "date string",
  "three_actions": ["tip1", "tip2", "tip3"],
  "weekly_total_kg": number,
  "vs_average": "above/below/on par"
}`;

      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }]
        })
      });

      if (!response.ok) {
        throw new Error(`API Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.candidates && data.candidates[0] && data.candidates[0].content) {
        const rawText = data.candidates[0].content.parts[0].text;
        // Clean backticks as requested: .replace(/```json|```/g, '').trim()
        const cleanedText = rawText.replace(/```json|```/g, '').trim();
        
        const reportObj = JSON.parse(cleanedText);
        setWeeklyReport(reportObj);
        localStorage.setItem('ecotrace_weekly_report', JSON.stringify(reportObj));
      } else {
        throw new Error('Invalid response received from Gemini.');
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(`Failed to generate report: ${err.message}`);
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const handleQuickAction = (actionType) => {
    let prompt = '';
    switch (actionType) {
      case 'analyze':
        prompt = 'Please analyze my activity log from the past week and highlight any key concerns.';
        break;
      case 'wins':
        prompt = 'What are the 3 easiest changes I can make to significantly reduce my footprint, focusing on my high emitters?';
        break;
      case 'offset':
        prompt = 'How can I offset my remaining emissions, specifically focusing on credible projects or initiatives in India?';
        break;
      default:
        return;
    }
    sendMessage(prompt);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Controls / Generate Report Area */}
      <div className="bg-white border border-stone-200/80 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-emerald-950 flex items-center space-x-2">
            <Sparkles className="w-5 h-5 text-emerald-800" />
            <span>AI Advisor & Weekly Insights</span>
          </h2>
          <p className="text-sm text-stone-500 mt-1">
            Get personalized advice and generate deep carbon analytics using Gemini 2.0 Flash.
          </p>
        </div>
        <button
          onClick={generateWeeklyReport}
          disabled={isGeneratingReport || logs.length === 0}
          className="px-5 py-3 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl font-semibold text-sm transition shadow-sm hover:shadow-md cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2 self-start md:self-auto shrink-0"
        >
          {isGeneratingReport ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              <span>Generating Report...</span>
            </>
          ) : (
            <>
              <FileText className="w-4 h-4" />
              <span>Generate Weekly Report</span>
            </>
          )}
        </button>
      </div>

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl flex items-start space-x-3 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-700 mt-0.5" />
          <div>
            <h4 className="font-semibold text-rose-950">Error Occurred</h4>
            <p className="mt-0.5 leading-relaxed">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Generated Report Insight Card */}
      {weeklyReport && (
        <div className="bg-emerald-50/50 border border-emerald-200 rounded-2xl p-6 shadow-sm animate-fade-in">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-emerald-950 flex items-center space-x-2">
              <CheckCircle className="w-5 h-5 text-emerald-800" />
              <span>Weekly Footprint Insights Report</span>
            </h3>
            <span className={`text-xs uppercase font-bold px-2.5 py-1 rounded-full border ${
              weeklyReport.vs_average?.toLowerCase().includes('below') ? 'bg-emerald-100 text-emerald-800 border-emerald-200' :
              weeklyReport.vs_average?.toLowerCase().includes('above') ? 'bg-rose-100 text-rose-800 border-rose-200' :
              'bg-amber-100 text-amber-800 border-amber-200'
            }`}>
              {weeklyReport.vs_average} Average
            </span>
          </div>

          <p className="text-stone-700 font-medium mb-5 italic border-l-4 border-emerald-800 pl-3.5">
            "{weeklyReport.summary}"
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <div className="bg-white border border-stone-200/50 rounded-xl p-4 flex items-center space-x-3.5">
              <div className="p-2.5 bg-rose-50 text-rose-700 rounded-lg">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Top Emitter</span>
                <p className="text-sm font-semibold text-stone-900 capitalize mt-0.5">{weeklyReport.top_emitter}</p>
              </div>
            </div>

            <div className="bg-white border border-stone-200/50 rounded-xl p-4 flex items-center space-x-3.5">
              <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-lg">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Best Day</span>
                <p className="text-sm font-semibold text-stone-900 mt-0.5">{weeklyReport.best_day}</p>
              </div>
            </div>

            <div className="bg-white border border-stone-200/50 rounded-xl p-4 flex items-center space-x-3.5">
              <div className="p-2.5 bg-blue-50 text-blue-700 rounded-lg">
                <TrendingDown className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold tracking-wider text-stone-400">Weekly Impact</span>
                <p className="text-sm font-semibold text-stone-900 mt-0.5">{weeklyReport.weekly_total_kg} kg CO₂</p>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-xs uppercase font-bold tracking-wider text-stone-500 mb-3">Recommended Actions (India Context)</h4>
            <ul className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {weeklyReport.three_actions?.map((tip, index) => (
                <li key={index} className="bg-white border border-emerald-100 rounded-xl p-4 text-xs text-stone-700 leading-relaxed shadow-sm">
                  <span className="inline-flex items-center justify-center w-5 h-5 bg-emerald-800 text-white rounded-full text-[10px] font-bold mr-2">
                    {index + 1}
                  </span>
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Chat Container */}
      <div className="bg-white border border-stone-200/80 rounded-2xl shadow-sm flex flex-col h-[550px] overflow-hidden">
        {/* Chat Header */}
        <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-emerald-50 text-emerald-800 rounded-lg">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <span className="text-sm font-bold text-stone-950">Eco-Advisor Chatbot</span>
              <span className="flex items-center text-[10px] text-emerald-700 font-semibold mt-0.5">
                <span className="w-1.5 h-1.5 bg-emerald-700 rounded-full inline-block mr-1.5 animate-pulse"></span>
                Gemini 2.0 Flash Online
              </span>
            </div>
          </div>
          {chatHistory.length > 0 && (
            <button
              onClick={clearChat}
              className="px-3 py-1.5 border border-stone-200 text-stone-600 hover:text-red-700 hover:bg-red-50 hover:border-red-200 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear Chat</span>
            </button>
          )}
        </div>

        {/* Messaging Area */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-stone-50/50">
          {chatHistory.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8">
              <div className="w-14 h-14 bg-emerald-50 text-emerald-800 rounded-full flex items-center justify-center mb-4">
                <Cpu className="w-7 h-7" />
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
            <div className="flex justify-start animate-pulse">
              <div className="bg-white text-stone-500 border border-stone-200/60 rounded-2xl rounded-tl-none px-4 py-3 text-sm flex items-center space-x-2 shadow-sm">
                <span className="text-xs font-semibold">Advisor is writing</span>
                <span className="flex space-x-1">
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
          <div className="flex flex-wrap gap-2">
            <span className="text-[10px] font-bold text-stone-400 self-center mr-1">Quick Prompts:</span>
            <button
              onClick={() => handleQuickAction('analyze')}
              disabled={isSending || logs.length === 0}
              className="px-3 py-1.5 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-lg text-xs font-semibold text-stone-700 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              📊 Analyze my week
            </button>
            <button
              onClick={() => handleQuickAction('wins')}
              disabled={isSending}
              className="px-3 py-1.5 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-lg text-xs font-semibold text-stone-700 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              💡 Suggest easiest wins
            </button>
            <button
              onClick={() => handleQuickAction('offset')}
              disabled={isSending}
              className="px-3 py-1.5 bg-stone-50 hover:bg-stone-100 border border-stone-200 rounded-lg text-xs font-semibold text-stone-700 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              🌱 How do I offset?
            </button>
          </div>
        </div>

        {/* Input Bar */}
        <form 
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(userMessage);
          }}
          className="px-6 py-4 border-t border-stone-100 flex items-center space-x-3 bg-white"
        >
          <input
            type="text"
            placeholder={getApiKey() ? "Ask advice on carbon reduction..." : "Setup VITE_GEMINI_API_KEY in .env to use chat"}
            value={userMessage}
            onChange={(e) => setUserMessage(e.target.value)}
            disabled={isSending || !getApiKey()}
            className="flex-1 px-4 py-3 bg-stone-50 border border-stone-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-transparent transition text-stone-850 font-medium disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!userMessage.trim() || isSending || !getApiKey()}
            className="p-3 bg-emerald-900 hover:bg-emerald-950 text-white rounded-xl transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
