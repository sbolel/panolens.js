import tween, { Tween as BaseTween } from '@tweenjs/tween.js';

// Panolens and its demos historically advance the same set of active tweens.
class Tween extends BaseTween {
    constructor ( object = {} ) {
        super( object );
    }

    start ( time, overrideStartingValues = true ) {
        if ( !this.isPlaying() ) {
            super.start( time, overrideStartingValues );
            tween.add( this );
        }
        return this;
    }

    stop () {
        tween.remove( this );
        return super.stop();
    }
}

function update ( time, preserve = false ) {
    if ( tween.getAll().length === 0 ) { return false; }
    tween.update( time );
    if ( !preserve ) {
        for ( const animation of tween.getAll() ) {
            if ( !animation.isPlaying() ) { tween.remove( animation ); }
        }
    }
    return true;
}

export default { ...tween, Tween, update };
