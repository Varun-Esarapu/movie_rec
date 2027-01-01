import React from "react";
import { DirectorFilmographyClient } from "@/components/DirectorFilmographyClient";

export default async function DirectorPage({
  params,
}: {
  params: Promise<{ directorId: string }>;
}) {
  const { directorId } = await params;
  return <DirectorFilmographyClient directorId={directorId} />;
}
