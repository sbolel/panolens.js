import test from 'ava';
import * as THREE from 'three';
import { CubePanorama, ImageLittlePlanet, Infospot, Panorama } from '../../src/Panolens.js';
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

test('A visibility change replaces the pending completion deadline', t => {
    const panorama = new Panorama();
    const events = [];
    panorama.addEventListener('infospot-animation-complete', e => events.push(e.visible));
    panorama.toggleInfospotVisibility(true);
    panorama.toggleInfospotVisibility(false, 2000);
    TWEEN.update(performance.now() + 600);
    t.deepEqual(events, []);
    TWEEN.update(performance.now() + 2600);
    t.deepEqual(events, [false]);
    panorama.dispose();
});

test('Custom Tween groups retain ownership after stop, restart and reassignment', t => {
    const group = new TWEEN.Group();
    const state = { x: 0 };
    const animation = new TWEEN.Tween(state, group).to({ x: 100 }, 100).start(0);
    TWEEN.update(50);
    t.is(state.x, 0);
    group.update(50);
    t.is(state.x, 50);
    animation.stop();
    t.deepEqual(group.getAll(), []);
    animation.start(100);
    group.update(150);
    t.is(state.x, 75);
    const next = new TWEEN.Group();
    animation.group(next);
    group.update(200);
    t.is(state.x, 75);
    next.update(200);
    t.is(state.x, 100);
    animation.stop();
});

test('Little Planet honors subclass factories on the actual instance', t => {
    class CustomPlanet extends ImageLittlePlanet {
        createGeometry(size, ratio) {
            this.measuredSize = size;
            return super.createGeometry(size, ratio);
        }
        createMaterial(size) {
            t.is(this.measuredSize, size);
            const material = super.createMaterial(size);
            material.name = 'custom';
            return material;
        }
    }
    const planet = new CustomPlanet('image', 500, 0.25);
    t.is(planet.measuredSize, 500);
    t.is(planet.geometry.parameters.height, 125);
    t.is(planet.material.name, 'custom');
    planet.setContainer(document.createElement('div'));
    planet.fadeIn(50);
    TWEEN.update(performance.now() + 100);
    t.is(planet.material.uniforms.opacity.value, 1);
    planet.dispose();
});

test('Repeated show and hide operations respect the latest delay', t => {
    const spot = new Infospot();
    spot.show();
    spot.show(2000);
    TWEEN.update(performance.now() + 600);
    t.is(spot.material.opacity, 0);
    TWEEN.update(performance.now() + 2600);
    t.is(spot.material.opacity, 1);
    spot.hide();
    spot.hide(2000);
    TWEEN.update(performance.now() + 600);
    t.is(spot.material.opacity, 1);
    TWEEN.update(performance.now() + 2600);
    t.is(spot.material.opacity, 0);
    spot.dispose();
});

test('Custom groups return activity and clean up unless explicitly preserved', t => {
    const state = { x: 0 };
    const animation = new TWEEN.Tween(state).to({ x: 100 }, 100);
    const group = new TWEEN.Group();
    group.add(animation);
    animation.start(0);
    TWEEN.update(50);
    t.is(state.x, 0);
    t.true(group.update(50));
    t.is(state.x, 50);
    t.true(group.update(100));
    t.is(state.x, 100);
    t.deepEqual(group.getAll(), []);
    t.false(group.update(150));
    animation.start(200);
    t.true(group.update(300, true));
    t.true(group.getAll().includes(animation));
    t.true(group.update(350));
    t.false(animation.isPlaying());
    t.false(group.update(400));
});

test('Explicit start restarts active and removed tweens without firing onStop', t => {
    for (const group of [TWEEN, new TWEEN.Group()]) {
        for (const operation of ['active', 'remove', 'removeAll']) {
            const state = { x: 0 };
            let stopped = 0;
            const animation = new TWEEN.Tween(state, group)
                .to({ x: 100 }, 100).onStop(() => { stopped++; }).start(0);
            group.update(50);
            if (operation === 'remove') group.remove(animation);
            if (operation === 'removeAll') group.removeAll();
            animation.start(100);
            t.true(group.update(150));
            t.is(state.x, 75);
            t.is(stopped, 0);
            t.is(group.getAll().filter(item => item === animation).length, 1);
            group.update(200);
            t.false(group.update(250));
        }
    }
});

