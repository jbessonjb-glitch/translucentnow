"use client";
import { useState, useEffect } from "react";
import { MessageSquare, X, Send, Sparkles, Coins } from "lucide-react";

interface ChatMsg {
  role: "user" | "bot";
  text: string;
  creditsLeft?: number;
}

export function AskDataDrawer() {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [remaining, setRemaining] = useState<number>(15);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "bot",
      text: "Ask TranslucentNow anything about live market rates, Hypothesis probabilities, how the Bias Analyzer works, or sports & injury reports. You have 15 daily credits.",
      creditsLeft: 15,
    },
  ]);

  const API = process.env.NEXT_PUBLIC_API_URL || "";

  useEffect(() => {
    fetch(`${API}/api/assistant/status`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.remaining_today === "number") {
          setRemaining(d.remaining_today);
        }
      })
      .catch(() => {});
  }, [API]);

  const starterQuestions = [
    "How does the Bias Analyzer score work?",
    "How do Fed rate hikes flow into retail prices?",
    "What are the latest sports injuries & league updates?",
  ];

  const submitQuestion = async (qText?: string) => {
    const query = (qText ?? question).trim();
    if (!query || loading) return;
    setMessages((prev) => [...prev, { role: "user", text: query }]);
    if (!qText) setQuestion("");
    setLoading(true);

    try {
      const res = await fetch(`${API}/api/assistant/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: query }),
      });
      const data = await res.json();
      if (!res.ok) {
        const left = res.status === 429 ? 0 : remaining;
        setRemaining(left);
        setMessages((prev) => [
          ...prev,
          {
            role: "bot",
            text: data.detail || "Daily credit limit reached. Resets at 00:00 UTC.",
            creditsLeft: left,
          },
        ]);
      } else {
        const left = typeof data.remaining_today === "number" ? data.remaining_today : Math.max(0, remaining - 1);
        setRemaining(left);
        setMessages((prev) => [
          ...prev,
          {
            role: "bot",
            text: data.answer,
            creditsLeft: left,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: "Unable to reach the data assistant right now.", creditsLeft: remaining },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="Ask TranslucentNow"
          className="fixed bottom-24 right-0 z-50 flex items-center gap-1.5 pl-3 pr-2.5 py-2.5 rounded-l-full bg-slate-900 hover:bg-blue-700 text-white text-xs font-bold shadow-lg border border-r-0 border-slate-700 transition-all group"
        >
          <Sparkles className="h-4 w-4 text-sky-400 shrink-0" />
          <span className="hidden group-hover:inline whitespace-nowrap">Ask TranslucentNow</span>
          <span className="px-1.5 py-0.5 rounded-full bg-slate-800 text-sky-300 font-mono text-[10px]">
            {remaining}
          </span>
        </button>
      )}

      {open && (
        <div className="fixed bottom-[76px] right-3 sm:right-5 z-50 w-[340px] sm:w-[400px] rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col">
          <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-extrabold">
                <MessageSquare className="h-3.5 w-3.5 text-sky-400" />
                <span>Ask TranslucentNow</span>
              </div>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Coins className="h-3 w-3 text-amber-400" />
                <span className="text-[10px] text-sky-300 font-mono">
                  {remaining} of 15 daily credits remaining
                </span>
              </div>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="text-slate-400 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-3.5 space-y-2.5 max-h-72 overflow-y-auto bg-slate-50 text-xs">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`p-2.5 rounded-xl leading-relaxed ${
                  m.role === "user"
                    ? "bg-blue-600 text-white ml-8"
                    : "bg-white border border-slate-200 text-slate-800 mr-5 shadow-sm"
                }`}
              >
                <p>{m.text}</p>
                {m.role === "bot" && typeof m.creditsLeft === "number" && (
                  <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between text-[10px] font-mono text-slate-500">
                    <span>1 credit used</span>
                    <span className={m.creditsLeft <= 3 ? "text-amber-600 font-bold" : "text-sky-700 font-semibold"}>
                      {m.creditsLeft} / 15 credits remaining today
                    </span>
                  </div>
                )}
              </div>
            ))}
            {loading && <div className="text-[11px] text-slate-400 animate-pulse">Querying live metrics...</div>}
          </div>

          <div className="px-3 py-2 bg-white border-t border-slate-100 flex flex-wrap gap-1">
            {starterQuestions.map((sq, i) => (
              <button
                key={i}
                type="button"
                disabled={loading || remaining <= 0}
                onClick={() => submitQuestion(sq)}
                className="text-[10px] px-2 py-1 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 transition truncate max-w-full"
              >
                {sq}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitQuestion();
            }}
            className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={loading || remaining <= 0}
              placeholder={remaining > 0 ? `Ask a question (${remaining} credits left)...` : "0 credits left today (resets 00:00 UTC)"}
              className="flex-1 text-xs px-3 py-2 rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={loading || remaining <= 0 || !question.trim()}
              className="p-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white transition"
              aria-label="Send question"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
