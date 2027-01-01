from django.urls import path
from api.views import (
    UserRecommendationsView,
    SubmitRatingView,
    MovieSearchView,
    MovieSimilarView,
    DirectorFilmographyView,
    PersonSearchView,
    HealthCheckView,
    MovieDiscoverView
)

urlpatterns = [
    path('health/', HealthCheckView.as_view(), name='health-check'),
    path('recommendations/<int:user_id>/', UserRecommendationsView.as_view(), name='user-recommendations'),
    path('ratings/', SubmitRatingView.as_view(), name='submit-rating'),
    path('movies/discover/', MovieDiscoverView.as_view(), name='movie-discover'),
    path('movies/search/', MovieSearchView.as_view(), name='movie-search'),
    path('people/search/', PersonSearchView.as_view(), name='person-search'),
    path('movies/<int:movie_id>/similar/', MovieSimilarView.as_view(), name='movie-similar'),
    path('directors/filmography/', DirectorFilmographyView.as_view(), name='director-filmography'),
]