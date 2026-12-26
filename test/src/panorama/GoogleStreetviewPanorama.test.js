import { callbackTest } from '../../callback-test.js';
import test from 'ava';
import { GoogleStreetviewPanorama } from '../../../src/panorama/GoogleStreetviewPanorama.js';

const panoId = 'JmSoPsBPhqWvaBmOqfFzgA';

callbackTest(test, 'Get Photos From Street View', (t, done) => {
    const end = () => { t.pass(); done(); };
    const panorama = new GoogleStreetviewPanorama( panoId );
    panorama.addEventListener( 'load', () => {
        end();
    } );
    panorama.load();
});

test('Reset', t => {
    const panorama = new GoogleStreetviewPanorama( panoId );
    panorama.reset();
    t.is(panorama.children.length, 0);
    t.falsy(panorama.getGSVLoader());
});