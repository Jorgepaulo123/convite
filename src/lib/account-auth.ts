const ACCOUNT_TOKEN_KEY = "invitation_account_token";

export function getAccountToken(): string | null {
  if (typeof window === "undefined") return null;
  const token = window.localStorage.getItem(ACCOUNT_TOKEN_KEY);
  if (token) return token;
  const legacyToken = window.sessionStorage.getItem(ACCOUNT_TOKEN_KEY);
  if (legacyToken) {
    window.localStorage.setItem(ACCOUNT_TOKEN_KEY, legacyToken);
    window.sessionStorage.removeItem(ACCOUNT_TOKEN_KEY);
  }
  return legacyToken;
}

export function storeAccountToken(token: string): void {
  window.localStorage.setItem(ACCOUNT_TOKEN_KEY, token);
  window.sessionStorage.removeItem(ACCOUNT_TOKEN_KEY);
}

export function clearAccountToken(): void {
  window.localStorage.removeItem(ACCOUNT_TOKEN_KEY);
  window.sessionStorage.removeItem(ACCOUNT_TOKEN_KEY);
}
