import type BrowserWindow from './BrowserWindow.js';
import DOMExceptionNameEnum from '../exception/DOMExceptionNameEnum.js';
import type DOMException from '../exception/DOMException.js';
import type Location from '../location/Location.js';
import * as PropertySymbol from '../PropertySymbol.js';
import type IBrowserFrame from '../browser/types/IBrowserFrame.js';
import BrowserFrameURL from '../browser/utilities/BrowserFrameURL.js';
import WindowBrowserContext from './WindowBrowserContext.js';
import WindowPostMessageUtility from './WindowPostMessageUtility.js';

const ARRAY_INDEX_REGEXP = /^(0|[1-9][0-9]*)$/;

// Same-origin access is forwarded to the current window, so the proxy has the same type as a window.
// eslint-disable-next-line @typescript-eslint/no-empty-object-type, @typescript-eslint/no-unsafe-declaration-merging, @typescript-eslint/naming-convention
interface BrowserWindowProxy extends BrowserWindow {}

/**
 * Stable window reference that checks the current origins on every access.
 *
 * A closed target is treated as cross-origin, so only the properties of a closed window proxy are exposed.
 *
 * @see https://html.spec.whatwg.org/multipage/nav-history-apis.html#dom-parent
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

		this.#crossOriginLocation = this.#createCrossOriginLocation();

		const postMessage = this.postMessage.bind(this);
		const blur = this.blur.bind(this);
		const focus = this.focus.bind(this);
		const close = this.close.bind(this);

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
				// Child windows are resolved for the source window, as they would otherwise be given access through the target window.
				if (typeof property === 'string' && ARRAY_INDEX_REGEXP.test(property)) {
					return this.#getChildWindow(Number(property));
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
					case 'length':
						return this.#targetFrame.closed ? 0 : this.#targetFrame.childFrames.length;
					case 'closed':
						return new WindowBrowserContext(this.#targetFrame.window).isClosed();
					case 'blur':
						return blur;
					case 'focus':
						return focus;
					case 'close':
						return close;
				}
				return undefined;
			},
			set: (_target, property, value) => {
				if (property === 'location' && !this.#isSameOrigin()) {
					this.#goto(String(value));
					return true;
				}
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
				this.#isSameOrigin() ? Reflect.getPrototypeOf(targetFrame.window) : null,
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
		if (this.#targetFrame.closed) {
			return <BrowserWindow>(<unknown>null);
		}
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
		if (this.#targetFrame.closed) {
			return <BrowserWindow>(<unknown>null);
		}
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
		if (
			this.#targetFrame.closed ||
			this.#targetFrame.page.mainFrame !== this.#targetFrame ||
			!this.#targetFrame.page[PropertySymbol.openerReferrer]
		) {
			return null;
		}
		return (
			this.#targetFrame.page[PropertySymbol.openerFrame]?.[PropertySymbol.windowAccess].getWindow(
				this.#sourceWindow
			) || null
		);
	}

	/**
	 * Shifts focus away from the window.
	 */
	public blur(): void {
		if (!this.#targetFrame.closed) {
			this.#targetFrame.window.blur();
		}
	}

	/**
	 * Gives focus to the window.
	 */
	public focus(): void {
		if (!this.#targetFrame.closed) {
			this.#targetFrame.window.focus();
		}
	}

	/**
	 * Closes the window.
	 */
	public close(): void {
		if (!this.#targetFrame.closed) {
			this.#targetFrame.window.close();
		}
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
		if (!sourceFrame || this.#targetFrame.closed) {
			return;
		}
		WindowPostMessageUtility.postMessage(
			this.#targetFrame.window,
			this.#sourceWindow,
			message,
			targetOrigin
		);
	}

	/**
	 * Creates the location object exposed to a cross-origin source window.
	 *
	 * Only setting "href" and calling "replace()" are allowed, as a cross-origin window can still be navigated.
	 *
	 * @see https://html.spec.whatwg.org/multipage/nav-history-apis.html#crossoriginproperties-(-o-)
	 * @returns Location.
	 */
	#createCrossOriginLocation(): Location {
		const replace = (url: string | URL): void => this.#replace(String(url));
		return <Location>new Proxy(Object.create(null), {
			get: (_target, property) => {
				if (property === 'replace') {
					return replace;
				}
				if (
					property === 'then' ||
					property === Symbol.toStringTag ||
					property === Symbol.hasInstance ||
					property === Symbol.isConcatSpreadable
				) {
					return undefined;
				}
				throw this.#createBlockedOriginException();
			},
			set: (_target, property, value) => {
				if (property !== 'href') {
					throw this.#createBlockedOriginException();
				}
				this.#goto(String(value));
				return true;
			},
			has: () => {
				throw this.#createBlockedOriginException();
			},
			ownKeys: () => {
				throw this.#createBlockedOriginException();
			},
			getOwnPropertyDescriptor: () => {
				throw this.#createBlockedOriginException();
			},
			defineProperty: () => {
				throw this.#createBlockedOriginException();
			},
			deleteProperty: () => {
				throw this.#createBlockedOriginException();
			},
			getPrototypeOf: () => null,
			setPrototypeOf: () => {
				throw this.#createBlockedOriginException();
			},
			preventExtensions: () => false
		});
	}

	/**
	 * Navigates the target frame.
	 *
	 * @param url URL.
	 */
	#goto(url: string): void {
		const sourceFrame = this.#getSourceFrame();
		const targetFrame = this.#targetFrame;

		if (!sourceFrame || targetFrame.closed) {
			return;
		}

		if (this.#isTopFrameDataURL(sourceFrame, targetFrame, url)) {
			sourceFrame.window.console.error('Not allowed to navigate top frame to data URL: ' + url);
			return;
		}

		targetFrame[PropertySymbol.navigator]
			.goto({
				sourceFrame: sourceFrame,
				url,
				goToOptions: {
					referrer: BrowserFrameURL.getSerializedOrigin(sourceFrame)
				}
			})
			.catch((error) => {
				sourceFrame.page.console.error(error);
			});
	}

	/**
	 * Replaces the current URL of the target frame with the provided one.
	 *
	 * @param url URL.
	 */
	#replace(url: string): void {
		const sourceFrame = this.#getSourceFrame();
		const targetFrame = this.#targetFrame;

		if (!sourceFrame || targetFrame.closed) {
			return;
		}

		if (this.#isTopFrameDataURL(sourceFrame, targetFrame, url)) {
			sourceFrame.window.console.error('Not allowed to navigate top frame to data URL: ' + url);
			return;
		}

		targetFrame[PropertySymbol.navigator]
			.replace({
				sourceFrame: sourceFrame,
				url,
				goToOptions: {
					referrer: BrowserFrameURL.getSerializedOrigin(sourceFrame)
				}
			})
			.catch((error) => {
				sourceFrame.page.console.error(error);
			});
	}

	/**
	 * Checks if the top frame is a data URL.
	 *
	 * @param sourceFrame The frame initiating the navigation.
	 * @param targetFrame The target browser frame.
	 * @param url The URL to check.
	 */
	#isTopFrameDataURL(sourceFrame: IBrowserFrame, targetFrame: IBrowserFrame, url: string): boolean {
		return (
			targetFrame.page.mainFrame === targetFrame &&
			BrowserFrameURL.getRelativeURL(sourceFrame, url).protocol === 'data:'
		);
	}

	/**
	 * Returns the window of a child frame of the target frame.
	 *
	 * @param index Index.
	 * @returns Window, or undefined if there is no child frame at the index.
	 */
	#getChildWindow(index: number): BrowserWindow | undefined {
		if (this.#targetFrame.closed) {
			return undefined;
		}
		return this.#targetFrame.childFrames[index]?.[PropertySymbol.windowAccess].getWindow(
			this.#sourceWindow
		);
	}

	/**
	 * Creates a DOMException for blocked cross-origin access.
	 *
	 * @returns DOMException.
	 */
	#createBlockedOriginException(): DOMException {
		const sourceWindow = this.#sourceWindow;
		const sourceFrame = this.#getSourceFrame();
		const sourceOrigin = sourceFrame && BrowserFrameURL.getWindowOrigin(sourceFrame, sourceWindow);
		return new sourceWindow.DOMException(
			`Blocked a frame with origin "${sourceOrigin || 'null'}" from accessing a cross-origin frame.`,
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
		const sourceContext = new WindowBrowserContext(this.#sourceWindow);
		return sourceContext.isClosed() ? null : sourceContext.getBrowserFrame();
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
