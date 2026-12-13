import type IBrowserFrame from '../types/IBrowserFrame.js';
import * as PropertySymbol from '../../PropertySymbol.js';
import type IGoToOptions from '../types/IGoToOptions.js';
import type Response from '../../fetch/Response.js';
import type BrowserWindow from '../../window/BrowserWindow.js';
import BrowserFrameFactory from './BrowserFrameFactory.js';
import BrowserFrameURL from './BrowserFrameURL.js';
import BrowserFrameValidator from './BrowserFrameValidator.js';
import AsyncTaskManager from '../../async-task-manager/AsyncTaskManager.js';
import type FormData from '../../form-data/FormData.js';
import HistoryScrollRestorationEnum from '../../history/HistoryScrollRestorationEnum.js';
import type IHistoryItem from '../../history/IHistoryItem.js';
import DOMExceptionNameEnum from '../../exception/DOMExceptionNameEnum.js';
import Fetch from '../../fetch/Fetch.js';
import BrowserWindowDestroyUtility from '../../window/BrowserWindowDestroyUtility.js';

/**
 * Browser frame navigation utility.
 */
export default class BrowserFrameNavigator {
	/**
	 * Navigates to a page.
	 *
	 * @throws Error if the request can't be resolved (because of SSL error or similar). It will not throw if the response is not ok.
	 * @param options Options.
	 * @param options.windowClass Window class.
	 * @param options.frame Frame.
	 * @param options.url URL.
	 * @param [options.sourceFrame] Source frame.
	 * @param [options.goToOptions] Go to options.
	 * @param [options.method] Method.
	 * @param [options.formData] Form data.
	 * @param [options.historyItem] Existing history item to load (reload or traversal) instead of pushing a new one. It becomes the current item only if the navigation is allowed.
	 * @param [options.historyHandling] History handling. "auto" (default) pushes a new history item, unless the URL is the same as the current URL and the navigation is started by a same-origin frame.
	 * @returns Response.
	 */
	public static async navigate(options: {
		windowClass: new (
			browserFrame: IBrowserFrame,
			options?: { url?: string; width?: number; height?: number }
		) => BrowserWindow;
		frame: IBrowserFrame;
		sourceFrame?: IBrowserFrame;
		url: string;
		goToOptions?: IGoToOptions;
		method?: string;
		formData?: FormData | null;
		historyItem?: IHistoryItem;
		historyHandling?: 'auto' | 'push' | 'replace';
	}): Promise<Response | null> {
		const { windowClass, frame, url, formData, method, goToOptions, historyItem } = options;
		const exceptionObserver = frame.page.context.browser[PropertySymbol.exceptionObserver];
		const referrer =
			goToOptions?.referrerPolicy === 'no-referrer'
				? ''
				: goToOptions?.referrer || BrowserFrameURL.getSerializedOrigin(frame);
		const referrerPolicy = goToOptions?.referrerPolicy || 'origin';
		const targetURL = BrowserFrameURL.getRelativeURL(frame, url);
		const targetURLWithoutHash = new URL(targetURL.href.split('#')[0]);
		const currentURL = new URL(frame.url);
		const currentURLWithoutHash = new URL(currentURL.href.split('#')[0]);
		const inheritedOrigin = options.sourceFrame
			? BrowserFrameURL.getOrigin(options.sourceFrame)
			: null;
		const resolveNavigationListeners = (): void => {
			const listeners = frame[PropertySymbol.listeners].navigation;
			frame[PropertySymbol.listeners].navigation = [];
			for (const listener of listeners) {
				listener();
			}
		};
		// @see https://html.spec.whatwg.org/multipage/browsing-the-web.html#navigate
		const historyHandling =
			options.historyHandling === 'replace' ||
			(options.historyHandling !== 'push' &&
				options.sourceFrame &&
				targetURL.href === currentURL.href &&
				BrowserFrameURL.isSameOriginFrame(options.sourceFrame, frame))
				? 'replace'
				: 'push';
		let window = frame.window;

		if (!window) {
			throw new Error('The frame has been destroyed, the "window" property is not set.');
		}

		// A frame that is being destroyed should not load a new document.
		if (frame.closed) {
			return null;
		}

		// Fragment navigation
		// @see https://html.spec.whatwg.org/multipage/browsing-the-web.html#navigate-fragid
		if (
			targetURLWithoutHash.href === currentURLWithoutHash.href &&
			targetURL.href.includes('#') &&
			!formData &&
			!historyItem
		) {
			const history = frame[PropertySymbol.history];
			const fragmentHistoryItem: IHistoryItem = {
				title: '',
				url: targetURL.href,
				documentState: history.currentItem.documentState,
				state: null,
				scrollRestoration: history.currentItem.scrollRestoration
			};

			if (historyHandling === 'replace') {
				history.replace(fragmentHistoryItem);
			} else {
				history.push(fragmentHistoryItem);
			}

			window.location[PropertySymbol.setURL](window, targetURL.href);

			return null;
		}

		// Handle "javascript" protocol
		if (targetURL.protocol === 'javascript:') {
			if (frame && frame.page.context.browser.settings.enableJavaScriptEvaluation) {
				if (options.sourceFrame && !BrowserFrameURL.isSameOriginFrame(frame, options.sourceFrame)) {
					throw new Error(
						`Unsafe attempt to initiate navigation for frame with origin '${BrowserFrameURL.getOrigin(frame)}' from frame with URL '${options.sourceFrame.url}'. The frame attempting navigation must be same-origin with the target if navigating to a javascript: url`
					);
				}

				const readyStateManager = window[PropertySymbol.readyStateManager];
				const asyncTaskManager = frame[PropertySymbol.asyncTaskManager];

				const taskID = readyStateManager.startTask();
				const code = targetURL.href.replace('javascript:', '');

				// The browser will wait for the next tick before executing the script.
				// Fixes issue where evaluating the response can throw an error.
				// By using requestAnimationFrame() the error will not reject the promise.
				// The error will be caught by process error level listener or a try and catch in the requestAnimationFrame().
				await new Promise((resolve) => {
					window.requestAnimationFrame(() => {
						const immediate = setImmediate(() => {
							asyncTaskManager.endTask(taskID);
							resolve(null);
						});
						const taskID = asyncTaskManager.startTask(() => () => {
							clearImmediate(immediate);
							resolve(null);
						});
						// The document may have been replaced while waiting, in which case the script must not be evaluated in it.
						if (frame.window === window) {
							window[PropertySymbol.evaluateScript](code, { filename: frame.url });
						}
					});
				});

				readyStateManager.endTask(taskID);
				resolveNavigationListeners();
			}

			return null;
		}

		// Validate navigation
		if (!BrowserFrameValidator.validateCrossOriginPolicy(frame, targetURL)) {
			return null;
		}

		if (!BrowserFrameValidator.validateFrameNavigation(frame)) {
			// We should only fallback to setting the URL if the navigation is disabled inside a detached browser frame.
			// Detached browser frames can't be navigated normally as they are created directly using "new Window()".
			// Navigating would destroy the window and reference to it.
			if (
				!frame.page.context.browser.settings.navigation.disableFallbackToSetURL &&
				BrowserFrameValidator.isDetachedBrowserFrame(frame)
			) {
				const history = frame[PropertySymbol.history];
				if (historyItem) {
					history.currentItem = historyItem;
				}
				window.location[PropertySymbol.setURL](window, targetURL.href);
				history.currentItem.url = targetURL.href;
				history.currentItem.documentState = {
					...history.currentItem.documentState,
					url: targetURL.href,
					inheritedOrigin: historyItem ? historyItem.documentState.inheritedOrigin : inheritedOrigin
				};
			}

			return null;
		}

		// History management.
		const history = frame[PropertySymbol.history];
		// The name of a top-level frame is only kept for documents of the same origin, unless it is a popup with an opener.
		// This prevents sites from sharing data through the name.
		// @see https://html.spec.whatwg.org/multipage/browsing-the-web.html#navigate
		const isNameShared = !!frame.parentFrame || frame[PropertySymbol.openerReferrer];

		if (historyItem) {
			// The new document is shared by all items of the entry's document state.
			history.currentItem = historyItem;
			historyItem.documentState.url = targetURL.href;
		} else {
			const navigationMethod = method || (formData ? 'POST' : 'GET');
			const newHistoryItem: IHistoryItem = {
				title: '',
				url: targetURL.href,
				documentState: {
					url: targetURL.href,
					method: navigationMethod,
					formData: formData || null,
					inheritedOrigin,
					name:
						isNameShared || BrowserFrameURL.isSameOriginURL(frame, targetURL)
							? history.currentItem.documentState.name
							: '',
					referrer,
					referrerPolicy
				},
				state: null,
				scrollRestoration: HistoryScrollRestorationEnum.auto
			};
			if (historyHandling === 'replace') {
				history.replace(newHistoryItem);
			} else {
				history.push(newHistoryItem);
			}
		}

		// Store current Window state
		// Nothing should be read from the previous window here, as scripts may have overridden its properties and the history now describes the new document.
		// Script code running at this point would be given the origin of the new document while the previous window is still active.
		const previousWindow = window;
		const previousAsyncTaskManager = frame[PropertySymbol.asyncTaskManager];

		// Create new Window
		frame[PropertySymbol.asyncTaskManager] = new AsyncTaskManager(frame);
		window = new windowClass(frame, { url: targetURL.href });
		(<BrowserWindow>frame.window) = window;

		if (exceptionObserver) {
			exceptionObserver.observe(window);
		}

		if (referrer) {
			window.document[PropertySymbol.referrer] = referrer;
		}

		// Destroy child frames and Window
		// The previous Window is destroyed synchronously, as references to it (e.g. its Location) must not be able to act on the frame after it has been replaced.
		const destroyTaskID = frame[PropertySymbol.asyncTaskManager].startTask();
		const childFrames = frame.childFrames.slice();
		const destroyAsyncTaskManager = previousAsyncTaskManager.destroy();

		BrowserWindowDestroyUtility.destroyWindow(previousWindow);

		Promise.all([
			destroyAsyncTaskManager,
			...childFrames.map((childFrame) => BrowserFrameFactory.destroyFrame(childFrame))
		]).then(() => {
			if (exceptionObserver) {
				exceptionObserver.disconnect(previousWindow);
			}
			frame[PropertySymbol.asyncTaskManager].endTask(destroyTaskID);
		});

		// Handle "about" protocol URL
		if (targetURL.protocol === 'about:') {
			if (goToOptions?.beforeContentCallback) {
				goToOptions.beforeContentCallback(window);
			}
			if (frame.page.context.browser.settings.navigation.beforeContentCallback) {
				frame.page.context.browser.settings.navigation.beforeContentCallback(window);
			}
			await new Promise((resolve) => frame.page.mainFrame.window.requestAnimationFrame(resolve));
			resolveNavigationListeners();
			return null;
		}

		// Start navigation
		let readyStateManager = window[PropertySymbol.readyStateManager];
		const asyncTaskManager = frame[PropertySymbol.asyncTaskManager];
		const abortController = new window.AbortController();
		const timeout = setTimeout(() => {
			asyncTaskManager.endTimer(timeout);
			abortController.abort(
				new window.DOMException(
					'The operation was aborted. Request timed out.',
					DOMExceptionNameEnum.timeoutError
				)
			);
		}, goToOptions?.timeout ?? 30000);
		asyncTaskManager.startTimer(timeout);

		let taskID = readyStateManager.startTask();
		const finalize = (): void => {
			clearTimeout(timeout);
			asyncTaskManager.endTimer(timeout);
			readyStateManager.endTask(taskID);
			resolveNavigationListeners();
		};
		const headers = new window.Headers(goToOptions?.headers);
		let response: Response;
		let responseText: string;

		if (goToOptions?.hard) {
			headers.set('Cache-Control', 'no-cache');
		}

		const fetch = new Fetch({
			browserFrame: frame,
			window,
			url: targetURL.href,
			disableSameOriginPolicy: true,
			init: {
				referrer,
				referrerPolicy,
				signal: abortController.signal,
				method: method || (formData ? 'POST' : 'GET'),
				headers,
				body: formData
			}
		});

		try {
			response = await fetch.send();
			const responseURL = new URL(response.url || targetURL.href);

			// Handles the "X-Frame-Options" header for child frames.
			// "sameorigin" requires every ancestor to be same-origin, so that a cross-origin top frame can't embed it through a same-origin frame.
			// @see https://html.spec.whatwg.org/multipage/document-lifecycle.html#the-x-frame-options-header
			if (frame.parentFrame) {
				const xFrameOptions = response.headers?.get('X-Frame-Options')?.toLowerCase();

				if (
					xFrameOptions === 'deny' ||
					(xFrameOptions === 'sameorigin' &&
						!BrowserFrameURL.isSameOriginAncestors(frame, responseURL))
				) {
					throw new Error(
						`Refused to display '${url}' in a frame because it set 'X-Frame-Options' to '${xFrameOptions}'.`
					);
				}
			}

			responseText = await response.text();
		} catch (error) {
			finalize();
			throw error;
		}

		// A newer navigation, history traversal or the destruction of the frame has replaced the window of this navigation.
		// The response should then not modify the history or be written to a document this navigation doesn't own.
		if (frame.closed || frame.window !== window) {
			finalize();
			return null;
		}

		// A redirect gives the history a new document state, even if it ends at the original URL.
		// Other items of the previous document state keep it and load it again when traversed to.
		// @see https://html.spec.whatwg.org/multipage/browsing-the-web.html#create-navigation-params-by-fetching
		if (response.url && (response.redirected || response.url !== history.currentItem.url)) {
			const previousOrigin = BrowserFrameURL.getOrigin(frame);
			history.currentItem.url = response.url;
			history.currentItem.documentState = {
				...history.currentItem.documentState,
				url: response.url
			};
			history.currentItem.state = null;
			if (previousOrigin !== BrowserFrameURL.getOrigin(frame)) {
				// References to the provisional document's window must not expose the redirected document.
				const redirectedWindow = frame.window;
				window = new windowClass(frame, { url: response.url });
				(<BrowserWindow>frame.window) = window;
				window.document[PropertySymbol.referrer] = referrer;
				if (!isNameShared) {
					history.currentItem.documentState.name = '';
				}
				if (exceptionObserver) {
					exceptionObserver.disconnect(redirectedWindow);
					exceptionObserver.observe(window);
				}
				readyStateManager.endTask(taskID);
				BrowserWindowDestroyUtility.destroyWindow(redirectedWindow);
				readyStateManager = window[PropertySymbol.readyStateManager];
				taskID = readyStateManager.startTask();
			} else {
				window[PropertySymbol.location][PropertySymbol.setURL](window, response.url);
			}
		}

		if (!response.ok) {
			frame.page.console.error(`GET ${targetURL.href} ${response.status} (${response.statusText})`);
		}

		if (goToOptions?.beforeContentCallback) {
			goToOptions.beforeContentCallback(window);
		}

		if (frame.page.context.browser.settings.navigation.beforeContentCallback) {
			frame.page.context.browser.settings.navigation.beforeContentCallback(window);
		}

		// Fixes issue where evaluating the response can throw an error.
		// By using requestAnimationFrame() the error will not reject the promise.
		// The error will be caught by process error level listener or a try and catch in the requestAnimationFrame().
		await new Promise((resolve) => {
			window.requestAnimationFrame(() => {
				// "immediate" needs to be assigned before initialization in Node v20
				// eslint-disable-next-line prefer-const
				let immediate: NodeJS.Immediate;
				const taskID = asyncTaskManager.startTask(() => () => {
					clearImmediate(immediate);
					resolve(null);
				});
				immediate = setImmediate(() => {
					asyncTaskManager.endTask(taskID);
					resolve(null);
				});
				if (!frame.closed && frame.window === window) {
					frame.content = responseText;
				}
			});
		});

		finalize();

		return response;
	}

