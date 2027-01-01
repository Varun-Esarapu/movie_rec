"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { BackendHealth, EngineMode } from "@/types/cinema";
import { getBackendHealth } from "@/lib/api";

type Theme = "light" | "dark";

interface AppContextValue {
  theme: Theme;
  toggleTheme: () => void;
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  toggleDrawer: () => void;
  engineMode: EngineMode;
  setEngineMode: (mode: EngineMode) => void;
  recCount: number;
  setRecCount: (count: number) => void;
  health: BackendHealth | null;
  refreshHealth: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [engineMode, setEngineMode] = useState<EngineMode>("similar");
  const [recCount, setRecCountState] = useState(8);
  const [health, setHealth] = useState<BackendHealth | null>(null);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("cinematch-theme");
      const initialTheme: Theme = savedTheme === "dark" ? "dark" : "light";
      setTheme(initialTheme);
      document.documentElement.setAttribute("data-theme", initialTheme);

      const savedCount = Number(localStorage.getItem("cinematch-rec-count"));
      if ([4, 6, 8, 10, 12].includes(savedCount)) {
        setRecCountState(savedCount);
      }
      const savedMode = localStorage.getItem("cinematch-engine-mode");
      if (savedMode === "als" || savedMode === "similar") {
        setEngineMode(savedMode);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const refreshHealth = useCallback(async () => {
    const status = await getBackendHealth();
    setHealth(status);
  }, []);

  useEffect(() => {
    void refreshHealth();
  }, [refreshHealth]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: Theme = prev === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      try {
        localStorage.setItem("cinematch-theme", next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const toggleDrawer = useCallback(() => setDrawerOpen((o) => !o), []);

  const setRecCount = useCallback((count: number) => {
    const clamped = Math.min(12, Math.max(4, Math.round(count / 2) * 2));
    setRecCountState(clamped);
    try {
      localStorage.setItem("cinematch-rec-count", String(clamped));
    } catch {
      // ignore
    }
  }, []);

  const handleSetEngineMode = useCallback((mode: EngineMode) => {
    setEngineMode(mode);
    try {
      localStorage.setItem("cinematch-engine-mode", mode);
    } catch {
      // ignore
    }
  }, []);

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        drawerOpen,
        setDrawerOpen,
        toggleDrawer,
        engineMode,
        setEngineMode: handleSetEngineMode,
        recCount,
        setRecCount,
        health,
        refreshHealth,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
