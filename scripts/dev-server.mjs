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

// Authorize the final file. http-server must not select a different index later.
const publicFiles = [
    /^\/example\/(?:index|debug|memory)\.html$/,
    /^\/example\/asset\/(?:[\w-]+\/)*[\w-][\w .-]*\.(?:jpg|png|mp4|dae|fnt)$/,
    /^\/build\/panolens(?:\.module|\.min)?\.js$/,
    /^\/node_modules\/three\/build\/three\.(?:module|core)\.js$/
];

function restrictFiles(req, res) {
    try {
        let path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
        if (path === '/') {
            res.writeHead(302, { Location: '/example/' });
            res.end();
            return;
        }
        if (path === '/example/') path += 'index.html';
        if (publicFiles.some(pattern => pattern.test(path))) {
            const file = resolve(root, '.' + path);
            if (realpathSync(file) === file && statSync(file).isFile()) {
                req.url = encodeURI(path);
                res.emit('next');
                return;
            }
        }
    } catch {
        // Missing or invalid paths are not served.
    }
    res.statusCode = 404;
    res.end();
}

export function serverOptions(secure, env = process.env) {
    // http-server compares these two options with the literal string 'false'.
    const options = {
        root, before: [restrictFiles], showDotfiles: false, cache: -1,
        autoIndex: 'false', showDir: 'false'
    };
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
