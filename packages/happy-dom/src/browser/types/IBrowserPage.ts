import type IBrowserPageViewport from '../types/IBrowserPageViewport.js';
import type IConsole from '../../console/IConsole.js';
import type VirtualConsolePrinter from '../../console/VirtualConsolePrinter.js';
import type IBrowserFrame from './IBrowserFrame.js';
import type IBrowserContext from './IBrowserContext.js';
import type { Script } from 'vm';
import type IGoToOptions from './IGoToOptions.js';
import type Response from '../../fetch/Response.js';
import type IReloadOptions from './IReloadOptions.js';
import type IOptionalBrowserPageViewport from './IOptionalBrowserPageViewport.js';
import type * as PropertySymbol from '../../PropertySymbol.js';

/**
 * Browser page.
 */
export default interface IBrowserPage {
	readonly virtualConsolePrinter: VirtualConsolePrinter;
	readonly mainFrame: IBrowserFrame;
	readonly context: IBrowserContext;
	readonly console: IConsole;
	readonly frames: IBrowserFrame[];
	readonly viewport: IBrowserPageViewport;
	readonly closed: boolean;
	/** The page that opened this page, or null if there is no accessible, open opener page. */
	readonly opener: IBrowserPage | null;
	content: string;
	url: string;
	[PropertySymbol.popup]: boolean;
	// The frame that opened this page. It is kept when the page shouldn't have access to it (e.g. "noopener"), so that navigation restrictions and close() still apply.
	[PropertySymbol.openerFrame]: IBrowserFrame | null;
	// True if the page should have access to its opener (e.g. "window.opener" and named targets).
	[PropertySymbol.openerReferrer]: boolean;

	/**
	 * Aborts all ongoing operations and destroys the page.
	 */
	close(): Promise<void>;

	/**
	 * Returns a promise that is resolved when all resources has been loaded, fetch has completed, and all async tasks such as timers are complete.
	 */
	waitUntilComplete(): Promise<void>;

	/**
	 * Returns a promise that is resolved when the page has navigated and the response HTML has been written to the document.
	 */
	waitForNavigation(): Promise<void>;

	/**
	 * Aborts all ongoing operations.
	 */
	abort(): Promise<void>;

	/**
	 * Evaluates code or a VM Script in the page's context.
	 */
	evaluate(script: string | Script): any;

	/**
	 * Evaluates a module in the page's context.
	 *
	 * @param options Options.
	 * @param options.url URL.
	 * @param options.type Module type.
	 * @param options.code Code.
	 * @returns Module exports.
	 */
	evaluateModule(options: {
		url?: string;
		type?: 'esm' | 'css' | 'json';
		code?: string;
	}): Promise<Record<string, any>>;

	/**
	 * Sets the viewport.
	 *
	 * @param viewport Viewport.
	 */
	setViewport(viewport: IOptionalBrowserPageViewport): void;

	/**
	 * Go to a page.
	 *
	 * @param url URL.
	 * @param [options] Options.
	 */
	goto(url: string, options?: IGoToOptions): Promise<Response | null>;

	/**
	 * Navigates back in history.
	 *
	 * @param [options] Options.
	 */
	goBack(options?: IGoToOptions): Promise<Response | null>;

	/**
	 * Navigates forward in history.
	 *
	 * @param [options] Options.
	 */
	goForward(options?: IGoToOptions): Promise<Response | null>;

	/**
	 * Navigates a delta in history.
	 *
	 * @param steps Steps.
	 * @param [options] Options.
	 */
	goSteps(steps?: number, options?: IGoToOptions): Promise<Response | null>;

	/**
	 * Reloads the current page.
	 *
	 * @param [options] Options.
	 * @returns Response.
	 */
	reload(options?: IReloadOptions): Promise<Response | null>;
}
