import { realpathSync, statSync } from 'node:fs';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import httpServer from 'http-server';

const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)));

function outsideRoot(path) {
    const rel = relative(root, path);
    return isAbsolute(rel) || rel.startsWith('..' + sep);
}

function credential(name, value) {
    if (!value) throw new Error(`Set ${name} to a file outside the project`);
    const path = realpathSync(value);
    if (!outsideRoot(resolve(value)) || !outsideRoot(path) || !statSync(path).isFile()) {
        throw new Error(`${name} must be a file outside the project`);
    }
    return path;
}

// Never serve credentials, including through a symlink into another directory.
function restrictFiles(req, res) {
    try {
        const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
        const target = realpathSync(resolve(root, '.' + pathname));
        if (!outsideRoot(target) && !/\.(pem|key)$/i.test(target)) {
            res.emit('next');
            return;
        }
    } catch {
        // Missing or invalid paths are not served.
    }
    res.statusCode = 404;
    res.end();
}

export function serverOptions(secure, env = process.env) {
    const options = { root, before: [restrictFiles], showDotfiles: false, cache: -1 };
    if (secure) {
        options.https = {
            cert: credential('PANOLENS_TLS_CERT', env.PANOLENS_TLS_CERT),
            key: credential('PANOLENS_TLS_KEY', env.PANOLENS_TLS_KEY)
        };
    }
    return options;
}

if (import.meta.main) {
    const options = serverOptions(process.argv.includes('--https'));
    httpServer.createServer(options).listen(8080, '127.0.0.1', () => {
        console.log(`${options.https ? 'https' : 'http'}://127.0.0.1:8080/example/`);
    });
}
