import tween, { Tween as BaseTween, Group as BaseGroup } from '@tweenjs/tween.js';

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
        /*
         * Tween 25 ignores active starts, even after removeAll(). Reset just
         * the start guard so a restart doesn't fire onStop or cancel chains.
         */
        this._isPlaying = false;
        super.start( time, overrideStartingValues );
        this.animationGroup.add( this );
        return this;
    }

    stop () {
        this.remove();
        return super.stop();
    }
}

function rememberGroup ( group, animations ) {
    for ( const animation of animations ) {
        if ( animation instanceof Tween ) { animation.animationGroup = group; }
    }
}

function updateGroup ( group, time, preserve ) {
    if ( !group.getAll().length ) { return false; }
    // Passing false to Tween 25 would also auto-start previously ended tweens.
    if ( group === tween ) { tween.update( time, true ); }
    else { BaseGroup.prototype.update.call( group, time, true ); }
    if ( !preserve ) {
        for ( const animation of group.getAll() ) {
            if ( !animation.isPlaying() ) { group.remove( animation ); }
        }
    }
    return true;
}

class Group extends BaseGroup {
    add ( ...animations ) {
        super.add( ...animations );
        rememberGroup( this, animations );
    }

    update ( time, preserve = false ) {
        return updateGroup( this, time, preserve );
    }
}

function add ( ...animations ) {
    tween.add( ...animations );
    rememberGroup( tween, animations );
}

function update ( time, preserve = false ) {
    return updateGroup( tween, time, preserve );
}

export default { ...tween, Group, Tween, add, update };
