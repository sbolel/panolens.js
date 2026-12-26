import { Panorama } from './Panorama.js';
import { TextureLoader } from '../loaders/TextureLoader.js';
import * as THREE from 'three';

/**
 * @classdesc Equirectangular based image panorama
 * @constructor
 * @param {string} image - Image url or HTMLImageElement
 */
class ImagePanorama extends Panorama {
    constructor ( image, _geometry, _material ) {

        const radius = 5000;
        const geometry = _geometry || new THREE.SphereGeometry( radius, 60, 40 );
        const material = _material || new THREE.MeshBasicMaterial( { opacity: 0, transparent: true } );

        super( geometry, material );

        this.src = image;
        this.radius = radius;

    }
}

Object.assign( ImagePanorama.prototype, {

    /**
     * Load image asset
     * @param  {*} src - Url or image element
     * @memberOf ImagePanorama
     * @instance
     */
    load: function ( src ) {

        src = src || this.src;

        if ( !src ) { 

            console.warn( 'Image source undefined' );

            return; 

        } else if ( typeof src === 'string' ) {

            TextureLoader.load( src, texture => {
                // A shared request can outlive this panorama and its material.
                if ( !this.material ) { texture.dispose(); return; }
                this.onLoad( texture );
            }, progress => {
                if ( this.material ) { this.onProgress( progress ); }
            }, error => {
                if ( this.material ) { this.onError( error ); }
            } );

        } else if ( src instanceof HTMLImageElement ) {

            this.onLoad( new THREE.Texture( src ) );

        }

    },

    /**
     * This will be called when image is loaded
     * @param  {THREE.Texture} texture - Texture to be updated
     * @memberOf ImagePanorama
     * @instance
     */
    onLoad: function ( texture ) {

        texture.minFilter = texture.magFilter = THREE.LinearFilter;
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.needsUpdate = true;
		
        this.updateTexture( texture );

        window.requestAnimationFrame( () => {
            if ( this.material ) { Panorama.prototype.onLoad.call( this ); }
        } );

    },

    /**
     * Reset
     * @memberOf ImagePanorama
     * @instance
     */
    reset: function () {

        Panorama.prototype.reset.call( this );

    },

    /**
     * Dispose
     * @memberOf ImagePanorama
     * @instance
     */
    dispose: function () {

        const { material: { map } } = this;

        // Release cached image
        THREE.Cache.remove( this.src );

        if ( map ) { map.dispose(); }

        Panorama.prototype.dispose.call( this );

    }

} );

export { ImagePanorama };