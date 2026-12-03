# Groic (Music2Gather demo)

A Groic-style shared listening web app.

## Run

```bash
npm install
npm run dev -- --port 3000
```

Demo account: `ava@music2gather.app` / `gather123`

## YouTube integration

The room player uses the YouTube IFrame Player API. Real YouTube search uses the
YouTube Data API v3 and needs an API key.

1. Copy `.env.example` to `.env`.
2. Set `VITE_YOUTUBE_API_KEY` to your YouTube Data API v3 key.
3. Restart the dev server.

With a key, the room's **Search** tab searches YouTube and the demo catalogue.
Without a key, YouTube search is disabled and a **YouTube link / video ID** field
is shown instead; pasted videos play through the same shared YouTube player.

The key is read from the environment at build time. Do not commit `.env`.
