import React from "react";
import { MovieIntelligenceClient } from "@/components/MovieIntelligenceClient";

export default async function MoviePage({
  params,
}: {
  params: Promise<{ movieId: string }>;
}) {
  const { movieId } = await params;
  return <MovieIntelligenceClient movieId={movieId} />;
}
