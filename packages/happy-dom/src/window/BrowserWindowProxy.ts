import type BrowserWindow from './BrowserWindow.js';
import DOMExceptionNameEnum from '../exception/DOMExceptionNameEnum.js';
import type DOMException from '../exception/DOMException.js';
import type Location from '../location/Location.js';
import * as PropertySymbol from '../PropertySymbol.js';
import type IBrowserFrame from '../browser/types/IBrowserFrame.js';
import BrowserFrameURL from '../browser/utilities/BrowserFrameURL.js';
import WindowBrowserContext from './WindowBrowserContext.js';

// Same-origin access is forwarded to the current window, so the proxy has the same type as a window.
// eslint-disable-next-line @typescript-eslint/no-empty-object-type, @typescript-eslint/no-unsafe-declaration-merging, @typescript-eslint/naming-convention
interface BrowserWindowProxy extends BrowserWindow {}

/**
 * Stable window reference that checks the current origins on every access.
 */
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging
class BrowserWindowProxy {
	// Private properties
	#sourceWindow: BrowserWindow;
	#sourceOrigin: string | null = null;
	#targetFrame: IBrowserFrame;
	#crossOriginLocation: Location;

	/**
	 * Constructor.
	 *
	 * The window references in the options should be restricted based on the origin of the window that is given access to the target window, and not the origin of the target window.
	 *
	 * @param sourceWindow Source window.
	 * @param targetFrame Target frame.
	 */
	constructor(sourceWindow: BrowserWindow, targetFrame: IBrowserFrame) {
		this.#sourceWindow = sourceWindow;
		this.#targetFrame = targetFrame;
		// Read while the source window is still active, as the frame describes another window after a navigation.
		this.#sourceOrigin = this.#getSourceOrigin();

		this.#crossOriginLocation = <Location>new Proxy(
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

		const postMessage = this.postMessage.bind(this);

		const proxy = new Proxy(this, {
			get: (target, property) => {
				if (property === 'postMessage') {
					return postMessage;
				}
				if (property === 'location') {
					return target.location;
				}
				if (
					property === 'parent' &&
					this.#isSameOrigin() &&
					targetFrame.window[PropertySymbol.parent]
				) {
					const parent = targetFrame.window[PropertySymbol.parent];
					return parent === targetFrame.window ? proxy : parent;
				}
				if (property === 'parent' || property === 'top' || property === 'opener') {
					return Reflect.get(target, property, target);
				}
				if (this.#isSameOrigin()) {
					const value = Reflect.get(targetFrame.window, property);
					return value === targetFrame.window ? proxy : value;
				}
				switch (property) {
					case 'window':
					case 'self':
					case 'frames':
						return proxy;
					case 'closed':
						return this.#targetFrame.window.closed;
					case 'blur':
						return this.#targetFrame.window.blur();
					case 'focus':
						return this.#targetFrame.window.focus();
					case 'close':
						return this.#targetFrame.window.close();
				}
				return undefined;
			},
			set: (_target, property, value) => {
				this.#validateSameOrigin();
				return Reflect.set(targetFrame.window, property, value);
			},
			has: (_target, property) => {
				this.#validateSameOrigin();
				return Reflect.has(targetFrame.window, property);
			},
			ownKeys: () => {
				this.#validateSameOrigin();
				return Reflect.ownKeys(targetFrame.window);
			},
			getOwnPropertyDescriptor: (_target, property) => {
				this.#validateSameOrigin();
				const descriptor = Reflect.getOwnPropertyDescriptor(targetFrame.window, property);
				if (!descriptor) {
					return undefined;
				}
				// Descriptors must not expose raw window aliases or bound getters.
				return {
					configurable: true,
					enumerable: descriptor.enumerable,
					get: () => Reflect.get(proxy, property),
					set:
						descriptor.writable || descriptor.set
							? (value: unknown) => {
									Reflect.set(proxy, property, value);
								}
							: undefined
				};
			},
			defineProperty: (_target, property, descriptor) => {
				this.#validateSameOrigin();
				// A non-configurable property cannot be mirrored by a retargetable proxy.
				if (!descriptor.configurable) {
					throw new sourceWindow.TypeError(
						'Cannot define a non-configurable property on a WindowProxy.'
					);
				}
				return Reflect.defineProperty(targetFrame.window, property, descriptor);
			},
			deleteProperty: (_target, property) => {
				this.#validateSameOrigin();
				return Reflect.deleteProperty(targetFrame.window, property);
			},
			getPrototypeOf: () =>
				this.#isSameOrigin()
					? Reflect.getPrototypeOf(targetFrame.window)
					: BrowserWindowProxy.prototype,
			setPrototypeOf: () => {
				throw this.#createBlockedOriginException();
			},
			preventExtensions: () => false
		});

		return proxy;
	}

