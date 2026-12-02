import CrossOriginBrowserWindow from '../../window/CrossOriginBrowserWindow.js';
import type IBrowserFrame from '../types/IBrowserFrame.js';
import BrowserFrameURL from './BrowserFrameURL.js';
import type BrowserWindow from '../../window/BrowserWindow.js';
import * as PropertySymbol from '../../PropertySymbol.js';

/**
 * Browser frame window access between frames cross origin or same origin.
 */
export default class BrowserFrameWindowAccess {
	private frame: IBrowserFrame;
	// Windows of this frame cached per source frame accessing it.
	private windows = new Map<IBrowserFrame, BrowserWindow | CrossOriginBrowserWindow>();
	// Target frames that have cached a window for this frame as source frame.
	private accessedFrames = new Set<IBrowserFrame>();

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
		if (this.frame.closed) {
			return <CrossOriginBrowserWindow>{ closed: true };
		}
		let window = this.windows.get(sourceFrame);
		if (window) {
			return window;
		}
		window =
			sourceFrame === this.frame || BrowserFrameURL.isSameOrigin(sourceFrame, this.frame)
				? this.frame.window
				: new CrossOriginBrowserWindow(sourceFrame, this.frame);
		this.windows.set(sourceFrame, window);
		sourceFrame[PropertySymbol.windowAccess].accessedFrames.add(this.frame);
		return window;
	}

	/**
	 * Clears cached window objects where this frame is either the source or the target.
	 *
	 * Should be called when the window or origin of the frame changes.
	 */
	public clear(): void {
		for (const sourceFrame of this.windows.keys()) {
			sourceFrame[PropertySymbol.windowAccess].accessedFrames.delete(this.frame);
		}
		this.windows.clear();

		for (const targetFrame of this.accessedFrames) {
			targetFrame[PropertySymbol.windowAccess].windows.delete(this.frame);
		}
		this.accessedFrames.clear();
	}
}
