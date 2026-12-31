import type IBrowserFrame from '../types/IBrowserFrame.js';
import type BrowserWindow from '../../window/BrowserWindow.js';
import { URL } from 'url';
import * as PropertySymbol from '../../PropertySymbol.js';
import WindowBrowserContext from '../../window/WindowBrowserContext.js';
import QuerySelector from '../../query-selector/QuerySelector.js';

/**
 * Browser frame URL utility.
 */
export default class BrowserFrameURL {
	/**
	 * Returns relative URL.
	 *
	 * @param frame Frame.
	 * @param url URL.
	 * @returns Relative URL.
	 */
	public static getRelativeURL(frame: IBrowserFrame, url?: string | URL | null): URL {
		url = url ? String(url) : 'about:blank';

		try {
			const windowURL = this.getWindowURL(frame, frame.window) || new URL('about:blank');
			return new URL(url, windowURL);
		} catch (e) {
			return new URL('about:blank');
		}
	}

	/**
	 * Checks if the source frame is same-origin as the target frame.
	 *
	 * @param sourceFrame Source frame.
	 * @param targetFrame Target frame.
	 * @returns True if same-origin.
	 */
	public static isSameOriginFrame(sourceFrame: IBrowserFrame, targetFrame: IBrowserFrame): boolean {
		if (sourceFrame === targetFrame) {
			return true;
		}

		return this.getOrigin(sourceFrame) === this.getOrigin(targetFrame);
	}

	/**
	 * Checks if the document in a frame is same-origin with a URL.
	 *
	 * Opaque origins are never same-origin with a URL, as the document of the URL will get a unique origin of its own.
	 *
	 * @param frame Frame.
	 * @param url URL.
	 * @returns True if same-origin.
	 */
	public static isSameOriginURL(frame: IBrowserFrame, url: URL): boolean {
		const origin = this.getSerializedOrigin(frame);
		return origin !== 'null' && origin === url.origin;
	}

	/**
	 * Checks if the documents in all ancestors of a frame are same-origin with a URL.
	 *
	 * The frame itself is not checked.
	 *
	 * @param frame Frame.
	 * @param url URL.
	 * @returns True if all ancestors are same-origin, or if the frame has no ancestors.
	 */
	public static isSameOriginAncestors(frame: IBrowserFrame, url: URL): boolean {
		for (let ancestor = frame.parentFrame; ancestor; ancestor = ancestor.parentFrame) {
			if (!this.isSameOriginURL(ancestor, url)) {
				return false;
			}
		}
		return true;
	}

	/**
	 * Returns the origin of the document in a frame.
	 *
	 * "about:blank" and "about:srcdoc" documents use the origin that was inherited from the parent, opener or initiator frame when the navigation started.
	 * Other URLs with an opaque origin (e.g. "data:" or "file:" URLs) get a unique origin, as they are only same-origin with themselves.
	 *
	 * @see https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Same-origin_policy#inherited_origins
	 * @see https://html.spec.whatwg.org/multipage/document-sequences.html#determining-the-origin
	 * @param frame Frame.
	 * @returns Origin.
	 */
	public static getOrigin(frame: IBrowserFrame): string {
		const documentState = frame[PropertySymbol.history].currentItem.documentState;
		const url = new URL(documentState.url);

		if (url.origin !== 'null') {
			return url.origin;
		}

		if (documentState.inheritedOrigin !== null && this.isOriginInheritingURL(url)) {
			return documentState.inheritedOrigin;
		}

		// A window ID distinguishes each opaque origin, while allowing inheriting "about:blank" frames to share it.
		return `${url.protocol}${new WindowBrowserContext(frame.window).getWindowID()}`;
	}

	/**
	 * Returns the serialized origin of the document in a frame.
	 *
	 * @param frame Frame.
	 * @returns Serialized origin.
	 */
	public static getSerializedOrigin(frame: IBrowserFrame): string {
		const documentState = frame[PropertySymbol.history].currentItem.documentState;
		const url = new URL(documentState.url);

		if (url.origin !== 'null') {
			return url.origin;
		}

		if (documentState.inheritedOrigin !== null && this.isOriginInheritingURL(url)) {
			return new URL(documentState.inheritedOrigin).origin;
		}

		return 'null';
	}

	/**
	 * Returns the URL of the document in a window.
	 *
	 * The URL is read from the history of the frame instead of from the window, as properties of the window can be modified by scripts.
	 *
	 * @param frame Frame.
	 * @param window Window.
	 * @returns URL, or null if the window has been closed or replaced by a navigation.
	 */
	public static getWindowURL(frame: IBrowserFrame, window: BrowserWindow): URL | null {
		if (frame.window !== window || new WindowBrowserContext(window).isClosed()) {
			return null;
		}
		return new URL(frame[PropertySymbol.history].currentItem.url);
	}

	/**
	 * Returns the base URL of the document in a window.
	 *
	 * The "href" attribute of the first <base> element is read from the internal attributes instead of from "document.baseURI" or "HTMLBaseElement.href", as they can be modified by scripts.
	 *
	 * @see https://html.spec.whatwg.org/multipage/urls-and-fetching.html#document-base-url
	 * @param frame Frame.
	 * @param window Window.
	 * @returns Base URL, or null if the window has been closed or replaced by a navigation.
	 */
	public static getWindowBaseURL(frame: IBrowserFrame, window: BrowserWindow): URL | null {
		const documentURL = this.getWindowURL(frame, window);

		if (!documentURL) {
			return null;
		}

		const baseHref = QuerySelector.querySelector(window.document, 'base[href]')?.[
			PropertySymbol.attributes
		][PropertySymbol.itemsByNamespaceURI].get(':href')?.[PropertySymbol.value];

		if (baseHref === undefined || baseHref === null) {
			return documentURL;
		}

		try {
			return new URL(baseHref, documentURL);
		} catch {
			return documentURL;
		}
	}

	/**
	 * Returns the serialized origin of the document in a window.
	 *
	 * The origin is read from the history of the frame instead of from the window, as properties of the window can be modified by scripts.
	 *
	 * Null is returned instead of an opaque origin ("null") for an inactive window, as it should not be able to make requests at all.
	 *
	 * @param frame Frame.
	 * @param window Window.
	 * @returns Serialized origin, or null if the window has been closed or replaced by a navigation.
	 */
	public static getWindowOrigin(frame: IBrowserFrame, window: BrowserWindow): string | null {
		if (frame.window !== window || new WindowBrowserContext(window).isClosed()) {
			return null;
		}
		return this.getSerializedOrigin(frame);
	}

	/**
	 * Checks if a document loaded from a URL inherits the origin of the frame that created or navigated it.
	 *
	 * Only URLs matching "about:blank" or "about:srcdoc" inherit an origin.
	 *
	 * @see https://html.spec.whatwg.org/multipage/urls-and-fetching.html#matches-about:blank
	 * @see https://html.spec.whatwg.org/multipage/urls-and-fetching.html#matches-about:srcdoc
	 * @param url URL.
	 * @returns True if the URL inherits an origin.
	 */
	private static isOriginInheritingURL(url: URL): boolean {
		if (url.protocol !== 'about:' || url.username || url.password || url.host) {
			return false;
		}
		return url.pathname === 'blank' || (url.pathname === 'srcdoc' && !url.search);
	}
}
