import { handle } from 'hono/cloudflare-pages';
import app from '../../worker/api';

// Cloudflare Pages entry, kept for sites that have not moved to Workers yet.
export const onRequest = handle(app);
