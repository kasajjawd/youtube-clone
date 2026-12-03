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

## Account setup (email verification)

Accounts are created on the server and only appear in the directory after the
email is verified. Two pieces are needed:

1. **Email delivery** — pick one:

   - **Resend** (recommended, free tier): create an API key at
     <https://resend.com> and set `RESEND_API_KEY`. Set `EMAIL_FROM` to a sender
     on a domain you verified with Resend.
   - **SMTP / Gmail**: set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`,
     `SMTP_USER=you@gmail.com`, `SMTP_PASS=<Google App Password>` and
     `EMAIL_FROM=JewTube <you@gmail.com>`.

2. **Persistent storage** — serverless hosts have no writable disk:

   - **Vercel KV** (Upstash): create a KV database in the Vercel dashboard and
     link it to the project. `KV_REST_API_URL` / `KV_REST_API_TOKEN` are
     injected automatically.
   - **Upstash direct**: set `UPSTASH_REDIS_REST_URL` /
     `UPSTASH_REDIS_REST_TOKEN`.

Set `AUTH_SECRET` to any long random string. Locally, without KV, accounts are
stored in `.data/users.json`. For local testing without an email provider set
`ALLOW_DEV_VERIFICATION=1` and the code is shown in the UI.

## Deployment

The repo is connected to Vercel. Add the env vars above under
**Project → Settings → Environment Variables**, then redeploy. Pushing to
`main` triggers a new build.

## Streaming sources

`lib/stream.ts` holds the source list. Each entry maps a TMDB/IMDb id to an
embed URL; `providersFor()` is used by both `/movies/[id]` and
`/series/[id]`. Add or remove entries there.
