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

    to ( target, duration = this.getDuration() ) {
        // Allow the legacy retarget-and-restart sequence without stopping chained tweens.
        const wasPlaying = this._isPlaying;
        this._isPlaying = false;
        try {
            super.to( target, duration );
            // The new target is already in the forward direction.
            this._reversed = false;
        } finally {
            this._isPlaying = wasPlaying;
        }
        return this;
    }

    chain ( ...children ) {
        // Keep Tween 25's schedule but refresh child start values on each replay.
        return super.chain( ...children.map( child => ( {
            start: time => child.start( time, true ),
            stop: () => child.stop()
        } ) ) );
    }

    start ( time, overrideStartingValues = true ) {
        /*
         * Tween 25 ignores active starts, even after removeAll(). Reset just
         * the start guard so a restart doesn't fire onStop or cancel chains.
         */
        this._isPlaying = false;
        if ( typeof time === 'string' ) { time = tween.now() + parseFloat( time ); }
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
        const finished = group.getAll().filter( animation => !animation.isPlaying() );
        group.remove( ...finished );
    }
    return true;
}

// Tween 25 clears the tween's owner even when removing it from the wrong group.
function groupMembers ( group, animations ) {
    const members = new Set( group.getAll() );
    return animations.filter( animation => members.has( animation ) );
}

class Group extends BaseGroup {
    add ( ...animations ) {
        super.add( ...animations );
        rememberGroup( this, animations );
    }

    remove ( ...animations ) {
        super.remove( ...groupMembers( this, animations ) );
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

function remove ( ...animations ) {
    tween.remove( ...groupMembers( tween, animations ) );
}

export default { ...tween, Group, Tween, add, remove, update };
