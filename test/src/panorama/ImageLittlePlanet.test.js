import { callbackTest } from '../../callback-test.js';
import test from 'ava';
import { join } from 'path';
import { ImageLittlePlanet } from '../../../src/panorama/ImageLittlePlanet.js';

const localImageFolder = '../../../example/asset/textures/equirectangular';
const cabinImageURL = join( import.meta.dirname, localImageFolder, 'cabin.jpg' );
const container = document.createElement( 'div' );

callbackTest(test, 'Load Event', (t, done) => {
    const end = () => { t.pass(); done(); };
    const panorama = new ImageLittlePlanet( cabinImageURL );
    panorama.setContainer( container );
    panorama.addEventListener( 'load', ()=>{
        end();
    } );
    panorama.load();
});

callbackTest(test, 'Dispose', (t, end) => {
    const panorama = new ImageLittlePlanet( cabinImageURL );
    panorama.setContainer( container );
    panorama.addEventListener( 'load', ()=>{
        panorama.dispose();
        t.falsy(panorama.geometry);
        t.falsy(panorama.material);
        t.falsy(panorama.parent);
        end();
    } );
    panorama.load();
});