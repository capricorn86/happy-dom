import type IBrowserFrame from '../types/IBrowserFrame.js';
import * as PropertySymbol from '../../PropertySymbol.js';
import type IBrowserPage from '../types/IBrowserPage.js';
import BrowserFrameURL from './BrowserFrameURL.js';
import BrowserWindowDestroyUtility from '../../window/BrowserWindowDestroyUtility.js';
import WindowBrowserContext from '../../window/WindowBrowserContext.js';

/**
 * Browser frame factory.
 */
export default class BrowserFrameFactory {
	/**
	 * Creates a new frame.
	 *
	 * @param parentFrame Parent frame.
	 * @returns Frame.
	 */
	public static createChildFrame(parentFrame: IBrowserFrame): IBrowserFrame {
		const frame = new (<new (page: IBrowserPage) => IBrowserFrame>parentFrame.constructor)(
			parentFrame.page
		);
		(<IBrowserFrame>frame.parentFrame) = parentFrame;
		parentFrame.childFrames.push(frame);
		frame[PropertySymbol.history].currentItem.documentState.inheritedOrigin =
			BrowserFrameURL.getOrigin(parentFrame);
		this.defineChildWindowIndex(parentFrame, parentFrame.childFrames.length - 1);
		return frame;
	}

	/**
	 * Aborts all ongoing operations and destroys the frame.
	 *
	 * @param frame Frame.
	 */
	public static destroyFrame(frame: IBrowserFrame): Promise<void> {
		if (frame.closed) {
			return Promise.resolve();
		}

		(<boolean>frame.closed) = true;

		// Using Promise instead of async/await to prevent usage of a microtask
		return new Promise((resolve, reject) => {
			if (!frame.window) {
				resolve();
				return;
			}

			this.removeFromParent(frame);
			this.removeFromOpener(frame);

			if (!frame.childFrames.length) {
				frame[PropertySymbol.asyncTaskManager]
					.destroy()
					.then(() => {
						this.clearFrameReferences(frame);
						resolve();
					})
					.catch((error) => reject(error));
				if (frame.window) {
					BrowserWindowDestroyUtility.destroyWindow(frame.window);
				}
				return;
			}

			Promise.all(frame.childFrames.slice().map((childFrame) => this.destroyFrame(childFrame)))
				.then(() => {
					frame[PropertySymbol.asyncTaskManager]
						.destroy()
						.then(() => {
							this.clearFrameReferences(frame);
							resolve();
						})
						.catch((error) => reject(error));
					if (frame.window) {
						BrowserWindowDestroyUtility.destroyWindow(frame.window);
					}
				})
				.catch((error) => reject(error));
		});
	}

	/**
	 * Removes the frame from its parent's list of child frames.
	 *
	 * @param frame Frame.
	 */
	private static removeFromParent(frame: IBrowserFrame): void {
		if (frame.parentFrame) {
			const index = frame.parentFrame.childFrames.indexOf(frame);
			if (index !== -1) {
				frame.parentFrame.childFrames.splice(index, 1);
				this.deleteChildWindowIndex(frame.parentFrame, frame.parentFrame.childFrames.length);
			}
		}
	}

	/**
	 * Removes the frame from its opener's list of pages.
	 *
	 * @param frame
	 */
	private static removeFromOpener(frame: IBrowserFrame): void {
		if (frame.page.mainFrame === frame && frame.page[PropertySymbol.openerFrame]) {
			const opener = frame.page[PropertySymbol.openerFrame];
			if (opener) {
				const index = opener[PropertySymbol.openedPages].findIndex((page) => page === frame.page);
				if (index !== -1) {
					opener[PropertySymbol.openedPages].splice(index, 1);
				}
			}
		}
	}

	/**
	 * Clears all references and listeners associated with the frame.
	 *
	 * @param frame Frame to clear references for.
	 */
	private static clearFrameReferences(frame: IBrowserFrame): void {
		const exceptionObserver = frame.page.context.browser[PropertySymbol.exceptionObserver];

		if (exceptionObserver && frame.window) {
			exceptionObserver.disconnect(frame.window);
		}

		(<object>frame.window) = { closed: true };

		// Clear navigation listeners
		if (frame[PropertySymbol.listeners]) {
			frame[PropertySymbol.listeners].navigation = [];
		}

		frame.childFrames.length = 0;
		if (frame.page.mainFrame === frame) {
			frame.page[PropertySymbol.openerFrame] = null;
		}
		frame[PropertySymbol.openedPages].length = 0;
	}

	/**
	 * Defines an indexed property on the window of a frame, so that "window[index]" and "window.frames[index]" return the window of the child frame at the index.
	 *
	 * The property resolves the child frame when accessed, so that it returns the current window of it and follows when child frames before it are removed.
	 *
	 * @see https://html.spec.whatwg.org/multipage/nav-history-apis.html#windowproxy-getownproperty
	 * @param frame Frame.
	 * @param index Index.
	 */
	private static defineChildWindowIndex(frame: IBrowserFrame, index: number): void {
		const window = frame.window;

		if (!window || new WindowBrowserContext(window).isClosed()) {
			return;
		}

		// A script may have made the property non-configurable, in which case it is left as it is.
		Reflect.defineProperty(window, String(index), {
			get: () => {
				const childFrame = frame.window === window ? frame.childFrames[index] : undefined;
				return childFrame ? childFrame[PropertySymbol.windowAccess].getWindow(window) : undefined;
			},
			enumerable: false,
			configurable: true
		});
	}

	/**
	 * Deletes an indexed property defined by #defineChildWindowIndex().
	 *
	 * @param frame Frame.
	 * @param index Index.
	 */
	private static deleteChildWindowIndex(frame: IBrowserFrame, index: number): void {
		if (frame.window && !new WindowBrowserContext(frame.window).isClosed()) {
			Reflect.deleteProperty(frame.window, String(index));
		}
	}
}
