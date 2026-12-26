import { callbackTest } from '../../callback-test.js';
import test from 'ava';
import { join } from 'path';
import * as THREE from 'three';
import { ImagePanorama } from '../../../src/panorama/ImagePanorama.js';

const localImageFolder = '../../../example/asset/textures/equirectangular';
const cabinImageURL = join( import.meta.dirname, localImageFolder, 'cabin.jpg' );
const fieldImageURL = join( import.meta.dirname, localImageFolder, 'field.jpg' );

callbackTest(test, 'Load Event', (t, done) => {
    const end = () => { t.pass(); done(); };
    const panorama = new ImagePanorama( cabinImageURL );
    panorama.addEventListener( 'load', ()=>{
        end();
    } );
    panorama.load();
});

callbackTest(test, 'Progress Event', (t, end) => {
    const panorama = new ImagePanorama( fieldImageURL );
    panorama.addEventListener( 'progress', ( event ) => {
        const { progress: { loaded, total } } = event;
        t.is(loaded, 1);
        t.is(total, 1);
        end();
    } );
    panorama.load();
});

test('Load with Empty Sources', t => {
    const panorama = new ImagePanorama();
    panorama.load();
    t.pass();
});

test('Load with HTMLImageElement Sources', t => {
    function myImageElement (){}
    myImageElement.prototype = Object.create( window.HTMLImageElement.prototype );
    myImageElement.prototype.constructor = myImageElement;
    const element = new myImageElement();
    const panorama = new ImagePanorama( element );
    panorama.load();
    t.pass();
});

test('Reset', t => {
    const panorama = new ImagePanorama( fieldImageURL );
    panorama.reset();
    t.is(panorama.children.length, 0);
});

callbackTest(test, 'Dispose', (t, end) => {
    const panorama = new ImagePanorama( fieldImageURL );
    const object3D = new THREE.Object3D();
    panorama.add( object3D );
    panorama.addEventListener( 'load', () => {

        panorama.dispose();
        t.is(panorama.geometry, null);
        t.is(panorama.material, null);
        t.is(object3D.parent, null);
        end();

    } );
    panorama.load();
});