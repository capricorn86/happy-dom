import BrowserWindow from './BrowserWindow.js';
import type IBrowserFrame from '../browser/types/IBrowserFrame.js';
import BrowserFrameURL from '../browser/utilities/BrowserFrameURL.js';
import * as PropertySymbol from '../PropertySymbol.js';
import BrowserPageFactory from '../browser/utilities/BrowserPageFactory.js';
import BrowserFrameNavigator from '../browser/utilities/BrowserFrameNavigator.js';
import BrowserFrameTargetUtility from '../browser/utilities/BrowserFrameTargetUtility.js';
import type IOptionalBrowserPageViewport from '../browser/types/IOptionalBrowserPageViewport.js';

interface IWindowFeatures {
	popup: boolean;
	width: number | null;
	height: number | null;
	left: number | null;
	top: number | null;
	noopener: boolean;
	noreferrer: boolean;
}

/**
 * Window page open handler.
 */
export default class WindowPageOpenUtility {
	/**
	 * Opens a page.
	 *
	 * @param browserFrame Browser frame.
	 * @param [options] Options.
	 * @param [options.url] URL.
	 * @param [options.target] Target.
	 * @param [options.features] Window features.
	 */
	public static openPage(
		browserFrame: IBrowserFrame,
		options?: {
			url?: string;
			target?: string;
			features?: string;
		}
	): BrowserWindow | null {
		const features = this.getWindowFeatures(options?.features || '');
		// An empty target opens a new page.
		const target = options?.target ? String(options.target) : '_blank';
		const url = options?.url === undefined ? '' : String(options.url);
		const targetURL = BrowserFrameURL.getRelativeURL(browserFrame, url);
		const oldWindow = browserFrame.window;
		let targetFrame = BrowserFrameTargetUtility.getTargetFrame(browserFrame, target);

		// Targets that aren't an existing frame open a new top-level page.
		if (
			targetURL.protocol === 'data:' &&
			(!targetFrame || targetFrame === targetFrame.page.mainFrame)
		) {
			browserFrame.window.console.error(
				'Not allowed to navigate top frame to data URL: ' + targetURL.href
			);
			return null;
		}

		const isNewPage = !targetFrame;

		if (!targetFrame) {
			targetFrame = BrowserPageFactory.createBlankPage(browserFrame, {
				popup: features.popup,
				noreferrer: features.noopener || features.noreferrer
			}).mainFrame;
		}

		// The reference is created before navigating, as the navigation may replace or close the opening window.
		const windowReference =
			targetFrame !== browserFrame
				? targetFrame[PropertySymbol.windowAccess].getWindow(oldWindow)
				: null;

		// An existing frame is only navigated if a URL is given.
		// @see https://html.spec.whatwg.org/multipage/nav-history-apis.html#window-open-steps
		if (isNewPage || url !== '') {
			BrowserFrameNavigator.navigate({
				windowClass: BrowserWindow,
				frame: targetFrame,
				sourceFrame: browserFrame,
				url: targetURL.href,
				goToOptions: {
					referrer: features.noreferrer
						? undefined
						: BrowserFrameURL.getSerializedOrigin(browserFrame),
					referrerPolicy: features.noreferrer ? 'no-referrer' : undefined
				}
			}).catch((error) => {
				browserFrame.page.console.error(error);
			});

			// When using a detached Window instance directly and not via the Browser API we will not navigate and the window for the frame will not have changed.
			if (targetFrame === browserFrame && browserFrame.window === oldWindow) {
				return null;
			}
		}

		if (targetFrame.page[PropertySymbol.popup]) {
			const viewport: IOptionalBrowserPageViewport = {};

			if (features.width !== null) {
				viewport.width = features.width;
			}

			if (features.height !== null) {
				viewport.height = features.height;
			}

			if (features.left !== null) {
				viewport.screenX = features.left;
			}

			if (features.top !== null) {
				viewport.screenY = features.top;
			}

			targetFrame.page.setViewport(viewport);
		}

		// A new page gets the name of the target, so that it can be found by it later.
		if (isNewPage && target.toLowerCase() !== '_blank') {
			(<string>targetFrame.window.name) = target;
		}

		// The window of the chosen frame is returned, unless the opener relationship has been disabled.
		// @see https://html.spec.whatwg.org/multipage/nav-history-apis.html#window-open-steps
		if (features.noopener || features.noreferrer) {
			return null;
		}

		return windowReference || targetFrame[PropertySymbol.windowAccess].getWindow(oldWindow);
	}

	/**
	 * Returns window features.
	 *
	 * @param features Window features string.
	 * @returns Window features.
	 */
	private static getWindowFeatures(features: string): IWindowFeatures {
		const parts = features.split(',');
		const result: IWindowFeatures = {
			popup: false,
			width: null,
			height: null,
			left: null,
			top: null,
			noopener: false,
			noreferrer: false
		};

		for (const part of parts) {
			const [key, value] = part.split('=');
			switch (key) {
				case 'popup':
					result.popup = !value || value === 'yes' || value === '1' || value === 'true';
					break;
				case 'width':
				case 'innerWidth':
					const width = parseInt(value, 10);
					if (Number.isFinite(width)) {
						result.width = width;
					}
					break;
				case 'height':
				case 'innerHeight':
					const height = parseInt(value, 10);
					if (Number.isFinite(height)) {
						result.height = height;
					}
					break;
				case 'left':
				case 'screenX':
					const left = parseInt(value, 10);
					if (Number.isFinite(left)) {
						result.left = left;
					}
					break;
				case 'top':
				case 'screenY':
					const top = parseInt(value, 10);
					if (Number.isFinite(top)) {
						result.top = top;
					}
					break;
				case 'noopener':
					result.noopener = true;
					break;
				case 'noreferrer':
					result.noreferrer = true;
					break;
			}
		}

		return result;
	}
}
