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
        mapped_tmdb_id = MOVIELENS_TO_TMDB.get(int(movie_id))
        target = (
            Movie.objects.filter(movie_id=movie_id).first()
            or Movie.objects.filter(tmdb_id=movie_id).first()
            or (Movie.objects.filter(tmdb_id=mapped_tmdb_id).first() if mapped_tmdb_id else None)
        )
        if not target:
            lookup_tmdb_id = mapped_tmdb_id or movie_id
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