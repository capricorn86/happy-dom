import EventTarget from '../event/EventTarget.js';
import type BrowserWindow from './BrowserWindow.js';
import DOMExceptionNameEnum from '../exception/DOMExceptionNameEnum.js';
import type DOMException from '../exception/DOMException.js';
import type Location from '../location/Location.js';
import * as PropertySymbol from '../PropertySymbol.js';
import type IBrowserFrame from '../browser/types/IBrowserFrame.js';

/**
 * Browser window with limited access due to CORS restrictions in iframes.
 */
export default class CrossOriginBrowserWindow
	extends EventTarget
	implements CrossOriginBrowserWindow
{
	public readonly window = this;
	public readonly location: Location;

	// Internal properties
	public [PropertySymbol.self]: CrossOriginBrowserWindow | null = this;
	public [PropertySymbol.parent]: BrowserWindow | CrossOriginBrowserWindow | null = null;

	// Private properties
	#sourceFrame: IBrowserFrame;
	#targetFrame: IBrowserFrame;

	/**
	 * Constructor.
	 *
	 * The window references in the options should be restricted based on the origin of the window that is given access to the target window, and not the origin of the target window.
	 *
	 * @param sourceFrame Source frame.
	 * @param targetFrame Target frame.
	 */
	constructor(sourceFrame: IBrowserFrame, targetFrame: IBrowserFrame) {
		super();

		this.#sourceFrame = sourceFrame;
		this.#targetFrame = targetFrame;

		this.location = <Location>new Proxy(
			{},
			{
				get: () => {
					throw this.#createBlockedOriginException();
				},
				set: () => {
					throw this.#createBlockedOriginException();
				}
			}
		);
	}

	/**
	 * Returns self.
	 *
	 * @returns Self.
	 */
	public get self(): CrossOriginBrowserWindow {
		return <CrossOriginBrowserWindow>this[PropertySymbol.self];
	}

	/**
	 * Returns self.
	 *
	 * @param self Self.
	 */
	public set self(self: CrossOriginBrowserWindow | null) {
		this[PropertySymbol.self] = self;
	}

	/**
	 * Returns top.
	 *
	 * @returns Top.
	 */
	public get top(): BrowserWindow | CrossOriginBrowserWindow {
		return this.#targetFrame.page.mainFrame[PropertySymbol.windowAccess].getWindow(
			this.#sourceFrame
		);
	}

	/**
	 * Returns parent.
	 *
	 * @returns Parent.
	 */
	public get parent(): BrowserWindow | CrossOriginBrowserWindow {
		return (
			<BrowserWindow>this[PropertySymbol.parent] ||
			this.#targetFrame.parentFrame?.[PropertySymbol.windowAccess].getWindow(this.#sourceFrame) ||
			null
		);
	}

	/**
	 * Returns parent.
	 *
	 * @param parent Parent.
	 */
	public set parent(parent: BrowserWindow | null) {
		this[PropertySymbol.parent] = parent;
	}

	/**
	 * Returns the opener.
	 *
	 * @returns Opener.
	 */
	public get opener(): BrowserWindow | CrossOriginBrowserWindow | null {
		return (
			this.#targetFrame[PropertySymbol.opener]?.[PropertySymbol.windowAccess].getWindow(
				this.#sourceFrame
			) || null
		);
	}

	/**
	 * Returns the closed state.
	 *
	 * @returns Closed state.
	 */
	public get closed(): boolean {
		return this.#targetFrame.window.closed;
	}

	/**
	 * Shifts focus away from the window.
	 */
	public blur(): void {
		this.#targetFrame.window.blur();
	}

	/**
	 * Gives focus to the window.
	 */
	public focus(): void {
		this.#targetFrame.window.focus();
	}

	/**
	 * Closes the window.
	 */
	public close(): void {
		this.#targetFrame.window.close();
	}

	/**
	 * Safely enables cross-origin communication between Window objects; e.g., between a page and a pop-up that it spawned, or between a page and an iframe embedded within it.
	 *
	 * @param message Message.
	 * @param [targetOrigin=*] Target origin.
	 * @param [_transfer] Transfer. Not implemented.
	 */
	public postMessage(message: unknown, targetOrigin = '*', _transfer?: unknown[]): void {
		this.#targetFrame.window[PropertySymbol.postMessage](message, targetOrigin, this.#sourceFrame);
	}

	/**
	 * Creates a DOMException for blocked cross-origin access.
	 *
	 * @returns DOMException.
	 */
	#createBlockedOriginException(): DOMException {
		return new this.#targetFrame.window.DOMException(
			`Blocked a frame with origin "${this.#sourceFrame.url}" from accessing a cross-origin frame.`,
			DOMExceptionNameEnum.securityError
		);
	}
}
