const SUPABASE_AUTH_COOKIE_PATTERN = /^sb-[a-z0-9]+-auth-token(?:\.\d+)?$/i;

export function hasSupabaseAuthCookie(cookieNames: readonly string[]) {
  return cookieNames.some((name) => SUPABASE_AUTH_COOKIE_PATTERN.test(name));
}
