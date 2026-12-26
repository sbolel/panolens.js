import test from 'ava';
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
