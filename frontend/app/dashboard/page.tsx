"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { LogOut, Shield, Zap, FileText, Globe, ExternalLink } from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [userRole, setUserRole] = useState("");
  const [news, setNews] = useState<any[]>([]);
  const [isLoadingNews, setIsLoadingNews] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    if (!token) {
      router.push("/login");
    } else {
      setUserRole(role || "user");
      fetchNews(token);
    }
  }, [router]);

  const fetchNews = async (token: string) => {
    setIsLoadingNews(true);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
      const response = await fetch(`${API_URL}/api/news/feed`, {
        headers: { "Authorization": `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setNews(data.articles || []);
      }
    } catch (error) {
      console.error("Failed to fetch news", error);
    } finally {
      setIsLoadingNews(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    router.push("/login");
  };

  const handleAnalyze = async () => {
    if (text.trim().length < 10) {
      toast.error("Please enter at least 10 characters.");
      return;
    }
    setIsLoading(true);
    setResult(null);
    try {
      const token = localStorage.getItem("token");
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
      const response = await fetch(`${API_URL}/api/analyze/text`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({ text, use_llm: false, scenario_type: "general" }),
      });
      if (!response.ok) throw new Error("Failed to analyze");
      const data = await response.json();
      setResult(data);
      toast.success("Analysis complete!");
    } catch (error) {
      toast.error("Analysis failed.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white px-6 py-4 flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-2">
          <Shield className="h-6 w-6 text-blue-600" />
          <h1 className="text-xl font-bold">Nexus</h1>
          <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full capitalize">{userRole}</span>
        </div>
        <Button variant="outline" size="sm" onClick={handleLogout}>
          <LogOut className="h-4 w-4 mr-2" /> Logout
        </Button>
      </header>

      <main className="container mx-auto px-6 py-8">
        <Tabs defaultValue="analyzer" className="w-full">
          <TabsList className="mb-6">
            <TabsTrigger value="analyzer" className="flex items-center gap-2"><FileText className="h-4 w-4"/> Bias Analyzer</TabsTrigger>
            <TabsTrigger value="news" className="flex items-center gap-2"><Globe className="h-4 w-4"/> Live News Feed</TabsTrigger>
          </TabsList>

          <TabsContent value="analyzer" className="grid md:grid-cols-2 gap-8">
            <Card>
              <CardHeader><CardTitle>Text Input</CardTitle></CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder="Paste article text here to check for bias, loaded language, and hypothetical claims..."
                  className="min-h-[300px]"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
                <Button className="w-full" onClick={handleAnalyze} disabled={isLoading}>
                  {isLoading ? "Analyzing..." : "Analyze for Bias"}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Zap className="h-5 w-5 text-purple-600"/> Results</CardTitle></CardHeader>
              <CardContent>
                {!result && !isLoading && <div className="text-center text-slate-500 py-12">Enter text and click "Analyze"</div>}
                {isLoading && <div className="text-center text-slate-500 py-12 animate-pulse">Running NLP models...</div>}
                {result && (
                  <div className="space-y-4">
                    <div className="p-4 bg-slate-100 rounded-lg">
                      <h3 className="font-semibold mb-2">Bias Risk Score</h3>
                      <div className="flex items-center gap-4">
                        <span className={`text-3xl font-bold ${result.bias_analysis.risk_level === "HIGH" ? "text-red-600" : result.bias_analysis.risk_level === "MEDIUM" ? "text-yellow-600" : "text-green-600"}`}>
                          {result.bias_analysis.bias_risk_score}/100
                        </span>
                        <span className="text-sm font-medium px-2 py-1 rounded bg-white border">{result.bias_analysis.risk_level} RISK</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-slate-600">Subjectivity: {result.bias_analysis.subjectivity_score} (0.0 = Objective, 1.0 = Subjective)</p>
                      <p className="text-sm text-slate-600">Polarity: {result.bias_analysis.polarity_score} (-1.0 = Negative, 1.0 = Positive)</p>
                    </div>
                    {result.bias_analysis.flagged_subjective_phrases?.length > 0 && (
                      <div>
                        <h3 className="font-semibold mb-2 text-red-600">Flagged Phrases</h3>
                        <div className="flex flex-wrap gap-2">
                          {result.bias_analysis.flagged_subjective_phrases.map((phrase: string, idx: number) => (
                            <span key={idx} className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full">{phrase}</span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="news">
            <Card>
              <CardHeader><CardTitle>Live Aggregated Feed</CardTitle></CardHeader>
              <CardContent>
                {isLoadingNews ? (
                  <div className="text-center py-12 animate-pulse">Fetching live feeds...</div>
                ) : news.length === 0 ? (
                  <div className="text-center py-12 text-slate-500">No articles fetched. Check backend logs.</div>
                ) : (
                  <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
                    {news.map((article, idx) => (
                      <div key={idx} className="p-4 border rounded-lg hover:bg-slate-50 transition">
                        <div className="flex justify-between items-start">
                          <h3 className="font-semibold text-lg mb-1">{article.title}</h3>
                          <span className="text-xs bg-slate-200 px-2 py-1 rounded">{article.source}</span>
                        </div>
                        <p className="text-sm text-slate-600 mb-3 line-clamp-2">{article.summary}</p>
                        <a href={article.link} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline flex items-center gap-1">
                          Read original <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}