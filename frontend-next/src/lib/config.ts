export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.DJANGO_API_URL ||
  "http://127.0.0.1:8000/api/v1"
).replace(/\/+$/, "");

export const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p";

export function tmdbImageUrl(
  pathOrUrl: string | null | undefined,
  size: "w342" | "w500" | "w780" | "w1280" | "original" = "w500"
): string | null {
  if (!pathOrUrl) return null;
  if (pathOrUrl.startsWith("http://") || pathOrUrl.startsWith("https://")) {
    return pathOrUrl;
  }
  const normalized = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${TMDB_IMAGE_BASE}/${size}${normalized}`;
}

export function extractYear(title: string, releaseDate?: string): string {
  if (releaseDate && releaseDate.length >= 4) {
    return releaseDate.slice(0, 4);
  }
  const match = title.match(/\((\d{4})\)/);
  return match ? match[1] : "";
}

export function cleanTitle(title: string): string {
  const withoutYear = title.replace(/\s*\(\d{4}\)\s*$/, "").trim();
  const flipped = withoutYear.match(/^(.*?),\s*(the|a|an)$/i);
  if (flipped) {
    return `${flipped[2]} ${flipped[1]}`;
  }
  return withoutYear;
}

export function parseGenres(genres: string | null | undefined): string[] {
  if (!genres) return [];
  return genres
    .split(/[|·,]/)
    .map((g) => g.trim())
    .filter(Boolean);
}

export const DEVELOPER_LINKS = {
  name: "Varun Esarapu",
  portfolio: "https://e-varun-portfolio.vercel.app/#intro",
  github: "https://github.com/Varun-Esarapu/movie_rec",
  linkedin: "https://www.linkedin.com/in/varun-esarapu/",
  email: "mailto:varunesarapu@gmail.com",
};
