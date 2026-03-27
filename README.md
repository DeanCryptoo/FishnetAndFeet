# Fishnetandfeets prototype

Static multi-page front-end prototype for a creator subscription platform.

## Included

- Landing page with creator spotlight and leaderboard
- Demo login with fan and creator accounts
- Discover page with search and category filters
- Creator profile page with monthly membership, pay-per-view posts and custom requests
- Messages page with seeded local chat threads
- Dashboard with separate fan and creator views
- Creator onboarding form stored in local storage

## Demo accounts

- `fan@fishnetandfeets.test` / `demo123`
- `creator@fishnetandfeets.test` / `demo123`

## Notes

- This is front-end only. Auth, moderation, uploads, reconciliation and payments are mocked.
- Memberships, unlocks, requests and applications are stored in browser local storage.
- Open `index.html` directly or run a simple static server such as `python -m http.server 4173`.
