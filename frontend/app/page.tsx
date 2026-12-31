"use client";
import { SportsMacroPanel } from "./components/SportsMacroPanel";
import { GlassBoxHypothesis } from "./components/GlassBoxHypothesis";
import { WeatherWidget } from "./components/WeatherWidget";
import { TranslucentLogo } from "./components/TranslucentLogo";
import { AskDataDrawer } from "./components/AskDataDrawer";
import { SiteFooter } from "./components/LegalModals";
import { EditorialHome } from "./components/EditorialHome";
import { SocialDistributionPanel } from "./components/SocialDistributionPanel";
import { MetroComparisonPanel } from "./components/MetroComparisonPanel";
import FallacyExplorerPage from "./fallacy-explorer/page";
// TEST IMPORTS - remove after verification
import { CrisisComparisonTable } from "./components/CrisisComparisonTable";
import { ChartViewer } from "./components/ChartViewer";
import { ImageUploader } from "./components/ImageUploader";
import { useMacroWebSocket } from "./hooks/useMacroWebSocket";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Shield, Zap, Globe, ExternalLink, LogIn, Search, Sparkles, User, Upload, Filter, TrendingUp } from "lucide-react";
import BiasWalkthrough from "./BiasWalkthrough";
import LoginModal from "./components/LoginModal";
import RiskLights from "./RiskLights";

function AboutModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div className="flex items-center gap-2.5">
            <TranslucentLogo size={26} showWordmark={false} />
            <h2 className="text-xl font-bold text-slate-900">About TranslucentNow &amp; Data Methodology</h2>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition" aria-label="Close About Modal">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="p-6 space-y-5 text-sm text-slate-700 leading-relaxed">
          <div className="p-5 rounded-xl bg-slate-950 text-slate-100 border border-slate-800 shadow-lg space-y-4">
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-widest text-sky-400 block">
                The 60-Second Signal • Plain-English Cause &amp; Effect
              </span>
              <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                See the ripple effect behind the headlines—before it hits your wallet.
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-300">
                Headlines tell you <em>what</em> happened; TranslucentNow shows you <em>what happens next</em>. We connect interest rates, housing, and market shifts into clear cause-and-effect maps—showing how a rate hike or credit squeeze today ripples into store prices, rents, and margins over the next 90 days.
              </p>
            </div>

            <div className="pt-3.5 border-t border-slate-800/90 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-500/30 text-[11px] font-semibold text-sky-300">
                  10,000-Run Monte Carlo
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300">
                  Direct FRED / BLS / BEA Feeds
                </span>
                <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-[11px] font-semibold text-amber-300">
                  Deterministic Decimal &amp; NLP Audits
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-400">
                <strong className="text-slate-200">Under the Hood (For Quants &amp; Analysts):</strong> Zero black-box math. Live index futures, carry spreads, and official federal series are bounds-checked in strict decimal precision, stress-tested across 10,000 Monte Carlo paths, and paired with transparent NLP framing scores—every figure timestamped and traceable to its primary source.
              </p>
            </div>
          </div>

          <BiasWalkthrough />
<div className="grid md:grid-cols-2 gap-3.5">
            <div className="p-4 bg-blue-50/70 rounded-xl border border-blue-200">
              <h3 className="font-bold text-slate-900 mb-1 flex items-center gap-2"><TrendingUp className="h-4 w-4 text-blue-600"/> Active Traders &amp; Investors</h3>
              <p className="text-xs text-slate-700">Track 16 institutional market domains, S&amp;P 500 &amp; Index Futures carry spreads, and causal rate-transmission models before the market opens.</p>
            </div>
            <div className="p-4 bg-indigo-50/70 rounded-xl border border-indigo-200">
              <h3 className="font-bold text-slate-900 mb-1 flex items-center gap-2"><Zap className="h-4 w-4 text-indigo-600"/> Creators, Writers &amp; Journalists</h3>
              <p className="text-xs text-slate-700">Generate voiceover-ready 4-part macro scripts, audit headline framing with open-source NLP, and pitch data-backed stories with confidence.</p>
            </div>
            <div className="p-4 bg-emerald-50/70 rounded-xl border border-emerald-200">
              <h3 className="font-bold text-slate-900 mb-1 flex items-center gap-2"><Globe className="h-4 w-4 text-emerald-600"/> Advisors &amp; Business Operators</h3>
              <p className="text-xs text-slate-700">Model 90-day interest rate pass-throughs across commercial real estate, retail margins, housing, and regional metro economies.</p>
            </div>
            <div className="p-4 bg-purple-50/70 rounded-xl border border-purple-200">
              <h3 className="font-bold text-slate-900 mb-1 flex items-center gap-2"><Shield className="h-4 w-4 text-purple-600"/> Sports Intelligence
 Social & SEO</h3>
              <p className="text-xs text-slate-700">Compare on-field efficiency, injury reports, and media buzz across 10 major leagues using sport-native statistical modeling.</p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-600">Official Data Sources &amp; Attribution</h4>
            <p className="text-xs text-slate-600 leading-relaxed">
              Macroeconomic, housing, and regional metro series are sourced directly from <strong>Federal Reserve Economic Data (FRED)</strong>, the <strong>U.S. Bureau of Economic Analysis (BEA)</strong>, the <strong>U.S. Bureau of Labor Statistics (BLS)</strong>, <strong>S&amp;P CoreLogic Case-Shiller</strong>, <strong>Freddie Mac</strong>, and the <strong>U.S. Census Bureau</strong>. Market quotes, sports feeds, and local weather are powered by <strong>Yahoo Finance</strong>, <strong>ESPN</strong>, <strong>Open-Meteo</strong>, and curated editorial wires.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 text-xs text-slate-500 flex justify-between items-center">
            <span>Version 1.0.0 • Glass-Box Intelligence</span>
            <span className="font-semibold text-blue-600">Seven Pelican LLC</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function UploadForm({ token, role }: { token: string | null; role: string | null }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [headline, setHeadline] = useState("");
  const [content, setContent] = useState("");
  const [beat, setBeat] = useState("");
  const [editorialPurpose, setEditorialPurpose] = useState("");
  const [targetPublication, setTargetPublication] = useState("");
  const [gigTitle, setGigTitle] = useState("");
  const [gigDescription, setGigDescription] = useState("");
  const [niche, setNiche] = useState("");
  const [pitchAngle, setPitchAngle] = useState("");
  const [targetMarket, setTargetMarket] = useState("");
  const [rate, setRate] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) { toast.error("Please log in first"); return; }
    setIsSubmitting(true); setResult(null);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
      let endpoint = role === "journalist" ? "/api/journalists/articles" : "/api/freelancers/gigs";
      let body = role === "journalist" 
        ? { headline, content, status: "draft" }
        : { title: gigTitle, description: `${gigDescription}\n\nNiche: ${niche}\nAngle: ${pitchAngle}\nTarget: ${targetMarket}`, price: rate ? parseFloat(rate) : null };
      
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}` 
        },
        body: JSON.stringify(body),
      });
      
      if (!response.ok) { const error = await response.json(); throw new Error(error.detail || "Submission failed"); }
      setResult(await response.json());
      toast.success(role === "journalist" ? "Article saved!" : "Gig posted!");
    } catch (error: any) { toast.error(error.message); }
    finally { setIsSubmitting(false); }
  };

  

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <Card>
        <CardHeader><CardTitle className="capitalize">{role === "journalist" ? "📝 Submit Article Draft" : "💼 Post a Gig / Pitch"}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {role === "journalist" ? (
              <>
                <div><label className="text-sm font-medium">Headline</label><Input value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Your article headline" required /></div>
                <div><label className="text-sm font-medium">Topic / Beat</label><Input value={beat} onChange={(e) => setBeat(e.target.value)} placeholder="e.g., Politics, Tech" /></div>
                <div><label className="text-sm font-medium">Article Content</label><Textarea value={content} onChange={(e) => setContent(e.target.value)} placeholder="Paste draft here..." className="min-h-[120px]" required /></div>
                <div><label className="text-sm font-medium">Why this story?</label><Textarea value={editorialPurpose} onChange={(e) => setEditorialPurpose(e.target.value)} placeholder="Explain why this matters..." className="min-h-[80px]" /></div>
                <div><label className="text-sm font-medium">Target Publication</label><Input value={targetPublication} onChange={(e) => setTargetPublication(e.target.value)} placeholder="e.g., The Guardian" /></div>
              </>
            ) : (
              <>
                <div><label className="text-sm font-medium">Gig / Pitch Title</label><Input value={gigTitle} onChange={(e) => setGigTitle(e.target.value)} placeholder="What are you offering?" required /></div>
                <div><label className="text-sm font-medium">Topic / Niche</label><Input value={niche} onChange={(e) => setNiche(e.target.value)} placeholder="e.g., investigative, feature" /></div>
                <div><label className="text-sm font-medium">Description</label><Textarea value={gigDescription} onChange={(e) => setGigDescription(e.target.value)} placeholder="Describe your gig..." className="min-h-[100px]" required /></div>
                <div><label className="text-sm font-medium">Pitch Angle</label><Textarea value={pitchAngle} onChange={(e) => setPitchAngle(e.target.value)} placeholder="What makes this timely?" className="min-h-[80px]" /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="text-sm font-medium">Target Market</label><Input value={targetMarket} onChange={(e) => setTargetMarket(e.target.value)} placeholder="e.g., US, UK" /></div>
                  <div><label className="text-sm font-medium">Proposed Rate ($)</label><Input type="number" value={rate} onChange={(e) => setRate(e.target.value)} placeholder="500" /></div>
                </div>
              </>
            )}
            <Button type="submit" className="w-full" disabled={isSubmitting}>{isSubmitting ? "Submitting..." : (role === "journalist" ? "Submit Article Draft" : "Post Gig")}</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Zap className="h-5 w-5 text-purple-600" /> Results</CardTitle></CardHeader>
        <CardContent>
          {!result && !isSubmitting && <div className="text-center text-slate-500 py-12">Submit to see results here.</div>}
          {isSubmitting && <div className="text-center text-slate-500 py-12 animate-pulse">Saving and analyzing...</div>}
          {result?.detail && (<div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">{String(result.detail)}</div>)}
                {result && result.bias_analysis && (
            <div className="space-y-4">
              <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-sm text-green-800 font-medium">✅ {role === "journalist" ? "Article saved!" : "Gig posted!"}</p>
                <p className="text-xs text-green-700 mt-1">ID: {result.id}</p>
              </div>
              {result.bias_report && (
                <>
                  <div className="p-4 bg-slate-100 rounded-lg">
                    <h3 className="font-semibold mb-2">Bias Risk Score</h3>
                    <div className="flex items-center gap-4">
                      <span className={`text-3xl font-bold ${result.bias_report.risk_level === "HIGH" ? "text-red-600" : result.bias_report.risk_level === "MEDIUM" ? "text-yellow-600" : "text-green-600"}`}>{result.bias_report.bias_risk_score}/100</span>
                      <span className="text-sm font-medium px-2 py-1 rounded bg-white border">{result.bias_report.risk_level} RISK</span>
                    </div>
                  </div>
                  <div><p className="text-sm text-slate-600">Subjectivity: {result.bias_report.subjectivity_score}</p><p className="text-sm text-slate-600">Polarity: {result.bias_report.polarity_score}</p></div>
                  {result.bias_report.flagged_subjective_phrases?.length > 0 && (
                    <div><h3 className="font-semibold mb-2 text-red-600">Flagged Phrases</h3><div className="flex flex-wrap gap-2">{result.bias_report.flagged_subjective_phrases.map((phrase: string, idx: number) => (<span key={idx} className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full">{phrase}</span>))}</div></div>
                  )}
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function HypothesisDashboard({ token }: { token: string | null }) {
  const [selectedTopic, setSelectedTopic] = useState("tech");
  const [analysis, setAnalysis] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [topics, setTopics] = useState<any[]>([]);

  useEffect(() => { 
    if (token) fetchTopics(); 
  }, [token]);

  useEffect(() => { 
    if (token && selectedTopic) analyzeTopic(selectedTopic); 
  }, [selectedTopic, token]);

  const fetchTopics = async () => {
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
      console.log("🔍 Fetching topics from:", `${API_URL}/api/hypothesis/topics`);
      const response = await fetch(`${API_URL}/api/hypothesis/topics`);
      console.log("📡 Topics response status:", response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log("✅ Topics data received:", data);
        const topicList = data.topics || [];
        setTopics(topicList);
        
        // Safely set the first topic if "tech" isn't in the list
        if (topicList.length > 0 && !topicList.find((t: any) => t.slug === selectedTopic)) {
          setSelectedTopic(topicList[0].slug);
        }
      } else {
        console.error("❌ Topics fetch failed:", await response.text());
      }
    } catch (error) { 
      console.error("❌ Failed to fetch topics", error); 
    }
  };

  const analyzeTopic = async (topic: string) => {
    if (!token) return;
    setIsLoading(true);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
      console.log("🔍 Analyzing topic:", topic);
      console.log("🔑 EXACT TOKEN BEING SENT:", token);
      console.log("🔑 EXACT HEADER:", `Bearer ${token}`);
      const freshToken = localStorage.getItem("token");
      console.log("🔑 FRESH TOKEN LENGTH:", freshToken ? freshToken.length : "NULL");
      const response = await fetch(`${API_URL}/api/hypothesis/analyze/${topic}`, {
        headers: { "Authorization": `Bearer ${freshToken}` } 
      });
      console.log("📡 Analysis response status:", response.status);
      
      if (response.ok) {
        const data = await response.json();
        console.log("✅ Analysis data received:", data);
        setAnalysis(data);
      } else {
        console.error("❌ Analysis fetch failed:", await response.text());
      }
    } catch (error) { 
      console.error("❌ Failed to analyze topic", error); 
    } finally { 
      setIsLoading(false); 
    }
  };

  

  const prob = analysis?.probability_positive || 50;
  const statusColor = prob >= 70 ? "bg-emerald-500" : prob >= 55 ? "bg-blue-500" : prob >= 45 ? "bg-amber-500" : "bg-red-500";

  return (
    <div className="space-y-4 font-sans">
      <div className="flex items-center justify-between border-b pb-3">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2"><TrendingUp className="h-4 w-4 text-blue-600" /> TranslucentNow Predictive Assessment</h2>
        <div className="flex flex-wrap gap-2">
          {topics.length === 0 ? <span className="text-xs text-slate-400">Loading topics...</span> : topics.map((topic) => (
            <button key={topic.slug} onClick={() => setSelectedTopic(topic.slug)} className={`px-3 py-1 text-xs font-semibold rounded transition-all ${selectedTopic === topic.slug ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{topic.name}</button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-sm text-slate-500 animate-pulse">Processing 1,000 simulations...</div>
      ) : analysis ? (
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-12 md:col-span-8 border border-slate-200 rounded p-4 bg-white">
            <div className="flex justify-between items-start mb-2">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">The TranslucentNow Take</p>
                <h3 className="text-xl font-bold flex items-center gap-2 mt-1"><span className={`w-2.5 h-2.5 rounded-full ${statusColor}`}></span><span className="uppercase">{analysis.outcome || "NEUTRAL"} OUTLOOK</span></h3>
              </div>
            </div>
            <p className="text-sm text-slate-600 mt-2">{analysis.summary || "Analysis complete."}</p>
          </div>
          <div className="col-span-12 md:col-span-4 border border-slate-200 rounded p-4 bg-white">
            <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-2">Confidence</p>
            <div className="text-3xl font-bold text-slate-900">{prob}%</div>
            <div className="w-full bg-slate-200 rounded-full h-2.5 mt-2">
              <div className={`h-2.5 rounded-full ${statusColor}`} style={{ width: `${prob}%` }}></div>
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-12 text-sm text-slate-500">Select a topic to begin analysis.</div>
      )}
    </div>
  );
}


