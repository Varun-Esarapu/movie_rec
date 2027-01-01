from django.db.models import Q
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from api.models import Recommendation, Movie, UserRatingStaging
from api.serializers import (
    MovieSerializer,
    RecommendationSerializer,
    UserRatingStagingSerializer
)

from api.recommender import (
    get_similar_movies_for_target,
    search_movies_hybrid,
    fetch_movie_credits_and_details,
    fetch_director_filmography,
    fetch_tmdb_data
)
import urllib.parse

class UserRecommendationsView(APIView):
    def get(self, request, user_id):
        limit = int(request.query_params.get('limit', 10))
        recs = Recommendation.objects.filter(user_id=user_id).select_related('movie').order_by('rank')[:limit]
        
        # Fallback to popular items if user has no precomputed recommendations (cold-start mitigation)
        if not recs.exists():
            popular_movies = list(Movie.objects.filter(poster_url__isnull=False, tmdb_id__isnull=False)[:limit])
            data = [
                {
                    "rank": idx + 1,
                    "score": 4.5,
                    "movie": {
                        "movie_id": m.movie_id,
                        "title": m.title,
                        "genres": m.genres,
                        "tmdb_id": m.tmdb_id,
                        "poster_url": m.poster_url
                    }
                }
                for idx, m in enumerate(popular_movies)
            ]
            return Response({"user_id": user_id, "fallback": True, "results": data}, status=status.HTTP_200_OK)

        serialized_recs = RecommendationSerializer(recs, many=True).data
        for item in serialized_recs:
            m = item.get("movie", {})
            if not m.get("poster_url") and m.get("tmdb_id"):
                d = fetch_movie_credits_and_details(m["tmdb_id"])
                if d.get("poster_url"):
                    m["poster_url"] = d["poster_url"]
        return Response({"user_id": user_id, "fallback": False, "results": serialized_recs}, status=status.HTTP_200_OK)

