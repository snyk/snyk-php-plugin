import { beforeAll, describe, expect, it } from '@jest/globals';
import { execSync } from 'child_process';

import * as plugin from '../lib';
import { systemDeps } from '../lib/system-deps';

// Runs against the real `php` and `composer` binaries, so the CI matrix proves
// that each PHP version it installs is reported correctly. Opt in with
// PHP_INTEGRATION_TESTS=1 (set in CircleCI's Unix test job).
const describeIfReal =
  process.env.PHP_INTEGRATION_TESTS === '1' ? describe : describe.skip;

const projFolder = './test/fixtures/vulnerable_project';

describeIfReal('real composer and php', () => {
  // Read in beforeAll, not the describe body: describe.skip still runs the
  // body, which would fail collection on machines without PHP.
  let installedPhp: string;
  beforeAll(() => {
    installedPhp = execSync('php -r "echo PHP_VERSION;"').toString().trim();
  });

  it('reads the installed PHP version from composer show -p', () => {
    const versions = systemDeps(projFolder, {
      composerIsFine: true,
      composerPharIsFine: false,
      systemVersions: {},
    });

    expect(versions.php).toEqual(installedPhp);
  }, 30000);

  it('puts the installed PHP version in the dependency tree', async () => {
    const result = await plugin.inspect(projFolder, 'composer.lock', {
      composerIsFine: true,
      composerPharIsFine: false,
      systemVersions: {},
    });

    expect(JSON.stringify(result.package)).toContain(
      `"name":"php","version":"${installedPhp}"`,
    );
  }, 30000);
});
