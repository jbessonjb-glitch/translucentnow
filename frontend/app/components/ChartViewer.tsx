"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Image as ImageIcon, ExternalLink } from "lucide-react";

interface ChartViewerProps {
  chartName: string;
  title?: string;
  refreshInterval?: number; // seconds, 0 = no auto-refresh
}

export function ChartViewer({ chartName, title, refreshInterval = 0 }: ChartViewerProps) {
  const [refreshKey, setRefreshKey] = useState(Date.now());
  const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
  
  // Cache-busting query param forces browser to fetch fresh image
  const imageUrl = `${API_URL}/static/charts/${chartName}?t=${refreshKey}`;
  const fullUrl = `${API_URL}/static/charts/${chartName}`;

  const handleRefresh = () => {
    setRefreshKey(Date.now());
  };

  // Auto-refresh setup
  if (refreshInterval > 0 && typeof window !== "undefined") {
    setInterval(() => setRefreshKey(Date.now()), refreshInterval * 1000);
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <ImageIcon className="h-5 w-5 text-blue-600" />
          {title || chartName}
        </CardTitle>
        <div className="flex items-center gap-2">
          <button
            onClick={handleRefresh}
            className="text-xs px-2 py-1 bg-slate-100 hover:bg-slate-200 rounded transition"
          >
            Refresh
          </button>
          <a
            href={fullUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs px-2 py-1 bg-blue-100 hover:bg-blue-200 rounded transition flex items-center gap-1"
          >
            Open <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </CardHeader>
      <CardContent>
        <div className="border border-slate-200 rounded bg-slate-50 p-2">
          <img
            src={imageUrl}
            alt={chartName}
            className="w-full h-auto rounded"
            onError={(e) => {
              (e.target as HTMLImageElement).style.display = "none";
              (e.target as HTMLImageElement).nextElementSibling?.classList.remove("hidden");
            }}
          />
          <div className="hidden text-center py-12 text-slate-500">
            <ImageIcon className="h-12 w-12 mx-auto mb-2 text-slate-300" />
            <p className="text-sm">Chart not available yet.</p>
            <p className="text-xs mt-1">Run generate_charts.py to create it.</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
