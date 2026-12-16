import Browser from '../../src/browser/Browser.js';
import BrowserFrameNavigator from '../../src/browser/utilities/BrowserFrameNavigator.js';
import * as PropertySymbol from '../../src/PropertySymbol.js';
import BrowserWindowDestroyUtility from '../../src/window/BrowserWindowDestroyUtility.js';
import WindowBrowserContext from '../../src/window/WindowBrowserContext.js';
import { afterEach, describe, it, expect, vi } from 'vitest';

describe('BrowserWindowDestroyUtility', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe('destroyWindow()', () => {
		it('Closes the window and destroys its Location and History.', async () => {
			const browser = new Browser();
			const frame = browser.newPage().mainFrame;
			const window = frame.window;
			const location = window.location;
			const history = window.history;

			BrowserWindowDestroyUtility.destroyWindow(window);

			const navigate = vi.spyOn(BrowserFrameNavigator.prototype, 'goto');

			location.href = 'https://example.com/';

			expect(window.closed).toBe(true);
			expect(new WindowBrowserContext(window).getBrowserFrame()).toBe(null);
			expect(history.length).toBe(0);
			expect(navigate).not.toHaveBeenCalled();

			await browser.close();
		});

		it('Destroys the window when a script has overridden methods and properties of it.', async () => {
			const browser = new Browser();
			const frame = browser.newPage().mainFrame;
			const window = frame.window;
			const location = window.location;
			const locationDestroy = vi.spyOn(location, PropertySymbol.destroy);

			window.eval(`
				Object.defineProperty(window, 'location', { get: () => ({}) });
				Object.defineProperty(window, 'history', { get: () => ({}) });
				Object.defineProperty(window, 'closed', { value: false, writable: true });
				for (let prototype = window; prototype; prototype = Object.getPrototypeOf(prototype)) {
					for (const symbol of Object.getOwnPropertySymbols(prototype)) {
						if (symbol.description === 'destroy') {
							window[symbol] = () => {};
						}
					}
				}
			`);

			BrowserWindowDestroyUtility.destroyWindow(window);

			expect(window.closed).toBe(true);
			expect(new WindowBrowserContext(window).getBrowserFrame()).toBe(null);
			expect(locationDestroy).toHaveBeenCalledTimes(1);

			await browser.close();
		});

		it('Makes the window inactive when the cleanup throws because of properties modified by a script.', async () => {
			const browser = new Browser();
			const frame = browser.newPage().mainFrame;
			const window = frame.window;

			window.eval(`
				for (let prototype = window; prototype; prototype = Object.getPrototypeOf(prototype)) {
					for (const symbol of Object.getOwnPropertySymbols(prototype)) {
						if (symbol.description === 'mutationObservers') {
							Object.defineProperty(window, symbol, {
								get: () => {
									throw new Error('Overridden mutation observers');
								}
							});
						}
					}
				}
			`);

			BrowserWindowDestroyUtility.destroyWindow(window);

			expect(window.closed).toBe(true);
			expect(new WindowBrowserContext(window).getBrowserFrame()).toBe(null);
			expect(frame.page.virtualConsolePrinter.readAsString()).toContain(
				'Overridden mutation observers'
			);

			await browser.close();
		});
	});
});