test('Relative Tween starts use the current clock and keep delays', t => {
    for (const offset of ['+500', '-500']) {
        const state = { x: 0 };
        const group = new TWEEN.Group();
        const before = TWEEN.now();
        new TWEEN.Tween(state, group).to({ x: 100 }, 100).delay(50).start(offset);
        const scheduled = before + Number(offset) + 50;
        group.update(scheduled - 1);
        t.is(state.x, 0);
        group.update(TWEEN.now() + Number(offset) + 151);
        t.is(state.x, 100);
    }
});

test('Removed and active tweens can be retargeted without stopping their chains', t => {
    for (const action of ['remove', 'removeAll', 'active']) {
        const group = new TWEEN.Group();
        const state = { x: 0 };
        let stops = 0;
        const chained = new TWEEN.Tween({ x: 0 }, group).to({ x: 1 }, 50);
        const animation = new TWEEN.Tween(state, group).to({ x: 100 }, 100)
            .onStop(() => { stops++; }).chain(chained).start(0);
        group.update(50);
        if (action === 'remove') group.remove(animation);
        if (action === 'removeAll') group.removeAll();
        animation.to({ x: 200 }, 100).start(100);
        group.update(150);
        t.is(state.x, 125);
        t.is(stops, 0);
        group.update(200);
        t.true(chained.isPlaying());
        group.update(250);
        t.deepEqual(group.getAll(), []);
    }
});

test('Retargeting a reversed yoyo tween keeps the new endpoint', t => {
    const group = new TWEEN.Group();
    const state = { x: 0 };
    const animation = new TWEEN.Tween(state, group).to({ x: 100 }, 100).repeat(1).yoyo(true).start(0);
    group.update(150);
    t.is(state.x, 50);
    animation.to({ x: 200 }, 100).start(200);
    group.update(250);
    t.is(state.x, 125);
    group.update(300);
    t.is(state.x, 200);
});

test('Removing from a former custom or global group cannot clear the current owner', t => {
    for (const former of [new TWEEN.Group(), TWEEN]) {
        const current = new TWEEN.Group();
        const next = former === TWEEN ? new TWEEN.Group() : TWEEN;
        let updates = 0;
        const animation = new TWEEN.Tween({ x: 0 }, former)
            .to({ x: 100 }, 100).onUpdate(() => { updates++; }).start(0);
        animation.group(current);
        former.remove(animation);
        animation.group(next);
        t.deepEqual(current.getAll(), []);
        current.update(50);
        next.update(50);
        t.is(updates, 1);
        animation.stop();
        t.deepEqual(next.getAll(), []);
    }
});

test('Omitted duration preserves explicit duration and retarget timing', t => {
    const group = new TWEEN.Group();
    const state = { x: 0 };
    const animation = new TWEEN.Tween(state, group).duration(200).to({ x: 100 }).start(0);
    group.update(100);
    t.is(state.x, 50);
    group.removeAll();
    animation.to({ x: 200 }).start(200);
    group.update(300);
    t.is(state.x, 125);
    group.update(400);
    t.is(state.x, 200);
    t.deepEqual(group.getAll(), []);
});

test('Replaying a chain takes its start value from the latest parent endpoint', t => {
    const group = new TWEEN.Group();
    const state = { x: 0 };
    const child = new TWEEN.Tween(state, group).to({ x: 200 }, 100);
    const lead = new TWEEN.Tween(state, group).to({ x: 100 }, 100).chain(child).start(0);
    group.update(100);
    group.update(200);
    t.is(state.x, 200);
    lead.to({ x: 300 }, 100).start(300);
    group.update(400);
    t.is(state.x, 300);
    group.update(450);
    t.is(state.x, 250);
    group.update(500);
    t.is(state.x, 200);
    t.deepEqual(group.getAll(), []);
});
