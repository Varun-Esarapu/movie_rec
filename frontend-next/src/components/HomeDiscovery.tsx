"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  CloudRain,
  Coffee,
  Filter,
  Flame,
  Globe,
  Moon,
  Search,
  Server,
  Heart,
  Users,
  X,
  Zap,
  Brain,
  Drama,
} from "lucide-react";
import { HeroCarousel } from "@/components/HeroCarousel";
import { MovieCard } from "@/components/MovieCard";
import { ScrollReveal } from "@/components/ScrollReveal";
import { useApp } from "@/components/AppProvider";
import {
  ARCHITECTURE_CARDS,
  GENRE_FILTERS,
  MOOD_COLLECTIONS,
  TOP_15_CATALOG,
} from "@/lib/catalog";
import {
  discoverMovies,
  getUserRecommendations,
  searchMovies,
  searchPeople,
  type PersonSearchResult,
} from "@/lib/api";
import { cleanTitle, extractYear, parseGenres, tmdbImageUrl } from "@/lib/config";
import type { MovieRecord, RecommendationItem } from "@/types/cinema";

// Inline helper icon mapping to avoid unsupported lucide export names
function MoodIcon({ name }: { name: string }) {
  switch (name) {
    case "psychology":
      return <Brain className="h-5 w-5" aria-hidden="true" />;
    case "bolt":
      return <Zap className="h-5 w-5" aria-hidden="true" />;
    case "public":
      return <Globe className="h-5 w-5" aria-hidden="true" />;
    case "dark_mode":
      return <Moon className="h-5 w-5" aria-hidden="true" />;
    case "auto_awesome":
      return <Heart className="h-5 w-5" aria-hidden="true" />;
    case "tearjerker":
      return <CloudRain className="h-5 w-5" aria-hidden="true" />;
    case "slice_of_life":
      return <Coffee className="h-5 w-5" aria-hidden="true" />;
    case "cult":
      return <Flame className="h-5 w-5" aria-hidden="true" />;
    default:
      return <Drama className="h-5 w-5" aria-hidden="true" />;
  }
}

function ArchIcon({ name }: { name: "zap" | "server" | "globe" }) {
  if (name === "zap") return <Zap className="h-5 w-5" aria-hidden="true" />;
  if (name === "server") return <Server className="h-5 w-5" aria-hidden="true" />;
  return <Globe className="h-5 w-5" aria-hidden="true" />;
}

