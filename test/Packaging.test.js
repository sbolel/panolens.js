import test from 'ava';
import { createRequire } from 'node:module';
import { serverOptions } from '../scripts/dev-server.mjs';

test('Development TLS requires explicit paths outside the served tree', t => {
    const options = serverOptions(false, {});
    t.falsy(options.https);
    t.false(options.showDotfiles);
    t.throws(() => serverOptions(true, {}), { message: /PANOLENS_TLS_CERT/ });
    // Use existing non-credential files for validation only. No server is started.
    const env = { PANOLENS_TLS_CERT: process.execPath, PANOLENS_TLS_KEY: 'README.md' };
    t.throws(() => serverOptions(true, env), { message: /PANOLENS_TLS_KEY/ });
    env.PANOLENS_TLS_KEY = process.execPath;
    t.truthy(serverOptions(true, env).https.key);
});

test('Package build aliases resolve with or without the extension', t => {
    const require = createRequire(new URL('../package.json', import.meta.url));
    for (const build of ['panolens', 'panolens.min', 'panolens.module']) {
        const path = 'panolens/build/' + build;
        t.is(require.resolve(path), require.resolve(path + '.js'));
    }
});
