"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Film, Star } from "lucide-react";
import { cleanTitle, extractYear, parseGenres, tmdbImageUrl } from "@/lib/config";

interface MovieCardProps {
  movieId: number;
  title: string;
  posterUrl: string | null | undefined;
  year?: string | number;
  rating?: number | null;
  ratingLabel?: string;
  rank?: number;
  genres?: string | null;
  source?: "tmdb" | "movielens";
}

export function MovieCard({
  movieId,
  title,
  posterUrl,
  year,
  rating,
  ratingLabel = "TMDB",
  rank,
  genres,
  source,
}: MovieCardProps) {
  const [imgError, setImgError] = useState(false);
  const src = !imgError ? tmdbImageUrl(posterUrl, "w500") : null;
  const displayTitle = cleanTitle(title);
  const displayYear = year ? String(year) : extractYear(title);
  const genreList = parseGenres(genres).slice(0, 2);
  const href = source === "tmdb" ? `/movies/${movieId}?source=tmdb` : `/movies/${movieId}`;

  return (
    <Link
      href={href}
      className="surface-card group flex flex-col overflow-hidden rounded-xl focus-visible:ring-2 focus-visible:ring-[var(--primary)]"
    >
      {/* Unobstructed 2:3 Poster */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[var(--surface-low)]">
        {src ? (
          <Image
            src={src}
            alt={`${displayTitle} movie poster`}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 p-4 text-center text-[var(--text-muted)]">
            <Film className="h-8 w-8 opacity-50" aria-hidden="true" />
            <span className="text-xs font-medium">{displayTitle}</span>
          </div>
        )}
      </div>

      {/* Metadata placed cleanly below poster (no obstructed artwork) */}
      <div className="flex flex-1 flex-col gap-1.5 p-3.5">
        <div className="flex items-center justify-between gap-2 font-mono-tabular text-[11px] font-medium">
          <div className="flex items-center gap-2 text-[var(--text-muted)]">
            {rank !== undefined && (
              <span className="font-semibold text-[var(--primary)]">
                #{String(rank).padStart(2, "0")}
              </span>
            )}
            {displayYear && <span>{displayYear}</span>}
          </div>
          {rating !== undefined && rating !== null && (
            <span
              className="inline-flex items-center gap-1 text-[var(--secondary)]"
              title={ratingLabel}
            >
              <Star className="h-3 w-3 fill-current" aria-hidden="true" />
              {Number(rating).toFixed(1)}
            </span>
          )}
        </div>

        <h3 className="line-clamp-2 text-[14px] font-semibold leading-snug text-[var(--text)] transition-colors group-hover:text-[var(--primary)]">
          {displayTitle}
        </h3>

        {genreList.length > 0 && (
          <p className="mt-auto text-xs text-[var(--text-muted)]">
            {genreList.join(" · ")}
          </p>
        )}
      </div>
    </Link>
  );
}
