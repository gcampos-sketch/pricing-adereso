const allowedHubUsageReaders = new Set(['gcampos@adere.so','jcrodriguez@adere.so']);
export function canReadHubUsage(email?: string, oauthClientId?: string): boolean {
  return !oauthClientId && !!email && allowedHubUsageReaders.has(email);
}
