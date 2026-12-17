/**
 * Shared Auth0 role-checking utilities used by `withAuth`, navigation, and admin UI controls.
 *
 * Contract: Must match `AUTH0_NAMESPACE` in `NextJS-React-Portfolio-API/wrangler.jsonc`
 * where roles are issued as a string array under `${AUTH0_NAMESPACE}/roles`.
 */
const AUTH0_NAMESPACE = (
    process.env.NEXT_PUBLIC_AUTH0_NAMESPACE || 'https://guhaprasaanth-portfolio.com'
).replace(/\/+$/, '');

/**
 * Returns `true` when the verified Auth0 JWT payload contains `requiredRole`.
 * Supports the current `${namespace}/roles` array claim and falls back to the
 * legacy singular `${namespace}/role` string claim for backwards compatibility.
 *
 * @param {Record<string, unknown> | null | undefined} user - Decoded Auth0 user payload.
 * @param {string} requiredRole - Role name to verify (e.g. `'admin'`).
 * @returns {boolean}
 */
export const hasUserRole = (user, requiredRole) => {
    if (!user || !requiredRole) return false;
    const rolesClaim = user[`${AUTH0_NAMESPACE}/roles`];
    if (Array.isArray(rolesClaim)) {
        return rolesClaim.includes(requiredRole);
    }
    const legacyRole = user[`${AUTH0_NAMESPACE}/role`];
    return legacyRole === requiredRole;
};

/**
 * Convenience predicate checking whether the signed-in user holds the `'admin'` role.
 *
 * @param {Record<string, unknown> | null | undefined} user
 * @returns {boolean}
 */
export const isAdminUser = (user) => hasUserRole(user, 'admin');
