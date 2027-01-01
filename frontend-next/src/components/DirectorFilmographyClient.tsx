"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AlertCircle, ArrowLeft, Filter, User } from "lucide-react";
import { MovieCard } from "@/components/MovieCard";
import { getDirectorFilmography } from "@/lib/api";
import { tmdbImageUrl } from "@/lib/config";
import type { DirectorFilmographyResponse } from "@/types/cinema";

export function DirectorFilmographyClient({ directorId }: { directorId: string }) {
  const [data, setData] = useState<DirectorFilmographyResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bioExpanded, setBioExpanded] = useState(false);
  const [sortOrder, setSortOrder] = useState<
    "rating-desc" | "rating-asc" | "year-desc" | "year-asc" | "popular"
  >("rating-desc");

  useEffect(() => {
    let active = true;
    const decoded = decodeURIComponent(directorId);
    const isNumeric = /^\d+$/.test(decoded);

    setLoading(true);
    setError(null);
    getDirectorFilmography(isNumeric ? { id: decoded } : { name: decoded })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load director filmography from backend."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [directorId]);

  const sortedFilms = useMemo(() => {
    const films = data?.films || data?.movies || [];
    return [...films].sort((a, b) => {
      switch (sortOrder) {
        case "rating-asc":
          return Number(a.vote_average || a.score || 0) - Number(b.vote_average || b.score || 0);
        case "year-desc":
          return (b.year || 0) - (a.year || 0);
        case "year-asc":
          return (a.year || 0) - (b.year || 0);
        case "popular":
          return Number(b.vote_count || 0) - Number(a.vote_count || 0);
        default:
          return Number(b.vote_average || b.score || 0) - Number(a.vote_average || a.score || 0);
      }
    });
  }, [data, sortOrder]);

  const stats = useMemo(() => {
    if (sortedFilms.length === 0) return null;
    const years = sortedFilms.map((f) => f.year).filter(Boolean);
    const minYear = Math.min(...years);
    const maxYear = Math.max(...years);
    const currentYear = new Date().getFullYear();
    const span =
      maxYear >= currentYear - 2
        ? `${minYear}–Present`
        : minYear === maxYear
          ? `${minYear}`
          : `${minYear}–${maxYear}`;
    return {
      span,
      count: sortedFilms.length,
    };
  }, [sortedFilms]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1360px] space-y-8 px-4 py-8 sm:px-6">
        <div className="h-[280px] w-full animate-pulse rounded-2xl bg-[var(--surface-low)]" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] animate-pulse rounded-xl bg-[var(--surface-low)]" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-[var(--error)]/40 bg-[var(--surface)] p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-[var(--error)]" aria-hidden="true" />
          <h1 className="editorial-heading mt-4 text-2xl text-[var(--text)]">
            Filmography Unavailable
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            {error || "Director details could not be loaded."}
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--primary-container)] px-5 py-2.5 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

  const profileSrc = tmdbImageUrl(data.profile_url, "w500");

  return (
    <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-10 px-4 py-6 sm:px-6 sm:py-8">
      <Link
        href="/"
        className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Discovery
      </Link>

      {/* Director Hero */}
      <section className="flex flex-col gap-8 rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] sm:p-10 md:flex-row md:items-start">
        <div className="relative mx-auto aspect-[2/3] w-44 shrink-0 overflow-hidden rounded-xl border border-[var(--outline)] bg-[var(--surface-low)] md:mx-0 md:w-52">
          {profileSrc ? (
            <Image
              src={profileSrc}
              alt={`${data.director_name} portrait`}
              fill
              sizes="208px"
              className="object-cover object-top"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
              <User className="h-12 w-12 opacity-40" />
            </div>
          )}
        </div>

        <div className="flex flex-1 flex-col gap-4">
          <span className="inline-flex w-fit items-center rounded-full border border-[var(--secondary)]/35 bg-[var(--surface-low)] px-3 py-1 font-mono-tabular text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--secondary)]">
            {(data.role_label || "Filmography").toUpperCase()}
          </span>

          <h1 className="editorial-heading text-[34px] text-[var(--text)] sm:text-[46px]">
            {data.director_name || data.director}
          </h1>

          {stats && (
            <div className="flex flex-wrap gap-6 border-y border-[var(--outline)] py-3 font-mono-tabular text-xs">
              <div>
                <div className="text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  Career Span
                </div>
                <div className="mt-0.5 text-sm font-medium text-[var(--text)]">{stats.span}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.06em] text-[var(--text-muted)]">
                  Total Movies
                </div>
                <div className="mt-0.5 text-sm font-medium text-[var(--text)]">{stats.count}</div>
              </div>
            </div>
          )}

          {data.biography && (
            <div className="max-w-3xl space-y-2">
              <p
                className={`text-sm leading-relaxed text-[var(--text-muted)] ${
                  bioExpanded ? "" : "line-clamp-4"
                }`}
              >
                {data.biography}
              </p>
              {data.biography.length > 320 && (
                <button
                  type="button"
                  onClick={() => setBioExpanded((prev) => !prev)}
                  className="text-xs font-semibold text-[var(--primary)] hover:underline"
                >
                  {bioExpanded ? "View less" : "View more"}
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Chronological Grid */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--outline)] pb-4">
          <h2 className="editorial-heading text-[24px] text-[var(--text)] sm:text-[28px]">
            Filmography ({sortedFilms.length})
          </h2>

          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--outline)] bg-[var(--surface)] px-3.5 py-1.5">
            <Filter className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
            <label htmlFor="director-sort" className="sr-only">
              Sort filmography
            </label>
            <select
              id="director-sort"
              value={sortOrder}
              onChange={(e) =>
                setSortOrder(
                  e.target.value as
                    | "rating-desc"
                    | "rating-asc"
                    | "year-desc"
                    | "year-asc"
                    | "popular"
                )
              }
              className="bg-transparent text-xs font-semibold text-[var(--text)] focus:outline-none"
            >
              <option value="rating-desc">Highest Rated</option>
              <option value="rating-asc">Lowest Rated</option>
              <option value="year-desc">Newest First</option>
              <option value="year-asc">Oldest First</option>
              <option value="popular">Most Popular</option>
            </select>
          </div>
        </div>

        {sortedFilms.length === 0 ? (
          <p className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-muted)]">
            No feature films found for this director.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {sortedFilms.map((film, idx) => (
              <MovieCard
                key={film.movie_id}
                movieId={film.tmdb_id || film.movie_id}
                title={film.clean_title || film.title}
                posterUrl={film.poster_url}
                year={film.year}
                rank={sortOrder === "rating-desc" ? idx + 1 : undefined}
                rating={film.vote_average ?? film.score}
                ratingLabel="TMDB rating"
                genres={film.genres}
                source="tmdb"
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
