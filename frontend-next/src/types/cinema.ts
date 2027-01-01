export interface MovieRecord {
  movie_id: number;
  title: string;
  genres: string | null;
  tmdb_id: number | null;
  poster_url: string | null;
  popularity?: number;
  vote_average?: number;
  vote_count?: number;
}

export interface MovieGenreObj {
  id: number;
  name: string;
}

export interface MovieDetails {
  title: string;
  original_language: string;
  genres: MovieGenreObj[];
  poster_url: string;
  backdrop_url: string;
  overview: string;
  tagline: string;
  director: string;
  director_id: number | null;
  cast: string;
  runtime: string;
  vote_average: number | null;
  vote_count: number | null;
  imdb_rating?: number | null;
  release_date: string;
  imdb_id: string;
}

export interface SourceMovie extends MovieRecord {
  details: MovieDetails;
}

export interface RecommendationItem {
  rank: number;
  score: number;
  movie: MovieRecord;
}

export interface MovieSimilarResponse {
  source_movie: SourceMovie;
  results: RecommendationItem[];
}

export interface UserRecommendationsResponse {
  user_id: number;
  fallback: boolean;
  results: RecommendationItem[];
}

export interface DirectorFilm {
  movie_id: number;
  tmdb_id: number;
  title: string;
  clean_title: string;
  year: number;
  release_date: string;
  poster_url: string;
  score: number;
  vote_average: number;
  vote_count: number;
  genres: string;
  overview: string;
}

export interface DirectorFilmographyResponse {
  director: string;
  director_name: string;
  director_id: number | null;
  role_label?: string;
  profile_url: string;
  biography: string;
  birthplace: string;
  birthday: string;
  films: DirectorFilm[];
  movies: DirectorFilm[];
}

export interface BackendHealth {
  status: "online" | "degraded" | "offline";
  database: string;
  movies_indexed?: number;
  recommendations_indexed?: number;
  engine?: string;
  detail?: string;
}

export interface SpotlightItem {
  movie_id: number;
  tmdb_id: number;
  title: string;
  year: string;
  runtime: string;
  score: number;
  genres: string[];
  director: string;
  country: string;
  tagline: string;
  badge: string;
  overview: string;
  backdropPath: string;
  posterPath: string;
}

export interface MoodCollection {
  id: string;
  title: string;
  subtitle: string;
  icon:
    | "psychology"
    | "bolt"
    | "public"
    | "dark_mode"
    | "auto_awesome"
    | "theater_comedy"
    | "tearjerker"
    | "slice_of_life"
    | "cult";
  movieIds: number[];
  genres: string[];
}

export type EngineMode = "similar" | "als";