	/**
	 * Navigates back in history.
	 *
	 * @param options Options.
	 * @param options.windowClass Window class.
	 * @param options.frame Frame.
	 * @param [options.goToOptions] Go to options.
	 */
	public static navigateBack(options: {
		windowClass: new (
			browserFrame: IBrowserFrame,
			options?: { url?: string; width?: number; height?: number }
		) => BrowserWindow;
		frame: IBrowserFrame;
		goToOptions?: IGoToOptions;
	}): Promise<Response | null> {
		return this.navigateSteps({
			...options,
			steps: -1
		});
	}

	/**
	 * Navigates forward in history.
	 *
	 * @param options Options.
	 * @param options.windowClass Window class.
	 * @param options.frame Frame.
	 * @param [options.goToOptions] Go to options.
	 */
	public static navigateForward(options: {
		windowClass: new (
			browserFrame: IBrowserFrame,
			options?: { url?: string; width?: number; height?: number }
		) => BrowserWindow;
		frame: IBrowserFrame;
		goToOptions?: IGoToOptions;
	}): Promise<Response | null> {
		return this.navigateSteps({
			...options,
			steps: 1
		});
	}

	/**
	 * Navigates steps in history.
	 *
	 * @param options Options.
	 * @param options.windowClass Window class.
	 * @param options.frame Frame.
	 * @param options.goToOptions Go to options.
	 * @param options.steps Steps.
	 */
	public static navigateSteps(options: {
		windowClass: new (
			browserFrame: IBrowserFrame,
			options?: { url?: string; width?: number; height?: number }
		) => BrowserWindow;
		frame: IBrowserFrame;
		goToOptions?: IGoToOptions;
		steps?: number;
	}): Promise<Response | null> {
		if (!options.steps) {
			return this.reload(options);
		}

		const { windowClass, frame, goToOptions, steps } = options;
		const history = frame[PropertySymbol.history];
		const historyItem = history.items[history.items.indexOf(history.currentItem) + steps];

		if (!historyItem) {
			return new Promise((resolve) => {
				frame.window.requestAnimationFrame(() => {
					const listeners = frame[PropertySymbol.listeners].navigation;
					frame[PropertySymbol.listeners].navigation = [];
					for (const listener of listeners) {
						listener();
					}
					resolve(null);
				});
			});
		}

		if (historyItem.documentState !== history.currentItem.documentState) {
			// The document is loaded with the referrer it was originally loaded with, so that the URL of the current document isn't leaked to it.
			// @see https://html.spec.whatwg.org/multipage/browsing-the-web.html#populating-a-session-history-entry
			return BrowserFrameNavigator.navigate({
				windowClass,
				frame,
				goToOptions: {
					...goToOptions,
					referrer: historyItem.documentState.referrer,
					referrerPolicy: historyItem.documentState.referrerPolicy || goToOptions?.referrerPolicy
				},
				url: historyItem.url,
				method: historyItem.documentState.method,
				formData: historyItem.documentState.formData,
				historyItem
			});
		}

		history.currentItem = historyItem;
		frame.window.location[PropertySymbol.setURL](frame.window, historyItem.url);

		frame.window.dispatchEvent(
			new frame.window.PopStateEvent('popstate', {
				state: frame.window[PropertySymbol.history].state,
				hasUAVisualTransition: false
			})
		);

		return Promise.resolve(null);
	}

	/**
	 * Reloads the current history item.
	 *
	 * @param options Options.
	 * @param options.windowClass Window class.
	 * @param options.frame Frame.
	 * @param options.goToOptions Go to options.
	 */
	public static reload(options: {
		windowClass: new (
			browserFrame: IBrowserFrame,
			options?: { url?: string; width?: number; height?: number }
		) => BrowserWindow;
		frame: IBrowserFrame;
		goToOptions?: IGoToOptions;
	}): Promise<Response | null> {
		const { windowClass, frame, goToOptions } = options;
		const history = frame[PropertySymbol.history];

		return BrowserFrameNavigator.navigate({
			windowClass,
			frame,
			goToOptions: {
				...goToOptions,
				referrer: history.currentItem.documentState.referrer,
				referrerPolicy:
					history.currentItem.documentState.referrerPolicy || goToOptions?.referrerPolicy
			},
			url: history.currentItem.url,
			method: history.currentItem.documentState.method,
			formData: history.currentItem.documentState.formData,
			historyItem: history.currentItem
		});
	}
}
