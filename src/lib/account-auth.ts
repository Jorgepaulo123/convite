const ACCOUNT_TOKEN_KEY = "invitation_account_token";

export function getAccountToken(): string | null {
  if (typeof sessionStorage === "undefined") return null;
  return sessionStorage.getItem(ACCOUNT_TOKEN_KEY);
}

export function storeAccountToken(token: string): void {
  sessionStorage.setItem(ACCOUNT_TOKEN_KEY, token);
}

export function clearAccountToken(): void {
  sessionStorage.removeItem(ACCOUNT_TOKEN_KEY);
}
