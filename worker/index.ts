import app from './api';

// Cloudflare Workers entry (wrangler.workers.toml). Only /api/* gets here; the
// app itself is served from dist/ as static assets.
export default app;
