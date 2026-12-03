/**
 * Google OAuth access tokens from a long-lived refresh token, shared by the
 * Gmail and Calendar clients. Each client has its own refresh token with only
 * the scopes it needs, so a leaked token cannot do more than its one job.
 */

const TOKEN_URL = 'https://oauth2.googleapis.com/token';

/** Refresh the access token this long before Google says it expires. */
const EXPIRY_MARGIN_MS = 60_000;

export interface GoogleOAuthConfig {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  /** Used in error messages, e.g. "Gmail token refresh failed". */
  label: string;
  /** Every entry must be granted; an array entry is satisfied by any one of its scopes. */
  requiredScopes: Array<string | string[]>;
  /** Injected in tests; defaults to the global fetch. */
  fetch?: typeof fetch;
  now?: () => number;
}

export interface GoogleAccessToken {
  /** A valid access token, refreshed when it is about to expire. */
  get(): Promise<string>;
  /** Forget the cached token, e.g. after the API answered 401. */
  invalidate(): void;
}

export function createGoogleAccessToken(config: GoogleOAuthConfig): GoogleAccessToken {
  const doFetch = config.fetch ?? fetch;
  const now = config.now ?? Date.now;
  let cached: { token: string; expiresAt: number } | null = null;

  return {
    async get() {
      if (cached && now() < cached.expiresAt) return cached.token;

      const response = await doFetch(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: config.clientId,
          client_secret: config.clientSecret,
          refresh_token: config.refreshToken,
          grant_type: 'refresh_token',
        }).toString(),
      });
      const data = (await response.json().catch(() => ({}))) as {
        access_token?: string;
        expires_in?: number;
        scope?: string;
        error?: string;
        error_description?: string;
      };
      if (!response.ok || !data.access_token) {
        // invalid_grant = token revoked or expired (e.g. mailbox password changed).
        throw new Error(
          `${config.label} token refresh failed (${response.status} ${data.error ?? ''}): ${data.error_description ?? 'no details'}`
        );
      }
      const granted = (data.scope ?? '').split(' ');
      for (const required of config.requiredScopes) {
        const options = Array.isArray(required) ? required : [required];
        if (!options.some((scope) => granted.includes(scope))) {
          throw new Error(`${config.label} token lacks the ${options.join(' or ')} scope (got: ${data.scope ?? 'none'})`);
        }
      }
      cached = {
        token: data.access_token,
        expiresAt: now() + (data.expires_in ?? 3600) * 1000 - EXPIRY_MARGIN_MS,
      };
      return cached.token;
    },

    invalidate() {
      cached = null;
    },
  };
}
