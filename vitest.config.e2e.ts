import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Starts Postgres + Redis with Testcontainers and runs the migrations (needs Docker).
    globalSetup: ['test/global-setup.ts'],
    setupFiles: ['test/setup-env.ts'],
    // A file that doesn't exist: the app reads only the containers' settings,
    // never a developer's .env.local.
    env: { ENV_FILE: '.env.e2e' },
    // Pulling the images on a first run can take a while.
    hookTimeout: 120_000,
    testTimeout: 30_000,
  },
});
