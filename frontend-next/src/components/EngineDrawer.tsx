"use client";

import React, { useEffect } from "react";
import { RefreshCw, Server, Sparkles, Users, X } from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { API_BASE_URL } from "@/lib/config";

export function EngineDrawer() {
  const {
    drawerOpen,
    setDrawerOpen,
    engineMode,
    setEngineMode,
    recCount,
    setRecCount,
    health,
    refreshHealth,
  } = useApp();

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen, setDrawerOpen]);

  if (!drawerOpen) return null;

  const isOnline = health?.status === "online";

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label="Engine Controls"
      id="engine-controls-drawer"
    >
      {/* Backdrop */}
      <button
        type="button"
        onClick={() => setDrawerOpen(false)}
        aria-label="Close Engine Controls"
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
      />

      {/* Drawer Panel */}
      <aside className="relative z-10 flex h-full w-full max-w-[320px] flex-col gap-6 overflow-y-auto border-r border-[var(--outline)] bg-[var(--surface)] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[var(--outline)] pb-4">
          <div>
            <h2 className="editorial-heading text-xl text-[var(--text)]">Engine Controls</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Configure the live recommendation pipeline.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close drawer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--outline)] text-[var(--text-muted)] hover:border-[var(--primary)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Discovery Engine Mode */}
        <section className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
            Discovery Engine Mode
          </p>

          <button
            type="button"
            onClick={() => setEngineMode("similar")}
            className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
              engineMode === "similar"
                ? "border-[var(--primary)] bg-[var(--surface-low)]"
                : "border-[var(--outline)] bg-[var(--surface)] hover:border-[var(--outline-strong)]"
            }`}
          >
            <Sparkles
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                engineMode === "similar" ? "text-[var(--primary)]" : "text-[var(--text-muted)]"
              }`}
              aria-hidden="true"
            />
            <div>
              <div className="text-sm font-semibold text-[var(--text)]">
                Similar Movie Intelligence
              </div>
              <div className="mt-0.5 text-xs text-[var(--text-muted)]">
                TMDB cluster matching with genre &amp; title overlap fallback.
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setEngineMode("als")}
            className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition-colors ${
              engineMode === "als"
                ? "border-[var(--primary)] bg-[var(--surface-low)]"
                : "border-[var(--outline)] bg-[var(--surface)] hover:border-[var(--outline-strong)]"
            }`}
          >
            <Users
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                engineMode === "als" ? "text-[var(--primary)]" : "text-[var(--text-muted)]"
              }`}
              aria-hidden="true"
            />
            <div>
              <div className="text-sm font-semibold text-[var(--text)]">
                User ID Collaborative Filtering
              </div>
              <div className="mt-0.5 text-xs text-[var(--text-muted)]">
                Precomputed PySpark MLlib ALS recommendations by User ID.
              </div>
            </div>
          </button>
        </section>

        {/* Recommendation Count Slider */}
        <section className="space-y-3 border-t border-[var(--outline)] pt-5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="rec-count-slider"
              className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]"
            >
              Recommendations Count
            </label>
            <span className="rounded-full bg-[var(--surface-low)] px-2.5 py-0.5 font-mono-tabular text-xs font-medium text-[var(--primary)]">
              {recCount}
            </span>
          </div>
          <input
            id="rec-count-slider"
            type="range"
            min={4}
            max={12}
            step={2}
            value={recCount}
            onChange={(e) => setRecCount(Number(e.target.value))}
            className="w-full accent-[var(--primary-container)]"
          />
          <div className="flex justify-between font-mono-tabular text-[11px] text-[var(--text-muted)]">
            <span>4</span>
            <span>6</span>
            <span>8</span>
            <span>10</span>
            <span>12</span>
          </div>
        </section>

        {/* Backend Telemetry */}
        <section className="mt-auto space-y-3 rounded-xl border border-[var(--outline)] bg-[var(--surface-low)] p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text)]">
              <Server className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
              <span>Backend Status</span>
            </div>
            <button
              type="button"
              onClick={() => void refreshHealth()}
              aria-label="Refresh backend status"
              className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--primary)]"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2 font-mono-tabular text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                isOnline ? "bg-[var(--success)]" : "bg-[var(--error)]"
              }`}
            />
            <span className={isOnline ? "text-[var(--success)]" : "text-[var(--error)]"}>
              {health ? health.status.toUpperCase() : "CHECKING..."}
            </span>
          </div>

          <div className="space-y-1 font-mono-tabular text-[11px] text-[var(--text-muted)]">
            <div className="break-all">API: {API_BASE_URL}</div>
            {health?.movies_indexed !== undefined && (
              <div>Movies indexed: {health.movies_indexed.toLocaleString()}</div>
            )}
            {health?.recommendations_indexed !== undefined && (
              <div>ALS rows: {health.recommendations_indexed.toLocaleString()}</div>
            )}
            {health?.status === "offline" && health.detail && (
              <div className="text-[var(--error)]">{health.detail}</div>
            )}
          </div>
        </section>
      </aside>
    </div>
  );
}
