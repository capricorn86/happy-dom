import type IBrowserFrame from '../browser/types/IBrowserFrame.js';
import BrowserFrameURL from '../browser/utilities/BrowserFrameURL.js';
import * as PropertySymbol from '../PropertySymbol.js';
import type BrowserWindow from '../window/BrowserWindow.js';

/**
 * Location.
 */
export default class Location {
	// Public properties
	public [Symbol.toStringTag] = 'Location';

	// Private properties
	#browserFrame: IBrowserFrame | null;
	#window: BrowserWindow | null;
	#url: URL;

	/**
	 * Constructor.
	 *
	 * @param browserFrame Browser frame.
	 * @param window Window.
	 * @param url URL.
	 */
	constructor(browserFrame: IBrowserFrame, window: BrowserWindow, url: string) {
		if (!browserFrame || !window) {
			throw new TypeError('Illegal constructor');
		}
		this.#browserFrame = browserFrame;
		this.#window = window;
		this.#url = new URL(url);
	}

	/**
	 * Returns hash.
	 *
	 * @returns Hash.
	 */
	public get hash(): string {
		return this.#url.hash;
	}

	/**
	 * Sets hash.
	 *
	 * @param hash Value.
	 */
	public set hash(hash: string) {
		const url = new URL(this.#url.href);
		url.hash = hash;

		// Unlike URL.hash, an empty value gives the URL an empty fragment instead of removing it, so that the document isn't reloaded.
		const href = url.hash ? url.href : url.href.split('#')[0] + '#';

		if (href !== this.#url.href) {
			this.href = href;
		}
	}

	/**
	 * Returns host.
	 *
	 * @returns Host.
	 */
	public get host(): string {
		return this.#url.host;
	}

	/**
	 * Sets host.
	 *
	 * @param host Value.
	 */
	public set host(host: string) {
		if (this.#hasOpaquePath()) {
			// This is what Chrome does when the URL can't be changed.
			this.hash = 'blocked';
			return;
		}
		const url = new URL(this.#url.href);
		url.host = host;
		this.href = url.href;
	}

	/**
	 * Returns hostname.
	 *
	 * @returns Hostname.
	 */
	public get hostname(): string {
		return this.#url.hostname;
	}

	/**
	 * Sets hostname.
	 *
	 * @param hostname Value.
	 */
	public set hostname(hostname: string) {
		if (this.#hasOpaquePath()) {
			// This is what Chrome does when the URL can't be changed.
			this.hash = 'blocked';
			return;
		}
		const url = new URL(this.#url.href);
		url.hostname = hostname;
		this.href = url.href;
	}

	/**
	 * Override set href.
	 */
	public get href(): string {
		return this.#url.href;
	}

	/**
	 * Override set href.
	 */
	public set href(url: string) {
		this.#goto(url);
	}

	/**
	 * Returns origin.
	 *
	 * @returns Origin.
	 */
	public get origin(): string {
		return this.#url.origin;
	}

	/**
	 * Returns pathname
	 *
	 * @returns Pathname.
	 */
	public get pathname(): string {
		return this.#url.pathname;
	}

	/**
	 * Sets pathname.
	 *
	 * @param pathname Value.
	 */
	public set pathname(pathname: string) {
		if (this.#hasOpaquePath()) {
			// This is what Chrome does when the URL can't be changed.
			this.hash = 'blocked';
			return;
		}
		const url = new URL(this.#url.href);
		url.pathname = pathname;
		this.href = url.href;
	}

	/**
	 * Returns port.
	 *
	 * @returns Port.
	 */
	public get port(): string {
		return this.#url.port;
	}

	/**
	 * Sets port.
	 *
	 * @param port Value.
	 */
	public set port(port: string) {
		// URLs without a host and "file:" URLs can't have a port.
		if (!this.#url.host || this.#url.protocol === 'file:') {
			return;
		}
		const url = new URL(this.#url.href);
		url.port = port;
		this.href = url.href;
	}

	/**
	 * Returns protocol.
	 *
	 * @returns Protocol.
	 */
	public get protocol(): string {
		return this.#url.protocol;
	}

	/**
	 * Sets protocol.
	 *
	 * @param protocol Value.
	 */
	public set protocol(protocol: string) {
		const url = new URL(this.#url.href);
		url.protocol = protocol;
		// Location can only change the protocol to HTTP(S).
		if (url.protocol !== 'http:' && url.protocol !== 'https:') {
			return;
		}
		this.href = url.href;
	}

	/**
	 * Returns search.
	 *
	 * @returns Search.
	 */
	public get search(): string {
		return this.#url.search;
	}

	/**
	 * Sets search.
	 *
	 * @param search Value.
	 */
	public set search(search: string) {
		const url = new URL(this.#url.href);
		url.search = search;
		this.href = url.href;
	}

	/**
	 * Replaces the current resource with the one at the provided URL. The difference from the assign() method is that after using replace() the current page will not be saved in session History, meaning the user won't be able to use the back button to navigate to it.
	 *
	 * @param url URL.
	 */
	public replace(url: string | URL): void {
		this.#replace(String(url));
	}

	/**
	 * Loads the resource at the URL provided in parameter.
	 *
	 * @param url URL.
	 */
	public assign(url: string | URL): void {
		this.href = String(url);
	}

	/**
	 * Reloads the resource from the current URL.
	 */
	public reload(): void {
		const browserFrame = this.#getActiveBrowserFrame();

		if (!browserFrame) {
			return;
		}

		browserFrame[PropertySymbol.navigator]
			.reload()
			.catch((error) => browserFrame.page.console.error(error));
	}

	/**
	 * Replaces the current URL state with the provided one without navigating to the new URL.
	 *
	 * @param window Window that must match the window of the location as validation.
	 * @param url URL.
	 */
	public [PropertySymbol.setURL](window: BrowserWindow, url: string): void {
		const ownWindow = this.#window;

		if (!ownWindow) {
			return;
		}

		if (ownWindow !== window) {
			throw new ownWindow.Error('Failed to set URL. Window mismatch.');
		}

		const oldHash = this.#url.hash;

		this.#url.href = url;

		if (this.#url.hash !== oldHash) {
			ownWindow.document?.[PropertySymbol.clearCache]();
		}
	}

	/**
	 * Destroys the location.
	 */
	public [PropertySymbol.destroy](): void {
		this.#browserFrame = null;
		this.#window = null;
	}

	/**
	 * Returns the URL as a string.
	 *
	 * @returns URL as a string.
	 */
	public toString(): string {
		return this.#url.toString();
	}

	/**
	 * Returns the browser frame if the window of the location is the active window of it.
	 *
	 * @returns Browser frame, or null if the window has been closed or replaced by a navigation.
	 */
	#getActiveBrowserFrame(): IBrowserFrame | null {
		if (!this.#browserFrame || !this.#window || this.#browserFrame.window !== this.#window) {
			return null;
		}
		return this.#browserFrame;
	}

	/**
	 * Returns true if the URL has an opaque path (e.g. "about:blank" or "mailto:").
	 *
	 * URL ignores changes to the host and path of such URLs.
	 *
	 * @see https://url.spec.whatwg.org/#url-opaque-path
	 * @returns True if the URL has an opaque path.
	 */
	#hasOpaquePath(): boolean {
		return !this.#url.href.slice(this.#url.protocol.length).startsWith('/');
	}

	/**
	 * Navigates the frame.
	 *
	 * @param url URL.
	 * @param [historyHandling] History handling.
	 */
	#goto(url: string): void {
		const browserFrame = this.#getActiveBrowserFrame();

		if (!browserFrame) {
			return;
		}

		if (this.#isTopFrameDataURL(browserFrame, url)) {
			browserFrame.page.console.error('Not allowed to navigate top frame to data URL: ' + url);
			return;
		}

		// The frame is also the source frame of the navigation, as a Location can only be accessed directly from the same origin (cross-origin access goes through BrowserWindowProxy).

		browserFrame[PropertySymbol.navigator]
			.goto({ url, sourceFrame: browserFrame })
			.catch((error) => browserFrame.page.console.error(error));
	}

	/**
	 * Replaces the current URL of the frame with the provided one.
	 *
	 * @param url URL.
	 * @param [historyHandling] History handling.
	 */
	#replace(url: string): void {
		const browserFrame = this.#getActiveBrowserFrame();

		if (!browserFrame) {
			return;
		}

		if (this.#isTopFrameDataURL(browserFrame, url)) {
			browserFrame.page.console.error('Not allowed to navigate top frame to data URL: ' + url);
			return;
		}

		// The frame is also the source frame of the navigation, as a Location can only be accessed directly from the same origin (cross-origin access goes through BrowserWindowProxy).

		browserFrame[PropertySymbol.navigator]
			.replace({ url, sourceFrame: browserFrame })
			.catch((error) => browserFrame.page.console.error(error));
	}

	/**
	 * Checks if the top frame is a data URL.
	 *
	 * @param browserFrame The browser frame to check.
	 * @param url The URL to check.
	 */
	#isTopFrameDataURL(browserFrame: IBrowserFrame, url: string): boolean {
		return (
			browserFrame.page.mainFrame === browserFrame &&
			BrowserFrameURL.getRelativeURL(browserFrame, url).protocol === 'data:'
		);
	}
}
