import BrowserWindowProxy from '../../window/BrowserWindowProxy.js';
import type IBrowserFrame from '../types/IBrowserFrame.js';
import type BrowserWindow from '../../window/BrowserWindow.js';

/**
 * Browser frame window access between frames cross origin or same origin.
 */
export default class BrowserFrameWindowAccess {
	private frame: IBrowserFrame;
	// Windows of this frame cached per source window accessing it.
	private windows = new WeakMap<BrowserWindow, BrowserWindowProxy>();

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
	 * @param sourceWindow Window that is given access.
	 * @returns Window object with origin-aware access.
	 */
	public getWindow(sourceWindow: BrowserWindow): BrowserWindow {
		if (sourceWindow === this.frame.window) {
			return this.frame.window;
		}
		let window = this.windows.get(sourceWindow);
		if (!window) {
			window = new BrowserWindowProxy(sourceWindow, this.frame);
			this.windows.set(sourceWindow, window);
		}
		return window;
	}

	/**
	 * Clears cached window objects.
	 *
	 * Should only be called when the frame is destroyed. Proxies must survive navigation.
	 */
	public clear(): void {
		this.windows = new WeakMap();
	}
}
