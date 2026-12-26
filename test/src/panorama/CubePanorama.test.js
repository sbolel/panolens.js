import { callbackTest } from '../../callback-test.js';
import test from 'ava';
import * as THREE from 'three';
import { CubePanorama } from '../../../src/panorama/CubePanorama.js';

const path = '../../../example/asset/textures/cube/sand/';
const format = '.png';

const images = [
    `${path}px${format}`,
    `${path}ny${format}`,
    `${path}py${format}`,
    `${path}ny${format}`,
    `${path}pz${format}`,
    `${path}nz${format}`
];

callbackTest(test, 'Load Event', (t, end) => {
    const panorama = new CubePanorama( images );
    panorama.addEventListener( 'load', () => {
        t.true(panorama.material.uniforms[ 'tCube' ].value instanceof THREE.CubeTexture);
        end();
    } );
    panorama.load();
});

callbackTest(test, 'Dispose', (t, end) => {
    const panorama = new CubePanorama( images );
    panorama.addEventListener( 'load', () => {
        panorama.dispose();
        t.falsy(panorama.geometry);
        t.falsy(panorama.material);
        end();
    } );
    panorama.load();
});