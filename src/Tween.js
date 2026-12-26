import tween, { Tween as BaseTween } from '@tweenjs/tween.js';

// Panolens and its demos historically advance the same set of active tweens.
class Tween extends BaseTween {
    constructor ( object = {}, group ) {
        super( object );
        this.animationGroup = group && group !== true ? group : tween;
    }

    group ( group ) {
        this.remove();
        this.animationGroup = group && group !== true ? group : tween;
        if ( this.isPlaying() ) { this.animationGroup.add( this ); }
        return this;
    }

    start ( time, overrideStartingValues = true ) {
        if ( !this.isPlaying() ) {
            super.start( time, overrideStartingValues );
            this.animationGroup.add( this );
        }
        return this;
    }

    stop () {
        this.remove();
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
