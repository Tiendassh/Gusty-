<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/d3e6f4e7-db2f-4fcf-a72f-aed3418a243b

## Run Locally

**Prerequisites:** Node.js

1. Install dependencies:
   `npm install`
2. Copy `.env.example` to `.env.local` and set the required values.
3. Run the app:
   `npm run dev`
4. Open the app in your browser at `http://localhost:8000`

## Port configuration

This project is configured to run on port `8000` by default.

If you want to override it explicitly, run:

```bash
PORT=8000 npm run dev
```

or:

```bash
PORT=8000 npm run start
```