function SportsIntelligence({ token, externalLeague }: { token: string | null; externalLeague?: string }) {
  const [trending, setTrending] = useState<any[]>([]);
  const [leagues, setLeagues] = useState<any[]>([]);
  const [sel, setSel] = useState(externalLeague || "nfl");
  useEffect(() => { if (externalLeague) setSel(externalLeague); }, [externalLeague]);
  const [dive, setDive] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<"teams" | "players">("teams");

  const API = process.env.NEXT_PUBLIC_API_URL || "";
  
  useEffect(() => {
    fetch(`${API}/api/sports/leagues`).then(r=>r.ok?r.json():{leagues:[]}).then(d=>setLeagues(d.leagues||[])).catch(()=>{});
    fetch(`${API}/api/sports/trending`).then(r=>r.ok?r.json():{items:[]}).then(d=>setTrending(d.items||[])).catch(()=>{});
  }, []);

  useEffect(() => {
    setLoading(true);
    fetch(`${API}/api/sports/deepdive/${sel}`).then(r=>r.ok?r.json():null).then(setDive).catch(()=>{}).finally(()=>setLoading(false));
  }, [sel]);

  

  return (
    <div className="space-y-5">
      {/* TRENDING NOW */}
      <div className="border border-slate-200 rounded p-4 bg-white">
        <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-3">Trending Now — Signal &amp; Noise</p>
        <div className="flex gap-3 overflow-x-auto pb-2">
          {trending.length === 0 ? (
            <span className="text-xs text-slate-400">Loading trending…</span>
          ) : (
            trending.map((t,i)=>(
              <a key={i} href={t.link} target="_blank" rel="noopener noreferrer"
                 className="min-w-[240px] max-w-[240px] shrink-0 border border-slate-200 rounded p-3 bg-slate-50 hover:bg-white transition">
                <span className="text-[9px] font-bold uppercase text-blue-600">{t.league}</span>
                <p className="text-xs font-semibold text-slate-900 line-clamp-2 mt-1">{t.title}</p>
                <p className="text-[10px] text-slate-500 mt-1">{t.source}</p>
              </a>
            ))
          )}
        </div>
      </div>

      {/* DEEP DIVE */}
      <div className="border border-slate-200 rounded p-4 bg-white">
        <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
          <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">Team & Player Deep Dive</p>
          <div className="flex flex-wrap gap-1">
            {leagues.map(l=>(
              <button key={l.slug} onClick={()=>setSel(l.slug)}
                className={`px-2 py-1 text-[10px] font-bold rounded ${sel===l.slug?"bg-slate-900 text-white":"bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
                {l.name}
              </button>
            ))}
          </div>
        </div>


        {/* NEW: CONVERSATIONAL SUMMARY BANNER */}
        {dive && dive.summary && (
          <div className="bg-amber-50 border-l-4 border-amber-400 p-3 mb-4 rounded-r">
            <p className="text-[10px] font-bold uppercase text-amber-700 mb-1">The Gist</p>
            <p className="text-sm text-slate-800 italic">{dive.summary}</p>
          </div>
        )}

        <div className="flex gap-2 mb-4 border-b border-slate-200 pb-2">
          <button onClick={()=>setViewMode("teams")} className={`px-3 py-1 text-xs font-bold rounded ${viewMode==="teams"?"bg-blue-600 text-white":"bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>Teams</button>
          <button onClick={()=>setViewMode("players")} className={`px-3 py-1 text-xs font-bold rounded ${viewMode==="players"?"bg-blue-600 text-white":"bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>Players</button>
        </div>
        
        {loading ? (
          <div className="text-xs text-slate-500 animate-pulse">Pulling {dive?.league||sel} data…</div>
        ) : dive ? (
          <div className="space-y-5">
            {viewMode === "teams" && <SportsMacroPanel league={sel} />}
            <div className="grid md:grid-cols-2 gap-4">
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-500 mb-2">Latest News</p>
              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                {dive.headlines && dive.headlines.length > 0 ? dive.headlines.map((h: any, i: number)=>(
                  <a key={i} href={h.link} target="_blank" rel="noopener noreferrer" className="block text-xs font-semibold text-slate-800 hover:text-blue-600 line-clamp-2">{h.title}</a>
                )) : <span className="text-xs text-slate-400">No recent news.</span>}
              </div>
            </div>

            <div>
              {viewMode === "teams" ? (
                <>
                  <p className="text-[10px] font-bold uppercase text-slate-500 mb-2">Standings / Records</p>
                  <div className="space-y-1 max-h-[260px] overflow-y-auto pr-1">
                    {dive.records && dive.records.length > 0 ? dive.records.map((r: any, i: number)=>(
                      <div key={i} className="flex justify-between text-xs border-b border-slate-100 py-1">
                        <span className="text-slate-800">{r.team}</span>
                        <span className="font-mono font-bold text-slate-600">{r.record || "—"}</span>
                      </div>
                    )) : <span className="text-xs text-slate-400">No records available (offseason).</span>}
                  </div>
                </>
              ) : (
                <>
                  <p className="text-[10px] font-bold uppercase text-slate-500 mb-2">Top Teams & Narrative Drivers</p>
                  <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                    {dive.drivers && dive.drivers.length > 0 ? dive.drivers.map((d: any, i: number)=>(
                      <div key={i} className="p-3 bg-slate-50 rounded border border-slate-200">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs font-bold text-slate-900">{d.team}</span>
                          <span className="text-[10px] font-mono font-bold text-emerald-600">{d.record}</span>
                        </div>
                        <p className="text-[10px] text-blue-600 font-semibold uppercase tracking-wide">Driver: {d.player}</p>
                        <p className="text-[10px] text-slate-600 mt-1 italic line-clamp-2">"{d.context}"</p>
                      </div>
                    )) : <span className="text-xs text-slate-400">No top team drivers identified in today's headlines.</span>}
                  </div>
                </>
              )}
            </div>
          </div>
          </div>
        ) : (
          <div className="text-xs text-slate-400">Select a league to view data.</div>
        )}
      </div>
    </div>
  );
}

function HypothesisTicker({
  token,
  onSelectTopic,
  position = "top",
}: {
  token: string | null;
  onSelectTopic?: (slug: string) => void;
  position?: "top" | "bottom";
}) {
  const [items, setItems] = useState<
    { symbol: string; slug: string; metric_badge?: string; label: string; prob?: number }[]
  >([
    { symbol: "S&P 500", slug: "sp-500", metric_badge: "LIVE", label: "Large-Cap Equity Trajectory & Earnings Breadth", prob: 58 },
    { symbol: "RATES & FED", slug: "rates-fed", metric_badge: "SOFR", label: "FOMC Policy Path, Front-End Yields & Liquidity", prob: 54 },
    { symbol: "HOUSING", slug: "housing", metric_badge: "30Y MTG", label: "Mortgage Spreads, Inventory & Metro Price Velocity", prob: 51 },
    { symbol: "INFLATION & CPI", slug: "inflation-cpi", metric_badge: "CORE CPI", label: "Goods vs. Shelter Disinflation & Retailer Pass-Through", prob: 53 },
    { symbol: "NASDAQ", slug: "nasdaq", metric_badge: "TECH", label: "AI Capex Momentum, Mega-Cap Multiples & Cloud Growth", prob: 60 },
  ]);

  useEffect(() => {
    let retryTimer: ReturnType<typeof setTimeout> | null = null;
    const loadTicker = async () => {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
      try {
        const res = await fetch(`${API_URL}/api/hypothesis/ticker-stream`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const list = Array.isArray(data?.items) ? data.items : [];
        if (list.length > 0) {
          setItems(list);
        } else {
          retryTimer = setTimeout(loadTicker, 5000);
        }
      } catch (err) {
        console.error("Failed to load hypothesis ticker, retrying in 5s:", err);
        retryTimer = setTimeout(loadTicker, 5000);
      }
    };

    loadTicker();
    const interval = setInterval(loadTicker, 120000);
    return () => {
      clearInterval(interval);
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [token]);

  const [isPaused, setIsPaused] = useState(false);
  const [hoveredItem, setHoveredItem] = useState<any | null>(null);
  const [inspectedItem, setInspectedItem] = useState<any | null>(null);
  const [ageRange, setAgeRange] = useState<"18_24" | "25_34" | "35_49" | "50_plus">("25_34");
  const [geoCity, setGeoCity] = useState<string>("US National");
  const [briefCache, setBriefCache] = useState<
    Record<string, { summary: string; age_geo_impacts: Record<string, string> }>
  >({});

  useEffect(() => {
    const syncCity = () => {
      try {
        const raw = localStorage.getItem("nexus_geo_cache");
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed?.city) setGeoCity(String(parsed.city));
        }
      } catch {}
    };
    syncCity();
    window.addEventListener("nexus_geo_updated", syncCity);
    return () => window.removeEventListener("nexus_geo_updated", syncCity);
  }, []);

  const activePreviewItem = inspectedItem || hoveredItem;
  const activeBriefKey = activePreviewItem
    ? `${String(activePreviewItem.symbol || "")}:${String(activePreviewItem.metric_badge || "")}:${geoCity}`
    : "";

  useEffect(() => {
    if (!activePreviewItem || !activeBriefKey || briefCache[activeBriefKey]) return;
    let cancelled = false;
    fetch("/api/hypothesis/signal-brief", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        symbol: String(activePreviewItem.symbol || ""),
        slug: String(activePreviewItem.slug || ""),
        metric_badge: String(activePreviewItem.metric_badge || ""),
        label: String(activePreviewItem.label || ""),
        prob: typeof activePreviewItem.prob === "number" ? activePreviewItem.prob : 52,
        city: geoCity,
      }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!cancelled && d && typeof d.summary === "string" && d.age_geo_impacts) {
          setBriefCache((prev) => ({
            ...prev,
            [activeBriefKey]: { summary: d.summary.trim(), age_geo_impacts: d.age_geo_impacts },
          }));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activePreviewItem, activeBriefKey, geoCity, briefCache]);

  const getSignalView = (item: any) => {
    const key = `${String(item.symbol || "")}:${String(item.metric_badge || "")}:${geoCity}`;
    const hit = briefCache[key];
    const fallbackImpacts: Record<string, string> = {
      "18_24": `In ${geoCity}, live SOFR and Core CPI levels directly shape starter apartment rent renewals, entry-level hiring budgets, and auto or student loan rates.`,
      "25_34": `In ${geoCity}, 30-year mortgage spreads widen the rent-vs-buy gap for first-time buyers while cash savings yields and job growth track Fed policy.`,
      "35_49": `In ${geoCity}, borrowing costs and goods inflation influence home equity lock-in, household retail budgets, and mid-career compensation.`,
      "50_plus": `In ${geoCity}, elevated short-term rates lift money-market and fixed-income yields while low-rate homeowners stay insulated from mortgage resets.`,
    };
    return {
      summary:
        hit?.summary ||
        `${String(item.symbol || "This signal")} tracks how real-time price and borrowing pressures are spreading across retail (XRT), housing, energy, and credit—showing whether a shift is isolated or broad-based.`,
      impact: hit?.age_geo_impacts?.[ageRange] || fallbackImpacts[ageRange],
    };
  };
  const boundedItems = items.slice(0, 12);
  const loopItems = [...boundedItems, ...boundedItems];
  const positionClasses =
    position === "bottom"
      ? "fixed bottom-0 left-0 right-0 z-30 border-t pb-[max(0.5rem,env(safe-area-inset-bottom))]"
      : "sticky top-0 z-40 border-b";

  return (
    <>
      {inspectedItem && (
        <div
          className="fixed inset-0 z-[115] flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-xs p-3 sm:p-4"
          onClick={() => setInspectedItem(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 text-slate-100 p-5 shadow-2xl space-y-3.5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-400">
                    [{String(inspectedItem.symbol)}]
                  </span>
                  {inspectedItem.metric_badge && (
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-sky-300 font-mono text-[11px] font-bold max-w-[185px] truncate">
                      {String(inspectedItem.metric_badge)}
                    </span>
                  )}
                  {typeof inspectedItem.prob === "number" && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono text-[11px] font-bold shrink-0 whitespace-nowrap">
                      {inspectedItem.prob}% Signal
                    </span>
                  )}
                </div>
                <h4 className="text-sm sm:text-base font-bold text-white leading-snug">
                  {String(inspectedItem.label)}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setInspectedItem(null)}
                className="text-slate-400 hover:text-white p-1 text-lg leading-none"
                aria-label="Close signal preview"
              >
                &times;
              </button>
            </div>

            <div className="space-y-3">
              <p className="text-xs text-slate-300 leading-relaxed">
                {getSignalView(inspectedItem).summary}
              </p>
              <div className="pt-2 border-t border-slate-700 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-400">
                    📍 {geoCity}
                  </span>
                  <span className="text-[10px] text-slate-400">Click pill for full model →</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {(
                    [
                      { id: "18_24", label: "18–24" },
                      { id: "25_34", label: "25–34" },
                      { id: "35_49", label: "35–49" },
                      { id: "50_plus", label: "50+" },
                    ] as const
                  ).map((ag) => (
                    <button
                      key={ag.id}
                      type="button"
                      onClick={() => setAgeRange(ag.id)}
                      className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold transition ${ageRange === ag.id ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
                    >
                      {ag.label}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-200 bg-slate-800/60 border border-slate-700 rounded-lg p-2.5 leading-relaxed">
                  {getSignalView(inspectedItem).impact}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  const slug = inspectedItem.slug || "sp-500";
                  setInspectedItem(null);
                  onSelectTopic?.(slug);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition text-center"
              >
                Open Full Hypothesis Model &rarr;
              </button>
              <button
                type="button"
                onClick={() => setInspectedItem(null)}
                className="py-2.5 px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {hoveredItem && !inspectedItem && position === "bottom" && (
        <div
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => {
            setHoveredItem(null);
            setIsPaused(false);
          }}
          className="hidden sm:block fixed bottom-12 left-4 right-4 max-w-xl mx-auto z-40 rounded-2xl bg-slate-900/95 backdrop-blur-md border border-slate-700/90 text-slate-100 p-4 shadow-2xl space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono font-bold text-sky-400">
                [{String(hoveredItem.symbol)}]
              </span>
              {hoveredItem.metric_badge && (
                <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-bold text-slate-300">
                  {String(hoveredItem.metric_badge)}
                </span>
              )}
            </div>
            <span className="text-[10px] font-mono text-sky-300">📍 {geoCity}</span>
          </div>
          <div className="text-[10px] text-slate-400">Click pill for full model →</div>
          <p className="text-xs text-slate-200 leading-relaxed">
            {getSignalView(hoveredItem).summary}
          </p>
          <div className="flex flex-wrap gap-1">
            {(
              [
                { id: "18_24", label: "18–24" },
                { id: "25_34", label: "25–34" },
                { id: "35_49", label: "35–49" },
                { id: "50_plus", label: "50+" },
              ] as const
            ).map((ag) => (
              <button
                key={ag.id}
                type="button"
                onClick={() => setAgeRange(ag.id)}
                className={`px-2 py-0.5 rounded-full font-mono text-[10px] font-bold transition ${ageRange === ag.id ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-300 hover:bg-slate-700"}`}
              >
                {ag.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-200 bg-slate-800/60 border border-slate-700 rounded-lg p-2.5 leading-relaxed">
            {getSignalView(hoveredItem).impact}
          </p>
        </div>
      )}
      <div
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => {
          setIsPaused(false);
          setHoveredItem(null);
        }}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setTimeout(() => setIsPaused(false), 2000)}
        className={`${positionClasses} w-full overflow-hidden bg-slate-950 text-slate-100 border-slate-800 pt-2 select-none`}
      >
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            title="Tap to pause or resume live ticker"
            className="shrink-0 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] sm:text-xs font-bold uppercase tracking-wider px-2.5 sm:px-3 py-1 mx-2 rounded inline-flex items-center gap-1.5 transition"
          >
            <span className={isPaused ? "text-amber-300" : "text-emerald-300"}>
              {isPaused ? "❚❚" : "●"}
            </span>
            <span className="sm:hidden">Signals</span>
            <span className="hidden sm:inline">Translucent Hypothesis</span>
          </button>
          <div className="overflow-hidden flex-1">
            <div
              style={{ animationPlayState: isPaused ? "paused" : "running", animationDuration: `${Math.max(120, items.length * 7)}s` }}
              className="animate-nexus-marquee gap-5 sm:gap-8 items-center"
            >
              {loopItems.map((item, idx) => (
                <button
                  key={`${item.symbol}-${idx}`}
                  type="button"
                  onMouseEnter={() => setHoveredItem(item)}
                  onFocus={() => setHoveredItem(item)}
                  onClick={() => {
                    setHoveredItem(null);
                    setInspectedItem(item);
                  }}
                  className="inline-flex items-center gap-1.5 sm:gap-2 text-xs py-0.5 hover:text-indigo-300 active:scale-[0.98] transition whitespace-nowrap"
                >
                  <span className="font-bold uppercase text-indigo-400">
                    [{String(item.symbol)}]
                  </span>
                  {item.metric_badge && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 font-mono text-[10px] font-bold">
                      {String(item.metric_badge)}
                    </span>
                  )}
                  <span className="text-slate-200 max-w-[185px] sm:max-w-md truncate">
                    {String(item.label)}
                  </span>
                  {typeof item.prob === "number" && (
                    <span className="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400 font-mono text-[10px]">
                      {item.prob}%
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export default function AppPage() {
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [news, setNews] = useState<any[]>([]);
  const [isLoadingNews, setIsLoadingNews] = useState(true);
  const [weather, setWeather] = useState<any>(null);
  const [geoData, setGeoData] = useState<any>(null);
  
  const [text, setText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<any>(null);

  const [isLogin, setIsLogin] = useState(true);
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authRole, setAuthRole] = useState("user");
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isAskOpen, setIsAskOpen] = useState(false);
  const [askCredits, setAskCredits] = useState(15);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [userRole, setUserRole] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [activeTab, setActiveTab] = useState("home");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [showMetroExplorer, setShowMetroExplorer] = useState(false);
  const [showBiasGuide, setShowBiasGuide] = useState(false);
  const [threeHourBucket, setThreeHourBucket] = useState(0);
  const [sportsTargetLeague, setSportsTargetLeague] = useState("nfl");
  const [sportsIndex, setSportsIndex] = useState<any[]>([]);
  const categories = ["All", "Economy", "Rates & Fed", "Markets", "Tech", "Housing", "World", "Entertainment", "Community Events"];

  useEffect(() => {
    setThreeHourBucket(Math.floor(Date.now() / (3 * 3600 * 1000)));
    const savedToken = localStorage.getItem("token");
    const savedRole = localStorage.getItem("role");
    if (savedToken) { setToken(savedToken); setRole(savedRole); }
    fetchNews();
    fetchWeather();
    (async () => {
      try {
        const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
        const [lRes, tRes] = await Promise.all([
          fetch(`${API_URL}/api/sports/leagues`),
          fetch(`${API_URL}/api/sports/trending`)]);
        const lData = lRes.ok ? await lRes.json() : { leagues: [] };
        const tData = tRes.ok ? await tRes.json() : { items: [] };
        const sportAliases: Record<string, string> = {
          nfl: "football quarterback touchdown super bowl chiefs broncos vikings giants eagles cowboys patriots",
          nba: "basketball hoops dunk playoffs nuggets lakers celtics warriors curry lebron",
          mlb: "baseball home run pitcher yankees dodgers cubs red sox",
          nhl: "hockey stanley cup puck avalanche oilers rangers",
          soccer: "soccer football premier league epl goal arsenal liverpool man city",
          tennis: "tennis grand slam wimbledon atp wta djokovic alcaraz",
          golf: "golf pga masters liv mcilroy scheffler",
          ufc: "ufc mma octagon fight knockout",
          wnba: "wnba womens basketball liberty aces fever",
          f1: "f1 formula 1 car racing grand prix motorsport verstappen hamilton",
        };
        const liveLeagues = (lData.leagues || []).map((lg: any) => ({
          key: `${lg.slug} ${lg.name} ${sportAliases[lg.slug] || ""}`.toLowerCase(),
          label: `${lg.name} — Live Standings, Trajectory & Scouting`,
          tab: "sports",
          league: lg.slug,
          badge: lg.name,
        }));
        const liveTrending = (tData.items || []).map((it: any) => ({
          key: `${it.title || ""} ${it.league || ""}`.toLowerCase(),
          label: it.title,
          tab: "sports",
          league: (it.league || "nfl").toLowerCase().replace("/mma", ""),
          badge: `${it.league || "Sports"} Live`,
        }));
        setSportsIndex([...liveLeagues, ...liveTrending]);
      } catch {}
    })();
  }, []);

  const fetchNews = async (overrideCity?: string) => {
    try {
      const cachedNews = localStorage.getItem("nexus_news_cache");
      if (cachedNews) {
        const parsed = JSON.parse(cachedNews);
            if (Date.now() - (parsed.ts || 0) > 3600000) { localStorage.removeItem("nexus_weather_v3"); throw new Error("stale"); }
        if (Array.isArray(parsed) && parsed.length > 0) {
          setNews(parsed);
          setIsLoadingNews(false);
        }
      }
    } catch {}
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
      let city = overrideCity || "Denver";
      try {
        const cached = localStorage.getItem("nexus_geo_cache");
        if (cached) {
          const parsed = JSON.parse(cached);
          if (parsed?.city) city = parsed.city;
        }
      } catch {}
      const response = await fetch(`${API_URL}/api/news/feed?city=${encodeURIComponent(city)}`);
      if (response.ok) {
        const articles = (await response.json()).articles || [];
        setNews(
          articles.slice(0, 60).map((a: any) => ({
            ...a,
            summary: typeof a?.summary === "string" ? a.summary.slice(0, 280) : "",
          }))
        );
        try { localStorage.setItem("nexus_news_cache", JSON.stringify(articles.slice(0, 80))); } catch {}
      }
    } catch (error) { console.error("Failed to fetch news", error); }
    finally { setIsLoadingNews(false); }
  };

  const fetchWeather = async () => {
    let lat = 39.7392, lon = -104.9903, city = "Denver", region = "CO";
    let hasFreshGeo = false;

    try {
      const cached = localStorage.getItem("nexus_geo_cache");
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.lat && parsed?.lon && parsed?.city && Date.now() - parsed.ts < 6 * 3600 * 1000) {
          lat = parsed.lat;
          lon = parsed.lon;
          city = parsed.city;
          region = parsed.region || "";
          hasFreshGeo = true;
        }
      }
    } catch {}

    if (!hasFreshGeo) {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
      let resolved = false;
      try {
        const gRes = await fetch(`${API_URL}/api/geo/ip/current`);
        if (gRes.ok) {
          const g = await gRes.json();
          if (g?.latitude && g?.longitude && g?.city) {
            lat = Number(g.latitude);
            lon = Number(g.longitude);
            city = String(g.city);
            region = String(g.region_code || g.region || "");
            resolved = true;
          }
        }
      } catch {}

      if (!resolved) {
        try {
          const bRes = await fetch("https://ipwho.is");
          if (bRes.ok) {
            const b = await bRes.json();
            if (b?.success && b?.latitude && b?.longitude && b?.city) {
              lat = Number(b.latitude);
              lon = Number(b.longitude);
              city = String(b.city);
              region = String(b.region_code || "");
              resolved = true;
            }
          }
        } catch {}
      }

      if (resolved) {
        try {
          localStorage.setItem("nexus_geo_cache", JSON.stringify({ city, region, lat, lon, ts: Date.now() }));
          window.dispatchEvent(new Event("nexus_geo_updated"));
        } catch {}
        if (city.toLowerCase() !== "denver") {
          fetchNews(city);
        }
      }
    }

    setGeoData({ city, region, lat, lon });

    try {
      const base = atob("aHR0cHM6Ly9hcGkub3Blbi1tZXRlby5jb20vdjEvZm9yZWNhc3Q=");
      const params = new URLSearchParams({
        latitude: String(lat),
        longitude: String(lon),
        current: "temperature_2m,weather_code",
        hourly: "temperature_2m,precipitation_probability,weather_code",
        daily: "weather_code,temperature_2m_max,temperature_2m_min,apparent_temperature_max,apparent_temperature_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max,uv_index_max,sunrise,sunset",
        temperature_unit: "fahrenheit",
        wind_speed_unit: "mph",
        precipitation_unit: "inch",
        timezone: "auto",
      });
      const wRes = await fetch(`${base}?${params.toString()}`);
      if (wRes.ok) {
        const wData = await wRes.json();
        setWeather(wData);
        try {
          
        } catch {}
      }
    } catch (e) {
      console.error("Weather fetch error", e);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAuthLoading(true);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
      const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";
      const payload = isLogin
        ? { email: authEmail, password: authPassword }
        : { email: authEmail, password: authPassword, role: authRole };
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.detail || "Authentication failed.");
      }
      const data = await response.json();
      if (data.access_token) {
        localStorage.setItem("token", data.access_token);
        const userRole = data.role || authRole || "user";
        localStorage.setItem("role", userRole);
        setToken(data.access_token);
        setRole(userRole);
        setOpen(false);
        toast.success(isLogin ? "Welcome back!" : "Account created!");
      }
    } catch (err: any) {
      toast.error(err.message || "Authentication failed.");
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    setToken(null);
    setRole(null);
    toast.success("Logged out");
  };

  const handleAnalyze = async () => {
    if (text.trim().length < 10) { toast.error("Please enter at least 10 characters or a valid URL."); return; }
    setIsAnalyzing(true); setResult(null);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
      const freshToken = localStorage.getItem("token") || token;
      const isUrl = text.trim().startsWith("http://") || text.trim().startsWith("https://");
      const endpoint = isUrl ? "/api/analyze/url" : "/api/analyze/text";
      const body = isUrl ? { url: text.trim(), use_llm: true } : { text: text.trim(), use_llm: true, scenario_type: "general" };
      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(freshToken ? { Authorization: `Bearer ${freshToken}` } : {}),
        },
        body: JSON.stringify(body),
      });
      if (!response.ok) { const err = await response.json(); throw new Error(err.detail || "Analysis failed."); }
      setResult(await response.json());
      toast.success(isUrl ? "Article analyzed!" : "Text analyzed!");
    } catch (error: any) { toast.error(error.message); } finally { setIsAnalyzing(false); }
  };

  const HARD_NEWS_CATS = new Set(["economy", "rates & fed", "markets", "tech", "world", "housing"]);
  const filteredNews = news.filter((article) => {
    const catLower = (article.category || "").toLowerCase();
    const q = searchQuery.trim().toLowerCase().replace(/^\$/, "");
    if (q) {
      const hay = `${article.title || ""} ${article.summary || ""} ${article.source || ""} ${article.category || ""} ${article.local_city || ""} ${(article.tickers || []).join(" ")}`.toLowerCase();
      return hay.includes(q);
    }
    if (selectedCategory === "All") {
      return HARD_NEWS_CATS.has(catLower);
    }
    return catLower === selectedCategory.toLowerCase();
  });

  const STATIC_INDEX = [
    { key: "game games sports league leagues team teams schedule scoreboard injury injuries", label: "Sports Intelligence — All 10 Leagues, Teams & Game Projections", tab: "sports", league: "nfl", badge: "Sports" },
    { key: "construction industrials vs retail sector comparison manufacturing", label: "Construction & Industrials vs. Retail — Ask AI & Macro Comparison", tab: "macro", badge: "Sectors" },
    { key: "bonds fixed income treasury yields 10y sofr duration credit", label: "Bonds & Fixed Income — Treasury Yields, SOFR & Rate Sensitivity", tab: "macro", badge: "Fixed Income" },
    { key: "akron buffalo austin phoenix boston charlotte metro compare cities", label: "City vs. City Housing & Income Studio (Akron vs. Buffalo, Denver vs. NY)", tab: "seo-social", badge: "Metros" },
    { key: "nfl football game quarterback touchdown chiefs broncos vikings giants", label: "NFL [Football] — Team Trajectory & Division Stats", tab: "sports", league: "nfl", badge: "NFL" },
    { key: "nba basketball hoops playoffs nuggets lakers celtics", label: "NBA [Basketball] — Team Trajectory & Division Stats", tab: "sports", league: "nba", badge: "NBA" },
    { key: "mlb baseball yankees dodgers home run", label: "MLB [Baseball] — Team Trajectory & Division Stats", tab: "sports", league: "mlb", badge: "MLB" },
    { key: "nhl hockey stanley cup avalanche rangers", label: "NHL [Hockey] — Team Trajectory & Division Stats", tab: "sports", league: "nhl", badge: "NHL" },
    { key: "soccer premier league epl arsenal liverpool", label: "Soccer [Premier League / Teams] — Trajectory & Stats", tab: "sports", league: "soccer", badge: "Soccer" },
    { key: "tennis atp wta grand slam wimbledon", label: "Tennis [ATP / WTA] — Rankings & Headlines", tab: "sports", league: "tennis", badge: "Tennis" },
    { key: "golf pga masters liv", label: "Golf [PGA Tour] — Leaderboard & Headlines", tab: "sports", league: "golf", badge: "Golf" },
    { key: "ufc mma fighting octagon", label: "UFC / MMA — Rankings & Fight Cards", tab: "sports", league: "ufc", badge: "UFC/MMA" },
    { key: "wnba womens basketball", label: "WNBA [Women's Basketball] — Standings & Stats", tab: "sports", league: "wnba", badge: "WNBA" },
    { key: "f1 formula 1 car racing motorsport grand prix", label: "F1 [Car Racing / Motorsport] — Standings & Telemetry", tab: "sports", league: "f1", badge: "F1 Racing" },
    { key: "nvda nvidia aapl apple msft tsla googl meta amzn tech ai", label: "Tech & Megacap Stocks (NVDA, AAPL, MSFT, TSLA) — Hypothesis", tab: "hypothesis", badge: "Stocks" },
    { key: "housing mortgage rates home prices case shiller", label: "Housing, 30-Yr Mortgage Rates & Case-Shiller Explorer", tab: "macro", badge: "Macro" },
    { key: "inflation cpi retail spending debt fed economy", label: "Inflation, Spending & Household Debt Explorer", tab: "macro", badge: "Macro" },
    { key: "world geopolitics oil gold europe", label: "World & Geopolitics — Cross-Asset Correlations", tab: "hypothesis", badge: "World" },
    { key: "rates fed fomc sofr interest rates treasury yields", label: "Rates & Fed — FOMC Policy, SOFR & Treasury Yields", tab: "news", cat: "Rates & Fed", badge: "Rates & Fed" },
    { key: "markets sp500 nasdaq index futures equities earnings", label: "Markets — S&P 500, Nasdaq & Index Futures", tab: "news", cat: "Markets", badge: "Markets" }];

  const qNorm = searchQuery.trim().toLowerCase().replace(/^\$/, "");
  const combinedIndex = [...sportsIndex, ...STATIC_INDEX];
  const matchedEntities = qNorm
    ? combinedIndex
        .filter((item) => item.key.includes(qNorm) || item.label.toLowerCase().includes(qNorm))
        .filter((v, i, arr) => arr.findIndex((x) => x.label === v.label) === i)
        .slice(0, 5)
    : [];
  const matchedHeadlines = qNorm ? filteredNews.slice(0, 4) : [];

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = searchQuery.trim();
    const q = raw.toLowerCase();
    if (!raw) { setActiveTab("news"); return; }
    if (q.startsWith("http://") || q.startsWith("https://") || raw.length > 55) {
      setText(raw);
      setActiveTab("analyzer");
      return;
    }
    if (/\b(nfl|nba|mlb|nhl|soccer|sports|broncos|nuggets|chiefs|lakers)\b/.test(q)) {
      setActiveTab("sports");
      return;
    }
    if (/\b(mortgage|inflation|fed|gdp|housing|recession|fallacy|macro)\b/.test(q)) {
      setActiveTab("macro");
      return;
    }
    if (/\b(hypothesis|world|predict|monte carlo)\b/.test(q)) {
      setActiveTab("hypothesis");
      return;
    }
    setActiveTab("news");
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <AboutModal isOpen={isAboutOpen} onClose={() => setIsAboutOpen(false)} />
      <LoginModal 
        isOpen={isLoginOpen} 
        onClose={() => setIsLoginOpen(false)} 
        onLoginSuccess={(role) => {
          setUserRole(role);
          setIsLoginOpen(false);
        }} 
      />
      
            <AskDataDrawer
        isOpen={isAskOpen}
        onClose={() => setIsAskOpen(false)}
        prefillQuery={searchQuery}
        onCreditsUpdate={setAskCredits}
      />
      <HypothesisTicker token={token} position="bottom" onSelectTopic={() => setActiveTab("hypothesis")} />
      <header className="border-b bg-white/95 backdrop-blur-xs px-3.5 sm:px-6 py-2.5 sm:py-3.5 sticky top-0 z-50 space-y-2.5 md:space-y-0">
        <div className="flex justify-between items-center gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button type="button" onClick={() => setActiveTab("home")} className="focus:outline-none truncate">
              <TranslucentLogo size={32} showWordmark={true} />
            </button>
            {role && <span className="hidden sm:inline-block px-2 py-0.5 bg-blue-100 text-blue-800 text-xs rounded-full capitalize shrink-0">{role}</span>}
          </div>

          <div className="hidden md:flex items-center gap-2 flex-1 max-w-lg mx-4">
            <form onSubmit={handleGlobalSearch} className="relative w-full">
              <Input
                type="text"
                inputMode="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => { setSearchQuery(e.target.value); setSearchFocused(true); }}
                placeholder="Search NFL, NBA, NVDA, Housing, or paste URL..."
                className="h-9 pr-8 text-xs rounded-full bg-slate-50 focus:bg-white"
              />
              {searchFocused && qNorm.length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden text-xs">
                  {matchedEntities.length > 0 && (
                    <div className="p-1.5 border-b border-slate-100">
                      <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Sports, Markets &amp; Topics</div>
                      {matchedEntities.map((ent: any, idx: number) => (
                        <button
                          key={idx}
                          type="button"
                          onMouseDown={() => {
                            if (ent.league) setSportsTargetLeague(ent.league);
                            setActiveTab(ent.tab);
                            if (ent.cat) { setSelectedCategory(ent.cat); setSearchQuery(""); }
                            setSearchFocused(false);
                          }}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-blue-50 flex items-center justify-between gap-2"
                        >
                          <span className="font-semibold text-slate-800 truncate">{ent.label}</span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">{ent.badge}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {matchedHeadlines.length > 0 && (
                    <div className="p-1.5 border-b border-slate-100">
                      <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Live News Matches ({filteredNews.length})</div>
                      {matchedHeadlines.map((art: any, idx: number) => (
                        <button
                          key={idx}
                          type="button"
                          onMouseDown={() => { setActiveTab("news"); setSearchFocused(false); }}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-50 block"
                        >
                          <span className="font-medium text-slate-900 line-clamp-1 block">{art.title}</span>
                          <span className="text-[10px] text-slate-500">{art.source} • {art.category}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="p-1.5 bg-slate-50/80">
                    <button
                      type="button"
                      onMouseDown={() => { setText(searchQuery.trim()); setActiveTab("analyzer"); setSearchFocused(false); }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-purple-50 text-purple-800 font-semibold flex items-center justify-between"
                    >
                      <span className="truncate">⚡ Run ML Bias &amp; Fact Audit on &ldquo;{searchQuery.trim()}&rdquo;</span>
                      <span className="text-[10px] font-bold shrink-0">ML Engine →</span>
                    </button>
                  </div>
                </div>
              )}
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold"
                  aria-label="Clear search"
                >
                  ×
                </button>
              )}
            </form>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen((v) => !v);
                setSearchFocused(true);
              }}
              aria-label="Toggle search"
              title="Search"
              className="md:hidden h-9 w-9 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 inline-flex items-center justify-center transition"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsAskOpen(true)}
              aria-label="Ask TranslucentNow AI"
              title="Ask TranslucentNow AI"
              className="relative h-9 w-9 rounded-full bg-gradient-to-br from-blue-600 to-sky-500 hover:from-blue-700 hover:to-sky-600 text-white shadow-xs ring-2 ring-blue-100 inline-flex items-center justify-center transition"
            >
              <Sparkles className="h-4 w-4" />
            </button>

            {token ? (
              <button
                type="button"
                onClick={handleLogout}
                title="Sign Out"
                aria-label="Sign Out"
                className="h-9 w-9 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold inline-flex items-center justify-center transition"
              >
                {(role || "U").slice(0, 1).toUpperCase()}
              </button>
            ) : (
              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <button
                    type="button"
                    title="Sign In / Register"
                    aria-label="Sign In"
                    className="h-9 w-9 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 inline-flex items-center justify-center transition"
                  >
                    <User className="h-4 w-4" />
                  </button>
                </DialogTrigger>
                <DialogContent>
                <DialogHeader><DialogTitle>{isLogin ? "Login to TranslucentNow" : "Create an Account"}</DialogTitle></DialogHeader>
                <form onSubmit={handleAuth} className="space-y-4 mt-4">
                  <Input type="email" placeholder="Email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} required />
                  <Input type="password" placeholder="Password" value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} required />
                  {!isLogin && (
                    <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={authRole} onChange={(e) => setAuthRole(e.target.value)}>
                      <option value="user">General User</option>
                      <option value="journalist">Journalist</option>
                      <option value="freelancer">Freelancer</option>
                    </select>
                  )}
                  <Button type="submit" className="w-full" disabled={isAuthLoading}>{isAuthLoading ? "Processing..." : (isLogin ? "Login" : "Register")}</Button>
                  <p className="text-center text-sm text-slate-500 cursor-pointer hover:underline" onClick={() => setIsLogin(!isLogin)}>
                    {isLogin ? "Need an account? Register" : "Already have an account? Login"}
                  </p>
                </form>
              </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        {mobileSearchOpen && (
          <div className="md:hidden space-y-1.5">
            <form onSubmit={handleGlobalSearch} className="relative w-full">
              <Input
                type="text"
                inputMode="search"
                autoFocus
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => { setSearchQuery(e.target.value); setSearchFocused(true); }}
                placeholder="Search tickers, Denver housing, NFL, or paste URL..."
                className="h-9 pr-8 text-base rounded-full bg-slate-100/90 border-slate-200 focus:bg-white"
              />
              {searchFocused && qNorm.length > 0 && (
                <div className="mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden text-xs">
                  {matchedEntities.length > 0 && (
                    <div className="p-1.5 border-b border-slate-100">
                      <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Leagues, Sectors &amp; Topics</div>
                      {matchedEntities.map((ent: any, idx: number) => (
                        <button
                          key={idx}
                          type="button"
                          onMouseDown={() => {
                            if (ent.league) setSportsTargetLeague(ent.league);
                            setActiveTab(ent.tab);
                            if (ent.cat) { setSelectedCategory(ent.cat); setSearchQuery(""); }
                            setSearchFocused(false);
                            setMobileSearchOpen(false);
                          }}
                          className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-blue-50 flex items-center justify-between gap-2"
                        >
                          <span className="font-semibold text-slate-800 truncate">{ent.label}</span>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">{ent.badge}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  {matchedHeadlines.length > 0 && (
                    <div className="p-1.5 border-b border-slate-100">
                      <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Live Headlines ({filteredNews.length})</div>
                      {matchedHeadlines.map((art: any, idx: number) => (
                        <button
                          key={idx}
                          type="button"
                          onMouseDown={() => { setActiveTab("news"); setSearchFocused(false); setMobileSearchOpen(false); }}
                          className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-50 block"
                        >
                          <span className="font-medium text-slate-900 line-clamp-1 block">{art.title}</span>
                          <span className="text-[10px] text-slate-500">{art.source} • {art.category}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="p-1.5 bg-slate-50/90 flex flex-col gap-1">
                    <button
                      type="button"
                      onMouseDown={() => { setIsAskOpen(true); setSearchFocused(false); setMobileSearchOpen(false); }}
                      className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-blue-50 text-blue-800 font-semibold flex items-center justify-between"
                    >
                      <span className="truncate">✨ Ask AI Agent about &ldquo;{searchQuery.trim()}&rdquo;</span>
                      <span className="text-[10px] font-bold shrink-0">AI →</span>
                    </button>
                    <button
                      type="button"
                      onMouseDown={() => { setText(searchQuery.trim()); setActiveTab("analyzer"); setSearchFocused(false); setMobileSearchOpen(false); }}
                      className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-purple-50 text-purple-800 font-semibold flex items-center justify-between"
                    >
                      <span className="truncate">⚡ Audit Framing on &ldquo;{searchQuery.trim()}&rdquo;</span>
                      <span className="text-[10px] font-bold shrink-0">Bias →</span>
                    </button>
                  </div>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setMobileSearchOpen(false);
                }}
                aria-label="Close mobile search"
                className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-800 text-sm font-bold"
              >
                ×
              </button>
            </form>

            <div className="flex flex-wrap gap-1.5 pb-1">
              {[
                { label: "30Y MTG", query: "Housing" },
                { label: "SOFR", query: "Rates & Fed" },
                { label: "$NVDA", query: "NVDA" },
                { label: "Denver", query: "Denver" },
                { label: "NFL", query: "NFL" },
              ].map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => {
                    setSearchQuery(chip.query);
                    setSearchFocused(true);
                  }}
                  className="px-2.5 py-1 rounded-full bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200/80 text-[11px] font-semibold whitespace-nowrap shrink-0"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </header>

      <main className="w-full max-w-[1680px] mx-auto px-3.5 sm:px-6 lg:px-10 py-5 sm:py-7 pb-16 flex-1">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="mb-5 w-full justify-start overflow-x-auto flex-nowrap gap-1.5 bg-slate-100/90 p-1 rounded-full border border-slate-200/80">
            <TabsTrigger value="home" className="flex items-center gap-2"><Shield className="h-4 w-4"/> Home</TabsTrigger>
            <TabsTrigger value="news" className="flex items-center gap-2"><Globe className="h-4 w-4"/> Live News</TabsTrigger>
            <TabsTrigger value="analyzer" className="flex items-center gap-2"><Zap className="h-4 w-4"/> Bias Analyzer</TabsTrigger>
            <TabsTrigger value="hypothesis" className="flex items-center gap-2"><TrendingUp className="h-4 w-4"/> TranslucentNow Hypothesis</TabsTrigger>
            <TabsTrigger value="macro" className="flex items-center gap-2"><TrendingUp className="h-4 w-4"/> Metric Explorer</TabsTrigger>
            <TabsTrigger value="sports" className="flex items-center gap-2"><TrendingUp className="h-4 w-4"/> Sports Intelligence</TabsTrigger>
            <TabsTrigger value="seo-social" className="flex items-center gap-2"><Globe className="h-4 w-4"/> Social &amp; SEO</TabsTrigger>
            {(role === "journalist" || role === "freelancer" || role === "admin") && (
              <TabsTrigger value="upload" className="flex items-center gap-2"><Upload className="h-4 w-4"/> {role === "journalist" ? "Submit Article" : "Post Gig"}</TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="home">
            <WeatherWidget weather={weather} geoData={geoData} />
            <div className="mb-4 border border-blue-200 bg-blue-50/60 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-800">
                <span className="font-bold text-blue-900">📍 Local Economy Pulse:</span>{" "}
                See how <strong>{geoData?.city || "Denver"}</strong> compares against the <strong>US National</strong> average or a peer city.
              </div>
              <button
                type="button"
                onClick={() => setShowMetroExplorer((v) => !v)}
                className="px-3 py-1 rounded-lg text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 transition shrink-0"
              >
                {showMetroExplorer ? "Hide Metro Comparison ▲" : "Compare Metro vs. National ▼"}
              </button>
            </div>
            {showMetroExplorer && (
              <div className="mb-6">
                <MetroComparisonPanel />
              </div>
            )}
            <EditorialHome
              news={(Array.isArray(news) ? news : [])
                .filter((a: any) => !/(\bsign up\b|\bnewsletter\b|\bsubscribe now\b)/i.test(String(a?.title || "")))
                .map((a: any) => ({
                  ...a,
                  title: String(a?.title || "").replace(/\s*https?:\/\/\S+/gi, "").trim(),
                }))}
              isLoadingNews={isLoadingNews}
              onNavigateTab={(tab, cat) => {
                if (cat) setSelectedCategory(cat);
                setActiveTab(tab);
              }}
              onAnalyzeHeadline={(headline) => {
                setText(headline);
                setActiveTab("analyzer");
              }}
            />
          </TabsContent>

          <TabsContent value="news">
            <WeatherWidget weather={weather} geoData={geoData} />
            <div className="mb-4 border border-blue-200 bg-blue-50/60 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-800">
                <span className="font-bold text-blue-900">📍 Local Economy Pulse:</span>{" "}
                See how <strong>{geoData?.city || "Denver"}</strong> compares against the <strong>US National</strong> average or a peer city.
              </div>
              <button
                type="button"
                onClick={() => setShowMetroExplorer((v) => !v)}
                className="px-3 py-1 rounded-lg text-xs font-bold bg-blue-600 text-white hover:bg-blue-700 transition shrink-0"
              >
                {showMetroExplorer ? "Hide Metro Comparison ▲" : "Compare Metro vs. National ▼"}
              </button>
            </div>
            {showMetroExplorer && (
              <div className="mb-6">
                <MetroComparisonPanel />
              </div>
            )}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Live Aggregated Feed</CardTitle>
                <div className="flex items-center gap-2 text-sm text-slate-500"><Filter className="h-4 w-4" /><span>Filter:</span></div>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2 mb-6">
                  {categories.map((cat) => (
                    <button key={cat} onClick={() => setSelectedCategory(cat)} className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${selectedCategory === cat ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{cat}</button>
                  ))}
                </div>
                {selectedCategory === "Community Events" && (
                  <div className="mb-5 p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold text-emerald-900">🎟️ {geoData?.city || "Denver"} &amp; Regional Community Events Radar:</span>{" "}
                      <span className="text-emerald-800">Local festivals, art walks, neighborhood town halls, and live community gatherings.</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <a
                        href={`https://google.com{encodeURIComponent((geoData?.city || "Denver") + " community events this week")}&ibp=htl;events`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-bold hover:bg-emerald-800"
                      >
                        Browse {geoData?.city || "Denver"} Events (Google) ↗
                      </a>
                      <a
                        href={`https://eventbrite.com{encodeURIComponent((geoData?.region_code || "co").toLowerCase())}--${encodeURIComponent((geoData?.city || "denver").toLowerCase().replace(/\s+/g, "-"))}/events/`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1 rounded-lg bg-white border border-emerald-300 font-bold text-emerald-900 hover:bg-emerald-100"
                      >
                        Eventbrite Calendar ↗
                      </a>
                    </div>
                  </div>
                )}
                {!isLoadingNews && filteredNews.length > 0 && (
                  <div className="mb-4 px-3.5 py-2 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                    <span>
                      Showing <strong className="text-slate-900">{filteredNews.length}</strong> verified brief{filteredNews.length === 1 ? "" : "s"}
                      {selectedCategory !== "All" ? <> in <strong className="text-blue-700">{selectedCategory}</strong></> : ""}
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-emerald-700 font-semibold">
                        ● {filteredNews.filter((a) => (a.bias_score ?? 0) <= 30).length} Fact-Led
                      </span>
                      <span className="text-amber-700 font-semibold">
                        ● {filteredNews.filter((a) => (a.bias_score ?? 0) > 30).length} Elevated Framing
                      </span>
                    </div>
                  </div>
                )}
                {isLoadingNews ? (
                  <div className="text-center py-12 animate-pulse">Fetching live feeds...</div>
                ) : filteredNews.length === 0 ? (
                  <div className="text-center py-12 text-slate-500">No articles found for this category.</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[760px] overflow-y-auto pr-1">
                    {filteredNews.slice(0, 35).map((article, idx) => (
                      <div key={idx} className="p-4 border rounded-lg hover:bg-slate-50 transition flex flex-col justify-between">
                        <div>
                          <div className="flex flex-wrap justify-between items-center gap-1.5 mb-2">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-semibold text-blue-600 uppercase tracking-wide inline-flex items-center gap-1">
                                
                                {article.category === "Arts, Indie & Live" && (
                                  <span aria-hidden="true">
                                    {/book|author|writer|novel|poem|essay|literary/i.test(article.title || "")
                                      ? "📚"
                                      : /show|ticket|festival|weekend|venue|opening|exhibit/i.test(article.title || "")
                                      ? "🎟️"
                                      : /music|singer|album|song|band|concert|tour/i.test(article.title || "")
                                      ? "🎵"
                                      : "🎬"}
                                  </span>
                                )}
                                
                                {article.category}
                                {article.local_city && (
                                  <span className="ml-1 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold normal-case">
                                    📍 {article.local_city}
                                  </span>
                                )}
                              </span>
                              {article.feed_provider === "Massive API" && (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                                  via Massive API
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {article.top_verb && (
                                <span className="relative group inline-block">
                                  <span
                                    tabIndex={0}
                                    className={`cursor-help text-[10px] font-bold px-2 py-0.5 rounded inline-block ${
                                      article.verb_heat === "SENSATIONAL"
                                        ? "bg-rose-100 text-rose-800 border border-rose-200"
                                        : article.verb_heat === "EMPHATIC"
                                        ? "bg-amber-100 text-amber-800 border border-amber-200"
                                        : "bg-slate-100 text-slate-600"
                                    }`}
                                  >
                                    Verb: &ldquo;{article.top_verb.verb}&rdquo;
                                  </span>
                                  <span className="pointer-events-none hidden group-hover:block group-focus-within:block absolute left-0 top-full mt-1.5 w-64 p-2.5 rounded-lg bg-slate-900 text-white text-[11px] leading-snug shadow-xl z-50 border border-slate-700 font-normal">
                                    <strong className="text-sky-400 block mb-0.5">
                                      Action Verb Heat: {article.verb_heat || "MEASURED"}
                                    </strong>
                                    &ldquo;{article.top_verb.verb}&rdquo; amplifies urgency. Neutral phrasing:{" "}
                                    <span className="text-emerald-300 font-semibold">
                                      &ldquo;{article.top_verb.neutral_framing || "reported / stated"}&rdquo;
                                    </span>
                                    {article.top_verb.branch ? ` (${article.top_verb.branch})` : ""}.
                                  </span>
                                </span>
                              )}
                              <span className="relative group inline-block">
                                <span
                                  tabIndex={0}
                                  className={`cursor-help text-[10px] font-bold px-2 py-0.5 rounded inline-block ${
                                    article.risk_level === 'HIGH' ? 'bg-red-100 text-red-700' :
                                    article.risk_level === 'MEDIUM' ? 'bg-amber-100 text-amber-700' :
                                    'bg-emerald-100 text-emerald-700'
                                  }`}
                                >
                                  <RiskLights score={article.bias_score ?? 0} size="sm" showLabel={false} />
                                </span>
                                <span className="pointer-events-none hidden group-hover:block group-focus-within:block absolute right-0 top-full mt-1.5 w-64 p-2.5 rounded-lg bg-slate-900 text-white text-[11px] leading-snug shadow-xl z-50 border border-slate-700 font-normal">
                                  <strong className="text-sky-400 block mb-0.5">
                                    Framing Risk Score: <RiskLights score={article.bias_score ?? 0} size="sm" />
                                  </strong>
                                  0–30: Measured &amp; fact-led • 31–65: Moderate framing • 66–100: High emotional or loaded language.
                                </span>
                              </span>
                              <span className="text-xs bg-slate-200 px-2 py-0.5 rounded text-slate-700">{article.source}</span>
                            </div>
                          </div>
                          <h3 className="font-semibold text-lg mb-2 text-slate-900 leading-snug">{article.title}</h3>
                          <p className="text-sm text-slate-600 mb-3 line-clamp-2">{article.summary}</p>
                        </div>
                        <div>
                          {(article.tickers?.length > 0 || article.macro_themes?.length > 0) && (
                            <div className="flex flex-wrap gap-1.5 mb-2.5">
                              {article.tickers?.map((t: string) => (
                                <span key={t} className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 border border-slate-200">
                                  ${t}
                                </span>
                              ))}
                              {article.macro_themes?.slice(0, 2).map((m: string) => (
                                <span key={m} className="text-[10px] px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-100">
                                  {m}
                                </span>
                              ))}
                            </div>
                          )}
                          <a href={article.link} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline inline-flex items-center gap-1">
                            Read original <ExternalLink className="h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analyzer" className="grid md:grid-cols-2 gap-6">
            <div className="md:col-span-2 space-y-3">
              {/* 3-Hour High-Verb-Score Spotlight (Markets, Politics & Economy) */}
              {(() => {
                // threeHourBucket computed safely in useEffect
                const pool = (Array.isArray(news) ? news : []).filter(
                  (a: any) =>
                    a?.title &&
                    !/(\bsign up\b|\bnewsletter\b|\bsubscribe now\b)/i.test(String(a.title))
                );
                const pickTopByDomain = (domainLabel: string, matcher: (a: any) => boolean) => {
                  const matches = pool
                    .filter(matcher)
                    .sort((a: any, b: any) => Number(b?.bias_score || 0) - Number(a?.bias_score || 0));
                  if (matches.length === 0) return null;
                  const topSlice = matches.slice(0, Math.min(3, matches.length));
                  const safeBucket = Number.isFinite(Number(threeHourBucket)) ? Math.abs(Math.floor(Number(threeHourBucket))) : 0;
                  const chosen = topSlice[safeBucket % topSlice.length] || topSlice[0];
                  return { domainLabel, article: chosen };
                };

                const picks = [
                  pickTopByDomain("Markets", (a) =>
                    /\b(market|markets|stock|stocks|s&p|nasdaq|dow|equit|earnings|wall street|rally|selloff|tech)\b/i.test(
                      `${a.category || ""} ${a.title || ""}`
                    )
                  ),
                  pickTopByDomain("Politics & Policy", (a) =>
                    /\b(politic|congress|senate|white house|tariff|tariffs|trump|biden|policy|regulation|election|bill|court|world)\b/i.test(
                      `${a.category || ""} ${a.title || ""}`
                    )
                  ),
                  pickTopByDomain("Economy", (a) =>
                    /\b(econom|inflation|cpi|fed|fomc|sofr|mortgage|housing|jobs|unemployment|gdp|debt|retail)\b/i.test(
                      `${a.category || ""} ${a.title || ""}`
                    )
                  ),
                ].filter((x): x is { domainLabel: string; article: any } => Boolean(x && x.article && x.article.title));

                if (picks.length === 0) return null;

                return (
                  <div className="bg-slate-950 text-white border border-slate-800 rounded-2xl p-4 shadow-sm space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">
                          🔥 High-Verb-Score Spotlight • Refreshes Every 3 Hours
                        </span>
                        <h3 className="text-sm font-bold text-white">
                          Top Loaded-Framing Headlines Across Markets, Politics &amp; Economy
                        </h3>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        Click any card to load &amp; audit its verbs
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {picks.map(({ domainLabel, article }) => {
                        const score = Number(article?.bias_score || 0);
                        const badgeCls =
                          score >= 55
                            ? "bg-red-500/20 text-red-300 border-red-500/40"
                            : score >= 30
                            ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                            : "bg-sky-500/20 text-sky-300 border-sky-500/40";
                        return (
                          <div
                            key={`${domainLabel}-${article.title}`}
                            className="rounded-xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 hover:border-amber-400/60 p-3 flex flex-col justify-between gap-2.5 transition"
                          >
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300">
                                  {domainLabel}
                                </span>
                                <span className={`px-2 py-0.5 rounded-full border font-mono text-[10px] font-bold ${badgeCls}`}>
                                  {score}/100 Verb Score
                                </span>
                              </div>
                              <p className="text-xs font-bold text-slate-100 line-clamp-2 leading-snug">
                                {String(article.title || "").replace(/\s*https?:\/\/\S+/gi, "").trim()}
                              </p>
                              <div className="text-[10px] text-slate-400 flex flex-wrap items-center gap-1.5">
                                <span>{article.source || "Verified Feed"}</span>
                                {article.top_verb && (
                                  <span className="text-[10px] text-slate-500 italic">
                                    verb: "{article.top_verb}"
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const targetInput = String(article.link || article.title || "").trim();
                                setText(targetInput);
                              }}
                              className="w-full py-1.5 px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-extrabold transition cursor-pointer"
                            >
                              Load into Bias Analyzer →
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
            </div>
            <div className="md:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-xl px-4 py-2.5 shadow-sm">
                <span className="text-xs text-slate-600">
                  <strong className="text-slate-900">⚡ ML Bias &amp; Fact Audit:</strong> Paste any article URL or headline to score loaded verbs, subjectivity, and factual grounding.
                </span>
                <button
                  type="button"
                  onClick={() => setShowBiasGuide((v) => !v)}
                  className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 shrink-0"
                >
                  {showBiasGuide ? "Hide Walkthrough ▲" : "💡 Example Walkthrough ▼"}
                </button>
              </div>
              {showBiasGuide && (
                <div className="mt-2 bg-amber-50/90 border border-amber-200 rounded-xl p-4 space-y-2.5 text-xs text-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-amber-900">💡 Example Walkthrough: Try a Sample Bias &amp; Fact Audit</span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setText("Housing Crash Could Trigger Banking Crisis Worse Than 2008 as Prices Collapse")}
                        className="px-2.5 py-1 rounded bg-white border border-amber-300 font-bold text-amber-900 hover:bg-amber-100"
                      >
                        Try Example: Sensational Headline
                      </button>
                      <button
                        type="button"
                        onClick={() => setText("Federal Reserve holds benchmark overnight rate steady while monitoring core inflation and payroll growth")}
                        className="px-2.5 py-1 rounded bg-white border border-amber-300 font-bold text-amber-900 hover:bg-amber-100"
                      >
                        Try Example: Measured Wire Headline
                      </button>
                    </div>
                  </div>
                  <ul className="list-disc pl-5 space-y-1 text-slate-700">
                    <li><strong>1. Bias Risk Score (0–100):</strong> Weighs sensational verbs (<em>collapse, crisis, slam</em>) and emotional adjectives against neutral, verifiable reporting.</li>
                    <li><strong>2. Subjectivity &amp; Polarity:</strong> Separates opinion framing (0.0 objective → 1.0 subjective) from directional slant (-1.0 negative → +1.0 positive).</li>
                    <li><strong>3. Live URL Extraction:</strong> Paste any full article link (e.g., CNBC, NPR, BBC) to fetch the full body text and run a sentence-level audit.</li>
                  </ul>
                </div>
              )}
            </div>
            <Card>
              <CardHeader><CardTitle>Text Input</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <Textarea placeholder="Paste article text OR a URL (e.g., https://npr.org/...) here..." className="min-h-[120px]" value={text} onChange={(e) => setText(e.target.value)} />
                <Button className="w-full" onClick={handleAnalyze} disabled={isAnalyzing}>{isAnalyzing ? "Analyzing..." : "Analyze for Bias"}</Button>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Zap className="h-5 w-5 text-purple-600"/> Results</CardTitle></CardHeader>
              <CardContent>
                {!result && !isAnalyzing && <div className="text-center text-slate-500 py-12">Enter text and click "Analyze"</div>}
                {isAnalyzing && <div className="text-center text-slate-500 py-12 animate-pulse">Running NLP models...</div>}
                {result?.detail && (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium mb-3">
                    {String(result.detail)}
                  </div>
                )}
                {result && result.bias_analysis && (
                  <div className="space-y-4">
                    <div className="p-4 bg-slate-100 rounded-lg">
                      <h3 className="font-semibold mb-2">Bias Risk Score</h3>
                      <div className="flex items-center gap-4">
                        <span className={`text-3xl font-bold ${result?.bias_analysis?.risk_level === "HIGH" ? "text-red-600" : result?.bias_analysis?.risk_level === "MEDIUM" ? "text-yellow-600" : "text-green-600"}`}>{result?.bias_analysis?.bias_risk_score}/100</span>
                        <span className="text-sm font-medium px-2 py-1 rounded bg-white border">{result?.bias_analysis?.risk_level} RISK</span>
                      </div>
                    </div>
                    <div><p className="text-sm text-slate-600">Subjectivity: {result?.bias_analysis?.subjectivity_score} (0.0 = Objective, 1.0 = Subjective)</p><p className="text-sm text-slate-600">Polarity: {result?.bias_analysis?.polarity_score} (-1.0 = Negative, 1.0 = Positive)</p></div>
                    {result.bias_analysis.flagged_subjective_phrases?.length > 0 && (
                      <div><h3 className="font-semibold mb-2 text-red-600">Flagged Phrases</h3><div className="flex flex-wrap gap-2">{result.bias_analysis.flagged_subjective_phrases.map((phrase: string, idx: number) => (<span key={idx} className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full">{phrase}</span>))}</div></div>
                    )}
                    {result?.bias_analysis?.detected_sector && (
                      <div className="text-xs text-slate-600">
                        <span className="font-semibold text-slate-800">Detected Journalism Beat:</span> {result?.bias_analysis?.detected_sector}
                      </div>
                    )}
                    {result?.bias_analysis?.action_verbs?.length > 0 && (
                      <div className="border border-slate-200 rounded-lg p-3 bg-slate-50/70 space-y-2">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Action-Verb Escalation & Dual Framing</h3>
                        <div className="space-y-1.5">
                          {result?.bias_analysis?.action_verbs.map((v: any, idx: number) => (
                            <div key={idx} className="flex flex-wrap items-center justify-between gap-2 text-xs bg-white p-2 rounded border border-slate-100">
                              <div>
                                <span className="font-bold text-slate-900">"{v.verb}"</span>
                                <span className="text-[10px] text-slate-500 ml-1.5">({v.branch})</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${v.intensity === 3 ? "bg-red-100 text-red-800" : v.intensity === 2 ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-700"}`}>
                                  {v.intensity_label}
                                </span>
                                <span className="text-[11px] text-emerald-700 font-medium">Neutral: {v.neutral_framing}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {result.llm_analysis?.parsed?.objective_rewrite && (
                      <div className="border border-blue-100 bg-blue-50/50 rounded-lg p-3 text-xs space-y-1">
                        <span className="font-bold uppercase text-[10px] text-blue-800 block">Neutral Wire-Style Rewrite ({result.llm_analysis.parsed.bias_type})</span>
                        <p className="text-slate-800">{result.llm_analysis.parsed.objective_rewrite}</p>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="hypothesis"><GlassBoxHypothesis token={token} /></TabsContent>
          <TabsContent value="macro"><FallacyExplorerPage /></TabsContent>
          <TabsContent value="seo-social">
            <SocialDistributionPanel />
          </TabsContent>
          <TabsContent value="sports"><SportsIntelligence token={token} externalLeague={sportsTargetLeague} /></TabsContent>
          <TabsContent value="upload"><UploadForm token={token} role={role} /></TabsContent>
        </Tabs>
      </main>
      <SiteFooter onOpenAbout={() => setIsAboutOpen(true)} />

      
    </div>
  );
}

