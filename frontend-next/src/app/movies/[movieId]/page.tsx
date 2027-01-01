import React from "react";
import { MovieIntelligenceClient } from "@/components/MovieIntelligenceClient";

export default async function MoviePage({
  params,
  searchParams,
}: {
  params: Promise<{ movieId: string }>;
  searchParams: Promise<{ source?: string }>;
}) {
  const { movieId } = await params;
  const { source } = await searchParams;
  const idSource = source === "tmdb" ? "tmdb" : undefined;
  return <MovieIntelligenceClient movieId={movieId} source={idSource} />;
}
