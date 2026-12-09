import type BrowserWindow from './BrowserWindow.js';
import WindowBrowserContext from './WindowBrowserContext.js';
import BrowserFrameURL from '../browser/utilities/BrowserFrameURL.js';
import DOMExceptionNameEnum from '../exception/DOMExceptionNameEnum.js';
import MessageEvent from '../event/events/MessageEvent.js';
import * as PropertySymbol from '../PropertySymbol.js';
import { URL } from 'url';

/**
 * Window message dispatch without exposing browser frames to page-overridable methods.
 */
export default class WindowPostMessageUtility {
	/**
	 * Posts a message with an explicit sender window.
	 *
	 * @see https://html.spec.whatwg.org/multipage/web-messaging.html#window-post-message-steps
	 * @param targetWindow Target window.
	 * @param sourceWindow Source window.
	 * @param message Message.
	 * @param targetOrigin Target origin.
	 */
	public static postMessage(
		targetWindow: BrowserWindow,
		sourceWindow: BrowserWindow,
		message: unknown,
		targetOrigin: string
	): void {
		const sourceFrame = new WindowBrowserContext(sourceWindow).getBrowserFrame();
		const targetFrame = new WindowBrowserContext(targetWindow).getBrowserFrame();

		if (
			targetWindow.closed ||
			sourceWindow.closed ||
			!sourceFrame ||
			!targetFrame ||
			sourceFrame.window !== sourceWindow ||
			targetFrame.window !== targetWindow
		) {
			return;
		}

		// Capture the source origin before the source frame can navigate.
		const sourceOrigin = BrowserFrameURL.getOrigin(sourceFrame);
		const serializedSourceOrigin = BrowserFrameURL.getSerializedOrigin(sourceFrame);
		const targetOriginString = String(targetOrigin);
		let parsedTargetOrigin: string | null = null;

		if (targetOriginString === '/') {
			parsedTargetOrigin = sourceOrigin;
		} else if (targetOriginString !== '*') {
			try {
				parsedTargetOrigin = new URL(targetOriginString).origin;
			} catch {
				throw new sourceWindow.DOMException(
					`Failed to execute 'postMessage' on 'Window': Invalid target origin '${targetOriginString}' in a call to 'postMessage'.`,
					DOMExceptionNameEnum.syntaxError
				);
			}
		}

		try {
			JSON.stringify(message);
		} catch (error) {
			throw new sourceWindow.DOMException(
				`Failed to execute 'postMessage' on 'Window': The provided message cannot be serialized.`,
				DOMExceptionNameEnum.invalidStateError
			);
		}

		targetWindow.setTimeout(() => {
			// An opaque target origin from the URL is unique and never matches.
			if (
				targetWindow.closed ||
				(parsedTargetOrigin !== null &&
					(parsedTargetOrigin === 'null' ||
						BrowserFrameURL.getOrigin(targetFrame) !== parsedTargetOrigin))
			) {
				return;
			}

			targetWindow.dispatchEvent(
				new MessageEvent('message', {
					data: message,
					origin: serializedSourceOrigin,
					source: sourceFrame[PropertySymbol.windowAccess].getWindow(targetWindow),
					lastEventId: ''
				})
			);
		});
	}
}
