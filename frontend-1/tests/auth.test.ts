import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

const localStorageMock = createMemoryStorage();
const sessionStorageMock = createMemoryStorage();
const eventTarget = new EventTarget();

Object.defineProperty(globalThis, "window", {
  value: {
    localStorage: localStorageMock,
    sessionStorage: sessionStorageMock,
    dispatchEvent: (ev: Event) => eventTarget.dispatchEvent(ev),
  },
  configurable: true,
});

// Pre-seed obsolete plaintext credentials before importing auth.ts to verify cleanup on load.
localStorageMock.setItem(
  "invictoria_registered_users",
  JSON.stringify([{ email: "old@example.com", password: "plaintext-password" }])
);

const auth = await import("../src/utils/auth.ts");

describe("auth.ts S2 plaintext password removal", () => {
  beforeEach(() => {
    localStorageMock.clear();
    sessionStorageMock.clear();
  });

  it("clears legacy invictoria_registered_users on module init and session reads", () => {
    localStorageMock.setItem(
      "invictoria_registered_users",
      JSON.stringify([{ email: "legacy@example.com", password: "secret" }])
    );
    assert.equal(auth.getAuthSession(), null);
    assert.equal(localStorageMock.getItem("invictoria_registered_users"), null);
  });

  it("rejects legacy local-mode sessions in storage", () => {
    localStorageMock.setItem(
      "invictoria_auth_session",
      JSON.stringify({
        mode: "local",
        user: { id: "1", email: "a@b.com", full_name: "A", role: "USER" },
      })
    );
    assert.equal(auth.getAuthSession(), null);
    assert.equal(localStorageMock.getItem("invictoria_auth_session"), null);
  });

  it("does not fall back to localStorage or persist passwords when offline during registration", async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      throw new TypeError("Network unreachable");
    };
    try {
      await assert.rejects(
        () =>
          auth.registerAccount({
            fullName: "Test User",
            email: "test@example.com",
            usn: "4AL23CS001",
            department: "CSE",
            contactNumber: "9876543210",
            password: "SuperSecretPassword123!",
          }),
        /Unable to reach the authentication server/
      );
      assert.equal(localStorageMock.getItem("invictoria_registered_users"), null);
      assert.equal(localStorageMock.getItem("invictoria_auth_session"), null);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("falls back to admin login when the user endpoint rejects an ADMIN account", async () => {
    const originalFetch = globalThis.fetch;
    const calls: string[] = [];

    globalThis.fetch = async (input) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      calls.push(url);
      if (url.includes("/api/v1/auth/login")) {
        return new Response(
          JSON.stringify({
            success: false,
            error: {
              code: "UNAUTHORIZED",
              message: "No active account found with the given credentials",
            },
          }),
          { status: 401, headers: { "content-type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({
          success: true,
          data: {
            access: "admin-access-token",
            refresh: "admin-refresh-token",
            user: {
              id: "admin-1",
              email: "admin@invictoria.demo",
              full_name: "Demo Admin",
              role: "ADMIN",
            },
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    };

    try {
      const result = await auth.loginAccount({
        email: "admin@invictoria.demo",
        password: "DemoPass123!",
        rememberMe: false,
      });

      assert.deepEqual(calls.map((url) => new URL(url, "http://localhost").pathname), [
        "/api/v1/auth/login",
        "/api/v1/admin/auth/login",
      ]);
      assert.equal(result.user.role, "ADMIN");
      assert.equal(result.redirectTo, "/admin");
      assert.equal(auth.getAuthSession()?.user.role, "ADMIN");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it("does not fall back to localStorage when offline during login and preserves backend login", async () => {
    const originalFetch = globalThis.fetch;
    localStorageMock.setItem(
      "invictoria_registered_users",
      JSON.stringify([{ email: "test@example.com", password: "SuperSecretPassword123!" }])
    );

    globalThis.fetch = async () => {
      throw new TypeError("Network unreachable");
    };
    try {
      await assert.rejects(
        () =>
          auth.loginAccount({
            email: "test@example.com",
            password: "SuperSecretPassword123!",
            rememberMe: false,
          }),
        /Unable to reach the authentication server/
      );
      assert.equal(localStorageMock.getItem("invictoria_registered_users"), null);
      assert.equal(localStorageMock.getItem("invictoria_auth_session"), null);
    } finally {
      globalThis.fetch = originalFetch;
    }

    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          success: true,
          data: {
            access: "jwt-access-token",
            refresh: "jwt-refresh-token",
            user: {
              id: "user-1",
              email: "test@example.com",
              full_name: "Test User",
              role: "SUPER_ADMIN",
            },
          },
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      );
    try {
      const result = await auth.loginAccount({
        email: "test@example.com",
        password: "SuperSecretPassword123!",
        rememberMe: true,
      });
      assert.equal(result.mode, "api");
      assert.equal(result.redirectTo, "/admin");
      assert.equal(localStorageMock.getItem("invictoria_registered_users"), null);
      const saved = localStorageMock.getItem("invictoria_auth_session") ?? "";
      assert.equal(saved.includes("SuperSecretPassword123!"), false);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
