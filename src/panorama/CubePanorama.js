import { Panorama } from './Panorama.js';
import { CubeTextureLoader } from '../loaders/CubeTextureLoader.js';
import * as THREE from 'three';

/**
 * @classdesc Cubemap-based panorama
 * @constructor
 * @param {array} images - Array of 6 urls to images, one for each side of the CubeTexture. The urls should be specified in the following order: pos-x, neg-x, pos-y, neg-y, pos-z, neg-z
 */
class CubePanorama extends Panorama {
    constructor ( images = [] ) {

        const edgeLength = 10000;
        const shader = Object.assign( {}, THREE.ShaderLib[ 'cube' ] );
        const geometry = new THREE.BoxGeometry( edgeLength, edgeLength, edgeLength );
        const material = new THREE.ShaderMaterial( {

            fragmentShader: shader.fragmentShader,
            vertexShader: shader.vertexShader,
            uniforms: THREE.UniformsUtils.clone( shader.uniforms ),
            side: THREE.BackSide,
            transparent: true

        } );

        super( geometry, material );

        this.images = images;
        this.edgeLength = edgeLength;
        this.material.uniforms.opacity.value = 0;

    }
}

Object.assign( CubePanorama.prototype, {

    /**
     * Load 6 images and bind listeners
     * @memberOf CubePanorama
     * @instance
     */
    load: function () {

        CubeTextureLoader.load(

            this.images, 

            this.onLoad.bind( this ), 
            this.onProgress.bind( this ), 
            this.onError.bind( this ) 

        );

    },

    /**
     * This will be called when 6 textures are ready
     * @param  {THREE.CubeTexture} texture - Cube texture
     * @memberOf CubePanorama
     * @instance
     */
    onLoad: function ( texture ) {
		
        if ( !this.material ) { texture.dispose(); return; }
        this.material.uniforms[ 'tCube' ].value = texture;

        Panorama.prototype.onLoad.call( this );

    },

    /**
     * Dispose
     * @memberOf CubePanorama
     * @instance
     */
    dispose: function () {	

        const { value } = this.material.uniforms.tCube;

        this.images.forEach( ( image ) => { THREE.Cache.remove( image ); } );

        if ( value instanceof THREE.CubeTexture ) {

            value.dispose();

        }

        Panorama.prototype.dispose.call( this );

    }

} );

export { CubePanorama };