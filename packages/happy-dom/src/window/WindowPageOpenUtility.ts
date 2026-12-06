import BrowserWindow from './BrowserWindow.js';
import type IBrowserFrame from '../browser/types/IBrowserFrame.js';
import BrowserFrameURL from '../browser/utilities/BrowserFrameURL.js';
import * as PropertySymbol from '../PropertySymbol.js';
import BrowserPageFactory from '../browser/utilities/BrowserPageFactory.js';
import BrowserFrameNavigator from '../browser/utilities/BrowserFrameNavigator.js';
import BrowserFrameTargetUtility from '../browser/utilities/BrowserFrameTargetUtility.js';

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
		const targetURL = BrowserFrameURL.getRelativeURL(browserFrame, options?.url);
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

		if (targetFrame.page[PropertySymbol.popup]) {
			if (features?.width || features?.height) {
				targetFrame.page.setViewport({
					width: features?.width,
					height: features?.height
				});
			}

			if (features?.left) {
				(<number>targetFrame.window.screenLeft) = features.left;
				(<number>targetFrame.window.screenX) = features.left;
			}

			if (features?.top) {
				(<number>targetFrame.window.screenTop) = features.top;
				(<number>targetFrame.window.screenY) = features.top;
			}
		}

		// A new page gets the name of the target, so that it can be found by it later.
		if (isNewPage && !BrowserFrameTargetUtility.isKeyword(target)) {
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
	private static getWindowFeatures(features: string): {
		popup: boolean;
		width: number;
		height: number;
		left: number;
		top: number;
		noopener: boolean;
		noreferrer: boolean;
	} {
		const parts = features.split(',');
		const result: {
			popup: boolean;
			width: number;
			height: number;
			left: number;
			top: number;
			noopener: boolean;
			noreferrer: boolean;
		} = {
			popup: false,
			width: 0,
			height: 0,
			left: 0,
			top: 0,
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
					result.width = parseInt(value, 10);
					break;
				case 'height':
				case 'innerHeight':
					result.height = parseInt(value, 10);
					break;
				case 'left':
				case 'screenX':
					result.left = parseInt(value, 10);
					break;
				case 'top':
				case 'screenY':
					result.top = parseInt(value, 10);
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
