"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend);

export default function AnalysisPage() {
  const [activeTab, setActiveTab] = useState("comparison");
  const [comparisonData, setComparisonData] = useState<any>(null);
  const [trendData, setTrendData] = useState<any>(null);
  const [patternMatch, setPatternMatch] = useState<any>(null);
  
  const [years, setYears] = useState("2015,2020,2026");
  const [startYear, setStartYear] = useState("2020");
  const [endYear, setEndYear] = useState("2026");
  const [metrics, setMetrics] = useState("mortgage_rate,unemployment_rate");
  const [currentConditions, setCurrentConditions] = useState("mortgage_rate:7.2,unemployment_rate:4.1");

  const API_URL = process.env.NEXT_PUBLIC_API_URL || "";

  useEffect(() => {
    if (activeTab === "comparison") {
      fetch(`${API_URL}/api/analysis/compare?years=${years}&metrics=${metrics}`)
        .then(res => res.json())
        .then(data => {
          console.log("Comparison data:", data);
          setComparisonData(data);
        })
        .catch(err => console.error("Comparison fetch error:", err));
    } else if (activeTab === "trend") {
      fetch(`${API_URL}/api/analysis/trend?start_year=${startYear}&end_year=${endYear}&metrics=${metrics}`)
        .then(res => res.json())
        .then(data => {
          console.log("Trend data:", data);
          setTrendData(data);
        })
        .catch(err => console.error("Trend fetch error:", err));
    } else if (activeTab === "pattern") {
      fetch(`${API_URL}/api/analysis/pattern-match?current_conditions=${currentConditions}`)
        .then(res => res.json())
        .then(data => {
          console.log("Pattern match data:", data);
          setPatternMatch(data);
        })
        .catch(err => console.error("Pattern match fetch error:", err));
    }
  }, [activeTab, years, startYear, endYear, metrics, currentConditions]);

  // Fixed chart data mapping
  const chartData = trendData && trendData.trend ? {
    labels: trendData.trend.map((d: any) => d.month),
    datasets: metrics.split(",").map((metric: string, idx: number) => {
      const cleanMetric = metric.trim();
      return {
        label: cleanMetric.replace(/_/g, " "),
        data: trendData.trend.map((d: any) => {
          const value = d[cleanMetric];
          return value !== null && value !== undefined ? Number(value) : null;
        }),
        borderColor: `hsl(${idx * 120}, 70%, 50%)`,
        backgroundColor: `hsl(${idx * 120}, 70%, 50%, 0.1)`,
        tension: 0.3,
        pointRadius: 2,
        pointHoverRadius: 5,
      };
    }),
  } : null;

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "top" as const,
      },
      title: {
        display: true,
        text: `Trend: ${startYear} - ${endYear}`,
      },
    },
    scales: {
      y: {
        beginAtZero: false,
      },
    },
  };

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <h1 className="text-3xl font-bold mb-6">Macroeconomic Timeline Analysis</h1>
      
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="comparison">Side-by-Side Comparison</TabsTrigger>
          <TabsTrigger value="trend">Time-Series Trend</TabsTrigger>
          <TabsTrigger value="pattern">Historical Pattern Match</TabsTrigger>
        </TabsList>

        <TabsContent value="comparison">
          <Card>
            <CardHeader><CardTitle>Compare Specific Years</CardTitle></CardHeader>
            <CardContent>
              <div className="mb-4 flex gap-2">
                <Input placeholder="Years (e.g., 2015,2020,2026)" value={years} onChange={(e) => setYears(e.target.value)} className="w-64" />
                <Input placeholder="Metrics (e.g., mortgage_rate,unemployment_rate)" value={metrics} onChange={(e) => setMetrics(e.target.value)} className="flex-1" />
              </div>
              {comparisonData && (
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-sm">
                    <thead>
                      <tr className="border-b bg-slate-50">
                        <th className="text-left p-3 font-semibold">Metric</th>
                        {comparisonData.years.map((year: number) => <th key={year} className="text-right p-3 font-semibold">{year}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {comparisonData.metrics.map((metric: string) => (
                        <tr key={metric} className="border-b hover:bg-slate-50">
                          <td className="p-3 font-medium capitalize">{metric.replace(/_/g, " ")}</td>
                          {comparisonData.years.map((year: number) => (
                            <td key={year} className="text-right p-3 font-mono">
                              {comparisonData.comparison[year][metric] ?? "N/A"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trend">
          <Card>
            <CardHeader><CardTitle>Time-Series Trend Analysis</CardTitle></CardHeader>
            <CardContent>
              <div className="mb-4 flex gap-2">
                <Input placeholder="Start Year" value={startYear} onChange={(e) => setStartYear(e.target.value)} className="w-32" />
                <Input placeholder="End Year" value={endYear} onChange={(e) => setEndYear(e.target.value)} className="w-32" />
                <Input placeholder="Metrics" value={metrics} onChange={(e) => setMetrics(e.target.value)} className="flex-1" />
              </div>
              {chartData && chartData.datasets.length > 0 && (
                <div className="h-96">
                  <Line data={chartData} options={chartOptions} />
                </div>
              )}
              {(!chartData || chartData.datasets.length === 0) && (
                <div className="text-center text-gray-500 py-12">
                  No data available for the selected range and metrics.
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pattern">
          <Card>
            <CardHeader><CardTitle>Historical Pattern Matching</CardTitle></CardHeader>
            <CardContent>
              <div className="mb-4">
                <Input placeholder="Current conditions (e.g., mortgage_rate:7.2,unemployment_rate:4.1)" value={currentConditions} onChange={(e) => setCurrentConditions(e.target.value)} className="w-full" />
              </div>
              {patternMatch && (
                <div className="space-y-4">
                  <div className="p-6 bg-blue-50 border border-blue-200 rounded-lg">
                    <h3 className="font-bold text-lg mb-2 text-blue-900">Best Historical Match</h3>
                    <p className="text-4xl font-bold text-blue-600">{patternMatch.best_match_year || "No match found"}</p>
                    <p className="text-sm text-blue-700 mt-2">{patternMatch.interpretation}</p>
                    {patternMatch.similarity_score && <p className="text-xs mt-2 text-blue-600">Similarity Score: {patternMatch.similarity_score} (lower = more similar)</p>}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
