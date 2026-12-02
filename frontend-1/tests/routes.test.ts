import assert from "node:assert/strict";
import { describe, it } from "node:test";

const { getDashboardPathForRole } = await import("../src/utils/auth.ts");
const { resolveSuperAdminRedirectTarget } = await import(
  "../src/utils/adminRoute.ts"
);

describe("R1 canonical /admin routing", () => {
  it("resolves ADMIN and SUPER_ADMIN to /admin and preserves user/volunteer routes", () => {
    assert.equal(getDashboardPathForRole("ADMIN"), "/admin");
    assert.equal(getDashboardPathForRole("admin"), "/admin");
    assert.equal(getDashboardPathForRole("SUPER_ADMIN"), "/admin");
    assert.equal(getDashboardPathForRole("super_admin"), "/admin");
    assert.equal(getDashboardPathForRole("VOLUNTEER"), "/dashboard/volunteer");
    assert.equal(getDashboardPathForRole("PARTICIPANT"), "/dashboard/user");
    assert.equal(getDashboardPathForRole("USER"), "/dashboard/user");
    assert.equal(getDashboardPathForRole(undefined), "/dashboard/user");
  });

  it("redirects /dashboard/super-admin paths to /admin while preserving subpaths and query strings", () => {
    assert.equal(
      resolveSuperAdminRedirectTarget("/dashboard/super-admin"),
      "/admin"
    );
    assert.equal(
      resolveSuperAdminRedirectTarget("/dashboard/super-admin/"),
      "/admin"
    );
    assert.equal(
      resolveSuperAdminRedirectTarget("/dashboard/super-admin", "?tab=overview"),
      "/admin?tab=overview"
    );
    assert.equal(
      resolveSuperAdminRedirectTarget(
        "/dashboard/super-admin/teams/team-42",
        "?status=PENDING&page=2"
      ),
      "/admin/teams/team-42?status=PENDING&page=2"
    );
  });
});
