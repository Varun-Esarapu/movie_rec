import { API_BASE_URL } from "@/lib/config";
import type {
  BackendHealth,
  DirectorFilmographyResponse,
  MovieRecord,
  MovieSimilarResponse,
  UserRecommendationsResponse,
} from "@/types/cinema";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function fetchJson<T>(path: string, timeoutMs = 12000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) {
      let detail = `Request failed (${res.status})`;
      try {
        const body = await res.json();
        if (body?.error || body?.detail) detail = body.error || body.detail;
      } catch {
        // ignore JSON parse errors on error responses
      }
      throw new ApiError(detail, res.status);
    }
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("Backend request timed out", 504);
    }
    throw new ApiError(
      err instanceof Error ? err.message : "Unable to reach Django backend",
      0
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function getBackendHealth(): Promise<BackendHealth> {
  try {
    return await fetchJson<BackendHealth>("/health/", 5000);
  } catch (err) {
    return {
      status: "offline",
      database: "disconnected",
      detail: err instanceof Error ? err.message : "Backend unreachable",
    };
  }
}

export interface PersonSearchResult {
  id: number;
  name: string;
  department: string;
  role: string;
  profile_url: string | null;
  popularity: number;
  known_for: string[];
}

export async function searchMovies(query: string): Promise<MovieRecord[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  return fetchJson<MovieRecord[]>(`/movies/search/?q=${encodeURIComponent(q)}`);
}

export async function searchPeople(query: string): Promise<PersonSearchResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  return fetchJson<PersonSearchResult[]>(`/people/search/?q=${encodeURIComponent(q)}`);
}

export async function discoverMovies(params: {
  genres: string[];
  limit?: number;
  page?: number;
  sort?: "vote_average.desc" | "popularity.desc";
}): Promise<MovieRecord[]> {
  const sp = new URLSearchParams();
  if (params.genres.length > 0) sp.set("genres", params.genres.join(","));
  sp.set("limit", String(params.limit ?? 20));
  sp.set("page", String(params.page ?? 1));
  sp.set("sort", params.sort ?? "vote_average.desc");
  const data = await fetchJson<{ genres: string[]; results: MovieRecord[] }>(
    `/movies/discover/?${sp.toString()}`
  );
  return data.results || [];
}

export async function getMovieIntelligence(
  movieId: number | string,
  limit = 8,
  source?: "tmdb" | "movielens"
): Promise<MovieSimilarResponse> {
  const sp = new URLSearchParams({ limit: String(limit) });
  if (source === "tmdb") sp.set("source", "tmdb");
  return fetchJson<MovieSimilarResponse>(
    `/movies/${encodeURIComponent(String(movieId))}/similar/?${sp.toString()}`
  );
}

export async function getUserRecommendations(
  userId: number,
  limit = 8
): Promise<UserRecommendationsResponse> {
  return fetchJson<UserRecommendationsResponse>(
    `/recommendations/${encodeURIComponent(String(userId))}/?limit=${limit}`
  );
}

export async function getDirectorFilmography(params: {
  id?: string | number;
  name?: string;
}): Promise<DirectorFilmographyResponse> {
  const sp = new URLSearchParams();
  if (params.id !== undefined && String(params.id).trim() !== "") {
    sp.set("id", String(params.id).trim());
  }
  if (params.name && params.name.trim() !== "") {
    sp.set("name", params.name.trim());
  }
  return fetchJson<DirectorFilmographyResponse>(`/directors/filmography/?${sp.toString()}`);
}
