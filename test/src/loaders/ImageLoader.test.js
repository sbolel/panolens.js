import test from 'ava';
import { ImagePanorama } from '../../../src/panorama/ImagePanorama.js';
import { Cache } from 'three';
import { ImageLoader } from '../../../src/loaders/ImageLoader.js';

for (const failure of ['http', 'network', 'decode']) {
    test.serial('Shared image requests settle and can retry after ' + failure + ' failure', t => {
        const originalRequest = window.XMLHttpRequest;
        const originalCreate = document.createElementNS;
        const url = '/' + failure + '.jpg';
        const requests = [];
        const errors = [];
        const loads = [];
        window.XMLHttpRequest = class extends EventTarget {
            open() {}
            send() { requests.push(this); }
            getResponseHeader() { return 'image/jpeg'; }
            status = 200;
            response = new ArrayBuffer(1);
        };
        document.createElementNS = () => new EventTarget();
        t.teardown(() => {
            window.XMLHttpRequest = originalRequest;
            document.createElementNS = originalCreate;
            Cache.remove(url);
        });
        const load = id => ImageLoader.load(url, () => loads.push(id), undefined, () => errors.push(id));
        load(1);
        const image = load(2);
        t.is(requests.length, 1);
        if (failure === 'http') requests[0].status = 404;
        requests[0].dispatchEvent(new Event(failure === 'network' ? 'error' : 'load'));
        if (failure === 'decode') image.dispatchEvent(new Event('error'));
        t.deepEqual(errors, [1, 2]);
        t.deepEqual(loads, []);
        t.is(Cache.get(url), undefined);
        load(3);
        const retry = load(4);
        t.is(requests.length, 2);
        requests[1].dispatchEvent(new Event('load'));
        retry.dispatchEvent(new Event('load'));
        t.deepEqual(loads, [3, 4]);
        t.deepEqual(errors, [1, 2]);
    });
}

function sharedRequest(t) {
    const originalRequest = window.XMLHttpRequest;
    const originalCreate = document.createElementNS;
    const url = '/shared-image.jpg';
    const callbacks = {};
    let count = 0;
    const capture = (type, fn) => { callbacks[type] = fn; };
    const img = { addEventListener: capture, removeEventListener() {} };
    document.createElementNS = () => img;
    window.XMLHttpRequest = class {
        open() {}
        send() { count++; }
        getResponseHeader() { return 'image/jpeg'; }
        addEventListener(type, fn) { callbacks['xhr-' + type] = fn; }
    };
    t.teardown(() => {
        window.XMLHttpRequest = originalRequest;
        document.createElementNS = originalCreate;
        Cache.remove(url);
    });
    return { url, finish(failed = false) {
        t.is(count, 1);
        callbacks['xhr-load']({ currentTarget: { status: failed ? 404 : 200, response: new ArrayBuffer(1) } });
        if (!failed) callbacks.load();
    } };
}

test.serial('Closing one panorama mid-load leaves the other subscriber live', async t => {
    const { url, finish } = sharedRequest(t);
    const first = new ImagePanorama(url);
    const second = new ImagePanorama(url);
    first.load();
    second.load();
    first.dispose();
    finish();
    await new Promise(resolve => window.requestAnimationFrame(resolve));
    t.false(first.loaded);
    t.true(second.loaded);
    t.truthy(second.material.map);
    second.dispose();
});

test.serial('Disposal between texture upload and the next frame cancels load notification', async t => {
    const { url, finish } = sharedRequest(t);
    const panorama = new ImagePanorama(url);
    panorama.load();
    finish();
    panorama.dispose();
    await new Promise(resolve => window.requestAnimationFrame(resolve));
    t.false(panorama.loaded);
});

for (const failed of [true, false]) {
    test.serial('Throwing subscriber cannot block ' + (failed ? 'errors' : 'loads'), t => {
        const { url, finish } = sharedRequest(t);
        const problem = new Error('subscriber exception');
        const fail = () => { throw problem; };
        const results = [];
        ImageLoader.load(url, fail, undefined, fail);
        ImageLoader.load(url, () => results.push('load'), undefined, () => results.push('error'));
        t.is(t.throws(() => finish(failed)), problem);
        t.deepEqual(results, [failed ? 'error' : 'load']);
    });
}
