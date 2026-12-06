import { describe, it, expect, afterEach, vi } from 'vitest';
import Browser from '../../../src/browser/Browser';
import BrowserFrameFactory from '../../../src/browser/utilities/BrowserFrameFactory';
import Fetch from '../../../src/fetch/Fetch';
import BrowserFrameURL from '../../../src/browser/utilities/BrowserFrameURL';
import BrowserFrameNavigator from '../../../src/browser/utilities/BrowserFrameNavigator';
import * as PropertySymbol from '../../../src/PropertySymbol';
import BrowserWindow from '../../../src/window/BrowserWindow';

describe('BrowserFrameURL', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe('isSameOriginFrame()', () => {
		it('Returns true for frames with the same origin.', () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://example.com/a';
			const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
			frame.url = 'https://example.com/b';

			expect(BrowserFrameURL.isSameOriginFrame(page.mainFrame, frame)).toBe(true);

			browser.close();
		});

		it('Returns false for frames with different origins.', () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://example.com/';
			const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
			frame.url = 'https://other.example/';

			expect(BrowserFrameURL.isSameOriginFrame(page.mainFrame, frame)).toBe(false);

			browser.close();
		});

		it("Returns true for an 'about:blank' document with the same origin as its parent.", async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<body>Child</body>'))
			);

			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://parent.example/';
			const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
			frame.url = 'about:blank';

			// Inherits origin from parent frame
			expect(BrowserFrameURL.isSameOriginFrame(frame, page.mainFrame)).toBe(true);

			await frame.goto('https://child.example/');

			expect(BrowserFrameURL.isSameOriginFrame(frame, page.mainFrame)).toBe(false);

			browser.close();
		});

		it("Returns true for an 'about:blank' document with the same origin as its opener.", async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<body>Child</body>'))
			);

			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://parent.example/';

			const popupPage = browser.newPage();
			const popupFrame = popupPage.mainFrame;

			popupFrame[PropertySymbol.opener] = page.mainFrame;

			page.mainFrame[PropertySymbol.openedPages].push(popupPage);

			await BrowserFrameNavigator.navigate({
				windowClass: BrowserWindow,
				frame: popupFrame,
				sourceFrame: page.mainFrame,
				url: 'about:blank'
			});

			// Inherits origin from opener frame
			expect(BrowserFrameURL.isSameOriginFrame(popupFrame, page.mainFrame)).toBe(true);

			await popupFrame.goto('https://child.example/');

			expect(BrowserFrameURL.isSameOriginFrame(popupFrame, page.mainFrame)).toBe(false);

			browser.close();
		});

		it('Treats two "data:" documents as different origins.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://parent.example/';
			const frame1 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const frame2 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<body>Child</body>'))
			);

			await Promise.all([
				frame1.goto('data:text/html,<body>1</body>', { referrer: 'https://parent.example' }),
				frame2.goto('data:text/html,<body>2</body>', { referrer: 'https://parent.example' })
			]);

			expect(BrowserFrameURL.isSameOriginFrame(frame1, frame2)).toBe(false);
			expect(BrowserFrameURL.isSameOriginFrame(frame1, frame1)).toBe(true);

			await browser.close();
		});

		it('Treats two "data:" documents as different origins when a script copies properties from one window to the other.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://parent.example/';
			const frame1 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const frame2 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<body>Child</body>'))
			);

			await Promise.all([
				frame1.goto('data:text/html,<body>1</body>', { referrer: 'https://parent.example' }),
				frame2.goto('data:text/html,<body>2</body>', { referrer: 'https://parent.example' })
			]);

			// Symbol properties can be read and modified by scripts using Object.getOwnPropertySymbols().
			for (const symbol of Object.getOwnPropertySymbols(frame2.window)) {
				const value = frame2.window[symbol];
				if (typeof value !== 'object' && typeof value !== 'function') {
					frame1.window[symbol] = value;
				}
			}

			expect(BrowserFrameURL.isSameOriginFrame(frame1, frame2)).toBe(false);

			await browser.close();
		});

		for (const url of ['file:///etc/hosts', 'custom:document']) {
			it(`Doesn't let a "${new URL(url).protocol}" document inherit the origin of its parent.`, () => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://parent.example/';
				const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);

				frame.url = url;

				expect(BrowserFrameURL.isSameOriginFrame(frame, page.mainFrame)).toBe(false);
				expect(BrowserFrameURL.getSerializedOrigin(frame)).toBe('null');

				browser.close();
			});
		}
	});

	describe('isSameOriginURL()', () => {
		it('Returns true for a URL with the same origin as the frame.', () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://example.com/a';

			expect(
				BrowserFrameURL.isSameOriginURL(page.mainFrame, new URL('https://example.com/b'))
			).toBe(true);

			browser.close();
		});

		it('Returns false for a URL with a different origin than the frame.', () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://example.com/';

			expect(
				BrowserFrameURL.isSameOriginURL(page.mainFrame, new URL('https://other.example/'))
			).toBe(false);

			browser.close();
		});

		it("Returns true for a URL with the same origin as the inherited origin of an 'about:blank' frame.", () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://example.com/';
			const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);

			expect(BrowserFrameURL.isSameOriginURL(frame, new URL('https://example.com/b'))).toBe(true);

			browser.close();
		});

		it('Returns false for a frame with an opaque origin, even if the URL also has an opaque origin.', () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'data:text/html,a';

			expect(BrowserFrameURL.isSameOriginURL(page.mainFrame, new URL('data:text/html,a'))).toBe(
				false
			);

			browser.close();
		});
	});

	describe('isSameOriginAncestors()', () => {
		it('Returns true for a frame without ancestors.', () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://example.com/';

			expect(
				BrowserFrameURL.isSameOriginAncestors(page.mainFrame, new URL('https://other.example/'))
			).toBe(true);

			browser.close();
		});

		it('Returns true when all ancestors are same-origin with the URL, without checking the frame itself.', () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://example.com/';
			const parentFrame = BrowserFrameFactory.createChildFrame(page.mainFrame);
			parentFrame.url = 'https://example.com/parent';
			const frame = BrowserFrameFactory.createChildFrame(parentFrame);
			frame.url = 'https://other.example/';

			expect(
				BrowserFrameURL.isSameOriginAncestors(frame, new URL('https://example.com/child'))
			).toBe(true);

			browser.close();
		});

		it('Returns false when the parent is same-origin with the URL, but another ancestor is not.', () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://other.example/';
			const parentFrame = BrowserFrameFactory.createChildFrame(page.mainFrame);
			parentFrame.url = 'https://example.com/parent';
			const frame = BrowserFrameFactory.createChildFrame(parentFrame);

			expect(
				BrowserFrameURL.isSameOriginAncestors(frame, new URL('https://example.com/child'))
			).toBe(false);

			browser.close();
		});
	});

	describe('getRelativeURL()', () => {
		it('Returns URL resolved against frame location.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			page.mainFrame.url = 'http://localhost:3000/path/';

			const result = BrowserFrameURL.getRelativeURL(page.mainFrame, '/test');

			expect(result.href).toBe('http://localhost:3000/test');
			expect(result.origin).toBe('http://localhost:3000');

			browser.close();
		});

		it('Resolves URL against the document URL when the internal location is overwritten.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			page.mainFrame.url = 'https://example.com/path/';
			page.mainFrame.window[PropertySymbol.location] = <
				(typeof page.mainFrame.window)[PropertySymbol.location]
			>(<unknown>new URL('https://victim.com/'));

			expect(BrowserFrameURL.getRelativeURL(page.mainFrame, '/resource').href).toBe(
				'https://example.com/resource'
			);

			browser.close();
		});

		it('Does not treat a cross-origin navigation as a hash navigation when the internal location is overwritten.', async () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			const frame = page.mainFrame;
			frame.url = 'https://example.com/current';
			const window = frame.window;
			const location = window[PropertySymbol.location];
			window[PropertySymbol.location] = <(typeof window)[PropertySymbol.location]>(<unknown>{
				href: 'https://victim.com/current#old',
				hash: '#old',
				origin: 'https://victim.com',
				[PropertySymbol.setURL]: location[PropertySymbol.setURL].bind(location)
			});
			const send = vi
				.spyOn(Fetch.prototype, 'send')
				.mockImplementation(() => Promise.resolve(new window.Response('<body>Loaded</body>')));

			await frame.goto('https://victim.com/current#new');

			expect(send).toHaveBeenCalledOnce();
			expect(frame[PropertySymbol.history].currentItem.documentState.url).toBe(
				'https://victim.com/current#new'
			);

			await browser.close();
		});

		it('Returns about:blank URL for about: protocol.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();

			const result = BrowserFrameURL.getRelativeURL(page.mainFrame, 'about:blank');

			expect(result.href).toBe('about:blank');

			browser.close();
		});

		it('Returns about:blank URL for javascript: protocol.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();

			const result = BrowserFrameURL.getRelativeURL(page.mainFrame, 'javascript:void(0)');

			expect(result.href).toBe('javascript:void(0)');

			browser.close();
		});

		it('Returns about:blank when url is null or undefined.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();

			expect(BrowserFrameURL.getRelativeURL(page.mainFrame, null).href).toBe('about:blank');
			expect(BrowserFrameURL.getRelativeURL(page.mainFrame, undefined).href).toBe('about:blank');

			browser.close();
		});

		it('Returns correct URL when window.location getter is mocked with partial mock.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			page.mainFrame.url = 'http://localhost:3000/path/';

			// Mock window.location getter with a partial mock (missing href, origin, etc.)
			// This simulates what testing frameworks like Jest do when mocking window.location
			const mockLocation = {
				reload: vi.fn()
			};

			Object.defineProperty(page.mainFrame.window, 'location', {
				get: () => mockLocation,
				configurable: true
			});

			// Verify the mock is in place - window.location should return our mock
			expect(page.mainFrame.window.location).toBe(mockLocation);
			expect(page.mainFrame.window.location.href).toBeUndefined();

			// But internal PropertySymbol.location should still return the real location
			expect(page.mainFrame.window[PropertySymbol.location].href).toBe(
				'http://localhost:3000/path/'
			);

			// getRelativeURL should still work correctly using internal location
			const result = BrowserFrameURL.getRelativeURL(page.mainFrame, '/test');

			expect(result.href).toBe('http://localhost:3000/test');
			expect(result.origin).toBe('http://localhost:3000');

			browser.close();
		});
	});
});
