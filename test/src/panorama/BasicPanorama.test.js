import { callbackTest } from '../../callback-test.js';
import test from 'ava';
import * as THREE from 'three';
import { BasicPanorama } from '../../../src/panorama/BasicPanorama.js';

callbackTest(test, 'Load Event', (t, end) => {
    const panorama = new BasicPanorama();
    panorama.addEventListener( 'load', () => {
        t.true(panorama.material.uniforms[ 'tCube' ].value instanceof THREE.CubeTexture);
        end();
    } );
    panorama.load();
});