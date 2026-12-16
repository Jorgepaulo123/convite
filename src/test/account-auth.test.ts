import { afterEach, describe, expect, it } from "vitest";
import {
  clearAccountToken,
  getAccountToken,
  storeAccountToken,
} from "@/lib/account-auth";

describe("account session storage", () => {
  afterEach(() => {
    clearAccountToken();
  });

  it("keeps the login token between browser sessions", () => {
    storeAccountToken("persistent-token");

    expect(localStorage.getItem("invitation_account_token")).toBe(
      "persistent-token",
    );
    expect(getAccountToken()).toBe("persistent-token");
  });

  it("migrates existing tab sessions to persistent storage", () => {
    sessionStorage.setItem("invitation_account_token", "legacy-token");

    expect(getAccountToken()).toBe("legacy-token");
    expect(localStorage.getItem("invitation_account_token")).toBe(
      "legacy-token",
    );
    expect(sessionStorage.getItem("invitation_account_token")).toBeNull();
  });
});
