import { HttpError } from "../../lib/http";
import { config } from "../../config";

/** Google sign-in (OAuth 2.0 authorization code + PKCE). Enabled when GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET are set. */
const clientId = () => process.env.GOOGLE_CLIENT_ID ?? "";
const clientSecret = () => process.env.GOOGLE_CLIENT_SECRET ?? "";
export const googleEnabled = () => Boolean(clientId() && clientSecret());

/** Fixed callback on the website (must be listed in the Google Cloud console). */
export const googleRedirectUri = () => `${config.siteUrl}/api/sponsor/google/callback`;

export function googleAuthUrl(state: string, codeChallenge: string): string {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: clientId(),
    redirect_uri: googleRedirectUri(),
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return url.toString();
}

export type GoogleProfile = { sub: string; email: string; name: string };

/**
 * Exchanges the code for tokens. The ID token comes straight from Google's token endpoint over TLS,
 * so its claims can be trusted after checking audience, issuer, expiry and that the email is verified.
 */
export async function googleProfile(code: string, codeVerifier: string, fetcher: typeof fetch = fetch): Promise<GoogleProfile> {
  const response = await fetcher("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, code_verifier: codeVerifier, client_id: clientId(), client_secret: clientSecret(), redirect_uri: googleRedirectUri(), grant_type: "authorization_code" }),
  });
  if (!response.ok) throw new HttpError(400, "Google sign-in failed.");
  const { id_token: idToken } = (await response.json()) as { id_token?: string };
  const claims = JSON.parse(Buffer.from(idToken?.split(".")[1] ?? "", "base64url").toString("utf8") || "{}") as Record<string, unknown>;
  const validIssuer = claims.iss === "https://accounts.google.com" || claims.iss === "accounts.google.com";
  if (claims.aud !== clientId() || !validIssuer || Number(claims.exp) * 1000 < Date.now() || claims.email_verified !== true || typeof claims.email !== "string" || typeof claims.sub !== "string") {
    throw new HttpError(400, "Google sign-in failed.");
  }
  return { sub: claims.sub, email: claims.email.toLowerCase(), name: typeof claims.name === "string" ? claims.name : claims.email.split("@")[0] };
}
