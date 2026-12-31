import Browser from '../../src/browser/Browser.js';
import WindowBrowserContext from '../../src/window/WindowBrowserContext.js';
import type BrowserWindow from '../../src/window/BrowserWindow.js';
import BrowserWindowDestroyUtility from '../../src/window/BrowserWindowDestroyUtility.js';
import BrowserFrameFactory from '../../src/browser/utilities/BrowserFrameFactory.js';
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

	describe('isClosed()', () => {
		it('Returns false for an open window.', () => {
			const window = createWindow();
			expect(new WindowBrowserContext(window).isClosed()).toBe(false);
		});

		it("Returns true for a window that has been replaced by a navigation, even if it hasn't been destroyed.", async () => {
			const window = createWindow();
			const frame = browser.defaultContext.pages[0].mainFrame;

			vi.spyOn(BrowserWindowDestroyUtility, 'destroyWindow').mockImplementation(() => {});
			await frame.goto('about:blank');

			expect(new WindowBrowserContext(window).isClosed()).toBe(true);
			expect(new WindowBrowserContext(frame.window).isClosed()).toBe(false);
		});

		it('Returns true while the frame of the window is being closed, before the window has been destroyed.', async () => {
			const window = createWindow();
			const page = browser.defaultContext.pages[0];
			BrowserFrameFactory.createChildFrame(page.mainFrame);

			const promise = page.close();

			expect(page.mainFrame.window).toBe(window);
			expect(new WindowBrowserContext(window).isClosed()).toBe(true);

			await promise;
		});

		it('Returns true after the window has been destroyed.', () => {
			const window = createWindow();
			BrowserWindowDestroyUtility.destroyWindow(window);
			expect(new WindowBrowserContext(window).isClosed()).toBe(true);
		});

		it('Ignores the "closed" property when it has been overridden by a script.', async () => {
			const window = createWindow();
			window.eval(`Object.defineProperty(window, 'closed', { value: true, writable: true });`);

			expect(window.closed).toBe(true);
			expect(new WindowBrowserContext(window).isClosed()).toBe(false);

			window.eval(`window.closed = false;`);
			await browser.defaultContext.pages[0].close();

			expect(window.closed).toBe(false);
			expect(new WindowBrowserContext(window).isClosed()).toBe(true);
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
