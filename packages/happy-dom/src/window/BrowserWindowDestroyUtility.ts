import * as PropertySymbol from '../PropertySymbol.js';
import EventTarget from '../event/EventTarget.js';
import type BrowserWindow from './BrowserWindow.js';
import WindowBrowserContext from './WindowBrowserContext.js';

/**
 * Utility for destroying a window.
 *
 * The window is destroyed by a utility instead of a method on the window, as methods and properties of the window can be overridden by scripts.
 */
export default class BrowserWindowDestroyUtility {
	/**
	 * Destroys a window.
	 *
	 * The window is made inactive before anything else (it may already be inactive if the frame has a new window), so that references to it (e.g. its Location or History) can't act on the frame, even if the cleanup fails because of properties modified by scripts.
	 *
	 * @param window Window.
	 */
	public static destroyWindow(window: BrowserWindow): void {
		const browserFrame = WindowBrowserContext.removeWindowBrowserFrameRelation(window);

		// The window has already been destroyed.
		if (!browserFrame) {
			return;
		}

		Reflect.defineProperty(window, 'closed', { value: true });

		try {
			this.cleanup(window);
		} catch (error) {
			browserFrame.page.console.error(error);
		}
	}

	/**
	 * Aborts ongoing operations and clears references of a window.
	 *
	 * @param window Window.
	 */
	private static cleanup(window: BrowserWindow): void {
		EventTarget.prototype[PropertySymbol.destroy].call(window);

		for (const mutationObserver of window[PropertySymbol.mutationObservers]) {
			if (mutationObserver[PropertySymbol.destroy]) {
				mutationObserver[PropertySymbol.destroy]();
			}
		}

		window[PropertySymbol.mutationObservers] = [];

		for (const webSocket of window[PropertySymbol.openWebSockets]) {
			webSocket[PropertySymbol.destroy]();
		}

		window[PropertySymbol.openWebSockets] = [];

		const document = window.document;

		document[PropertySymbol.destroy]();

		// Create some empty elements for scripts that are still running.
		const htmlElement = document.createElement('html');
		const headElement = document.createElement('head');
		const bodyElement = document.createElement('body');

		htmlElement.appendChild(headElement);
		htmlElement.appendChild(bodyElement);

		document[PropertySymbol.appendChild](htmlElement);

		window[PropertySymbol.location][PropertySymbol.destroy]();
		window.customElements[PropertySymbol.destroy]();
		window[PropertySymbol.history][PropertySymbol.destroy]();

		window[PropertySymbol.querySelectorCache].clear();

		window[PropertySymbol.modules].json.clear();
		window[PropertySymbol.modules].css.clear();
		window[PropertySymbol.modules].esm.clear();

		document[PropertySymbol.preloads].clear();

		document[PropertySymbol.activeElement] = null;
		document[PropertySymbol.nextActiveElement] = null;
		document[PropertySymbol.currentScript] = null;
		document[PropertySymbol.selection] = null;

		// Clear parent/top references to break circular references
		window[PropertySymbol.parent] = null;
	}
}
