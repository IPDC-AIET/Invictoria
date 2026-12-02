export const CANONICAL_ADMIN_BASE = "/admin";
const LEGACY_SUPER_ADMIN_PREFIX = "/dashboard/super-admin";

/**
 * Maps `/dashboard/super-admin` (and any sub-path + query string) onto the
 * canonical `/admin` route while preserving query parameters.
 */
export function resolveSuperAdminRedirectTarget(
  pathname: string,
  search = "",
): string {
  const normalizedPath = pathname.startsWith(LEGACY_SUPER_ADMIN_PREFIX)
    ? pathname.slice(LEGACY_SUPER_ADMIN_PREFIX.length)
    : "";
  const trimmedSubPath = normalizedPath.replace(/^\/+/, "");
  const targetPath = trimmedSubPath
    ? `${CANONICAL_ADMIN_BASE}/${trimmedSubPath}`
    : CANONICAL_ADMIN_BASE;
  return `${targetPath}${search}`;
}
