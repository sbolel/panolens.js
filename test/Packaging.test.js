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

test('The development server only passes explicit public assets to http-server', t => {
    const options = serverOptions(false);
    t.is(options.autoIndex, 'false');
    t.is(options.showDir, 'false');
    function route(url) {
        const req = { url };
        const res = { emit(event) { this.next = event === 'next'; }, end() {} };
        options.before[0](req, res);
        return res.next ? req.url : res.statusCode;
    }
    t.is(route('/example/'), '/example/index.html');
    t.is(route('/example/debug.html?test'), '/example/debug.html');
    t.is(route('/build/panolens.module.js'), '/build/panolens.module.js');
    t.is(route('/node_modules/three/build/three.core.js'), '/node_modules/three/build/three.core.js');
    for (const path of ['/package.json', '/.gitignore', '/src/Panolens.js', '/build/', '/example/asset/', '/node_modules/three/package.json']) {
        t.is(route(path), 404);
    }
});
