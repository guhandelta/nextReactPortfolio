import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        environment: 'node',
        globals: true,
        include: ['tests/e2e/**/*.e2e.test.{js,mjs}'],
        testTimeout: 30000,
        hookTimeout: 30000,
    },
});
