import { callbackTest } from '../../callback-test.js';
import test from 'ava';
import { CameraPanorama } from '../../../src/panorama/CameraPanorama.js';

callbackTest(test, 'Load Event', (t, done) => {
    const end = () => { t.pass(); done(); };
    const panorama = new CameraPanorama();
    panorama.addEventListener( 'load', () => {
        end();
    } );
    panorama.load();
});