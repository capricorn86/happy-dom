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
import HashChangeEvent from '../../event/events/HashChangeEvent.js';

/**
 * Browser frame navigation utility.
 */
export default class BrowserFrameNavigator {
	#windowClass: new (
		browserFrame: IBrowserFrame,
		options?: { url?: string; width?: number; height?: number }
	) => BrowserWindow;
	#frame: IBrowserFrame;
	#hashChangeEvents: HashChangeEvent[] = [];
	#hashChangeTimeout: NodeJS.Timeout | null = null;

	/**
	 * Constructor.
	 *
	 * @param options Options.
	 * @param options.windowClass Window class.
	 * @param options.frame Frame.
	 */
	constructor(options: {
		windowClass: new (
			browserFrame: IBrowserFrame,
			options?: { url?: string; width?: number; height?: number }
		) => BrowserWindow;
		frame: IBrowserFrame;
	}) {
		this.#windowClass = options.windowClass;
		this.#frame = options.frame;
	}

	/**
	 * Navigates to a page, replacing the entry for same-URL, same-origin script navigation.
	 *
	 * @throws Error if the request can't be resolved. It will not throw if the response is not ok.
	 * @param options Options.
	 * @param options.url URL.
	 * @param [options.goToOptions] Go to options.
	 * @param [options.method] Method.
	 * @param [options.formData] Form data.
	 * @param [options.sourceFrame] Frame that initiated the navigation.
	 * @returns Response.
	 */
	public async goto(options: {
		url: string;
		goToOptions?: IGoToOptions;
		method?: string;
		formData?: FormData | null;
		sourceFrame?: IBrowserFrame;
	}): Promise<Response | null> {
		const frame = this.#frame;
		const targetURL = BrowserFrameURL.getRelativeURL(options.sourceFrame || frame, options.url);

		// Script navigation to the current URL of a same-origin frame replaces the current entry.
		// @see https://html.spec.whatwg.org/multipage/browsing-the-web.html#navigate
		if (
			options.sourceFrame &&
			targetURL.href === frame.url &&
			BrowserFrameURL.isSameOriginFrame(options.sourceFrame, frame)
		) {
			return this.replace(options);
		}

		if (frame.closed) {
			return null;
		}

		if (targetURL.protocol === 'javascript:') {
			return this.navigateJavaScript(targetURL, options.sourceFrame);
		}

		const history = frame[PropertySymbol.history];
		const fromItem = history.currentItem;
		const toItem = this.createHistoryItem(options);

		if (!this.isNavigationAllowed(fromItem, toItem)) {
			return null;
		}

		history.push(toItem);

		return this.navigate({ fromItem, toItem, goToOptions: options.goToOptions });
	}

	/**
	 * Replaces the current entry with a new page.
	 *
	 * @throws Error if the request can't be resolved. It will not throw if the response is not ok.
	 * @param options Options.
	 * @param options.url URL.
	 * @param [options.goToOptions] Go to options.
	 * @param [options.method] Method.
	 * @param [options.formData] Form data.
	 * @param [options.sourceFrame] Frame that initiated the navigation.
	 * @returns Response.
	 */
	public async replace(options: {
		url: string;
		goToOptions?: IGoToOptions;
		method?: string;
		formData?: FormData | null;
		sourceFrame?: IBrowserFrame;
	}): Promise<Response | null> {
		const frame = this.#frame;

		if (frame.closed) {
			return null;
		}

		const targetURL = BrowserFrameURL.getRelativeURL(options.sourceFrame || frame, options.url);
		if (targetURL.protocol === 'javascript:') {
			return this.navigateJavaScript(targetURL, options.sourceFrame);
		}

		const history = frame[PropertySymbol.history];
		const fromItem = history.currentItem;
		const toItem = this.createHistoryItem(options);

		if (!this.isNavigationAllowed(fromItem, toItem)) {
			return null;
		}

		history.replace(toItem);

		return this.navigate({ fromItem, toItem, goToOptions: options.goToOptions });
	}

	/**
	 * Navigates back in history.
	 *
	 * @param [goToOptions] Go to options.
	 * @returns Response.
	 */
	public async goBack(goToOptions?: IGoToOptions): Promise<Response | null> {
		return this.goSteps(-1, goToOptions);
	}

	/**
	 * Navigates forward in history.
	 *
	 * @param [goToOptions] Go to options.
	 * @returns Response.
	 */
	public async goForward(goToOptions?: IGoToOptions): Promise<Response | null> {
		return this.goSteps(1, goToOptions);
	}

	/**
	 * Navigates steps in history.
	 *
	 * @param [steps] Steps.
	 * @param [goToOptions] Go to options.
	 * @returns Response.
	 */
	public async goSteps(steps?: number, goToOptions?: IGoToOptions): Promise<Response | null> {
		if (!steps) {
			return this.reload(goToOptions);
		}

		const frame = this.#frame;
		const history = frame[PropertySymbol.history];
		const fromItem = history.currentItem;
		const toItem = history.items[history.items.indexOf(fromItem) + steps];

		if (!toItem) {
			return new Promise((resolve) => {
				frame.window.requestAnimationFrame(() => {
					this.resolveNavigationListeners();
					resolve(null);
				});
			});
		}

		if (frame.closed || !this.isNavigationAllowed(fromItem, toItem)) {
			return null;
		}

		history.currentItem = toItem;

		if (this.isSameDocument(fromItem, toItem)) {
			return this.navigateHistory(fromItem, toItem);
		}

		return this.navigate({ fromItem, toItem, goToOptions });
	}

	/**
	 * Reloads the current history item.
	 *
	 * @param [goToOptions] Go to options.
	 * @returns Response.
	 */
	public async reload(goToOptions?: IGoToOptions): Promise<Response | null> {
		const frame = this.#frame;
		const historyItem = frame[PropertySymbol.history].currentItem;

		if (frame.closed || !this.isNavigationAllowed(historyItem, historyItem)) {
			return null;
		}

		return this.navigate({ fromItem: historyItem, toItem: historyItem, goToOptions });
	}

	/**
	 * Creates a history item for a new navigation.
	 *
	 * @param options Options.
	 * @param options.url URL.
	 * @param [options.goToOptions] Go to options.
	 * @param [options.method] Method.
	 * @param [options.formData] Form data.
	 * @param [options.sourceFrame] Frame that initiated the navigation.
	 * @returns History item.
	 */
	private createHistoryItem(options: {
		url: string;
		goToOptions?: IGoToOptions;
		method?: string;
		formData?: FormData | null;
		sourceFrame?: IBrowserFrame;
	}): IHistoryItem {
		const frame = this.#frame;
		const { formData, method, goToOptions } = options;
		const targetURL = BrowserFrameURL.getRelativeURL(options.sourceFrame || frame, options.url);
		const currentItem = frame[PropertySymbol.history].currentItem;

		// Fragment navigation shares the document state of the current item.
		if (
			targetURL.href.split('#')[0] === frame.url.split('#')[0] &&
			targetURL.href.includes('#') &&
			!formData
		) {
			return {
				title: '',
				url: targetURL.href,
				documentState: currentItem.documentState,
				state: null,
				scrollRestoration: currentItem.scrollRestoration
			};
		}

		return {
			title: '',
			url: targetURL.href,
			documentState: {
				url: targetURL.href,
				method: method || (formData ? 'POST' : 'GET'),
				formData: formData || null,
				inheritedOrigin: options.sourceFrame
					? BrowserFrameURL.getOrigin(options.sourceFrame)
					: null,
				// The name of a top-level frame is only kept for documents of the same origin, unless it is a popup with an opener.
				// @see https://html.spec.whatwg.org/multipage/browsing-the-web.html#navigate
				name:
					frame.parentFrame ||
					(frame.page.mainFrame === frame && frame.page[PropertySymbol.openerReferrer]) ||
					BrowserFrameURL.isSameOriginURL(frame, targetURL)
						? currentItem.documentState.name
						: '',
				referrer:
					goToOptions?.referrerPolicy === 'no-referrer'
						? ''
						: goToOptions?.referrer || BrowserFrameURL.getSerializedOrigin(frame),
				referrerPolicy: goToOptions?.referrerPolicy || 'origin'
			},
			state: null,
			scrollRestoration: HistoryScrollRestorationEnum.auto
		};
	}

	/**
	 * Returns true if navigating between two history items stays within the same document.
	 *
	 * @param fromItem History item navigated from.
	 * @param toItem History item navigated to.
	 * @returns True if same document.
	 */
	private isSameDocument(fromItem: IHistoryItem, toItem: IHistoryItem): boolean {
		return fromItem !== toItem && fromItem.documentState === toItem.documentState;
	}

	/**
	 * Returns true if the navigation is allowed by the browser settings.
	 *
	 * Navigation within the same document is always allowed.
	 *
	 * @param fromItem History item navigated from.
	 * @param toItem History item navigated to.
	 * @returns True if allowed.
	 */
	private isNavigationAllowed(fromItem: IHistoryItem, toItem: IHistoryItem): boolean {
		if (this.isSameDocument(fromItem, toItem)) {
			return true;
		}
		const frame = this.#frame;
		return (
			BrowserFrameValidator.validateCrossOriginPolicy(frame, new URL(toItem.url)) &&
			(BrowserFrameValidator.validateFrameNavigation(frame) || this.isFallbackToSetURL())
		);
	}

	/**
	 * Returns true if navigation should set the URL instead of loading a document.
	 *
	 * Detached browser frames can't be navigated normally as they are created directly using "new Window()".
	 * Navigating would destroy the window and the reference to it.
	 *
	 * @returns True if the URL should be set.
	 */
	private isFallbackToSetURL(): boolean {
		const frame = this.#frame;
		return (
			!frame.page.context.browser.settings.navigation.disableFallbackToSetURL &&
			BrowserFrameValidator.isDetachedBrowserFrame(frame)
		);
	}

	/**
	 * Navigates from one history item to another, after the history has been updated.
	 *
	 * @param options Options.
	 * @param options.fromItem History item navigated from.
	 * @param options.toItem History item navigated to.
	 * @param [options.goToOptions] Go to options.
	 * @returns Response.
	 */
	private async navigate(options: {
		fromItem: IHistoryItem;
		toItem: IHistoryItem;
		goToOptions?: IGoToOptions;
	}): Promise<Response | null> {
		const { fromItem, toItem, goToOptions } = options;

		if (this.isSameDocument(fromItem, toItem)) {
			return this.navigateHash(fromItem, toItem);
		}

		if (!BrowserFrameValidator.validateFrameNavigation(this.#frame)) {
			return this.navigateSetURL(toItem);
		}

		return this.navigateDocument(toItem, goToOptions);
	}

	/**
	 * Loads the document of a history item.
	 *
	 * @param historyItem History item.
	 * @param [goToOptions] Go to options.
	 * @returns Response.
	 */
	private async navigateDocument(
		historyItem: IHistoryItem,
		goToOptions?: IGoToOptions
	): Promise<Response | null> {
		const frame = this.#frame;
		const windowClass = this.#windowClass;
		const documentState = historyItem.documentState;
		const targetURL = new URL(historyItem.url);
		const { method, formData } = documentState;

		// The new document is shared by all items of the document state.
		documentState.url = targetURL.href;

		// The document is loaded with the referrer it was originally loaded with, so that the URL of the current document isn't leaked to it.
		// @see https://html.spec.whatwg.org/multipage/browsing-the-web.html#populating-a-session-history-entry
		const referrerPolicy = documentState.referrerPolicy || 'origin';
		const referrer =
			referrerPolicy === 'no-referrer'
				? ''
				: documentState.referrer || BrowserFrameURL.getSerializedOrigin(frame);
		const exceptionObserver = frame.page.context.browser[PropertySymbol.exceptionObserver];
		let window = this.createWindow(targetURL, referrer);

		if (targetURL.protocol === 'about:') {
			return this.navigateAbout(window, goToOptions);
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
			this.resolveNavigationListeners();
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
					throw new window.Error(
						`Refused to display '${historyItem.url}' in a frame because it set 'X-Frame-Options' to '${xFrameOptions}'.`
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

		if (response.url && (response.redirected || response.url !== historyItem.url)) {
			if (this.redirectHistoryItem(historyItem, response.url)) {
				// References to the provisional document's window must not expose the redirected document.
				const redirectedWindow = frame.window;
				const childFrames = frame.childFrames.slice();
				window = new windowClass(frame, { url: response.url });
				(<BrowserWindow>frame.window) = window;
				window.document[PropertySymbol.referrer] = referrer;
				if (exceptionObserver) {
					exceptionObserver.disconnect(redirectedWindow);
					exceptionObserver.observe(window);
				}
				readyStateManager.endTask(taskID);
				BrowserWindowDestroyUtility.destroyWindow(redirectedWindow);
				readyStateManager = window[PropertySymbol.readyStateManager];
				taskID = readyStateManager.startTask();
				if (childFrames.length) {
					try {
						await Promise.all(
							childFrames.map((childFrame) => BrowserFrameFactory.destroyFrame(childFrame))
						);
					} catch (error) {
						finalize();
						throw error;
					}
					if (frame.closed || frame.window !== window) {
						finalize();
						return null;
					}
				}
			} else {
				window[PropertySymbol.location][PropertySymbol.setURL](window, response.url);
			}
		}

		if (!response.ok) {
			frame.page.console.error(`GET ${targetURL.href} ${response.status} (${response.statusText})`);
		}

		this.beforeContent(window, goToOptions);
		await this.writeContent(window, responseText, asyncTaskManager);

		finalize();

		return response;
	}

	/**
	 * Updates a history item after a redirect.
	 *
	 * A redirect gives the history item a new document state, even if it ends at the original URL.
	 * Other items of the previous document state keep it and load it again when traversed to.
	 *
	 * @see https://html.spec.whatwg.org/multipage/browsing-the-web.html#create-navigation-params-by-fetching
	 * @param historyItem History item.
	 * @param url Redirected URL.
	 * @returns True if the origin changed.
	 */
	private redirectHistoryItem(historyItem: IHistoryItem, url: string): boolean {
		const frame = this.#frame;
		const previousOrigin = BrowserFrameURL.getOrigin(frame);
		historyItem.url = url;
		historyItem.documentState = { ...historyItem.documentState, url };
		historyItem.state = null;

		if (previousOrigin === BrowserFrameURL.getOrigin(frame)) {
			return false;
		}

		// The name of a top-level frame is only kept for documents of the same origin, unless it is a popup with an opener.
		// This prevents sites from sharing data through the name.
		// @see https://html.spec.whatwg.org/multipage/browsing-the-web.html#navigate
		if (!frame.parentFrame && !frame.page[PropertySymbol.openerReferrer]) {
			historyItem.documentState.name = '';
		}

		return true;
	}

	/**
	 * Creates a window and destroys the previous document and child frames.
	 *
	 * @param targetURL Target URL.
	 * @param referrer Referrer.
	 * @returns Window.
	 */
	private createWindow(targetURL: URL, referrer: string): BrowserWindow {
		const frame = this.#frame;
		const exceptionObserver = frame.page.context.browser[PropertySymbol.exceptionObserver];
		// Do not read script-overridable properties of the old window after committing the new history.
		const previousWindow = frame.window;
		if (this.#hashChangeTimeout) {
			previousWindow.clearTimeout(this.#hashChangeTimeout);
		}
		this.#hashChangeEvents = [];
		this.#hashChangeTimeout = null;
		const previousAsyncTaskManager = frame[PropertySymbol.asyncTaskManager];
		const asyncTaskManager = new AsyncTaskManager(frame);
		frame[PropertySymbol.asyncTaskManager] = asyncTaskManager;
		const window = new this.#windowClass(frame, { url: targetURL.href });
		(<BrowserWindow>frame.window) = window;
		exceptionObserver?.observe(window);
		if (referrer) {
			window.document[PropertySymbol.referrer] = referrer;
		}

		const destroyTaskID = asyncTaskManager.startTask();
		const childFrames = frame.childFrames.slice();
		const destroyAsyncTaskManager = previousAsyncTaskManager.destroy();
		// Old Location and History references must become inactive synchronously.
		BrowserWindowDestroyUtility.destroyWindow(previousWindow);
		Promise.all([
			destroyAsyncTaskManager,
			...childFrames.map((childFrame) => BrowserFrameFactory.destroyFrame(childFrame))
		]).then(() => {
			exceptionObserver?.disconnect(previousWindow);
			asyncTaskManager.endTask(destroyTaskID);
		});
		return window;
	}

	/**
	 * Completes navigation to an about URL.
	 *
	 * @param window Window.
	 * @param [goToOptions] Go to options.
	 * @returns Response.
	 */
	private async navigateAbout(window: BrowserWindow, goToOptions?: IGoToOptions): Promise<null> {
		this.beforeContent(window, goToOptions);
		await new Promise((resolve) =>
			this.#frame.page.mainFrame.window.requestAnimationFrame(resolve)
		);
		this.resolveNavigationListeners();
		return null;
	}

	/**
	 * Calls the navigation content callbacks.
	 *
	 * @param window Window.
	 * @param [goToOptions] Go to options.
	 */
	private beforeContent(window: BrowserWindow, goToOptions?: IGoToOptions): void {
		goToOptions?.beforeContentCallback?.(window);
		this.#frame.page.context.browser.settings.navigation.beforeContentCallback?.(window);
	}

	/**
	 * Writes fetched content if the navigation still owns the document.
	 *
	 * @param window Window.
	 * @param content Content.
	 * @param asyncTaskManager Async task manager.
	 */
	private async writeContent(
		window: BrowserWindow,
		content: string,
		asyncTaskManager: AsyncTaskManager
	): Promise<void> {
		// Evaluate on the next tick so script errors are captured instead of rejecting navigation.
		await new Promise((resolve) => {
			window.requestAnimationFrame(() => {
				// "immediate" needs to be assigned before initialization in Node v20.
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
				if (!this.#frame.closed && this.#frame.window === window) {
					this.#frame.content = content;
				}
			});
		});
	}

	/**
	 * Navigates to a fragment within the current document.
	 *
	 * A "hashchange" event is only fired if the fragment changes.
	 *
	 * @see https://html.spec.whatwg.org/multipage/browsing-the-web.html#navigate-fragid
	 * @param fromItem History item navigated from.
	 * @param toItem History item navigated to.
	 * @returns Response.
	 */
	private navigateHash(fromItem: IHistoryItem, toItem: IHistoryItem): null {
		const window = this.#frame.window;
		window.location[PropertySymbol.setURL](window, toItem.url);

		if (fromItem.url.split('#')[1] !== toItem.url.split('#')[1]) {
			this.queueHashChangeEvent(window, fromItem.url, toItem.url);
		}

		return null;
	}

	/**
	 * Traverses history within the current document.
	 *
	 * @see https://html.spec.whatwg.org/multipage/browsing-the-web.html#update-document-for-history-step-application
	 * @param fromItem History item navigated from.
	 * @param toItem History item navigated to.
	 * @returns Response.
	 */
	private navigateHistory(fromItem: IHistoryItem, toItem: IHistoryItem): null {
		const window = this.#frame.window;

		// The "hashchange" event is queued, so "popstate" is dispatched first.
		this.navigateHash(fromItem, toItem);

		window.dispatchEvent(
			new window.PopStateEvent('popstate', {
				state: window[PropertySymbol.history].state,
				hasUAVisualTransition: false
			})
		);

		return null;
	}

	/**
	 * Sets the URL of the current document instead of loading a new document.
	 *
	 * Used by detached browser frames, which can't load a new document.
	 *
	 * @param historyItem History item.
	 * @returns Response.
	 */
	private async navigateSetURL(historyItem: IHistoryItem): Promise<null> {
		const window = this.#frame.window;
		window.location[PropertySymbol.setURL](window, historyItem.url);
		return null;
	}

	/**
	 * Queues a "hashchange" event.
	 *
	 * Events queued in the same task are dispatched together in a later task.
	 *
	 * @param window Window.
	 * @param oldURL Old URL.
	 * @param newURL New URL.
	 */
	private queueHashChangeEvent(window: BrowserWindow, oldURL: string, newURL: string): void {
		this.#hashChangeEvents.push(new HashChangeEvent('hashchange', { oldURL, newURL }));

		if (this.#hashChangeTimeout) {
			window.clearTimeout(this.#hashChangeTimeout);
		}

		this.#hashChangeTimeout = window.setTimeout(() => {
			const events = this.#hashChangeEvents;
			this.#hashChangeEvents = [];
			this.#hashChangeTimeout = null;
			if (this.#frame.window === window) {
				for (const event of events) {
					window.dispatchEvent(event);
				}
			}
		});
	}

	/**
	 * Evaluates a JavaScript URL in the current document.
	 *
	 * @param targetURL Target URL.
	 * @param [sourceFrame] Frame that initiated the navigation.
	 * @returns Response.
	 */
	private async navigateJavaScript(targetURL: URL, sourceFrame?: IBrowserFrame): Promise<null> {
		const frame = this.#frame;
		const window = frame.window;
		if (!frame.page.context.browser.settings.enableJavaScriptEvaluation) {
			return null;
		}
		if (sourceFrame && !BrowserFrameURL.isSameOriginFrame(frame, sourceFrame)) {
			throw new window.Error(
				`Unsafe attempt to initiate navigation for frame with origin '${BrowserFrameURL.getOrigin(frame)}' from frame with URL '${sourceFrame.url}'. The frame attempting navigation must be same-origin with the target if navigating to a javascript: url`
			);
		}

		const readyStateManager = window[PropertySymbol.readyStateManager];
		const asyncTaskManager = frame[PropertySymbol.asyncTaskManager];
		const taskID = readyStateManager.startTask();
		const code = targetURL.href.replace('javascript:', '');

		// Evaluate on the next tick so script errors are captured instead of rejecting navigation.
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
				if (frame.window === window) {
					window[PropertySymbol.evaluateScript](code, { filename: frame.url });
				}
			});
		});

		readyStateManager.endTask(taskID);
		this.resolveNavigationListeners();
		return null;
	}

	/**
	 * Resolves pending navigation listeners.
	 */
	private resolveNavigationListeners(): void {
		const listeners = this.#frame[PropertySymbol.listeners].navigation;
		this.#frame[PropertySymbol.listeners].navigation = [];
		for (const listener of listeners) {
			listener();
		}
	}
}
