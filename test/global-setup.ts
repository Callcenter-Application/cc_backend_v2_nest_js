/// <reference types="vite/client" />
import { readFileSync } from 'node:fs';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { RedisContainer } from '@testcontainers/redis';
import { load } from 'js-yaml';
import { DataSource, type MigrationInterface } from 'typeorm';
import type { TestProject } from 'vitest/node';
import configuration from '../src/config/configuration.js';
import { buildDataSourceOptions } from '../src/database/database-options.js';

declare module 'vitest' {
  interface ProvidedContext {
    env: Record<string, string>;
  }
}

// Every migration in src/, loaded through Vite so the TypeScript files need no build.
const migrations = Object.values(
  import.meta.glob<Record<string, new () => MigrationInterface>>(
    '../src/database/migrations/*.ts',
    { eager: true },
  ),
).flatMap((module) => Object.values(module));

// The same images as docker-compose.yaml, so the e2e tests run on the local stack's versions.
function composeImages() {
  const compose = load(readFileSync('docker-compose.yaml', 'utf8')) as {
    services: { db: { image: string }; redis: { image: string } };
  };
  return { postgres: compose.services.db.image, redis: compose.services.redis.image };
}

/**
 * Starts throwaway Postgres and Redis containers, builds the schema through the
 * migrations (never synchronize) and hands the connection settings to the tests.
 */
export async function setup(project: TestProject) {
  const images = composeImages();
  const [postgres, redis] = await Promise.all([
    new PostgreSqlContainer(images.postgres).start(),
    new RedisContainer(images.redis).start(),
  ]);

  const env = {
    POSTGRES_HOST: postgres.getHost(),
    POSTGRES_PORT: String(postgres.getPort()),
    POSTGRES_USER: postgres.getUsername(),
    POSTGRES_PASSWORD: postgres.getPassword(),
    POSTGRES_DB: postgres.getDatabase(),
    POSTGRES_SSL: 'false',
    DB_SYNCHRONIZE: 'false',
    REDIS_URL: redis.getConnectionUrl(),
    JWT_SECRET: 'e2e-secret',
  };
  Object.assign(process.env, env);

  const dataSource = new DataSource({
    ...buildDataSourceOptions(configuration().database),
    migrations,
  });
  await dataSource.initialize();
  try {
    await dataSource.runMigrations();
  } finally {
    await dataSource.destroy();
  }

  project.provide('env', env);

  return async () => {
    await Promise.all([postgres.stop(), redis.stop()]);
  };
}
