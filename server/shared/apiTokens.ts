// API / MCP token rules shared by both backends.

const DEFAULT_TOKEN_DAYS = 365;
const MAX_TOKEN_DAYS = 3650;

// Requested lifetime in days, kept within 1 day and 10 years. Anything that is
// not a positive number gets the default.
export function clampTokenDays(value: unknown): number {
  const days = Number(value);
  if (!Number.isFinite(days) || days <= 0) return DEFAULT_TOKEN_DAYS;
  return Math.min(Math.max(days, 1), MAX_TOKEN_DAYS);
}

// What the api_tokens table keeps and the UI lists. Requests are checked by
// signature and row id, so the full token is never needed after it is issued and
// a copy of the database must not hand out working credentials.
export function tokenPreview(token: string): string {
  return token.length > 24 ? `${token.slice(0, 12)}...${token.slice(-8)}` : token;
}

// Same cut for rows written by older versions, which stored the full token.
// Safe to run repeatedly: previews are 23 characters long.
export const SCRUB_TOKENS_SQL =
  "UPDATE api_tokens SET token = substr(token, 1, 12) || '...' || substr(token, -8) WHERE length(token) > 24";
