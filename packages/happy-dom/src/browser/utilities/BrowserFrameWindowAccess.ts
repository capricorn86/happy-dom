import CrossOriginBrowserWindow from '../../window/CrossOriginBrowserWindow.js';
import type IBrowserFrame from '../types/IBrowserFrame.js';
import BrowserFrameURL from './BrowserFrameURL.js';
import type BrowserWindow from '../../window/BrowserWindow.js';

/**
 * Browser frame window access between frames cross origin or same origin.
 */
export default class BrowserFrameWindowAccess {
	private frame: IBrowserFrame;
	private windows = new WeakMap<IBrowserFrame, BrowserWindow | CrossOriginBrowserWindow>();

	/**
	 * Constructor.
	 *
	 * @param frame Browser frame.
	 */
	constructor(frame: IBrowserFrame) {
		this.frame = frame;
	}

	/**
	 * Returns the window object.
	 *
	 * @param sourceFrame Source frame.
	 * @param targetFrame Target frame.
	 * @returns Window object, either same-origin or cross-origin.
	 */
	public getWindow(sourceFrame: IBrowserFrame): BrowserWindow | CrossOriginBrowserWindow {
		let window = this.windows.get(sourceFrame);
		if (window) {
			return window;
		}
		if (sourceFrame === this.frame || BrowserFrameURL.isSameOrigin(sourceFrame, this.frame)) {
			this.windows.set(sourceFrame, this.frame.window);
			return this.frame.window;
		}
		window = new CrossOriginBrowserWindow(sourceFrame, this.frame);
		this.windows.set(sourceFrame, window);
		return window;
	}

	/**
	 * Clears all cached window objects.
	 */
	public clear(): void {
		this.windows = new WeakMap();
	}
}
