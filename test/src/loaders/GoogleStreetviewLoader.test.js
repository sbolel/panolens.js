import { callbackTest } from '../../callback-test.js';
import test from 'ava';
import { GoogleStreetviewLoader } from '../../../src/loaders/GoogleStreetviewLoader.js';

callbackTest(test, 'Initialize Google Street View Loader', (t, end) => {
    const init = () => {
        const loader = new GoogleStreetviewLoader();
        t.true(loader.maxW > 0);
        t.true(loader.maxH > 0);
        t.truthy(loader._panoClient);
        end();
    };
    const script = document.createElement( 'script' );
    script.onload = init;
});