import Browser from '../../src/browser/Browser.js';
import WindowBrowserContext from '../../src/window/WindowBrowserContext.js';
import type BrowserWindow from '../../src/window/BrowserWindow.js';
import BrowserWindowDestroyUtility from '../../src/window/BrowserWindowDestroyUtility.js';
import { afterEach, describe, it, expect, vi } from 'vitest';

describe('WindowBrowserContext', () => {
	let browser: Browser;

	afterEach(async () => {
		vi.restoreAllMocks();
		await browser.close();
	});

	function createWindow(): BrowserWindow {
		browser = new Browser();
		const page = browser.newPage();
		page.mainFrame.url = 'https://www.example.com/';
		return page.mainFrame.window;
	}

	describe('getBrowserFrame()', () => {
		it('Returns the frame of the window.', () => {
			const window = createWindow();
			expect(new WindowBrowserContext(window).getBrowserFrame()).toBe(
				browser.defaultContext.pages[0].mainFrame
			);
		});

		it('Resolves the frame for APIs called by scripts in the window.', () => {
			const window = createWindow();
			const result = window.eval(`
				document.cookie = 'key=value';
				globalThis.document.cookie;
			`);

			expect(result).toBe('key=value');
			expect(
				browser.defaultContext.cookieContainer
					.getCookies(new URL('https://www.example.com/'), false)
					.map((cookie) => `${cookie.key}=${cookie.value}`)
			).toEqual(['key=value']);
		});

		it("Returns null for a window that has been replaced by a navigation, even if it hasn't been destroyed.", async () => {
			const window = createWindow();
			const frame = browser.defaultContext.pages[0].mainFrame;

			vi.spyOn(BrowserWindowDestroyUtility, 'destroyWindow').mockImplementation(() => {});
			await frame.goto('about:blank');

			expect(new WindowBrowserContext(window).getBrowserFrame()).toBe(null);
			expect(new WindowBrowserContext(frame.window).getBrowserFrame()).toBe(frame);
		});

		it('Returns null after the window has been closed.', async () => {
			const window = createWindow();
			await browser.defaultContext.pages[0].close();
			expect(new WindowBrowserContext(window).getBrowserFrame()).toBe(null);
		});
	});

	describe('getWindowID()', () => {
		it('Returns a unique ID for each window, which persists after the window has been closed.', async () => {
			const window = createWindow();
			const otherWindow = browser.newPage().mainFrame.window;
			const id = new WindowBrowserContext(window).getWindowID();

			expect(new WindowBrowserContext(otherWindow).getWindowID()).not.toBe(id);

			await browser.defaultContext.pages[0].close();

			expect(new WindowBrowserContext(window).getWindowID()).toBe(id);
		});
	});
});
