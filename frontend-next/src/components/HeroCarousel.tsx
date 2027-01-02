"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Clapperboard, Play, Star } from "lucide-react";
import { HERO_SPOTLIGHTS } from "@/lib/catalog";
import { tmdbImageUrl } from "@/lib/config";

export function HeroCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const total = HERO_SPOTLIGHTS.length;

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, 3500);
    return () => window.clearInterval(timer);
  }, [isPaused, total]);

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + total) % total);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % total);
  const goTo = (idx: number) => setActiveIndex(idx);

  return (
    <section
      aria-label="Featured Cinema Spotlight"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className="relative w-full overflow-hidden rounded-2xl border border-[var(--outline)] bg-[#101417] shadow-[var(--shadow-card)]"
    >
      {/* Full-width horizontal sliding carousel track */}
      <div
        className="hero-track flex w-full will-change-transform"
        style={{
          transform: `translate3d(-${activeIndex * 100}%, 0, 0)`,
          transition: "transform 650ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        {HERO_SPOTLIGHTS.map((slide, idx) => {
          const backdropSrc = tmdbImageUrl(slide.backdropPath, "original");
          const directorHref = `/directors/${encodeURIComponent(slide.director)}`;
          const isCurrent = idx === activeIndex;

          return (
            <div
              key={slide.movie_id}
              aria-hidden={!isCurrent}
              className="relative min-h-[460px] w-full min-w-full shrink-0 overflow-hidden sm:min-h-[520px]"
            >
              {/* Official TMDB Backdrop */}
              {backdropSrc && (
                <Image
                  src={backdropSrc}
                  alt={`${slide.title} backdrop`}
                  fill
                  priority={idx === 0}
                  sizes="(max-width: 1360px) 100vw, 1360px"
                  className={`object-cover object-[center_22%] transition-transform duration-1000 ease-out ${
                    isCurrent ? "scale-100" : "scale-105"
                  }`}
                />
              )}

              {/* Editorial gradient scrim preserving contrast without flattening the image */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-r from-[#101417]/95 via-[#101417]/75 to-[#101417]/15"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#101417] via-transparent to-[#101417]/20"
              />

              {/* Slide Content */}
              <div className="relative z-10 flex min-h-[460px] max-w-[780px] flex-col justify-center px-5 pb-20 pt-10 sm:min-h-[520px] sm:px-12 sm:py-12">
                <div className="mb-4">
                  <span className="inline-flex items-center rounded-full border border-[#ffb599]/40 bg-[#a73a00]/25 px-3 py-1 font-mono-tabular text-[11px] font-medium uppercase tracking-[0.08em] text-[#ffb599]">
                    {slide.badge}
                  </span>
                </div>

                <Link
                  href={`/movies/${slide.movie_id}`}
                  tabIndex={isCurrent ? 0 : -1}
                  className="group block w-fit"
                >
                  <h1 className="hero-title text-[28px] text-[#f7f9fe] transition-colors group-hover:text-[#b7c4ff] sm:text-[42px]">
                    {slide.title}
                  </h1>
                </Link>

                <p className="editorial-tagline mt-3 text-[17px] text-[#e0e2e7] sm:text-[21px]">
                  &ldquo;{slide.tagline}&rdquo;
                </p>

                {/* Technical Metadata — IBM Plex Mono */}
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono-tabular text-xs text-[#c4c5d7]">
                  <span className="inline-flex items-center gap-1 font-medium text-[#ffb599]">
                    <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    {slide.score.toFixed(1)} IMDb
                  </span>
                  <span>{slide.year}</span>
                  <span>{slide.runtime}</span>
                  <span className="font-cabinet text-xs text-[#e0e2e7]">
                    {slide.genres.join(" · ")}
                  </span>
                  <span className="font-cabinet text-xs text-[#c4c5d7]">
                    Dir. {slide.director} ({slide.country})
                  </span>
                </div>

                <p className="mt-4 max-w-[620px] text-[15px] leading-relaxed text-[#e0e2e7]/90">
                  {slide.overview}
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    href={`/movies/${slide.movie_id}`}
                    tabIndex={isCurrent ? 0 : -1}
                    className="inline-flex items-center gap-2 rounded-full bg-[#1d4ed8] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0037b0]"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    View Intelligence &amp; Recommendations
                  </Link>
                  <Link
                    href={directorHref}
                    tabIndex={isCurrent ? 0 : -1}
                    className="inline-flex items-center gap-2 rounded-full border border-[#c4c5d7]/40 bg-[#181c20]/70 px-5 py-2.5 text-sm font-semibold text-[#f7f9fe] backdrop-blur-sm transition-colors hover:border-[#b7c4ff] hover:text-[#b7c4ff]"
                  >
                    <Clapperboard className="h-4 w-4" aria-hidden="true" />
                    Director Filmography
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Prev / Next Controls */}
      <div className="absolute bottom-5 right-5 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous spotlight film"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#c4c5d7]/35 bg-[#101417]/75 text-[#f7f9fe] backdrop-blur-sm transition-colors duration-150 hover:border-[#b7c4ff] hover:text-[#b7c4ff] active:bg-[#181c20]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Next spotlight film"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#c4c5d7]/35 bg-[#101417]/75 text-[#f7f9fe] backdrop-blur-sm transition-colors duration-150 hover:border-[#b7c4ff] hover:text-[#b7c4ff] active:bg-[#181c20]"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Slide Indicators (large tap targets with compact inner pills) */}
      <div
        className="absolute bottom-4 left-5 z-20 flex items-center gap-0.5 sm:left-12"
        role="group"
        aria-label="Spotlight slides"
      >
        {HERO_SPOTLIGHTS.map((item, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={item.movie_id}
              type="button"
              aria-pressed={active}
              aria-label={`Show ${item.title}`}
              onClick={() => goTo(idx)}
              className="group inline-flex h-7 items-center justify-center px-1 focus-visible:outline-2"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-300 ${
                  active
                    ? "w-7 bg-[#b7c4ff]"
                    : "w-2 bg-[#c4c5d7]/40 group-hover:bg-[#c4c5d7]/75"
                }`}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