class SubmitRatingView(APIView):
    def post(self, request):
        serializer = UserRatingStagingSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response({"message": "Rating recorded successfully", "data": serializer.data}, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class MovieSearchView(APIView):
    def get(self, request):
        query = request.query_params.get('q', '').strip()
        if not query or len(query) < 2:
            return Response([])
        results = search_movies_hybrid(query, limit=10)
        return Response(results)

MOVIELENS_TO_TMDB = {
    318: 278, 858: 238, 58559: 155, 1221: 240, 1203: 389,
    527: 424, 7153: 122, 296: 680, 4993: 120, 2959: 550,
    356: 13, 79132: 27205, 5952: 121, 1213: 769, 2571: 603,
    234160: 438631, 6874: 24, 3578: 98, 109487: 157336,
    74458: 11324, 51662: 1271, 1954: 1366, 69757: 19913,
    943929: 872585, 3949: 641
}

class MovieSimilarView(APIView):
    def get(self, request, movie_id):
        limit = int(request.query_params.get('limit', 8))
        source = request.query_params.get('source', '').strip().lower()
        mapped_tmdb_id = MOVIELENS_TO_TMDB.get(int(movie_id))

        if source == 'tmdb':
            # Explicit TMDB ID space — never collide with MovieLens movie_id
            target = Movie.objects.filter(tmdb_id=movie_id).first()
            lookup_tmdb_id = movie_id
        else:
            target = (
                Movie.objects.filter(movie_id=movie_id).first()
                or Movie.objects.filter(tmdb_id=movie_id).first()
                or (Movie.objects.filter(tmdb_id=mapped_tmdb_id).first() if mapped_tmdb_id else None)
            )
            lookup_tmdb_id = mapped_tmdb_id or movie_id

        if not target:
            # Dynamically fetch from TMDB so any movie ID works even on a fresh cloud database
            tmdb_info = fetch_tmdb_data(f"movie/{lookup_tmdb_id}")
            if tmdb_info and tmdb_info.get("id"):
                t_id = tmdb_info.get("id")
                title = tmdb_info.get("title") or tmdb_info.get("original_title") or f"Movie {movie_id}"
                poster_path = tmdb_info.get("poster_path")
                poster_url = f"https://image.tmdb.org/t/p/w500{poster_path}" if poster_path else None
                genre_names = [g.get("name", "") for g in tmdb_info.get("genres", []) if g.get("name")]
                genres_str = "|".join(genre_names) or "Drama"
                
                target, _ = Movie.objects.get_or_create(
                    tmdb_id=t_id,
                    defaults={
                        "movie_id": movie_id,
                        "title": title,
                        "genres": genres_str,
                        "poster_url": poster_url
                    }
                )
            else:
                return Response({"error": "Movie not found"}, status=status.HTTP_404_NOT_FOUND)

        # Auto-enrich missing poster or tmdb_id on target
        if not target.poster_url and target.tmdb_id:
            d = fetch_movie_credits_and_details(target.tmdb_id)
            if d.get("poster_url"):
                target.poster_url = d["poster_url"]
                try:
                    target.save(update_fields=["poster_url"])
                except Exception:
                    pass
        elif not target.tmdb_id:
            tmdb_search = fetch_tmdb_data(f"search/movie?query={urllib.parse.quote_plus(target.title)}")
            if tmdb_search and tmdb_search.get("results"):
                hit = tmdb_search["results"][0]
                target.tmdb_id = hit.get("id")
                p_path = hit.get("poster_path")
                if p_path:
                    target.poster_url = f"https://image.tmdb.org/t/p/w500{p_path}"
                try:
                    target.save(update_fields=["tmdb_id", "poster_url"])
                except Exception:
                    pass

        results = get_similar_movies_for_target(target, limit=limit)
        details = fetch_movie_credits_and_details(target.tmdb_id) if target.tmdb_id else {}
        
        # Persist and pass real poster_url if missing from local record
        if details.get("poster_url") and not target.poster_url:
            target.poster_url = details["poster_url"]
            try:
                target.save(update_fields=["poster_url"])
            except Exception:
                pass

        source_data = MovieSerializer(target).data
        if not source_data.get("poster_url") and details.get("poster_url"):
            source_data["poster_url"] = details["poster_url"]
        if details.get("title") and (not source_data.get("title") or source_data.get("title") in ("Selected Film", "")):
            source_data["title"] = details["title"]
        source_data["details"] = details

        return Response({
            "source_movie": source_data,
            "results": results
        })


class DirectorFilmographyView(APIView):
    def get(self, request):
        director_name = request.query_params.get('name', '').strip()
        director_id_raw = request.query_params.get('id', '').strip()
        director_id = int(director_id_raw) if director_id_raw.isdigit() else None
        if not director_name and not director_id:
            return Response({"error": "Director name or id is required"}, status=status.HTTP_400_BAD_REQUEST)
        data = fetch_director_filmography(director_name=director_name, director_id=director_id)
        return Response(data, status=status.HTTP_200_OK)


class PersonSearchView(APIView):
    def get(self, request):
        query = request.query_params.get('q', '').strip()
        if not query or len(query) < 2:
            return Response([])
        q_enc = urllib.parse.quote_plus(query)
        tmdb_data = fetch_tmdb_data(f"search/person?query={q_enc}") or {}
        results = []
        for p in (tmdb_data.get("results") or [])[:10]:
            pid = p.get("id")
            name = p.get("name") or ""
            if not pid or not name:
                continue
            dept = p.get("known_for_department") or ""
            gender = p.get("gender")
            if dept == "Directing":
                role = "Director"
            elif dept == "Acting":
                role = "Actress" if gender == 1 else "Actor"
            else:
                role = dept or "Film Personality"
            p_path = p.get("profile_path")
            known_for = [
                (k.get("title") or k.get("name") or "").strip()
                for k in (p.get("known_for") or [])[:3]
                if (k.get("title") or k.get("name"))
            ]
            results.append({
                "id": pid,
                "name": name,
                "department": dept,
                "role": role,
                "profile_url": f"https://image.tmdb.org/t/p/w342{p_path}" if p_path else None,
                "popularity": float(p.get("popularity") or 0.0),
                "known_for": known_for,
            })
        return Response(results, status=status.HTTP_200_OK)


class HealthCheckView(APIView):
    def get(self, request):
        try:
            movie_count = Movie.objects.count()
            rec_count = Recommendation.objects.count()
            return Response({
                "status": "online",
                "database": "connected",
                "movies_indexed": movie_count,
                "recommendations_indexed": rec_count,
                "engine": "PySpark 3.5 MLlib ALS (precomputed)"
            }, status=status.HTTP_200_OK)
        except Exception as exc:
            return Response({
                "status": "degraded",
                "database": "error",
                "detail": str(exc)
            }, status=status.HTTP_503_SERVICE_UNAVAILABLE)


GENRE_NAME_TO_TMDB_ID = {
    "action": 28, "adventure": 12, "animation": 16, "comedy": 35,
    "crime": 80, "documentary": 99, "drama": 18, "family": 10751,
    "fantasy": 14, "history": 36, "horror": 27, "music": 10402,
    "mystery": 9648, "romance": 10749, "sci-fi": 878, "science fiction": 878,
    "thriller": 53, "war": 10752, "western": 37, "biography": 36,
}

TMDB_ID_TO_GENRE_NAME = {
    28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy",
    80: "Crime", 99: "Documentary", 18: "Drama", 10751: "Family",
    14: "Fantasy", 36: "History", 27: "Horror", 10402: "Music",
    9648: "Mystery", 10749: "Romance", 878: "Sci-Fi", 53: "Thriller",
    10752: "War", 37: "Western",
}


class MovieDiscoverView(APIView):
    def get(self, request):
        genres_param = request.query_params.get('genres', '').strip()
        sort_by = request.query_params.get('sort', 'vote_average.desc').strip()
        page = max(int(request.query_params.get('page', 1)), 1)
        limit = min(max(int(request.query_params.get('limit', 20)), 4), 40)

        genre_names = [g.strip() for g in genres_param.split(',') if g.strip()]
        genre_ids = [
            str(GENRE_NAME_TO_TMDB_ID[g.lower()])
            for g in genre_names
            if g.lower() in GENRE_NAME_TO_TMDB_ID
        ]

        # Use a higher vote threshold for rating-sorted discovery so iconic, widely acclaimed
        # films (e.g. LOTR, Interstellar, Dune, The Matrix) outrank niche low-vote outliers.
        min_votes = 2500 if sort_by == 'vote_average.desc' else 500
        endpoint = f"discover/movie?sort_by={sort_by}&vote_count.gte={min_votes}&page={page}"
        if genre_ids:
            endpoint += f"&with_genres={','.join(genre_ids)}"

        tmdb_data = fetch_tmdb_data(endpoint)
        results = []
        if tmdb_data and tmdb_data.get("results"):
            for item in tmdb_data["results"][:limit]:
                tid = item.get("id")
                title = item.get("title") or item.get("original_title") or ""
                release_date = item.get("release_date") or ""
                year = release_date[:4] if len(release_date) >= 4 else ""
                p_path = item.get("poster_path")
                if not tid or not title:
                    continue
                g_names = [
                    TMDB_ID_TO_GENRE_NAME[gid]
                    for gid in item.get("genre_ids", [])
                    if gid in TMDB_ID_TO_GENRE_NAME
                ]
                results.append({
                    "movie_id": tid,
                    "tmdb_id": tid,
                    "title": f"{title} ({year})" if year else title,
                    "genres": "|".join(g_names) or "Drama",
                    "poster_url": f"https://image.tmdb.org/t/p/w500{p_path}" if p_path else None,
                    "vote_average": round(float(item.get("vote_average") or 0.0), 1),
                    "vote_count": int(item.get("vote_count") or 0),
                    "popularity": float(item.get("popularity") or 0.0),
                })

        # Fallback to local DB if TMDB returned nothing
        if not results:
            qs = Movie.objects.filter(poster_url__isnull=False)
            if genre_names:
                q = Q()
                for g in genre_names:
                    q |= Q(genres__icontains=g)
                qs = qs.filter(q)
            for m in qs[:limit]:
                results.append(MovieSerializer(m).data)

        return Response({"genres": genre_names, "results": results}, status=status.HTTP_200_OK)