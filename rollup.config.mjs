import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const manifest = fileURLToPath( new URL( './package.json', import.meta.url ) );
const tweenEntry = new URL( import.meta.resolve( '@tweenjs/tween.js' ) );
const tween = fileURLToPath( tweenEntry );
const panolensLicense = readFileSync( new URL( './LICENSE', import.meta.url ), 'utf8' ).trim();
const tweenLicense = readFileSync( new URL( '../LICENSE', tweenEntry ), 'utf8' ).trim();
const banner = `/*! @license Panolens.js and Tween.js
${panolensLicense}

${tweenLicense}
*/`;

export default {
    external: [ 'three' ],
    input: 'src/Panolens.js',
    output: [
        {
            format: 'umd',
            banner,
            name: 'PANOLENS',
            file: 'build/panolens.js',
            indent: '\t',
            globals: { three: 'THREE' }
        },
        {
            format: 'es',
            banner,
            file: 'build/panolens.module.js',
            indent: '\t'
        }
    ],
    plugins: [
        {
            name: 'panolens-package-metadata',
            resolveId( source ) {
                if ( source === '@tweenjs/tween.js' ) { return tween; }
                return null;
            },
            transform( code, id ) {
                if ( id.split( '?' )[ 0 ] !== manifest ) { return null; }
                const { version, dependencies } = JSON.parse( code );
                return { code: `export default ${JSON.stringify( { version, dependencies } )};`, map: null };
            }
        }
    ]
};
