import { DataImage } from '../DataImage.js';
import * as THREE from 'three';

const pending = new WeakMap();

/**
 * @module ImageLoader
 * @description Image loader with progress based on {@link https://github.com/mrdoob/three.js/blob/master/src/loaders/ImageLoader.js}
 */
const ImageLoader = {

    /**
     * Load image
     * @example PANOLENS.ImageLoader.load( IMAGE_URL )
     * @method load
     * @param  {string}   url        - An image url
     * @param  {function} onLoad     - On load callback
     * @param  {function} onProgress - In progress callback
     * @param  {function} onError    - On error callback
     */
    load: function ( url, onLoad = () => {}, onProgress = () => {}, onError = () => {} ) {

        // Enable cache
        THREE.Cache.enabled = true;

        let cached, request, urlCreator, image, reference;

        // Reference key
        for (let iconName in DataImage) {

            if (DataImage.hasOwnProperty(iconName) && url === DataImage[iconName]) {

                reference = iconName;

            }

        }

        const key = reference || url;
        cached = THREE.Cache.get( key );
        if ( cached !== undefined ) {
            const complete = () => {
                onProgress( { loaded: 1, total: 1 } );
                onLoad( cached );
            };
            const subscribers = pending.get( cached );
            if ( subscribers ) {
                subscribers.push( { onLoad: complete, onError } );
            } else if ( cached.complete && cached.src ) {
                setTimeout( complete, 0 );
            } else {
                cached.addEventListener( 'load', complete, { once: true } );
                cached.addEventListener( 'error', onError, { once: true } );
            }
            return cached;
        }

        urlCreator = window.URL || window.webkitURL;
        image = document.createElementNS( 'http://www.w3.org/1999/xhtml', 'img' );
        pending.set( image, [ { onLoad, onError } ] );
        THREE.Cache.add( key, image );

        // The XHR may fail before the image has a src or emits its own event.
        const finish = ( failed, event ) => {
            const subscribers = pending.get( image );
            if ( !subscribers ) { return; }
            pending.delete( image );
            image.removeEventListener( 'load', onImageLoaded );
            image.removeEventListener( 'error', onRequestError );
            if ( typeof image.src === 'string' && image.src.startsWith( 'blob:' ) ) {
                urlCreator.revokeObjectURL( image.src );
            }
            if ( failed && THREE.Cache.get( key ) === image ) { THREE.Cache.remove( key ); }
            // Finish every delivery before reporting exceptions to the event loop.
            const errors = [];
            for ( const subscriber of subscribers ) {
                try {
                    if ( failed ) { subscriber.onError( event ); }
                    else { subscriber.onLoad( image ); }
                } catch ( error ) {
                    errors.push( error );
                }
            }
            if ( errors.length === 1 ) { throw errors[ 0 ]; }
            if ( errors.length > 1 ) { throw new AggregateError( errors, 'Image loader callbacks failed' ); }
        };
        const onImageLoaded = () => finish( false );
        const onRequestError = event => finish( true, event );
        image.addEventListener( 'error', onRequestError, false );

        if (url.indexOf('data:') === 0) {

            image.addEventListener('load', onImageLoaded, false);
            image.src = url;
            return image;
        }

        image.crossOrigin = this.crossOrigin !== undefined ? this.crossOrigin : '';

        request = new window.XMLHttpRequest();
        request.open('GET', url, true);
        request.responseType = 'arraybuffer';
        for ( const event of [ 'error', 'timeout', 'abort' ] ) {
            request.addEventListener( event, onRequestError );
        }
        request.addEventListener( 'progress', event => {

            if  ( !event ) return;

            const { loaded, total, lengthComputable } = event;
            
            if ( lengthComputable ) {
	
                onProgress( { loaded, total } );
	
            }
	
        } );
        
        request.addEventListener( 'load', event => {

            const { currentTarget: { response, status } } = event;
            if ( status >= 400 || !response ) {
                onRequestError( event );
                return;
            }

            const type = request.getResponseHeader( 'Content-Type' ) || '';
            const blob = new window.Blob( [ response ], { type } );
				
            image.addEventListener( 'load', onImageLoaded, false );
            image.src = urlCreator.createObjectURL( blob );
	
        } );
	
        request.send(null);
	
    }

};

export { ImageLoader };