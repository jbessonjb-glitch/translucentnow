"use client";

import React, { useState } from 'react';

export default function AgentChat() {
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<any>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;

    setIsLoading(true);
    setResponse(null);
    
    try {
      const res = await fetch('/api/assistant/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: input }),
      });
      const data = await res.json();
      setResponse(data);
    } catch (error) {
      setResponse({ text: "Connection failed.", thoughts: [], ui_components: [] });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-4">
      <form onSubmit={handleSubmit} className="mb-6 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask TranslucentNow Agent..."
          className="flex-1 p-3 border border-gray-300 rounded-lg bg-gray-50"
          disabled={isLoading}
        />
        <button 
          type="submit" 
          disabled={isLoading}
          className="px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {isLoading ? 'Thinking...' : 'Ask'}
        </button>
      </form>

      {response && (
        <div className="space-y-4">
          {response.thoughts && response.thoughts.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {response.thoughts.map((thought: string, i: number) => (
                <span key={i} className="text-xs px-3 py-1 bg-gray-100 text-gray-600 rounded-full border border-gray-200">
                  {thought}
                </span>
              ))}
            </div>
          )}

          <div className="p-4 bg-white border border-gray-200 rounded-lg shadow-sm">
            <p className="text-gray-800 leading-relaxed whitespace-pre-wrap">{response.text}</p>
          </div>

          {response.ui_components && response.ui_components.map((comp: any, i: number) => (
            <div key={i} className="p-4 bg-gray-900 text-white rounded-lg shadow-lg border border-gray-700">
              {comp.type === 'ticker_card' && (
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-bold text-lg">{comp.ticker}</span>
                    <span className="text-green-400 text-sm">+0.00%</span>
                  </div>
                  <div className="h-24 bg-gray-800 rounded flex items-center justify-center text-gray-500 text-sm">
                    Chart Placeholder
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
