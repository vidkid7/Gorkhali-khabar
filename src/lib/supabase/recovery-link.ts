const recoveryHash = /^(?:pkce_)?[a-f0-9]{56}$/;

export function isRecoveryHash(value: unknown): value is string {
  return typeof value === "string" && recoveryHash.test(value);
}

export function readSupabaseRecoveryLink(value: string, supabaseOrigin: string | undefined) {
  const url = URL.parse(value.trim());
  if (!url || url.origin !== supabaseOrigin || url.username || url.password ||
    url.pathname !== "/auth/v1/verify" || url.searchParams.get("type") !== "recovery") {
    return null;
  }
  const token = url.searchParams.get("token");
  return isRecoveryHash(token) ? token : null;
}
