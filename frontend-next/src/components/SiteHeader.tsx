"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe, Moon, Search, SlidersHorizontal, Sun } from "lucide-react";

function GitHubIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.012 8.012 0 0 0 16 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}
import { useApp } from "@/components/AppProvider";
import { DEVELOPER_LINKS } from "@/lib/config";

const NAV_ITEMS = [
  { label: "Home", href: "/" },
  { label: "Top 15 IMDb", href: "/#top-15-section" },
  { label: "Moods", href: "/#mood-section" },
  { label: "Architecture", href: "/#tech-stack-section" },
  { label: "Contact", href: "/#contact-section" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { theme, toggleTheme, toggleDrawer, drawerOpen, health } = useApp();
  const [activeNav, setActiveNav] = useState("/");

  useEffect(() => {
    if (pathname !== "/") {
      setActiveNav("");
      return;
    }

    const sections = [
      { id: "top-15-section", href: "/#top-15-section" },
      { id: "mood-section", href: "/#mood-section" },
      { id: "tech-stack-section", href: "/#tech-stack-section" },
      { id: "contact-section", href: "/#contact-section" },
    ];

    const onScroll = () => {
      if (window.scrollY < 260) {
        setActiveNav("/");
        return;
      }
      const triggerY = window.scrollY + 180;
      let current = "/";
      for (const sec of sections) {
        const el = document.getElementById(sec.id);
        if (el) {
          const top = el.getBoundingClientRect().top + window.scrollY;
          if (top <= triggerY) {
            current = sec.href;
          }
        }
      }
      setActiveNav(current);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  const statusColor =
    health?.status === "online"
      ? "bg-[var(--success)]"
      : health?.status === "degraded"
        ? "bg-[var(--secondary-container)]"
        : "bg-[var(--error)]";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--outline)] bg-[var(--bg)]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-6">
        {/* Left: Brand + Engine Controls Button */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="flex items-center gap-1.5 whitespace-nowrap text-lg font-bold tracking-[0.06em] text-[var(--text)]"
          >
            <span>CINEMATCH</span>
            <span className="rounded bg-[var(--primary-container)] px-1.5 py-0.5 font-mono-tabular text-[10px] font-semibold uppercase tracking-wider text-white">
              AI
            </span>
          </Link>

          <button
            type="button"
            onClick={toggleDrawer}
            aria-expanded={drawerOpen}
            aria-controls="engine-controls-drawer"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--outline)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)]"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Engine</span>
            <span
              className={`h-2 w-2 rounded-full ${statusColor}`}
              title={`Backend: ${health?.status ?? "checking"}`}
              aria-label={`Backend status: ${health?.status ?? "checking"}`}
            />
          </button>
        </div>

        {/* Center: Capsule Navigation */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-full border border-[var(--outline)] bg-[var(--surface)] p-1 lg:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeNav === item.href;
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setActiveNav(item.href)}
                className={`rounded-full px-4 py-1.5 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? "bg-[var(--primary-container)] text-white"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-low)] hover:text-[var(--text)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right: Search Shortcut + Theme Toggle + GitHub + Portfolio */}
        <div className="flex items-center gap-2">
          <Link
            href="/#search-section"
            aria-label="Search movies or people"
            title="Search movies, actors & directors"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--outline)] bg-[var(--surface)] text-[var(--text)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)]"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            title={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--outline)] bg-[var(--surface)] text-[var(--text)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)]"
          >
            {theme === "light" ? (
              <Moon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <a
            href={DEVELOPER_LINKS.github}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1.5 rounded-full border border-[var(--outline)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--primary)] sm:inline-flex"
          >
            <GitHubIcon className="h-3.5 w-3.5" />
            <span>GitHub</span>
          </a>

          <a
            href={DEVELOPER_LINKS.portfolio}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open Portfolio website"
            title="Portfolio"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--primary-container)] px-3.5 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
          >
            <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Portfolio</span>
          </a>
        </div>
      </div>

      {/* Compact mobile nav bar */}
      <nav
        aria-label="Mobile navigation"
        className="flex items-center gap-1 overflow-x-auto border-t border-[var(--outline)] px-4 py-2 lg:hidden"
      >
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            className="whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold text-[var(--text-muted)] hover:bg-[var(--surface-low)] hover:text-[var(--text)]"
          >
            {item.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