export function HomeDiscovery() {
  const router = useRouter();
  const { engineMode, recCount, setDrawerOpen } = useApp();

  // Search state
  const [searchMode, setSearchMode] = useState<"movies" | "people">("movies");
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<MovieRecord[]>([]);
  const [personResults, setPersonResults] = useState<PersonSearchResult[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  // Filters
  const [selectedGenre, setSelectedGenre] = useState("All");
  const [genreMovies, setGenreMovies] = useState<MovieRecord[]>([]);
  const [genrePage, setGenrePage] = useState(1);
  const [genreLoading, setGenreLoading] = useState(false);
  const [genreLoadingMore, setGenreLoadingMore] = useState(false);
  const [genreHasMore, setGenreHasMore] = useState(true);
  const [genreSort, setGenreSort] = useState<
    "rating-desc" | "rating-asc" | "year-desc" | "year-asc" | "popular"
  >("rating-desc");

  const [selectedMoodId, setSelectedMoodId] = useState<string | null>(null);
  const [moodResults, setMoodResults] = useState<MovieRecord[]>([]);
  const [moodPage, setMoodPage] = useState(1);
  const [moodLoading, setMoodLoading] = useState(false);
  const [moodLoadingMore, setMoodLoadingMore] = useState(false);
  const [moodHasMore, setMoodHasMore] = useState(true);
  const [moodSort, setMoodSort] = useState<
    "rating-desc" | "rating-asc" | "year-desc" | "year-asc" | "popular"
  >("rating-desc");

  // Architecture accordions
  const [expandedArch, setExpandedArch] = useState<Record<number, boolean>>({
    0: true,
    1: true,
    2: true,
  });

  // ALS Collaborative Filtering (visible when engineMode === "als")
  const [alsUserId, setAlsUserId] = useState("");
  const [alsResults, setAlsResults] = useState<RecommendationItem[]>([]);
  const [alsFallback, setAlsFallback] = useState(false);
  const [alsLoading, setAlsLoading] = useState(false);
  const [alsError, setAlsError] = useState<string | null>(null);
  const [alsSubmitted, setAlsSubmitted] = useState(false);

  // Read ?genre=... from URL so genre badges on movie detail pages link directly here
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlGenre = params.get("genre");
    if (urlGenre) {
      setSelectedGenre(urlGenre);
    }
  }, []);

  // Debounced live Django search
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setPersonResults([]);
      setSearchError(null);
      setSearchLoading(false);
      setActiveSuggestion(-1);
      return;
    }

    const timer = window.setTimeout(async () => {
      setSearchLoading(true);
      setSearchError(null);
      try {
        if (searchMode === "people") {
          const res = await searchPeople(trimmed);
          setPersonResults(res);
          setSearchResults([]);
        } else {
          const res = await searchMovies(trimmed);
          setSearchResults(res);
          setPersonResults([]);
        }
        setDropdownOpen(true);
      } catch (err) {
        if (searchMode === "people") {
          setPersonResults([]);
          setSearchError(
            err instanceof Error
              ? `People search unavailable (${err.message}).`
              : "People search unavailable."
          );
        } else {
          const lower = trimmed.toLowerCase();
          const local = TOP_15_CATALOG.filter(
            (m) =>
              m.title.toLowerCase().includes(lower) ||
              (m.genres || "").toLowerCase().includes(lower)
          );
          setSearchResults(local);
          setSearchError(
            err instanceof Error
              ? `Backend search unavailable (${err.message}). Showing local matches.`
              : "Backend search unavailable."
          );
        }
        setDropdownOpen(true);
      } finally {
        setSearchLoading(false);
      }
    }, 280);

    return () => window.clearTimeout(timer);
  }, [query, searchMode]);

  // Close dropdown on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const activeMood = useMemo(
    () => MOOD_COLLECTIONS.find((m) => m.id === selectedMoodId) ?? null,
    [selectedMoodId]
  );

  // Live Genre Discovery from Django/TMDB (not limited to Top 15)
  useEffect(() => {
    if (selectedGenre === "All") {
      setGenreMovies([]);
      setGenrePage(1);
      setGenreHasMore(false);
      setGenreLoading(false);
      return;
    }
    let active = true;
    setGenreLoading(true);
    setGenrePage(1);
    setGenreHasMore(true);
    discoverMovies({ genres: [selectedGenre], limit: 20, page: 1, sort: "vote_average.desc" })
      .then((res) => {
        if (active) {
          setGenreMovies(res);
          setGenreHasMore(res.length >= 20);
        }
      })
      .catch(() => {
        if (active) {
          setGenreMovies(
            TOP_15_CATALOG.filter((m) =>
              parseGenres(m.genres).some((g) => g.toLowerCase() === selectedGenre.toLowerCase())
            )
          );
          setGenreHasMore(false);
        }
      })
      .finally(() => {
        if (active) setGenreLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedGenre]);

  const handleLoadMoreGenre = async () => {
    if (genreLoadingMore || selectedGenre === "All") return;
    const nextPage = genrePage + 1;
    setGenreLoadingMore(true);
    try {
      const more = await discoverMovies({
        genres: [selectedGenre],
        limit: 20,
        page: nextPage,
        sort: genreSort === "popular" ? "popularity.desc" : "vote_average.desc",
      });
      setGenreMovies((prev) => {
        const seen = new Set(prev.map((m) => m.movie_id));
        const uniqueNew = more.filter((m) => !seen.has(m.movie_id));
        return [...prev, ...uniqueNew];
      });
      setGenrePage(nextPage);
      setGenreHasMore(more.length >= 20);
    } catch {
      setGenreHasMore(false);
    } finally {
      setGenreLoadingMore(false);
    }
  };

  // Live Mood Discovery from Django/TMDB (not limited to Top 15)
  useEffect(() => {
    if (!activeMood) {
      setMoodResults([]);
      setMoodPage(1);
      setMoodHasMore(false);
      setMoodLoading(false);
      return;
    }
    let active = true;
    setMoodLoading(true);
    setMoodPage(1);
    setMoodHasMore(true);
    discoverMovies({ genres: activeMood.genres, limit: 15, page: 1, sort: "vote_average.desc" })
      .then((res) => {
        if (active) {
          setMoodResults(res);
          setMoodHasMore(res.length >= 15);
        }
      })
      .catch(() => {
        if (active) {
          const byId = new Map(TOP_15_CATALOG.map((m) => [m.movie_id, m]));
          setMoodResults(
            activeMood.movieIds
              .map((id) => byId.get(id))
              .filter((m): m is MovieRecord => Boolean(m))
          );
          setMoodHasMore(false);
        }
      })
      .finally(() => {
        if (active) setMoodLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeMood]);

  const handleLoadMoreMood = async () => {
    if (moodLoadingMore || !activeMood) return;
    const nextPage = moodPage + 1;
    setMoodLoadingMore(true);
    try {
      const more = await discoverMovies({
        genres: activeMood.genres,
        limit: 15,
        page: nextPage,
        sort: moodSort === "popular" ? "popularity.desc" : "vote_average.desc",
      });
      setMoodResults((prev) => {
        const seen = new Set(prev.map((m) => m.movie_id));
        const uniqueNew = more.filter((m) => !seen.has(m.movie_id));
        return [...prev, ...uniqueNew];
      });
      setMoodPage(nextPage);
      setMoodHasMore(more.length >= 15);
    } catch {
      setMoodHasMore(false);
    } finally {
      setMoodLoadingMore(false);
    }
  };

  const sortMovies = (
    list: MovieRecord[],
    mode: "rating-desc" | "rating-asc" | "year-desc" | "year-asc" | "popular"
  ) =>
    [...list].sort((a, b) => {
      switch (mode) {
        case "rating-asc":
          return Number(a.vote_average || 0) - Number(b.vote_average || 0);
        case "year-desc":
          return Number(extractYear(b.title) || 0) - Number(extractYear(a.title) || 0);
        case "year-asc":
          return Number(extractYear(a.title) || 0) - Number(extractYear(b.title) || 0);
        case "popular":
          return Number(b.popularity || 0) - Number(a.popularity || 0);
        default:
          return Number(b.vote_average || 0) - Number(a.vote_average || 0);
      }
    });

  const filteredMovies =
    selectedGenre === "All" ? TOP_15_CATALOG : sortMovies(genreMovies, genreSort);
  const moodMovies = sortMovies(moodResults, moodSort);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!dropdownOpen || searchResults.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveSuggestion((prev) => (prev + 1) % searchResults.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveSuggestion((prev) => (prev <= 0 ? searchResults.length - 1 : prev - 1));
    } else if (e.key === "Enter" && activeSuggestion >= 0) {
      e.preventDefault();
      const chosen = searchResults[activeSuggestion];
      setDropdownOpen(false);
      router.push(`/movies/${chosen.movie_id}`);
    } else if (e.key === "Escape") {
      setDropdownOpen(false);
    }
  };

  const handleAlsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = alsUserId.trim();
    if (!/^\d+$/.test(trimmed) || Number(trimmed) <= 0) {
      setAlsError("Please enter a valid positive numeric MovieLens User ID.");
      setAlsSubmitted(true);
      setAlsResults([]);
      return;
    }

    setAlsLoading(true);
    setAlsError(null);
    setAlsSubmitted(true);
    try {
      const data = await getUserRecommendations(Number(trimmed), recCount);
      setAlsResults(data.results || []);
      setAlsFallback(Boolean(data.fallback));
    } catch (err) {
      setAlsResults([]);
      setAlsError(
        err instanceof Error
          ? err.message
          : "Unable to fetch PySpark ALS recommendations from backend."
      );
    } finally {
      setAlsLoading(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-12 px-4 py-6 sm:px-6 sm:py-8">
      {/* 1. Hero Spotlight Carousel */}
      <HeroCarousel />

      {/* 2. Search & Genre Filters */}
      <section id="search-section" className="space-y-5">
        <div className="mx-auto max-w-2xl space-y-3" ref={searchWrapRef}>
          {/* Movies / People Toggle */}
          <div className="flex justify-center">
            <div
              role="group"
              aria-label="Search mode"
              className="inline-flex items-center gap-1 rounded-full border border-[var(--outline)] bg-[var(--surface)] p-1"
            >
              <button
                type="button"
                aria-pressed={searchMode === "movies"}
                onClick={() => setSearchMode("movies")}
                className={`rounded-full px-4 py-1 text-xs font-semibold transition-colors ${
                  searchMode === "movies"
                    ? "bg-[var(--primary-container)] text-white"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                Movies
              </button>
              <button
                type="button"
                aria-pressed={searchMode === "people"}
                onClick={() => setSearchMode("people")}
                className={`rounded-full px-4 py-1 text-xs font-semibold transition-colors ${
                  searchMode === "people"
                    ? "bg-[var(--primary-container)] text-white"
                    : "text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                Actors &amp; Directors
              </button>
            </div>
          </div>

          <div className="relative">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => {
                if (searchResults.length > 0 || personResults.length > 0) setDropdownOpen(true);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder={
                searchMode === "people"
                  ? "Search actors, actresses, or directors (e.g. Brad Pitt, Gal Gadot)..."
                  : "Search movies by title or keyword..."
              }
              aria-label="Search movies"
              aria-expanded={dropdownOpen}
              aria-autocomplete="list"
              className="w-full rounded-full border border-[var(--outline)] bg-[var(--surface)] py-3 pl-11 pr-10 text-sm text-[var(--text)] shadow-sm placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSearchResults([]);
                  setDropdownOpen(false);
                  setSearchError(null);
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--surface-low)] hover:text-[var(--text)]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}

            {/* Suggestions Dropdown */}
            {dropdownOpen && (query.trim().length >= 2) && (
              <div
                role="listbox"
                aria-label="Movie search results"
                className="absolute left-0 right-0 top-[calc(100%+8px)] z-30 max-h-96 overflow-y-auto rounded-2xl border border-[var(--outline)] bg-[var(--surface)] p-2 shadow-xl"
              >
                {searchLoading && (
                  <p className="px-3 py-3 text-sm text-[var(--text-muted)]">Searching catalogue...</p>
                )}
                {searchError && (
                  <p className="mb-1 rounded-lg bg-[var(--surface-low)] px-3 py-2 text-xs text-[var(--secondary)]">
                    {searchError}
                  </p>
                )}
                {!searchLoading && searchMode === "movies" && searchResults.length === 0 && (
                  <p className="px-3 py-4 text-center text-sm text-[var(--text-muted)]">
                    No movies found for &ldquo;{query}&rdquo;.
                  </p>
                )}
                {!searchLoading && searchMode === "people" && personResults.length === 0 && (
                  <p className="px-3 py-4 text-center text-sm text-[var(--text-muted)]">
                    No people found for &ldquo;{query}&rdquo;.
                  </p>
                )}
                {!searchLoading &&
                  searchMode === "people" &&
                  personResults.map((person) => (
                    <button
                      key={person.id}
                      type="button"
                      role="option"
                      aria-selected={false}
                      onClick={() => {
                        setDropdownOpen(false);
                        router.push(`/directors/${person.id}`);
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-[var(--surface-low)]"
                    >
                      <div className="h-14 w-10 shrink-0 overflow-hidden rounded-md bg-[var(--surface-low)]">
                        {person.profile_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={person.profile_url}
                            alt=""
                            className="h-full w-full object-cover object-top"
                          />
                        ) : null}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-semibold text-[var(--text)]">
                          {person.name}
                        </div>
                        <div className="truncate text-xs text-[var(--text-muted)]">
                          {person.known_for.join(" · ") || person.department}
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-[var(--outline)] px-2.5 py-0.5 font-mono-tabular text-[10px] font-medium text-[var(--secondary)]">
                        {person.role}
                      </span>
                    </button>
                  ))}
                {!searchLoading &&
                  searchMode === "movies" &&
                  searchResults.map((movie, idx) => {
                    const thumb = tmdbImageUrl(movie.poster_url, "w342");
                    return (
                      <button
                        key={movie.movie_id}
                        type="button"
                        role="option"
                        aria-selected={idx === activeSuggestion}
                        onClick={() => {
                          setDropdownOpen(false);
                          router.push(`/movies/${movie.movie_id}`);
                        }}
                        className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                          idx === activeSuggestion
                            ? "bg-[var(--surface-low)] text-[var(--primary)]"
                            : "hover:bg-[var(--surface-low)]"
                        }`}
                      >
                        <div className="h-14 w-10 shrink-0 overflow-hidden rounded-md bg-[var(--surface-low)]">
                          {thumb ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={thumb}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          ) : null}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-[var(--text)]">
                            {cleanTitle(movie.title)}
                          </div>
                          <div className="truncate text-xs text-[var(--text-muted)]">
                            {parseGenres(movie.genres).slice(0, 3).join(" · ")}
                          </div>
                        </div>
                        <span className="shrink-0 font-mono-tabular text-xs text-[var(--text-muted)]">
                          {extractYear(movie.title)}
                        </span>
                      </button>
                    );
                  })}
              </div>
            )}
          </div>
        </div>

        {/* Genre Filter Pills */}
        <div
          className="flex flex-wrap items-center justify-center gap-2"
          role="group"
          aria-label="Filter movies by genre"
        >
          {GENRE_FILTERS.map((genre) => {
            const active = selectedGenre === genre;
            return (
              <button
                key={genre}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedGenre(genre)}
                className={`rounded-full border px-4 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[var(--primary-container)] bg-[var(--primary-container)] text-white"
                    : "border-[var(--outline)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--primary)] hover:text-[var(--text)]"
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>
      </section>

      {/* ALS Collaborative Filtering Panel (only visible when ALS mode is selected) */}
      {engineMode === "als" && (
        <section
          aria-label="User ID Collaborative Filtering"
          className="rounded-2xl border border-[var(--primary)]/40 bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]"
        >
          <div className="flex flex-col justify-between gap-4 border-b border-[var(--outline)] pb-5 md:flex-row md:items-end">
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono-tabular text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--primary)]">
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                PySpark MLlib ALS · Top-{recCount}
              </span>
              <h2 className="editorial-heading mt-1 text-[24px] text-[var(--text)] sm:text-[28px]">
                User ID Collaborative Filtering
              </h2>
              <p className="mt-1 text-sm text-[var(--text-muted)]">
                Enter a MovieLens User ID to retrieve precomputed ALS recommendations from the
                Django API.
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
                className="w-36 rounded-full border border-[var(--outline)] bg-[var(--surface-low)] px-4 py-2 font-mono-tabular text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={alsLoading}
                className="rounded-full bg-[var(--primary-container)] px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {alsLoading ? "Predicting..." : "Predict"}
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="rounded-full border border-[var(--outline)] px-3 py-2 text-xs font-semibold text-[var(--text-muted)] hover:border-[var(--primary)] hover:text-[var(--text)]"
              >
                K={recCount}
              </button>
            </form>
          </div>

          {alsError && (
            <div className="mt-4 rounded-xl border border-[var(--error)]/40 bg-[var(--surface-low)] px-4 py-3 text-sm text-[var(--error)]">
              {alsError}
            </div>
          )}

          {alsSubmitted && !alsLoading && !alsError && alsResults.length === 0 && (
            <p className="mt-4 text-sm text-[var(--text-muted)]">
              No recommendations returned for User ID {alsUserId}.
            </p>
          )}

          {alsResults.length > 0 && (
            <div className="mt-6 space-y-4">
              {alsFallback && (
                <p className="rounded-xl bg-[var(--surface-low)] px-4 py-2.5 text-xs text-[var(--secondary)]">
                  Cold-start fallback: User {alsUserId} has no precomputed ALS rows in the current
                  database, so popular indexed titles are shown.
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

      {/* 3. Top 15 IMDb Movies Grid */}
      <ScrollReveal>
        <section id="top-15-section" className="scroll-mt-24 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--outline)] pb-4">
          <div>
            <p className="font-mono-tabular text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--secondary)]">
              CURATED ARCHIVE · {filteredMovies.length} TITLES
            </p>
            <h2 className="editorial-heading mt-1 text-[24px] text-[var(--text)] sm:text-[28px]">
              {selectedGenre === "All"
                ? "Top 15 Highest Rated IMDb Movies"
                : `${selectedGenre} Classics`}
            </h2>
          </div>
          {selectedGenre !== "All" && (
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--outline)] bg-[var(--surface)] px-3 py-1.5">
                <Filter className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                <label htmlFor="genre-sort" className="sr-only">
                  Sort genre movies
                </label>
                <select
                  id="genre-sort"
                  value={genreSort}
                  onChange={(e) =>
                    setGenreSort(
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
              <button
                type="button"
                onClick={() => setSelectedGenre("All")}
                aria-label="Clear genre filter"
                title="Clear genre filter"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--outline)] bg-[var(--surface)] text-[var(--text-muted)] transition-colors hover:border-[var(--primary)] hover:text-[var(--text)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {genreLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => (
              <div
                key={i}
                className="aspect-[2/3] animate-pulse rounded-xl bg-[var(--surface-low)]"
              />
            ))}
          </div>
        ) : filteredMovies.length === 0 ? (
          <p className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--text-muted)]">
            No titles in the Top 15 archive match the &ldquo;{selectedGenre}&rdquo; genre.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
              {filteredMovies.map((movie, idx) => (
                <MovieCard
                  key={movie.movie_id}
                  movieId={movie.movie_id}
                  title={movie.title}
                  posterUrl={movie.poster_url}
                  rating={movie.vote_average}
                  ratingLabel={selectedGenre === "All" ? "IMDb rating" : "TMDB rating"}
                  rank={idx + 1}
                  genres={movie.genres}
                  source={selectedGenre === "All" ? "movielens" : "tmdb"}
                />
              ))}
            </div>
            {selectedGenre !== "All" && genreHasMore && (
              <div className="flex justify-center pt-4">
                <button
                  type="button"
                  onClick={() => void handleLoadMoreGenre()}
                  disabled={genreLoadingMore}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--outline)] bg-[var(--surface)] px-6 py-2.5 text-sm font-semibold text-[var(--text)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)] disabled:opacity-60"
                >
                  {genreLoadingMore ? "Loading more..." : `Load more ${selectedGenre} movies`}
                </button>
              </div>
            )}
          </>
        )}
        </section>
      </ScrollReveal>

      {/* 4. Mood Collections */}
      <ScrollReveal>
        <section id="mood-section" className="scroll-mt-24 space-y-6">
        <div className="border-b border-[var(--outline)] pb-4">
          <p className="font-mono-tabular text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--primary)]">
            CURATED EDITORIAL COLLECTIONS
          </p>
          <h2 className="editorial-heading mt-1 text-[24px] text-[var(--text)] sm:text-[28px]">
            Discover by Mood
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Curated thematic groupings mapped to existing catalogue titles.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {MOOD_COLLECTIONS.map((mood) => {
            const active = mood.id === selectedMoodId;
            return (
              <button
                key={mood.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedMoodId(active ? null : mood.id)}
                className={`surface-card flex items-start gap-4 rounded-xl p-5 text-left ${
                  active ? "border-[var(--primary)] bg-[var(--surface-low)]" : ""
                }`}
              >
                <span
                  className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                    active
                      ? "border-[var(--primary-container)] bg-[var(--primary-container)] text-white"
                      : "border-[var(--outline)] bg-[var(--surface-low)] text-[var(--primary)]"
                  }`}
                >
                  <MoodIcon name={mood.icon} />
                </span>
                <div>
                  <h3 className="text-[16px] font-semibold text-[var(--text)]">{mood.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
                    {mood.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {activeMood && (moodLoading || moodMovies.length > 0) && (
          <div className="space-y-4 rounded-2xl border border-[var(--outline)] bg-[var(--surface-low)] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="editorial-heading text-xl text-[var(--text)]">
                {activeMood.title} Selection {!moodLoading && `(${moodMovies.length})`}
              </h3>
              <div className="flex items-center gap-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-[var(--outline)] bg-[var(--surface)] px-3 py-1.5">
                  <Filter className="h-3.5 w-3.5 text-[var(--primary)]" aria-hidden="true" />
                  <label htmlFor="mood-sort" className="sr-only">
                    Sort mood movies
                  </label>
                  <select
                    id="mood-sort"
                    value={moodSort}
                    onChange={(e) =>
                      setMoodSort(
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
                <button
                  type="button"
                  onClick={() => setSelectedMoodId(null)}
                  aria-label="Close mood selection"
                  title="Close mood selection"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--outline)] bg-[var(--surface)] text-[var(--text-muted)] transition-colors hover:border-[var(--primary)] hover:text-[var(--text)]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            {moodLoading ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div
                    key={i}
                    className="aspect-[2/3] animate-pulse rounded-xl bg-[var(--surface)]"
                  />
                ))}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                  {moodMovies.map((movie) => (
                    <MovieCard
                      key={movie.movie_id}
                      movieId={movie.movie_id}
                      title={movie.title}
                      posterUrl={movie.poster_url}
                      rating={movie.vote_average}
                      ratingLabel="TMDB rating"
                      genres={movie.genres}
                      source="tmdb"
                    />
                  ))}
                </div>
                {moodHasMore && (
                  <div className="flex justify-center pt-4">
                    <button
                      type="button"
                      onClick={() => void handleLoadMoreMood()}
                      disabled={moodLoadingMore}
                      className="inline-flex items-center gap-2 rounded-full border border-[var(--outline)] bg-[var(--surface)] px-6 py-2.5 text-sm font-semibold text-[var(--text)] transition-colors hover:border-[var(--primary)] hover:text-[var(--primary)] disabled:opacity-60"
                    >
                      {moodLoadingMore ? "Loading more..." : `Load more ${activeMood.title}`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        )}
        </section>
      </ScrollReveal>

      {/* 5. System Architecture (3 Expandable Cards) */}
      <ScrollReveal>
        <section id="tech-stack-section" className="scroll-mt-24 space-y-6">
        <div className="border-b border-[var(--outline)] pb-4">
          <p className="font-mono-tabular text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--primary)]">
            PRODUCTION PIPELINE
          </p>
          <h2 className="editorial-heading mt-1 text-[24px] text-[var(--text)] sm:text-[28px]">
            System Architecture
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {ARCHITECTURE_CARDS.map((card, idx) => {
            const isOpen = Boolean(expandedArch[idx]);
            return (
              <div
                key={card.title}
                className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] shadow-[var(--shadow-card)]"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() =>
                    setExpandedArch((prev) => ({ ...prev, [idx]: !prev[idx] }))
                  }
                  className="flex w-full items-center justify-between gap-3 p-5 text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--outline)] bg-[var(--surface-low)] text-[var(--primary)]">
                      <ArchIcon name={card.icon} />
                    </span>
                    <div>
                      <p className="font-mono-tabular text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--secondary)]">
                        {card.badge}
                      </p>
                      <h3 className="text-[16px] font-semibold text-[var(--text)]">
                        {card.title}
                      </h3>
                    </div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                  )}
                </button>

                {isOpen && (
                  <div className="space-y-3 border-t border-[var(--outline)] px-5 py-4">
                    {card.specs.map((spec) => (
                      <div key={spec.label} className="space-y-0.5">
                        <div className="font-mono-tabular text-[10px] font-medium uppercase tracking-[0.06em] text-[var(--text-muted)]">
                          {spec.label}
                        </div>
                        <div className="text-xs leading-relaxed text-[var(--text)]">
                          {spec.value}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        </section>
      </ScrollReveal>
    </div>
  );
}
