import { randomBytes, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const name = `erp-tenant-test-${randomUUID()}`;
const dbName = `erp_test_${randomBytes(8).toString('hex')}`;
const ownerPassword = randomBytes(24).toString('hex');
const appPassword = randomBytes(24).toString('hex');
let containerId;
let scratch;

function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: 'utf8',
    ...options,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(
      `${command} failed (${result.status}): ${result.stderr || ''}`,
    );
  }
  return result.stdout?.trim() ?? '';
}

function node(args, env, cwd = root) {
  run(process.execPath, args, { cwd, env, stdio: 'inherit' });
}

try {
  scratch = mkdtempSync(path.join(tmpdir(), 'erp-tenant-integration-'));
  cpSync(
    path.join(root, 'prisma', 'schema.prisma'),
    path.join(scratch, 'schema.prisma'),
  );
  cpSync(
    path.join(root, 'prisma', 'migrations'),
    path.join(scratch, 'migrations'),
    { recursive: true },
  );
  containerId = run('docker', [
    'run',
    '-d',
    '--rm',
    '--name',
    name,
    '-e',
    'POSTGRES_USER=erp_owner',
    '-e',
    `POSTGRES_PASSWORD=${ownerPassword}`,
    '-e',
    `POSTGRES_DB=${dbName}`,
    '-p',
    '127.0.0.1::5432',
    'postgres:17-alpine',
  ]);
  if (!/^[a-f0-9]{64}$/.test(containerId)) {
    throw new Error('Docker did not return a valid container ID');
  }

  let ready = false;
  for (let i = 0; i < 60; i++) {
    const result = spawnSync(
      'docker',
      [
        'exec',
        containerId,
        'pg_isready',
        '-h',
        '127.0.0.1',
        '-U',
        'erp_owner',
        '-d',
        dbName,
      ],
      { stdio: 'ignore' },
    );
    if (result.status === 0) {
      ready = true;
      break;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  if (!ready) throw new Error('Temporary PostgreSQL did not become ready');

  const portResult = run('docker', ['port', containerId, '5432/tcp']);
  const match = /^127\.0\.0\.1:(\d+)$/.exec(portResult);
  if (!match) throw new Error('Unexpected temporary PostgreSQL port binding');
  const host = `127.0.0.1:${match[1]}`;
  const env = {
    ...process.env,
    NODE_ENV: 'test',
    DATABASE_URL: `postgresql://erp_app:${appPassword}@${host}/${dbName}`,
    DATABASE_MIGRATION_URL: `postgresql://erp_owner:${ownerPassword}@${host}/${dbName}`,
    AUTH_ACCESS_TOKEN_SECRET: randomBytes(32).toString('hex'),
    AUTH_REFRESH_TOKEN_SECRET: randomBytes(32).toString('hex'),
    AUTH_ACCESS_TOKEN_TTL_SECONDS: '900',
    AUTH_REFRESH_TOKEN_TTL_SECONDS: '2592000',
    ERP_TENANT_TEST_DATABASE: dbName,
  };
  node(
    [
      path.join(root, 'node_modules', 'prisma', 'build', 'index.js'),
      'migrate',
      'deploy',
      '--schema',
      path.join(scratch, 'schema.prisma'),
    ],
    env,
    scratch,
  );
  run(
    'docker',
    [
      'exec',
      '-i',
      containerId,
      'psql',
      '-U',
      'erp_owner',
      '-d',
      dbName,
      '-v',
      'ON_ERROR_STOP=1',
    ],
    { input: `ALTER ROLE erp_app PASSWORD '${appPassword}';\n` },
  );
  node(['--import', 'tsx', 'apps/api/prisma/seed.ts'], env);
  node(
    [
      'node_modules/vitest/vitest.mjs',
      'run',
      '--config',
      'apps/api/vitest.config.integration.ts',
    ],
    env,
  );
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  if (containerId && /^[a-f0-9]{64}$/.test(containerId)) {
    try {
      run('docker', ['rm', '-f', containerId]);
    } catch (error) {
      console.error('Temporary container cleanup failed:', error);
      process.exitCode = 1;
    }
  }
  if (scratch) {
    try {
      rmSync(scratch, { recursive: true });
    } catch (error) {
      console.error('Temporary migration files cleanup failed:', error);
      process.exitCode = 1;
    }
  }
}
