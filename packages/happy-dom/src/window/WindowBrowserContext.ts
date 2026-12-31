import type AsyncTaskManager from '../async-task-manager/AsyncTaskManager.js';
import type IBrowser from '../browser/types/IBrowser.js';
import type IBrowserContext from '../browser/types/IBrowserContext.js';
import type IBrowserFrame from '../browser/types/IBrowserFrame.js';
import type IBrowserPage from '../browser/types/IBrowserPage.js';
import type IBrowserSettings from '../browser/types/IBrowserSettings.js';
import * as PropertySymbol from '../PropertySymbol.js';
import Crypto from 'crypto';
import type BrowserWindow from './BrowserWindow.js';

/**
 * API for accessing the Browser in a Window context without exposing the Browser as accessible properties.
 *
 * The Browser should never be exposed to scripts, as the scripts could then manipulate it, which would lead to security issues.
 * Browser frames must not be passed to methods on script-visible objects, as scripts can override those methods.
 */
export default class WindowBrowserContext {
	// Private fields and WeakMaps are used, as properties on the window can be read and modified by scripts.
	static #browserFrames: WeakMap<BrowserWindow, IBrowserFrame> = new WeakMap();
	static #windowIDs: WeakMap<BrowserWindow, string> = new WeakMap();
	#window: BrowserWindow;

	/**
	 * Browser window.
	 *
	 * @param window Window.
	 */
	constructor(window: BrowserWindow) {
		this.#window = window;
	}

	/**
	 * Returns the browser settings of the window.
	 *
	 * @returns Browser settings.
	 */
	public getSettings(): IBrowserSettings | null {
		return this.getBrowserFrame()?.page.context.browser.settings || null;
	}

	/**
	 * Returns the browser.
	 *
	 * @returns Browser.
	 */
	public getBrowser(): IBrowser | null {
		return this.getBrowserFrame()?.page.context.browser || null;
	}

	/**
	 * Returns the browser page.
	 *
	 * @returns Browser page.
	 */
	public getBrowserPage(): IBrowserPage | null {
		return this.getBrowserFrame()?.page || null;
	}

	/**
	 * Returns the browser context.
	 *
	 * @returns Browser context.
	 */
	public getBrowserContext(): IBrowserContext | null {
		return this.getBrowserFrame()?.page.context || null;
	}

	/**
	 * Returns the browser frame of the window.
	 *
	 * Null is returned if the window is no longer the active window of the frame (e.g. after a navigation), as references to it must not be able to act on the frame.
	 *
	 * @returns Browser frame.
	 */
	public getBrowserFrame(): IBrowserFrame | null {
		if (!this.#window) {
			return null;
		}
		const browserFrame = WindowBrowserContext.#browserFrames.get(this.#window);
		if (!browserFrame || browserFrame.window !== this.#window) {
			return null;
		}
		return browserFrame;
	}

	/**
	 * Returns true if the window is closed.
	 *
	 * A window is closed when it has been destroyed, when its frame has been closed or when the frame has a new window (e.g. after a navigation).
	 *
	 * Internal logic should use this method instead of "window.closed", as "window.closed" can be overridden by scripts.
	 *
	 * @returns True if closed.
	 */
	public isClosed(): boolean {
		const browserFrame = this.getBrowserFrame();
		return !browserFrame || browserFrame.closed;
	}

	/**
	 * Returns a unique ID of the window.
	 *
	 * @returns Window ID.
	 */
	public getWindowID(): string {
		let id = WindowBrowserContext.#windowIDs.get(this.#window);
		if (!id) {
			id = Crypto.randomUUID();
			WindowBrowserContext.#windowIDs.set(this.#window, id);
		}
		return id;
	}

	/**
	 * Returns the async task manager of the window.
	 *
	 * @returns Async task manager.
	 */
	public getAsyncTaskManager(): AsyncTaskManager | null {
		return this.getBrowserFrame()?.[PropertySymbol.asyncTaskManager] || null;
	}

	/**
	 * Assigns the window to a browser frame.
	 *
	 * @param window Window.
	 * @param browserFrame Browser frame.
	 */
	public static setWindowBrowserFrameRelation(
		window: BrowserWindow,
		browserFrame: IBrowserFrame
	): void {
		WindowBrowserContext.#browserFrames.set(window, browserFrame);
	}

	/**
	 * Removes the relation between a window and its browser frame.
	 *
	 * @param window Window.
	 * @returns Browser frame the window was related to, or null if there was no relation.
	 */
	public static removeWindowBrowserFrameRelation(window: BrowserWindow): IBrowserFrame | null {
		const browserFrame = WindowBrowserContext.#browserFrames.get(window);
		if (!browserFrame) {
			return null;
		}
		WindowBrowserContext.#browserFrames.delete(window);
		return browserFrame;
	}
}
