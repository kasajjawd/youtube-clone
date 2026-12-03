# JewTube

A YouTube-style front end with a movies & series catalog. Catalog data comes
from TMDB; playback uses public embed players (VidSrc / VidFast / Embed.su and
friends) with a server switcher, the same approach Flixer-style sites use.

## Features

- YouTube feed, search, channels, subscriptions, history and likes
- Movies & series browsing with TMDB posters, ratings, cast and trailers
- Stream playback for **both** movies and series episodes with multiple sources
- Real accounts with email verification (6-digit code or one-click link)
- Verified-user directory at `/users`

## Local setup

```bash
npm install
npm run dev
```

`.env` ships with a working TMDB key. Override `TMDB_API_KEY` if you use your
own.

## Accounts

Accounts work out of the box — registering signs you in immediately and the
account appears in `/users`. Two pieces matter for production:

1. **Persistent storage** — serverless hosts have no writable disk. This app is
   already wired for **Upstash Redis** (also what Vercel KV provides):

   - Upstash: set `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
   - Vercel KV: link the database to the project and `KV_REST_API_URL` /
     `KV_REST_API_TOKEN` are injected automatically.

   Locally, with no Redis configured, accounts go to `.data/users.json`.

2. **Optional email verification** — off by default. To require a verified
   email before sign-in:

   - Set `REQUIRE_EMAIL_VERIFICATION=1`.
   - Add a mailer: `RESEND_API_KEY` + `EMAIL_FROM`, or SMTP (`SMTP_HOST`,
     `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM`).
   - Set `AUTH_SECRET` to a long random string.

   Without a mailer, set `ALLOW_DEV_VERIFICATION=1` for local testing and the
   code is shown in the UI.

## Deployment

The repo is connected to Vercel. Add the env vars above under
**Project → Settings → Environment Variables**, then redeploy. Pushing to
`main` triggers a new build.

## Streaming sources

`lib/stream.ts` holds the source list. Each entry maps a TMDB/IMDb id to an
embed URL; `providersFor()` is used by both `/movies/[id]` and
`/series/[id]`. Add or remove entries there.
