/**
 * Panolens.js
 * @author pchen66
 * @namespace PANOLENS
 */
import { Mesh } from 'three';
import { VERSION } from './Constants.js';
import * as runtime from './Runtime.js';
import './Check.js';

export * from './Constants.js';

/* Share constructors and the animation clock across bundles using the same Three.js. */
const key = Symbol.for( `sbolel/panolens.js@${VERSION}/runtimes` );
if ( !globalThis[ key ] ) {
    Object.defineProperty( globalThis, key, { value: new WeakMap() } );
}
const runtimes = globalThis[ key ];
if ( !runtimes.has( Mesh ) ) { runtimes.set( Mesh, runtime ); }
const shared = runtimes.get( Mesh );

if ( typeof window !== 'undefined' ) { window.TWEEN = shared.TWEEN; }

export const {
    DataImage,
    ImageLoader,
    TextureLoader,
    CubeTextureLoader,
    Media,
    Reticle,
    Infospot,
    Widget,
    Panorama,
    ImagePanorama,
    EmptyPanorama,
    CubePanorama,
    BasicPanorama,
    VideoPanorama,
    GoogleStreetviewPanorama,
    LittlePlanet,
    ImageLittlePlanet,
    CameraPanorama,
    Viewer
} = shared;
