import { REVISION } from 'three';
import { THREE_REVISION } from './Constants.js';

if ( REVISION != THREE_REVISION ) {

    console.warn( `three.js version is not matched. Please consider use the target revision ${THREE_REVISION}` );

}