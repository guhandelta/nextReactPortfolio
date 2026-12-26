import { describe, it, expect } from 'vitest';
import { hasUserRole, isAdminUser } from '../../helpers/authUtils';

describe('helpers/authUtils', () => {
    it('returns false when user or requiredRole is missing', () => {
        expect(hasUserRole(null, 'admin')).toBe(false);
        expect(hasUserRole(undefined, 'admin')).toBe(false);
        expect(hasUserRole({}, '')).toBe(false);
        expect(hasUserRole({}, null)).toBe(false);
    });

    it('matches roles from the namespaced roles array claim', () => {
        const user = { 'https://guhaprasaanth-portfolio.com/roles': ['editor', 'admin'] };
        expect(hasUserRole(user, 'admin')).toBe(true);
        expect(hasUserRole(user, 'viewer')).toBe(false);
        expect(isAdminUser(user)).toBe(true);
    });

    it('falls back to legacy singular role claim when roles array is absent', () => {
        const legacyAdmin = { 'https://guhaprasaanth-portfolio.com/role': 'admin' };
        const legacyOther = { 'https://guhaprasaanth-portfolio.com/role': 'member' };
        expect(hasUserRole(legacyAdmin, 'admin')).toBe(true);
        expect(isAdminUser(legacyAdmin)).toBe(true);
        expect(isAdminUser(legacyOther)).toBe(false);
    });
});
