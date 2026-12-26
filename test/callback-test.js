// Keep event-driven assertions attached to the AVA test until their callback runs.
export function callbackTest ( test, title, body ) {
    return test( title, t => new Promise( resolve => {
        body( t, resolve );
    } ) );
}
