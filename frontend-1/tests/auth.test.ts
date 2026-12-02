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

describe("resolveApiUrl and authFetch", () => {
  beforeEach(() => {
    localStorageMock.clear();
    sessionStorageMock.clear();
  });

  it("prefixes relative /api paths with apiBase without double-prefixing full URLs", () => {
    const base = "https://invictoria-api.onrender.com";
    assert.equal(
      auth.resolveApiUrl("/api/v1/teams", base),
      "https://invictoria-api.onrender.com/api/v1/teams"
    );
    assert.equal(
      auth.resolveApiUrl("/api/v1/events", base),
      "https://invictoria-api.onrender.com/api/v1/events"
    );
    assert.equal(
      auth.resolveApiUrl("https://invictoria-api.onrender.com/api/v1/teams", base),
      "https://invictoria-api.onrender.com/api/v1/teams"
    );
    assert.equal(auth.resolveApiUrl("//cdn.example.com/a", base), "//cdn.example.com/a");
    assert.equal(auth.resolveApiUrl("/api/v1/teams", ""), "/api/v1/teams");
  });

  it("attaches bearer token and retries once after refreshing on 401", async () => {
    localStorageMock.setItem(
      "invictoria_auth_session",
      JSON.stringify({
        mode: "api",
        access: "expired-token",
        refresh: "refresh-token",
        user: { id: "u1", email: "user@example.com", full_name: "User", role: "USER" },
      })
    );

    const originalFetch = globalThis.fetch;
    const seenAuthHeaders: Array<string | null> = [];
    let teamCalls = 0;

    globalThis.fetch = async (input, init) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.includes("/api/v1/auth/token/refresh")) {
        return new Response(
          JSON.stringify({ success: true, data: { access: "fresh-token" } }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }
      if (url.includes("/api/v1/teams")) {
        teamCalls += 1;
        const headers = new Headers(init?.headers);
        seenAuthHeaders.push(headers.get("Authorization"));
        if (teamCalls === 1) {
          return new Response(JSON.stringify({ success: false }), {
            status: 401,
            headers: { "content-type": "application/json" },
          });
        }
        return new Response(JSON.stringify({ success: true, data: { id: "team-1" } }), {
          status: 201,
          headers: { "content-type": "application/json" },
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    try {
      const res = await auth.authFetch("/api/v1/teams", { method: "POST" });
      assert.equal(res.status, 201);
      assert.deepEqual(seenAuthHeaders, [
        "Bearer expired-token",
        "Bearer fresh-token",
      ]);
      assert.equal(auth.getAuthSession()?.access, "fresh-token");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});
