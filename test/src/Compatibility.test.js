import test from 'ava';
import * as THREE from 'three';
import { CubePanorama, Panorama } from '../../src/Panolens.js';
import TWEEN from '../../src/Tween.js';

test('Panoramas can restart transitions with Tween 25', t => {
    const pano = new Panorama();
    let enterCount = 0;
    pano.addEventListener('enter-complete', () => { enterCount++; });
    pano.onEnter();
    pano.onEnter();
    TWEEN.update(performance.now() + pano.animationDuration + 10);
    t.is(enterCount, 1);
    pano.fadeIn(50);
    pano.fadeIn(50);
    TWEEN.update(performance.now() + 100);
    t.is(pano.material.opacity, 1);
    pano.dispose();
    TWEEN.removeAll();
});

test('Completing a tween explicitly leaves it stopped on the next frame', t => {
    const state = { x: 0 };
    const tween = new TWEEN.Tween(state).to({ x: 5 }, 50).start(0).end();
    TWEEN.update(100);
    t.is(state.x, 5);
    t.false(tween.isPlaying());
    t.false(TWEEN.getAll().includes(tween));
});

test('Cubemaps are Three meshes with independent shader uniforms', t => {
    const first = new CubePanorama();
    const second = new CubePanorama();
    const texture = new THREE.CubeTexture();
    first.onLoad(texture);
    t.true(first instanceof THREE.Mesh);
    t.is(first.material.uniforms.tCube.value, texture);
    t.is(second.material.uniforms.tCube.value, null);
    first.dispose();
    second.dispose();
});
