import type IBrowserFrame from '../types/IBrowserFrame.js';
import { URL } from 'url';
import BrowserFrameURL from './BrowserFrameURL.js';
import BrowserNavigationCrossOriginPolicyEnum from '../enums/BrowserNavigationCrossOriginPolicyEnum.js';
import type DetachedBrowserFrame from '../detached-browser/DetachedBrowserFrame.js';
import * as PropertySymbol from '../../PropertySymbol.js';

/**
 * Browser frame validator.
 */
export default class BrowserFrameValidator {
	/**
	 * Returns true if the frame navigation complies with the cross origin policy.
	 *
	 * @param frame Frame.
	 * @param toURL URL.
	 * @returns True if the frame navigation complies with the cross origin policy.
	 */
	public static validateCrossOriginPolicy(frame: IBrowserFrame, toURL: URL): boolean {
		const settings = frame.page.context.browser.settings;
		const fromFrame =
			frame[PropertySymbol.openerFrame] ??
			frame.parentFrame ??
			frame.page.mainFrame[PropertySymbol.openerFrame] ??
			frame.page.mainFrame;
		const fromOrigin = BrowserFrameURL.getSerializedOrigin(fromFrame);
		// The origin of "about:blank" and "about:srcdoc" documents is inherited when navigating, so they are only unrestricted when they haven't inherited one.
		const isUnrestrictedFromOrigin =
			fromOrigin === 'null' &&
			new URL(fromFrame[PropertySymbol.history].currentItem.documentState.url).protocol ===
				'about:';

		if (
			settings.navigation.crossOriginPolicy === BrowserNavigationCrossOriginPolicyEnum.sameOrigin &&
			!isUnrestrictedFromOrigin &&
			toURL.protocol !== 'about:' &&
			toURL.protocol !== 'javascript:' &&
			!BrowserFrameURL.isSameOriginURL(fromFrame, toURL)
		) {
			return false;
		}

		if (
			settings.navigation.crossOriginPolicy ===
				BrowserNavigationCrossOriginPolicyEnum.strictOrigin &&
			fromOrigin.startsWith('https:') &&
			toURL.protocol === 'http:'
		) {
			return false;
		}

		return true;
	}

	/**
	 * Returns true if navigation is allowed for the frame.
	 *
	 * @param frame Frame.
	 * @returns True if navigation is allowed for the frame.
	 */
	public static validateFrameNavigation(frame: IBrowserFrame): boolean {
		const settings = frame.page.context.browser.settings;

		// When using the Window instance directly and not via the Browser API we should not navigate the browser frame.
		// Only a detached browser has a windowClass property and we want to avoid a circular dependency.
		if (this.isDetachedBrowserFrame(frame)) {
			return false;
		}

		if (settings.navigation.disableMainFrameNavigation && frame.page.mainFrame === frame) {
			return false;
		}

		if (settings.navigation.disableChildFrameNavigation && frame.page.mainFrame !== frame) {
			return false;
		}

		if (
			settings.navigation.disableChildPageNavigation &&
			frame.page.mainFrame === frame &&
			!!frame[PropertySymbol.openerFrame]
		) {
			return false;
		}

		return true;
	}

	/**
	 * Returns true if the frame is a detached browser frame.
	 *
	 * @param frame Frame.
	 * @returns True if the frame is a detached browser frame.
	 */
	public static isDetachedBrowserFrame(frame: IBrowserFrame): boolean {
		return (
			(<DetachedBrowserFrame>frame).page.context.browser.windowClass &&
			frame.page.context === frame.page.context.browser.defaultContext &&
			frame.page.context.pages[0] === frame.page &&
			frame.page.mainFrame === frame
		);
	}
}
