"use client";
import { useState, useEffect } from "react";

function describeWeatherCode(code?: number): { label: string; icon: string } {
  if (code === undefined || code === null) return { label: "Clear", icon: "☀️" };
  if (code === 0) return { label: "Clear Sky", icon: "☀️" };
  if (code <= 3) return { label: "Partly Cloudy", icon: "⛅" };
  if (code <= 48) return { label: "Foggy", icon: "🌫️" };
  if (code <= 57) return { label: "Drizzle", icon: "🌦️" };
  if (code <= 67) return { label: "Rain", icon: "🌧️" };
  if (code <= 77) return { label: "Snow", icon: "❄️" };
  if (code <= 82) return { label: "Rain Showers", icon: "🌦️" };
  if (code <= 86) return { label: "Snow Showers", icon: "🌨️" };
  return { label: "Thunderstorm", icon: "⛈️" };
}

export function WeatherWidget({ weather, geoData }: { weather: any; geoData: any }) {
  const [selectedDay, setSelectedDay] = useState<number>(0);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [updatedTime, setUpdatedTime] = useState<string>("");

  useEffect(() => {
    if (weather?.current?.time) {
      const parsed = new Date(weather.current.time);
      if (!Number.isNaN(parsed.getTime())) {
        setUpdatedTime(parsed.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));
        return;
      }
    }
    setUpdatedTime(new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));
  }, [weather]);
  const curr = describeWeatherCode(weather?.current?.weather_code);
  const daily = weather?.daily;
  const dateStr = daily?.time?.[selectedDay];

  const slots = [
    { label: "Morning (8 AM)", offset: 8 },
    { label: "Midday (12 PM)", offset: 12 },
    { label: "Afternoon (4 PM)", offset: 16 },
    { label: "Evening (8 PM)", offset: 20 },
  ];

  const todayLabel = daily?.time?.[0]
    ? new Date(`${daily.time[0]}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })
    : "Today";

  return (
    <div className="mb-4 border border-slate-200 rounded-xl bg-white px-4 py-2.5 shadow-sm">
      <div
        role="button"
        tabIndex={0}
        onClick={() => setIsExpanded((v) => !v)}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && setIsExpanded((v) => !v)}
        className="flex flex-wrap items-center justify-between gap-3 cursor-pointer select-none"
      >
        <div className="flex items-center gap-3">
          <span className="text-xl bg-blue-50 border border-blue-100 px-2.5 py-1.5 rounded-lg">{curr.icon}</span>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {geoData?.city || "Local"} • {todayLabel}
            </span>
            <span className="text-lg font-extrabold text-slate-900">
              {weather?.current?.temperature_2m !== undefined ? `${Math.round(weather.current.temperature_2m)}°F` : "Loading..."}
            </span>
            <span className="text-xs font-medium text-slate-600">{curr.label}</span>
            {daily?.temperature_2m_max?.[0] !== undefined && (
              <span className="text-[11px] text-slate-500">
                (H: {Math.round(daily.temperature_2m_max[0])}° / L: {Math.round(daily.temperature_2m_min?.[0] ?? 0)}°)
              </span>
            )}
            {updatedTime && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-semibold">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live Open-Meteo • Updated {updatedTime}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsExpanded((v) => !v);
          }}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
        >
          {isExpanded ? "Hide 7-Day Forecast ▲" : "7-Day Forecast ▼"}
        </button>
      </div>

      {isExpanded && (
        <div className="mt-3 pt-3 border-t border-slate-100">
          <div className="overflow-x-auto">
          <div className="flex gap-2 min-w-max">
            {(daily?.time?.slice(0, 7) || []).map((date: string, idx: number) => {
              const dObj = new Date(`${date}T12:00:00`);
              const dayName = idx === 0 ? "Today" : dObj.toLocaleDateString("en-US", { weekday: "short" });
              const max = daily?.temperature_2m_max?.[idx];
              const min = daily?.temperature_2m_min?.[idx];
              const pop = daily?.precipitation_probability_max?.[idx] ?? 0;
              const info = describeWeatherCode(daily?.weather_code?.[idx]);
              const active = selectedDay === idx;

              return (
                <button
                  key={date}
                  type="button"
                  onClick={() => setSelectedDay(idx)}
                  className={`text-center px-3 py-2 rounded-lg border transition-all min-w-[78px] ${
                    active ? "bg-slate-900 text-white border-slate-900 shadow-sm" : "bg-slate-50/70 text-slate-800 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <p className={`text-[10px] font-bold uppercase ${active ? "text-blue-300" : "text-slate-500"}`}>{dayName}</p>
                  <div className="text-base my-0.5">{info.icon}</div>
                  <p className="text-xs font-bold">
                    {max !== undefined ? `${Math.round(max)}°` : "--"}{" "}
                    <span className={`font-normal ${active ? "text-slate-300" : "text-slate-400"}`}>{min !== undefined ? `${Math.round(min)}°` : "--"}</span>
                  </p>
                  <p className={`text-[10px] mt-0.5 ${active ? "text-sky-300" : "text-blue-600"}`}>{pop > 0 ? `💧 ${pop}%` : "Dry"}</p>
                </button>
              );
            })}
          </div>
        </div>

      {dateStr && (
        <div className="mt-4 pt-3.5 border-t border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <span className="text-lg">{describeWeatherCode(daily.weather_code?.[selectedDay]).icon}</span>
              <h3 className="text-sm font-bold text-slate-900">
                {new Date(`${dateStr}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" })} — {describeWeatherCode(daily.weather_code?.[selectedDay]).label}
              </h3>
            </div>
            <span className="text-[11px] text-slate-400">Click any day above for hourly & daily details</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs mb-3">
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">High / Low</span>
              <span className="font-bold text-slate-900">{Math.round(daily.temperature_2m_max?.[selectedDay] ?? 0)}° / {Math.round(daily.temperature_2m_min?.[selectedDay] ?? 0)}°F</span>
              <span className="text-[11px] text-slate-500 block">Feels {Math.round(daily.apparent_temperature_max?.[selectedDay] ?? 0)}° / {Math.round(daily.apparent_temperature_min?.[selectedDay] ?? 0)}°F</span>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Precipitation</span>
              <span className="font-bold text-blue-700">{daily.precipitation_probability_max?.[selectedDay] ?? 0}% Chance</span>
              <span className="text-[11px] text-slate-500 block">{daily.precipitation_sum?.[selectedDay] ?? 0}&quot; expected</span>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Wind & UV</span>
              <span className="font-bold text-slate-900">{Math.round(daily.wind_speed_10m_max?.[selectedDay] ?? 0)} mph max</span>
              <span className="text-[11px] text-slate-500 block">Max UV: {daily.uv_index_max?.[selectedDay] ?? "—"}</span>
            </div>
            <div className="bg-slate-50 rounded-lg p-2.5 border border-slate-100">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">Daylight</span>
              <span className="font-bold text-slate-900">Rise {(daily.sunrise?.[selectedDay] || "").split("T")[1] || "—"}</span>
              <span className="text-[11px] text-slate-500 block">Set {(daily.sunset?.[selectedDay] || "").split("T")[1] || "—"}</span>
            </div>
          </div>

          {weather?.hourly?.temperature_2m && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {slots.map((s) => {
                const hIdx = selectedDay * 24 + s.offset;
                const hTemp = weather.hourly.temperature_2m?.[hIdx];
                const hPop = weather.hourly.precipitation_probability?.[hIdx] ?? 0;
                const hInfo = describeWeatherCode(weather.hourly.weather_code?.[hIdx]);
                return (
                  <div key={s.label} className="flex items-center justify-between bg-blue-50/40 border border-blue-100/80 rounded-lg px-3 py-2 text-xs">
                    <div>
                      <span className="text-[10px] font-semibold text-slate-500 block">{s.label}</span>
                      <span className="font-bold text-slate-900">{hTemp !== undefined ? `${Math.round(hTemp)}°F` : "—"}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-sm">{hInfo.icon}</span>
                      <span className="text-[10px] text-blue-600 block">{hPop}%</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
        </div>
      )}
    </div>
  );
}
