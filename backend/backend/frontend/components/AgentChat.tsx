"use client";

import React, { useState, FormEvent } from 'react';

interface AgentResponse {
  text: string;
  thoughts: string[];
  ui_components: { type: string; ticker?: string }[];
}

export default function AgentChat() {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<AgentResponse | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    setIsLoading(true);
    setResponse(null);
    
    try {
      // Note: You will need to create this API route in the next step
      const res = await fetch('/api/assistant/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: input }),
      });
      const data = await res.json();
      setResponse(data);
    } catch (error) {
      setResponse({ text: "Connection failed. Please try again.", thoughts: [], ui_components: [] });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4">
      <form onSubmit={handleSubmit} className="mb-6">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask TranslucentNow Agent..."
            className="flex-1 p-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50"
            disabled={isLoading}
          />
          <button 
            type="submit" 
            disabled={isLoading}
            className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {isLoading ? 'Thinking...' : 'Ask'}
          </button>
        </div>
      </form>

      {response && (
        <div className="space-y-4">
          {response.thoughts && response.thoughts.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {response.thoughts.map((thought: string, i: number) => (
                <span key={i} className="text-xs px-3 py-1 bg-slate-100 text-slate-600 rounded-full border border-slate-200">
                  {thought}
                </span>
              ))}
            </div>
          )}

          <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
            <p className="text-slate-800 leading-relaxed whitespace-pre-wrap">{response.text}</p>
          </div>

          {response.ui_components && response.ui_components.map((comp: any, i: number) => (
            <div key={i} className="p-4 bg-slate-900 text-white rounded-xl shadow-lg border border-slate-700">
              {comp.type === 'ticker_card' && (
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-lg">{comp.ticker}</span>
                    <span className="text-green-400 text-sm">+0.00% (Stub)</span>
                  </div>
                  <div className="h-24 bg-slate-800 rounded flex items-center justify-center text-slate-500 text-sm">
                    [Interactive Chart Placeholder]
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
