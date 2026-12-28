"use client";
import { useState, useEffect } from "react";
import { X, Send, Sparkles, Coins } from "lucide-react";

interface ChatMsg {
  role: "user" | "bot";
  text: string;
  route?: string;
  thoughts?: string[];
  ui_components?: any[];
  creditsLeft?: number;
}

export function AskDataDrawer({
  isOpen,
  onClose,
  prefillQuery,
  onCreditsUpdate,
}: {
  isOpen: boolean;
  onClose: () => void;
  prefillQuery?: string;
  onCreditsUpdate?: (remaining: number) => void;
}) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [remaining, setRemaining] = useState<number>(15);
  const [messages, setMessages] = useState<ChatMsg[]>([
    {
      role: "bot",
      text: "Ask TranslucentNow AI about live market rates, Denver vs. US housing gaps, headline framing, or sports & injury updates.",
      creditsLeft: 15,
    },
  ]);

  useEffect(() => {
    fetch("/api/assistant/status")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d.remaining_today === "number") {
          setRemaining(d.remaining_today);
          onCreditsUpdate?.(d.remaining_today);
        }
      })
      .catch(() => {});
  }, [onCreditsUpdate]);

  useEffect(() => {
    if (isOpen && prefillQuery && prefillQuery.trim()) {
      setQuestion(prefillQuery.trim());
    }
  }, [isOpen, prefillQuery]);

  const starterQuestions = [
    "Latest NFL injuries & league updates?",
    "Denver vs. US housing affordability gap?",
    "How do Fed rate hikes flow into retail prices?",
  ];

  const submitQuestion = async (qText?: string) => {
    const query = (qText ?? question).trim();
    if (!query || loading) return;
    setMessages((prev) => [...prev, { role: "user", text: query }]);
    if (!qText) setQuestion("");
    setLoading(true);

    try {
      const res = await fetch("/api/assistant/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: query }),
      });
      const data = await res.json();
      if (!res.ok) {
        const left = res.status === 429 ? 0 : remaining;
        setRemaining(left);
        onCreditsUpdate?.(left);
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
        onCreditsUpdate?.(left);
        setMessages((prev) => [
          ...prev,
          {
            role: "bot",
            text: data.answer || data.text || "No response returned.",
            route: data.route,
            thoughts: Array.isArray(data.thoughts) ? data.thoughts : [],
            ui_components: Array.isArray(data.ui_components) ? data.ui_components : [],
            creditsLeft: left,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: "Unable to reach the TranslucentNow AI agent right now.", creditsLeft: remaining },
      ]);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[115] bg-slate-950/40 backdrop-blur-xs flex items-end sm:items-start justify-center sm:justify-end p-2.5 sm:p-5 sm:pt-16"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[420px] max-h-[82vh] rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden flex flex-col"
      >
        <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between shrink-0">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-extrabold tracking-tight">
              <Sparkles className="h-3.5 w-3.5 text-sky-400" />
              <span>TranslucentNow AI Agent</span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <Coins className="h-3 w-3 text-amber-400" />
              <span className="text-[10px] text-sky-300 font-mono">
                {remaining} of 15 daily credits remaining
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Agent"
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-3.5 space-y-3 flex-1 overflow-y-auto bg-slate-50 text-xs">
          {messages.map((m, i) => (
            <div
              key={i}
              className={`p-3 rounded-2xl leading-relaxed space-y-2 ${
                m.role === "user"
                  ? "bg-blue-600 text-white ml-8"
                  : "bg-white border border-slate-200 text-slate-800 mr-4 shadow-xs"
              }`}
            >
              {m.role === "bot" && m.thoughts && m.thoughts.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {m.thoughts.map((t, ti) => (
                    <span
                      key={ti}
                      className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200/80 font-medium"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}

              <p className="whitespace-pre-wrap">{m.text}</p>

              {m.role === "bot" && m.ui_components && m.ui_components.length > 0 && (
                <div className="space-y-2 pt-1">
                  {m.ui_components.map((comp, ci) =>
                    comp.type === "ticker_card" ? (
                      <div
                        key={ci}
                        className="p-3 rounded-xl bg-slate-900 text-white border border-slate-700 flex items-center justify-between"
                      >
                        <div>
                          <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                            Live Telemetry
                          </div>
                          <div className="text-sm font-extrabold text-white">
                            ${String(comp.ticker || "").replace(/^\$/, "")}
                          </div>
                        </div>
                        <div className="text-right">
                          {comp.price ? (
                            <div className="text-xs font-mono text-slate-200">${comp.price}</div>
                          ) : null}
                          <div
                            className={`text-xs font-mono font-bold ${
                              Number(comp.change_value || 0) >= 0 ? "text-emerald-400" : "text-rose-400"
                            }`}
                          >
                            {Number(comp.change_value || 0) >= 0 ? "+" : ""}
                            {Number(comp.change_value || 0).toFixed(1)}%{" "}
                            <span className="text-[10px] text-slate-400 font-normal">
                              ({comp.change_label || "YTD"})
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : null
                  )}
                </div>
              )}

              {m.role === "bot" && typeof m.creditsLeft === "number" && (
                <div className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-[10px] font-mono text-slate-500">
                  <span>{m.route ? `Domain: ${m.route.toUpperCase()}` : "Grounded telemetry"}</span>
                  <span className={m.creditsLeft <= 3 ? "text-amber-600 font-bold" : "text-sky-700 font-semibold"}>
                    {m.creditsLeft} / 15 left
                  </span>
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="text-[11px] text-slate-500 animate-pulse px-1">
              Routing domain &amp; querying live telemetry...
            </div>
          )}
        </div>

        <div className="px-3 py-2 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {starterQuestions.map((sq, i) => (
            <button
              key={i}
              type="button"
              disabled={loading || remaining <= 0}
              onClick={() => submitQuestion(sq)}
              className="text-[11px] px-2.5 py-1 rounded-full bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200 transition whitespace-nowrap shrink-0"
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
          className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={loading || remaining <= 0}
            placeholder={
              remaining > 0
                ? `Ask about markets, housing, or sports (${remaining} left)...`
                : "0 credits left today (resets 00:00 UTC)"
            }
            className="flex-1 text-base sm:text-xs px-3 py-2 rounded-full bg-slate-50 border border-slate-200 focus:bg-white focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={loading || remaining <= 0 || !question.trim()}
            className="h-9 w-9 rounded-full bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white inline-flex items-center justify-center shrink-0 transition"
            aria-label="Send question"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