	/**
	 * Returns location, restricted when the target is cross-origin.
	 *
	 * @returns Location.
	 */
	public get location(): Location {
		return this.#isSameOrigin() ? this.#targetFrame.window.location : this.#crossOriginLocation;
	}

	/**
	 * Returns top.
	 *
	 * @returns Top.
	 */
	public get top(): BrowserWindow {
		return this.#targetFrame.page.mainFrame[PropertySymbol.windowAccess].getWindow(
			this.#sourceWindow
		);
	}

	/**
	 * Returns parent.
	 *
	 * @returns Parent.
	 */
	public get parent(): BrowserWindow {
		return (this.#targetFrame.parentFrame || this.#targetFrame)[
			PropertySymbol.windowAccess
		].getWindow(this.#sourceWindow);
	}

	/**
	 * Returns the opener.
	 *
	 * @returns Opener.
	 */
	public get opener(): BrowserWindow | null {
		return (
			this.#targetFrame[PropertySymbol.opener]?.[PropertySymbol.windowAccess].getWindow(
				this.#sourceWindow
			) || null
		);
	}

	/**
	 * Safely enables cross-origin communication between Window objects; e.g., between a page and a pop-up that it spawned, or between a page and an iframe embedded within it.
	 *
	 * @param message Message.
	 * @param [targetOrigin=*] Target origin.
	 * @param [_transfer] Transfer. Not implemented.
	 */
	public postMessage(message: unknown, targetOrigin = '*', _transfer?: unknown[]): void {
		const sourceFrame = this.#getSourceFrame();
		if (!sourceFrame) {
			return;
		}
		this.#targetFrame.window[PropertySymbol.postMessage](message, targetOrigin, sourceFrame);
	}

	/**
	 * Creates a DOMException for blocked cross-origin access.
	 *
	 * @returns DOMException.
	 */
	#createBlockedOriginException(): DOMException {
		const sourceWindow = this.#sourceWindow;
		return new sourceWindow.DOMException(
			`Blocked a frame with origin "${sourceWindow.location.href}" from accessing a cross-origin frame.`,
			DOMExceptionNameEnum.securityError
		);
	}

	/**
	 * Validates access to the current target window.
	 */
	#validateSameOrigin(): void {
		if (!this.#isSameOrigin()) {
			throw this.#createBlockedOriginException();
		}
	}

	/**
	 * Returns the frame of the source window, if the source window is still the window of the frame.
	 *
	 * @returns Source frame.
	 */
	#getSourceFrame(): IBrowserFrame | null {
		const sourceWindow = this.#sourceWindow;
		if (sourceWindow.closed) {
			return null;
		}
		const sourceFrame = new WindowBrowserContext(sourceWindow).getBrowserFrame();
		return sourceFrame && !sourceFrame.closed && sourceFrame.window === sourceWindow
			? sourceFrame
			: null;
	}

	/**
	 * Returns the origin of the source window.
	 *
	 * The origin of an active source window can still be changed by setting "BrowserFrame.url". A source window that has been replaced or closed keeps the last known origin, or null if it was never active while the proxy existed.
	 *
	 * @returns Origin.
	 */
	#getSourceOrigin(): string | null {
		const sourceFrame = this.#getSourceFrame();
		if (sourceFrame) {
			this.#sourceOrigin = BrowserFrameURL.getOrigin(sourceFrame);
		}
		return this.#sourceOrigin;
	}

	/**
	 * Checks the origin of the source window against the current target document.
	 *
	 * @returns True if access is allowed.
	 */
	#isSameOrigin(): boolean {
		const sourceOrigin = this.#getSourceOrigin();
		return (
			!this.#targetFrame.closed &&
			sourceOrigin !== null &&
			sourceOrigin === BrowserFrameURL.getOrigin(this.#targetFrame)
		);
	}
}

export default BrowserWindowProxy;
