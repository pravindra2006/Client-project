/** Latest Cloudflare Turnstile token from the visible form widget. */
let currentToken: string | null = null;

export function setTurnstileToken(token: string | null): void {
  currentToken = token;
}

/** Returns the token once (tokens are single-use) and clears it. */
export function takeTurnstileToken(): string | null {
  const token = currentToken;
  currentToken = null;
  return token;
}
