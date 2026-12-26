import { callbackTest } from '../../callback-test.js';
import test from 'ava';
import { Widget } from '../../../src/widget/Widget.js';
import { DataImage } from '../../../src/DataImage.js';
import { CONTROLS } from '../../../src/Constants.js';

const fullscreenSupported = !!(document.fullscreenEnabled || document.webkitFullscreenEnabled || document.mozFullScreenEnabled || document.msFullscreenEnabled);
const commonEventProperties = { preventDefault: () => {}, stopPropagation: () => {} };
const clickEvent = { type: 'click', ...commonEventProperties, clientX: 3, clientY: 3 };
const mousedownEvent = { type: 'mousedown', ...commonEventProperties, clientX: 3, clientY: 3 };
const mousemoveEvent = { type: 'mousemove', ...commonEventProperties, clientX: 5, clientY: 3 };
const mouseupEvent = { type: 'mouseup', ...commonEventProperties, clientX: 5, clientY: 3 };

test('Add Control Bar', t => {
    const container = document.createElement( 'div' );
    const widget = new Widget( container );
    widget.addControlBar();
    t.true(container.contains(widget.barElement));
});

test('Add Supported Buttons', t => {
    const container = document.createElement( 'div' );
    const widget = new Widget( container );
    widget.addControlBar();
    widget.addControlButton( 'fullscreen' );
    widget.addControlButton( 'setting' );
    widget.addControlButton( 'video' );
    const { barElement, fullscreenElement, videoElement, settingElement, mask } = widget;
    t.true(container.contains(barElement));
    t.is(barElement.contains(fullscreenElement), fullscreenSupported);
    t.true(barElement.contains(videoElement));
    t.true(barElement.contains(settingElement));
});

test('Buttons Click Events - Setting / Mask', t => {
    const container = document.createElement( 'div' );
    const widget = new Widget( container );
    widget.addControlBar();
    widget.addControlButton( 'setting' );

    const { settingElement, mask } = widget;
    t.is(mask.style.display, 'none');
    settingElement.dispatchEvent( clickEvent );
    t.is(mask.style.display, 'block');
    mask.dispatchEvent( clickEvent );
});

test('Buttons Click Events - Fullscreen', t => {
    document.fullscreenEnabled = true;                  // Emulate fullscreen supported
    const container = document.createElement( 'div' );
    const widget = new Widget( container );
    widget.addControlBar();
    widget.addControlButton( 'fullscreen' );

    const { fullscreenElement } = widget;
    fullscreenElement.dispatchEvent( clickEvent );
    t.true(fullscreenElement.style.backgroundImage.includes( DataImage.FullscreenLeave ) ); 
    fullscreenElement.dispatchEvent( clickEvent );
    t.true(fullscreenElement.style.backgroundImage.includes( DataImage.FullscreenEnter ) ); 

    document.dispatchEvent( { type: 'fullscreenchange' } );
    document.fullscreenEnabled = false;
});

callbackTest(test, 'Buttons Click Events - Video Control', (t, end) => {
    const container = document.createElement( 'div' );
    const dispatchMouseUp = () => { container.dispatchEvent( mouseupEvent ); };
    const dispatchMouseMove = () => { container.dispatchEvent( mousemoveEvent ); };
    const widget = new Widget( container );
    widget.addControlBar();
    widget.addControlButton( 'video' );

    const { videoElement: { controlButton, seekBar } } = widget;
    const { progressElement, progressElementControl } = seekBar;
    controlButton.dispatchEvent( clickEvent );    
    t.is(controlButton.paused, false);
    
    // Emulate a click event on seekbar
    seekBar.dispatchEvent( Object.assign({}, clickEvent, {target: progressElement} ));

    // Emulate a mouse dragging
    progressElementControl.dispatchEvent( mousedownEvent );
    window.requestAnimationFrame( () => {
        dispatchMouseMove();
        window.requestAnimationFrame( () => {
            dispatchMouseUp();
            end();
        } );
    } );
});

callbackTest(test, 'Menu Interaction', (t, end) => {
    const container = document.createElement( 'div' );
    const widget = new Widget( container );
    widget.addControlBar();
    t.truthy(widget.mainMenu);
    t.true(widget.mainMenu.children instanceof Array);
    t.is(widget.mainMenu.children.length, 2);
    const controlItem = widget.mainMenu.children[0];
    controlItem.dispatchEvent( clickEvent );
    t.is(widget.activeMainItem, controlItem);
    const sensorItem = controlItem.subMenu.children[2];
    widget.addEventListener( 'panolens-viewer-handler', ({ method, data }) => {
        t.is(method, 'enableControl');
        t.is(data, CONTROLS.DEVICEORIENTATION);
        end();
    } );
    setTimeout(() => {
        sensorItem.dispatchEvent( clickEvent );
    }, 300);
});

test('Hiding the bar disables its controls and closes Settings', t => {
    const widget = new Widget(document.createElement('div'));
    widget.addControlBar();
    widget.addControlButton('setting');
    widget.settingElement.dispatchEvent(clickEvent);

    widget.barElement.toggle();
    t.true(widget.barElement.inert);
    t.false(widget.settingElement.activated);
    t.is(widget.mask.style.display, 'none');

    widget.barElement.toggle();
    t.false(widget.barElement.inert);
    widget.settingElement.dispatchEvent(clickEvent);
    t.is(widget.mask.style.display, 'block');
    widget.dispose();
});

test('Disposing open Settings removes the mask and detaches its listeners', t => {
    const container = document.createElement('div');
    const widget = new Widget(container);
    widget.addControlBar();
    widget.addControlButton('setting');
    const { mask } = widget;
    widget.settingElement.dispatchEvent(clickEvent);
    t.is(mask.style.display, 'block');

    widget.dispose();
    t.false(container.contains(mask));
    t.is(widget.mask, null);
    for (const type of ['mousemove', 'mousedown', 'mouseup', 'click']) {
        mask.dispatchEvent({ type, preventDefault: () => t.fail('Disposed mask intercepted ' + type) });
    }
    t.notThrows(() => widget.dispose());
});
