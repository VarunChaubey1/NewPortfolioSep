// The site key is public. Only the Worker sends the secret to Cloudflare.
export async function verifyEnquiry(env, token, hostname) {
  if (localDevelopment(env, hostname)) return 200;
  if (!env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET_KEY) return 503;
  if (typeof token !== "string" || !token.trim() || token.length > 2048) return 403;
  if (!["www.analystvarun.com", "analystvarun.com"].includes(hostname)) return 403;
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token }),
      signal: AbortSignal.timeout(7000),
      redirect: "manual",
    });
    if (!response.ok) return 503;
    const result = await response.json();
    return result.success === true && result.hostname === hostname && result.action === "enquiry" ? 200 : 403;
  } catch {
    return 503;
  }
}

// Keep local inbox tests offline, even when wrangler imports the public production key.
export function localDevelopment(env, hostname) {
  return !env.TURNSTILE_SECRET_KEY && ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
}
