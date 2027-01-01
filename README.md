# CineMatch AI — Cobalt Archive

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs)](https://nextjs.org/)
[![Django REST Framework](https://img.shields.io/badge/Django%20REST%20Framework-3.15-092E20?logo=django)](https://www.django-rest-framework.org/)
[![Apache Spark](https://img.shields.io/badge/Apache%20Spark-3.5-E25A1C?logo=apachespark)](https://spark.apache.org/)
[![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python)](https://www.python.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> **Live Frontend (Vercel):** [https://cine-match-ev.vercel.app](https://cine-match-ev.vercel.app)  
> **Live Backend API (Render):** [https://cinematchai-pvbq.onrender.com/api/v1/health/](https://cinematchai-pvbq.onrender.com/api/v1/health/)

An end-to-end movie discovery and recommendation platform featuring a **Next.js (TypeScript + Tailwind CSS)** frontend in the **Cobalt Archive** design system, backed by **Django REST Framework**, **PySpark 3.5 MLlib ALS** (designed for the MovieLens 32M dataset), **TMDB API**, and **OMDb API** (live IMDb ratings).

---

## Engineered By

**Varun Esarapu** — *AI & Data Science Engineer*

* **Portfolio:** [https://e-varun-portfolio.vercel.app/#intro](https://e-varun-portfolio.vercel.app/#intro)
* **GitHub:** [https://github.com/Varun-Esarapu](https://github.com/Varun-Esarapu)
* **LinkedIn:** [https://www.linkedin.com/in/varunesarapu/](https://www.linkedin.com/in/varunesarapu/)
* **Email:** `varunesarapu@gmail.com`

---

## System Architecture

```text
[ MovieLens 32M Dataset ]
          │
          ▼
[ Apache Spark 3.5 MLlib ALS ]  (offline training: rank=16, partitions=40)
          │
          ▼
[ PostgreSQL 15 / SQLite ]      (indexed on user_id, rank)
          │
          ▼
[ Django REST Framework API ]   (deployed on Render via Gunicorn)
     ├── TMDB REST API          (backdrops, posters, cast, filmographies, discovery)
     └── OMDb API               (live IMDb ratings when OMDB_API_KEY is set)
          │
          ▼
[ Next.js App Router Frontend ] (deployed on Vercel · Cobalt Archive UI)
```

---

## Key Features

### Frontend (`frontend-next/`)
* **Cobalt Archive Design System:** Light mode (default, `#F7F9FE`) and Dark mode (`#101417`) with Cobalt (`#1D4ED8` / `#B7C4FF`) and Tangerine (`#A73A00` / `#FFB599`) accents, zero-flicker `localStorage` persistence, and `Cabinet Grotesk` + `IBM Plex Mono` (`tabular-nums`) + `Larken` (serif fallback `Georgia`).
* **Full-Width Sliding Hero Carousel:** 8 curated landmark films with directional horizontal slide transitions, 3.5s autoplay (pauses on hover/focus), slide indicators, and Prev/Next controls.
* **Dual Search (`Movies` | `Actors & Directors`):**
  * Movie search with poster thumbnails, release year, genres, and keyboard navigation.
  * Live person search for actors, actresses, and directors (including global & Indian cinema) with portrait photos and role badges.
* **Top 15 IMDb Archive, Live Genre Discovery & Pagination:** Filter by any genre with `Load more` pagination and a 5-option sort menu (**Highest Rated**, **Lowest Rated**, **Newest First**, **Oldest First**, **Most Popular**).
* **9 Curated Mood Collections (3×3 Grid):** *Mind-Bending*, *Adrenaline & Heist*, *Epic Worldbuilding*, *Neo-Noir Tension*, *Heartfelt Wonder*, *Human Drama*, *Tearjerker & Poignant*, *Slice of Life*, and *Cult Classics* — all powered by live TMDB discovery with `Load more` pagination.
* **Role-Specific Filmographies (`/directors/[id]`):** Automatically detects `Director's Filmography`, `Actor's Filmography`, or `Actress's Filmography` using TMDB's `known_for_department` (so actors who directed 3+ films like *Al Pacino* and *Tom Hanks* still show their complete acting filmography). Includes career span (`start–Present` for active talent), total movie count, `View more` / `View less` biography toggle, and 5-option sorting.
* **Movie Intelligence & Recommendations (`/movies/[id]`):** Official backdrop/poster, tagline, live **IMDb** rating (via OMDb, falling back to TMDB), runtime, clickable genres, clickable cast members, director link, and dual engine modes (*Similar Movie Intelligence* and *User ID Collaborative Filtering*).
* **Collapsible Engine Controls Drawer:** Toggle recommendation mode, adjust Top-K count (`4–12`, step `2`, default `8`), and inspect live backend health telemetry.
* **Scroll-Spy Capsule Navbar & Global Search Shortcut:** Automatically highlights the active section as you scroll through `/` and provides a quick Search icon from any sub-page.
* **Legal & Info Pages:** `/privacy` and `/terms`.

---

## Django REST API Reference (`/api/v1/`)

| Endpoint | Method | Purpose |
|---|---|---|
| `/api/v1/health/` | `GET` | Live DB status, indexed movie count, and precomputed ALS row count |
| `/api/v1/movies/search/?q=<query>` | `GET` | Hybrid TMDB + local DB movie search with title normalization |
| `/api/v1/people/search/?q=<name>` | `GET` | Live TMDB search for actors, actresses, and directors |
| `/api/v1/movies/discover/?genres=...&page=1&limit=20&sort=vote_average.desc` | `GET` | Paginated live TMDB discovery (uses `vote_count.gte=2500` when sorting by rating) |
| `/api/v1/movies/<id>/similar/?limit=8&source=tmdb` | `GET` | Movie metadata, live OMDb IMDb rating, and similar recommendations. Passing `source=tmdb` avoids collisions with MovieLens `movie_id` |
| `/api/v1/recommendations/<user_id>/?limit=8` | `GET` | Precomputed PySpark ALS recommendations for a MovieLens User ID (with popular cold-start fallback) |
| `/api/v1/directors/filmography/?id=<tmdb_id>` or `?name=<name>` | `GET` | Role-aware filmography (director or actor/actress) with biography and credits |
| `/api/v1/ratings/` | `POST` | Submit a user rating (`0.5–5.0`) to staging |

### How Recommendations Work
* **Similar Movie Intelligence:** Uses TMDB `/recommendations` and `/similar` clusters (with language-aware discovery for non-English cinema), falling back to local genre and title overlap when needed. Displayed scores reflect live community ratings (IMDb via OMDb when configured, otherwise TMDB), not probabilities.
* **User ID Collaborative Filtering:** Serves precomputed offline **PySpark 3.5 MLlib ALS** recommendations indexed by `(user_id, rank)`. If a User ID has no precomputed rows in the database, the API clearly flags `fallback: true` and returns popular indexed titles.

---

## Local Development Setup

### 1. Clone & Configure Environment
```powershell
git clone https://github.com/Varun-Esarapu/movie_rec.git
cd movie_rec
```

Create a `.env` file in the repo root (for Django):
```env
TMDB_API_KEY=your_tmdb_api_key
OMDB_API_KEY=your_omdb_api_key
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
```

Create `frontend-next/.env.local` (for Next.js):
```env
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

### 2. Run the Django Backend (Terminal 1)
```powershell
cd backend
python manage.py runserver 8000
```
Verify at `http://127.0.0.1:8000/api/v1/health/`.

### 3. Run the Next.js Frontend (Terminal 2)
```powershell
cd frontend-next
npm install
npm run dev
```
Open `http://localhost:3000`.

---

## Production Deployment

* **Backend (Render):** Root directory `backend`, start command `gunicorn recommender_core.wsgi:application --bind 0.0.0.0:$PORT`, with `TMDB_API_KEY`, `OMDB_API_KEY`, `DJANGO_DEBUG=False`, and `DJANGO_ALLOWED_HOSTS=*`.
* **Frontend (Vercel):** Root directory `frontend-next`, Framework Preset `Next.js`, and **Config** environment variable `NEXT_PUBLIC_API_BASE_URL=https://cinematchai-pvbq.onrender.com/api/v1`.

*(Legacy Streamlit frontend remains preserved in `frontend/app.py` for reference.)*

---

## License

Distributed under the MIT License. See `LICENSE` for details.
