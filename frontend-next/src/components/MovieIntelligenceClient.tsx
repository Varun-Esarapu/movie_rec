"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  AlertCircle,
  ArrowLeft,
  Clapperboard,
  Film,
  Info,
  Layers,
  Star,
  Users,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { MovieCard } from "@/components/MovieCard";
import { getMovieIntelligence, getUserRecommendations } from "@/lib/api";
import { cleanTitle, extractYear, parseGenres, tmdbImageUrl } from "@/lib/config";
import type { MovieSimilarResponse, RecommendationItem } from "@/types/cinema";

export function MovieIntelligenceClient({
  movieId,
  source,
}: {
  movieId: string;
  source?: "tmdb" | "movielens";
}) {
  const { engineMode, setEngineMode, recCount, setDrawerOpen } = useApp();

  const [data, setData] = useState<MovieSimilarResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ALS mode state
  const [alsUserId, setAlsUserId] = useState("");
  const [alsResults, setAlsResults] = useState<RecommendationItem[]>([]);
  const [alsFallback, setAlsFallback] = useState(false);
  const [alsLoading, setAlsLoading] = useState(false);
  const [alsError, setAlsError] = useState<string | null>(null);
  const [alsSubmitted, setAlsSubmitted] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    getMovieIntelligence(movieId, recCount, source)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load movie intelligence from the Django backend."
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [movieId, recCount, source]);

  const handleAlsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = alsUserId.trim();
    if (!/^\d+$/.test(trimmed) || Number(trimmed) <= 0) {
      setAlsError("Enter a valid positive numeric MovieLens User ID.");
      setAlsSubmitted(true);
      setAlsResults([]);
      return;
    }

    setAlsLoading(true);
    setAlsError(null);
    setAlsSubmitted(true);
    try {
      const res = await getUserRecommendations(Number(trimmed), recCount);
      setAlsResults(res.results || []);
      setAlsFallback(Boolean(res.fallback));
    } catch (err) {
      setAlsResults([]);
      setAlsError(
        err instanceof Error
          ? err.message
          : "Unable to reach PySpark ALS recommendations endpoint."
      );
    } finally {
      setAlsLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1360px] space-y-8 px-4 py-8 sm:px-6">
        <div className="h-[420px] w-full animate-pulse rounded-2xl bg-[var(--surface-low)]" />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] animate-pulse rounded-xl bg-[var(--surface-low)]" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-[var(--error)]/40 bg-[var(--surface)] p-8 text-center shadow-[var(--shadow-card)]">
          <AlertCircle className="mx-auto h-10 w-10 text-[var(--error)]" aria-hidden="true" />
          <h1 className="editorial-heading mt-4 text-2xl text-[var(--text)]">
            Backend Connection Unavailable
          </h1>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            {error || "No movie data was returned for this ID."}
          </p>
          <p className="mt-2 font-mono-tabular text-xs text-[var(--text-muted)]">
            Ensure Django REST Framework is running at your configured API URL.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[var(--primary-container)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

  const movie = data.source_movie;
  const details = movie.details || {};
  const title = cleanTitle(details.title || movie.title);
  const year = extractYear(movie.title, details.release_date);
  const posterSrc = tmdbImageUrl(details.poster_url || movie.poster_url, "w500");
  const backdropSrc = tmdbImageUrl(details.backdrop_url, "original");
  const genres =
    details.genres && details.genres.length > 0
      ? details.genres.map((g) => g.name)
      : parseGenres(movie.genres);
  const directorHref = details.director_id
    ? `/directors/${details.director_id}`
    : details.director
      ? `/directors/${encodeURIComponent(details.director)}`
      : null;

  return (
    <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-10 px-4 py-6 sm:px-6 sm:py-8">
      <Link
        href="/"
        className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to Discovery
      </Link>

      {/* Movie Intelligence Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-[var(--outline)] bg-[#101417] shadow-[var(--shadow-card)]">
        {backdropSrc && (
          <Image
            src={backdropSrc}
            alt={`${title} backdrop`}
            fill
            priority
            sizes="(max-width: 1360px) 100vw, 1360px"
            className="object-cover object-center opacity-45"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#101417]/95 via-[#101417]/85 to-[#101417]/65"
        />

        <div className="relative z-10 flex flex-col gap-8 p-6 sm:p-10 md:flex-row md:items-start">
          {/* Official Poster */}
          <div className="relative mx-auto aspect-[2/3] w-48 shrink-0 overflow-hidden rounded-xl border border-[#c4c5d7]/25 bg-[#181c20] shadow-2xl md:mx-0 md:w-60">
            {posterSrc ? (
              <Image
                src={posterSrc}
                alt={`${title} official poster`}
                fill
                sizes="240px"
                className="object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-[#c4c5d7]">
                <Film className="h-10 w-10 opacity-50" />
              </div>
            )}
          </div>

          {/* Metadata & Intelligence */}
          <div className="flex flex-1 flex-col gap-4">
            <span className="inline-flex w-fit items-center rounded-full border border-[#ffb599]/40 bg-[#a73a00]/25 px-3 py-1 font-mono-tabular text-[11px] font-medium uppercase tracking-[0.08em] text-[#ffb599]">
              MOVIE INTELLIGENCE · ID {movie.movie_id}
            </span>

            <h1 className="hero-title text-[28px] text-[#f7f9fe] sm:text-[42px]">{title}</h1>

            {details.tagline && (
              <p className="editorial-tagline text-[18px] text-[#e0e2e7] sm:text-[21px]">
                &ldquo;{details.tagline}&rdquo;
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 font-mono-tabular text-xs text-[#c4c5d7]">
              {details.imdb_rating != null ? (
                <span className="inline-flex items-center gap-1 font-medium text-[#ffb599]">
                  <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  {Number(details.imdb_rating).toFixed(1)} IMDb
                </span>
              ) : details.vote_average != null ? (
                <span className="inline-flex items-center gap-1 font-medium text-[#ffb599]">
                  <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  {Number(details.vote_average).toFixed(1)} TMDB
                </span>
              ) : null}
              {year && <span>{year}</span>}
              {details.runtime && <span>{details.runtime}</span>}
              {details.vote_count != null && (
                <span>{Number(details.vote_count).toLocaleString()} votes</span>
              )}
            </div>

            {genres.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {genres.map((g) => {
                  const mapped = g === "Science Fiction" ? "Sci-Fi" : g;
                  return (
                    <Link
                      key={g}
                      href={`/?genre=${encodeURIComponent(mapped)}#top-15-section`}
                      className="rounded-full border border-[#c4c5d7]/30 bg-[#181c20]/60 px-3 py-1 text-xs font-medium text-[#e0e2e7] transition-colors hover:border-[#b7c4ff] hover:text-[#b7c4ff]"
                    >
                      {g}
                    </Link>
                  );
                })}
              </div>
            )}

            {details.overview && (
              <p className="max-w-3xl text-[15px] leading-relaxed text-[#e0e2e7]/90">
                {details.overview}
              </p>
            )}

            {details.cast && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#c4c5d7]">
                <span className="font-semibold text-[#f7f9fe]">Cast:</span>
                {details.cast
                  .split(",")
                  .map((n) => n.trim())
                  .filter(Boolean)
                  .map((actor, idx, arr) => (
                    <React.Fragment key={actor}>
                      <Link
                        href={`/directors/${encodeURIComponent(actor)}`}
                        className="underline decoration-[#c4c5d7]/35 underline-offset-2 transition-colors hover:text-[#b7c4ff] hover:decoration-[#b7c4ff]"
                      >
                        {actor}
                      </Link>
                      {idx < arr.length - 1 && <span>,</span>}
                    </React.Fragment>
                  ))}
              </div>
            )}

            {details.director && directorHref && (
              <div className="pt-2">
                <Link
                  href={directorHref}
                  className="inline-flex items-center gap-2 rounded-full border border-[#c4c5d7]/40 bg-[#181c20]/70 px-4 py-2 text-xs font-semibold text-[#f7f9fe] transition-colors hover:border-[#b7c4ff] hover:text-[#b7c4ff]"
                >
                  <Clapperboard className="h-3.5 w-3.5" aria-hidden="true" />
                  Dir. {details.director} · View Filmography
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Mode Switcher */}
      <section className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--outline)] pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEngineMode("similar")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              engineMode === "similar"
                ? "bg-[var(--primary-container)] text-white"
                : "border border-[var(--outline)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--primary)]"
            }`}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            Similar Movie Intelligence
          </button>
          <button
            type="button"
            onClick={() => setEngineMode("als")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
              engineMode === "als"
                ? "bg-[var(--primary-container)] text-white"
                : "border border-[var(--outline)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--primary)]"
            }`}
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            User ID Collaborative Filtering (PySpark ALS)
          </button>
        </div>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="rounded-full border border-[var(--outline)] bg-[var(--surface)] px-3.5 py-1.5 font-mono-tabular text-xs font-medium text-[var(--text-muted)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
        >
          Top-K: {recCount}
        </button>
      </section>

      {/* Recommendations Content */}
      {engineMode === "similar" ? (
        <section className="space-y-6">
          <div>
            <h2 className="editorial-heading text-[24px] text-[var(--text)] sm:text-[28px]">
              Recommended Movies
            </h2>
            <p className="mt-1 text-sm text-[var(--text-muted)]">
              Showing {data.results.length} related titles ranked by backend cluster score.
            </p>
          </div>

          {data.results.length === 0 ? (
            <p className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-muted)]">
              No similar movies were returned for this title.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {data.results.map((item) => (
                  <MovieCard
                    key={`${item.rank}-${item.movie.movie_id}`}
                    movieId={item.movie.movie_id}
                    title={item.movie.title}
                    posterUrl={item.movie.poster_url}
                    genres={item.movie.genres}
                    rank={item.rank}
                    rating={item.score}
                    ratingLabel="TMDB rating"
                    source={
                      item.movie.tmdb_id && item.movie.movie_id === item.movie.tmdb_id
                        ? "tmdb"
                        : "movielens"
                    }
                  />
              ))}
            </div>
          )}

          {/* Transparent Explanation */}
          <div className="rounded-2xl border border-[var(--outline)] bg-[var(--surface-low)] p-6">
            <div className="flex items-start gap-3">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-[var(--primary)]" aria-hidden="true" />
              <div>
                <h3 className="editorial-heading text-lg text-[var(--text)]">
                  How These Recommendations Are Selected
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-muted)]">
                  Selected using shared audience clusters, genre overlap, and language-aware
                  matching. Scores shown are live TMDB community ratings (which can differ slightly
                  from IMDb ratings). Technical pipeline details are documented in the project
                  README.
                </p>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="space-y-6">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-6 md:flex-row md:items-end">
            <div>
              <h2 className="editorial-heading text-[24px] text-[var(--text)] sm:text-[28px]">
                User ID Collaborative Filtering
              </h2>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Enter a MovieLens User ID to fetch precomputed PySpark MLlib ALS recommendations
                (Top-{recCount}).
              </p>
            </div>
            <form onSubmit={handleAlsSubmit} className="flex items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                value={alsUserId}
                onChange={(e) => setAlsUserId(e.target.value)}
                placeholder="e.g. 12"
                aria-label="MovieLens User ID"
                className="w-36 rounded-full border border-[var(--outline)] bg-[var(--surface-low)] px-4 py-2 font-mono-tabular text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={alsLoading}
                className="rounded-full bg-[var(--primary-container)] px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
              >
                {alsLoading ? "Loading..." : "Predict"}
              </button>
            </form>
          </div>

          {alsError && (
            <div className="rounded-xl border border-[var(--error)]/40 bg-[var(--surface-low)] px-4 py-3 text-sm text-[var(--error)]">
              {alsError}
            </div>
          )}

          {alsSubmitted && !alsLoading && !alsError && alsResults.length === 0 && (
            <p className="text-sm text-[var(--text-muted)]">
              No recommendations found for User ID {alsUserId}.
            </p>
          )}

          {alsResults.length > 0 && (
            <div className="space-y-4">
              {alsFallback && (
                <p className="rounded-xl bg-[var(--surface-low)] px-4 py-2.5 text-xs text-[var(--secondary)]">
                  Cold-start fallback: User {alsUserId} has no precomputed ALS rows in the database,
                  so popular indexed titles are displayed instead.
                </p>
              )}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {alsResults.map((item) => (
                  <MovieCard
                    key={`${item.rank}-${item.movie.movie_id}`}
                    movieId={item.movie.movie_id}
                    title={item.movie.title}
                    posterUrl={item.movie.poster_url}
                    genres={item.movie.genres}
                    rank={item.rank}
                    rating={item.score}
                    ratingLabel={alsFallback ? "Fallback score" : "ALS predicted rating"}
                  />
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
