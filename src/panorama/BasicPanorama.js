import { CubePanorama } from './CubePanorama.js';
import { DataImage } from '../DataImage.js';

/**
 * @classdesc Basic panorama with 6 pre-defined grid images
 * @constructor
 */
class BasicPanorama extends CubePanorama {
    constructor () {

        const images = [];

        for ( let i = 0; i < 6; i++ ) {

            images.push( DataImage.WhiteTile );

        }

        super( images );

    }
}

export { BasicPanorama };