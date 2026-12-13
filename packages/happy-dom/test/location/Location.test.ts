import Browser from '../../src/browser/Browser.js';
import BrowserFrame from '../../src/browser/BrowserFrame.js';
import type IBrowserFrame from '../../src/browser/types/IBrowserFrame.js';
import type Response from '../../src/fetch/Response.js';
import Location from '../../src/location/Location.js';
import BrowserFrameNavigator from '../../src/browser/utilities/BrowserFrameNavigator.js';
import BrowserFrameURL from '../../src/browser/utilities/BrowserFrameURL.js';
import BrowserWindowDestroyUtility from '../../src/window/BrowserWindowDestroyUtility.js';
import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import type HashChangeEvent from '../../src/event/events/HashChangeEvent.js';
import * as PropertySymbol from '../../src/PropertySymbol.js';
import Window from '../../src/window/Window.js';
import Fetch from '../../src/fetch/Fetch.js';

const HREF = 'https://google.com/some-path/?key=value&key2=value2#hash';

describe('Location', () => {
	let browserFrame: IBrowserFrame;

	beforeEach(() => {
		browserFrame = new BrowserFrame(new Browser().newPage());
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe('Overridden URL updates', () => {
		it('Passes the window instead of the frame when setting the frame URL.', () => {
			const window = browserFrame.window;
			const update = vi.spyOn(window.location, PropertySymbol.setURL);

			browserFrame.url = HREF;

			expect(update).toHaveBeenCalledExactlyOnceWith(window, HREF);
			expect(window.location.href).toBe(HREF);
		});

		it('Passes the window instead of the frame when setting a detached frame URL.', async () => {
			const window = new Window();
			const update = vi.spyOn(window.location, PropertySymbol.setURL);

			window.happyDOM.setURL(HREF);

			expect(update).toHaveBeenCalledExactlyOnceWith(window, HREF);
			expect(window.location.href).toBe(HREF);
			await window.happyDOM.close();
		});

		it('Passes the window instead of the frame when setting the hash.', () => {
			const window = browserFrame.window;
			browserFrame.url = 'https://example.com/';
			const update = vi.spyOn(window.location, PropertySymbol.setURL);

			window.location.hash = 'test';

			expect(update).toHaveBeenCalledExactlyOnceWith(window, 'https://example.com/#test');
			expect(window.location.hash).toBe('#test');
		});

		it('Passes the window instead of the frame during hash navigation.', async () => {
			const window = browserFrame.window;
			browserFrame.url = 'https://example.com/';
			const update = vi.spyOn(window.location, PropertySymbol.setURL);

			await browserFrame.goto('#test');

			expect(update).toHaveBeenCalledExactlyOnceWith(window, 'https://example.com/#test');
			expect(window.location.hash).toBe('#test');
		});

		it('Passes the window instead of the frame during detached fallback navigation.', async () => {
			const window = new Window();
			const update = vi.spyOn(window.location, PropertySymbol.setURL);

			window.location.href = HREF;
			await window.happyDOM.waitUntilComplete();

			expect(update).toHaveBeenCalledExactlyOnceWith(window, HREF);
			expect(window.location.href).toBe(HREF);
			await window.happyDOM.close();
		});

		for (const method of <const>['pushState', 'replaceState']) {
			it(`Passes the window instead of the frame when calling history.${method}().`, () => {
				const window = browserFrame.window;
				browserFrame.url = 'https://example.com/';
				const update = vi.spyOn(window.location, PropertySymbol.setURL);

				window.history[method]({ test: true }, '', '/test');

				expect(update).toHaveBeenCalledExactlyOnceWith(window, 'https://example.com/test');
				expect(window.history.state).toEqual({ test: true });
				expect(window.location.pathname).toBe('/test');
			});
		}

		it('Passes the window instead of the frame during same-document history traversal.', async () => {
			const window = browserFrame.window;
			browserFrame.url = 'https://example.com/';
			window.history.pushState(null, '', '/test');
			const update = vi.spyOn(window.location, PropertySymbol.setURL);

			await browserFrame.goBack();

			expect(update).toHaveBeenCalledExactlyOnceWith(window, 'https://example.com/');
			expect(window.location.pathname).toBe('/');
		});

		it('Passes the window instead of the frame when updating a redirected URL.', async () => {
			const response = new browserFrame.window.Response('<body>Redirected</body>');
			Object.defineProperties(response, {
				url: { value: 'https://example.com/redirected' },
				redirected: { value: true }
			});
			vi.spyOn(Fetch.prototype, 'send').mockResolvedValue(response);
			const update = vi.spyOn(Location.prototype, PropertySymbol.setURL);

			await browserFrame.goto('https://example.com/');

			expect(update).toHaveBeenCalledExactlyOnceWith(
				browserFrame.window,
				'https://example.com/redirected'
			);
			expect(browserFrame.window.location.pathname).toBe('/redirected');
			await browserFrame.page.close();
		});

		it('Rejects an update through the location of another frame.', () => {
			const otherFrame = new BrowserFrame(browserFrame.page);
			const window = browserFrame.window;
			browserFrame.url = 'https://example.com/';
			window[PropertySymbol.location] = otherFrame.window.location;

			expect(() => window.history.pushState(null, '', '/test')).toThrow(
				new window.Error('Failed to set URL. Window mismatch.')
			);
			expect(otherFrame.window.location.href).toBe('about:blank');
		});
	});

	describe('get hash()', () => {
		it('Returns the hash of the URL.', () => {
			const location = new Location(
				browserFrame,
				browserFrame.window,
				'https://localhost:8080/some-path/?key=value&key2=value2#hash'
			);

			expect(location.hash).toBe('#hash');
		});
	});

	describe('set hash()', () => {
		it('Sets the hash of the URL.', async () => {
			const events: HashChangeEvent[] = [];

			browserFrame.window.addEventListener('hashchange', (event) => {
				events.push(<HashChangeEvent>event);
			});

			browserFrame.url = 'https://localhost:8080/some-path/?key=value&key2=value2';
			const location = browserFrame.window.location;

			location.hash = '#new-hash';

			expect(location.hash).toBe('#new-hash');
			expect(location.href).toBe(
				'https://localhost:8080/some-path/?key=value&key2=value2#new-hash'
			);

			location.hash = '#new-hash2';

			expect(location.hash).toBe('#new-hash2');
			expect(location.href).toBe(
				'https://localhost:8080/some-path/?key=value&key2=value2#new-hash2'
			);

			await new Promise((resolve) => setTimeout(resolve, 10));

			expect(events.length).toBe(2);
			expect(events[0].oldURL).toBe('https://localhost:8080/some-path/?key=value&key2=value2');
			expect(events[0].newURL).toBe(
				'https://localhost:8080/some-path/?key=value&key2=value2#new-hash'
			);
			expect(events[1].oldURL).toBe(
				'https://localhost:8080/some-path/?key=value&key2=value2#new-hash'
			);
			expect(events[1].newURL).toBe(
				'https://localhost:8080/some-path/?key=value&key2=value2#new-hash2'
			);
		});

		it("Doesn't navigate when the fragment is unchanged.", () => {
			browserFrame.url = 'https://example.com/#hash';
			const navigate = vi.spyOn(BrowserFrameNavigator, 'navigate');

			browserFrame.window.location.hash = 'hash';

			expect(navigate).not.toHaveBeenCalled();
		});

		it('Sets an empty fragment when set to an empty string.', () => {
			browserFrame.url = 'https://example.com/#hash';

			browserFrame.window.location.hash = '';

			expect(browserFrame.window.location.href).toBe('https://example.com/#');
		});
	});

	describe('Setters for changes that URL ignores', () => {
		for (const property of ['host', 'hostname', 'pathname']) {
			it(`Navigates to the "#blocked" fragment when setting "${property}" on a URL with an opaque path.`, () => {
				const window = browserFrame.window;

				expect(window.location.href).toBe('about:blank');

				(<any>window.location)[property] = 'example';

				expect(window.location.href).toBe('about:blank#blocked');
				expect(window.history.length).toBe(2);
				expect(browserFrame.window).toBe(window);
			});
		}

		it('Doesn\'t navigate when setting "port" on a URL without a host.', () => {
			const navigate = vi.spyOn(BrowserFrameNavigator, 'navigate');
			const location = new Location(browserFrame, browserFrame.window, 'mailto:user@example.com');

			location.port = '8080';

			expect(navigate).not.toHaveBeenCalled();
		});

		it('Doesn\'t navigate when setting "port" on a "file:" URL.', () => {
			const navigate = vi.spyOn(BrowserFrameNavigator, 'navigate');
			const location = new Location(browserFrame, browserFrame.window, 'file:///path/');

			location.port = '8080';

			expect(navigate).not.toHaveBeenCalled();
		});

		it('Doesn\'t navigate when setting "protocol" to a protocol that isn\'t HTTP(S).', () => {
			const navigate = vi.spyOn(BrowserFrameNavigator, 'navigate');
			const location = new Location(browserFrame, browserFrame.window, 'https://example.com/');

			location.protocol = 'ftp';

			expect(navigate).not.toHaveBeenCalled();
		});
	});

	describe('get host()', () => {
		it('Returns the host of the URL.', () => {
			const location = new Location(
				browserFrame,
				browserFrame.window,
				'https://localhost:8080/some-path/?key=value&key2=value2#hash'
			);

			expect(location.host).toBe('localhost:8080');
		});
	});

	describe('set host()', () => {
		it('Sets the host of the URL.', () => {
			let newURL: string | null = null;

			vi.spyOn(BrowserFrameNavigator, 'navigate').mockImplementation(async ({ url }) => {
				newURL = url;
				return null;
			});

			const location = new Location(
				browserFrame,
				browserFrame.window,
				'https://localhost:8080/some-path/?key=value&key2=value2#hash'
			);

			location.host = 'localhost:8081';

			expect(<string>(<unknown>newURL)).toBe(
				'https://localhost:8081/some-path/?key=value&key2=value2#hash'
			);
		});
	});

	describe('get hostname()', () => {
		it('Returns the hostname of the URL.', () => {
			const location = new Location(
				browserFrame,
				browserFrame.window,
				'https://localhost:8080/some-path/?key=value&key2=value2#hash'
			);

			expect(location.hostname).toBe('localhost');
		});
	});

	describe('set hostname()', () => {
		it('Sets the hostname of the URL.', () => {
			let newURL: string | null = null;

			vi.spyOn(BrowserFrameNavigator, 'navigate').mockImplementation(async ({ url }) => {
				newURL = url;
				return null;
			});

			const location = new Location(
				browserFrame,
				browserFrame.window,
				'https://localhost:8080/some-path/?key=value&key2=value2#hash'
			);

			location.hostname = 'localhost2';

			expect(<string>(<unknown>newURL)).toBe(
				'https://localhost2:8080/some-path/?key=value&key2=value2#hash'
			);
		});
	});

	describe('get href()', () => {
		it('Returns the URL.', () => {
			expect(new Location(browserFrame, browserFrame.window, 'about:blank').href).toBe(
				'about:blank'
			);
			expect(new Location(browserFrame, browserFrame.window, HREF).href).toBe(HREF);
		});
	});

	describe('set href()', () => {
		it('Navigates the frame to the URL with the frame as source frame.', () => {
			const location = new Location(browserFrame, browserFrame.window, 'about:blank');
			let calledURL: string | null = null;
			let calledFrame: IBrowserFrame | null = null;
			let calledSourceFrame: IBrowserFrame | undefined = undefined;

			vi.spyOn(BrowserFrameNavigator, 'navigate').mockImplementation(
				async ({ url, frame, sourceFrame }): Promise<Response | null> => {
					calledURL = url;
					calledFrame = frame;
					calledSourceFrame = sourceFrame;
					return null;
				}
			);

			location.href = HREF;

			expect(calledURL).toBe(HREF);
			expect(calledFrame).toBe(browserFrame);
			expect(calledSourceFrame).toBe(browserFrame);
		});

		it('Replaces the current history entry when navigating to the current URL.', async () => {
			browserFrame.url = 'https://example.com/#hash';

			browserFrame.window.location.href = 'https://example.com/#hash';

			expect(browserFrame.window.history.length).toBe(1);
			expect(browserFrame.url).toBe('https://example.com/#hash');
		});

		it('Handles promise rejections.', async () => {
			const location = new Location(browserFrame, browserFrame.window, 'about:blank');

			vi.spyOn(BrowserFrameNavigator, 'navigate').mockImplementation(
				(): Promise<Response | null> => {
					return Promise.reject(new Error('Test error'));
				}
			);

			location.href = HREF;

			await new Promise((resolve) => setTimeout(resolve, 1));

			expect(
				browserFrame.page.virtualConsolePrinter.readAsString().startsWith('Error: Test error\n')
			).toBe(true);
		});

		it('Navigates to "about:blank" with the origin of the frame.', async () => {
			browserFrame.url = 'https://example.com/';

			browserFrame.window.location.href = 'about:blank';
			await browserFrame.waitUntilComplete();

			expect(browserFrame.url).toBe('about:blank');
			expect(BrowserFrameURL.getSerializedOrigin(browserFrame)).toBe('https://example.com');
		});

		it("Doesn't navigate the frame when the window has been replaced by a navigation, even if the window hasn't been destroyed.", async () => {
			const location = browserFrame.window.location;

			vi.spyOn(BrowserWindowDestroyUtility, 'destroyWindow').mockImplementation(() => {});
			await browserFrame.goto('about:blank');

			const navigate = vi.spyOn(BrowserFrameNavigator, 'navigate');

			location.href = 'javascript:void 0';
			location.hash = 'test';
			location.reload();

			expect(navigate).not.toHaveBeenCalled();
			expect(browserFrame.url).toBe('about:blank');
			expect(browserFrame[PropertySymbol.history].items.length).toBe(2);
		});
	});

	describe('get origin()', () => {
		it('Returns the origin of the URL.', () => {
			const location = new Location(
				browserFrame,
				browserFrame.window,
				'https://localhost:8080/some-path/?key=value&key2=value2#hash'
			);
			expect(location.origin).toBe('https://localhost:8080');
		});
	});

	describe('get pathname()', () => {
		it('Returns the pathname of the URL.', () => {
			const location = new Location(
				browserFrame,
				browserFrame.window,
				'https://localhost:8080/some-path/?key=value&key2=value2#hash'
			);
			expect(location.pathname).toBe('/some-path/');
		});
	});

	describe('set pathname()', () => {
		it('Sets the pathname of the URL.', () => {
			let newURL: string | null = null;

			vi.spyOn(BrowserFrameNavigator, 'navigate').mockImplementation(async ({ url }) => {
				newURL = url;
				return null;
			});

			const location = new Location(
				browserFrame,
				browserFrame.window,
				'https://localhost:8080/some-path/?key=value&key2=value2#hash'
			);

			location.pathname = '/some-path2/';

			expect(<string>(<unknown>newURL)).toBe(
				'https://localhost:8080/some-path2/?key=value&key2=value2#hash'
			);
		});
	});

	describe('get port()', () => {
		it('Returns the port of the URL.', () => {
			const location = new Location(
				browserFrame,
				browserFrame.window,
				'https://localhost:8080/some-path/?key=value&key2=value2#hash'
			);
			expect(location.port).toBe('8080');
		});
	});

	describe('set port()', () => {
		it('Sets the port of the URL.', () => {
			let newURL: string | null = null;

			vi.spyOn(BrowserFrameNavigator, 'navigate').mockImplementation(async ({ url }) => {
				newURL = url;
				return null;
			});

			const location = new Location(
				browserFrame,
				browserFrame.window,
				'https://localhost:8080/some-path/?key=value&key2=value2#hash'
			);

			location.port = '8081';

			expect(<string>(<unknown>newURL)).toBe(
				'https://localhost:8081/some-path/?key=value&key2=value2#hash'
			);
		});
	});

	describe('get protocol()', () => {
		it('Returns the protocol of the URL.', () => {
			const location = new Location(
				browserFrame,
				browserFrame.window,
				'https://localhost:8080/some-path/?key=value&key2=value2#hash'
			);
			expect(location.protocol).toBe('https:');
		});
	});

	describe('set protocol()', () => {
		it('Sets the protocol of the URL.', () => {
			let newURL: string | null = null;

			vi.spyOn(BrowserFrameNavigator, 'navigate').mockImplementation(async ({ url }) => {
				newURL = url;
				return null;
			});

			const location = new Location(
				browserFrame,
				browserFrame.window,
				'https://localhost:8080/some-path/?key=value&key2=value2#hash'
			);

			location.protocol = 'http:';

			expect(<string>(<unknown>newURL)).toBe(
				'http://localhost:8080/some-path/?key=value&key2=value2#hash'
			);
		});
	});

	describe('get search()', () => {
		it('Returns the search of the URL.', () => {
			const location = new Location(
				browserFrame,
				browserFrame.window,
				'https://localhost:8080/some-path/?key=value&key2=value2#hash'
			);
			expect(location.search).toBe('?key=value&key2=value2');
		});
	});

	describe('set search()', () => {
		it('Sets the search of the URL.', () => {
			let newURL: string | null = null;

			vi.spyOn(BrowserFrameNavigator, 'navigate').mockImplementation(async ({ url }) => {
				newURL = url;
				return null;
			});

			const location = new Location(
				browserFrame,
				browserFrame.window,
				'https://localhost:8080/some-path/?key=value&key2=value2#hash'
			);

			location.search = '?key3=value3';

			expect(<string>(<unknown>newURL)).toBe('https://localhost:8080/some-path/?key3=value3#hash');
		});
	});

	describe('replace()', () => {
		it('Replaces the current history entry.', async () => {
			browserFrame.url = 'https://example.com/';

			browserFrame.window.location.replace('#replaced');

			expect(browserFrame.window.history.length).toBe(1);
			expect(browserFrame.url).toBe('https://example.com/#replaced');
		});

		it('Navigates the frame to the URL with the frame as source frame.', () => {
			const location = new Location(browserFrame, browserFrame.window, 'about:blank');
			let calledURL: string | null = null;
			let calledFrame: IBrowserFrame | null = null;
			let calledSourceFrame: IBrowserFrame | undefined = undefined;

			vi.spyOn(BrowserFrameNavigator, 'navigate').mockImplementation(
				async ({ url, frame, sourceFrame }): Promise<Response | null> => {
					calledURL = url;
					calledFrame = frame;
					calledSourceFrame = sourceFrame;
					return null;
				}
			);

			location.replace(HREF);

			expect(calledURL).toBe(HREF);
			expect(calledFrame).toBe(browserFrame);
			expect(calledSourceFrame).toBe(browserFrame);
		});

		it('Handles promise rejections.', async () => {
			const location = new Location(browserFrame, browserFrame.window, 'about:blank');

			vi.spyOn(BrowserFrameNavigator, 'navigate').mockImplementation(
				(): Promise<Response | null> => {
					return Promise.reject(new Error('Test error'));
				}
			);

			location.replace(HREF);

			await new Promise((resolve) => setTimeout(resolve, 1));

			expect(
				browserFrame.page.virtualConsolePrinter.readAsString().startsWith('Error: Test error\n')
			).toBe(true);
		});
	});

	describe('assign()', () => {
		it('Navigates the frame to the URL with the frame as source frame.', () => {
			const location = new Location(browserFrame, browserFrame.window, 'about:blank');
			let calledURL: string | null = null;
			let calledFrame: IBrowserFrame | null = null;
			let calledSourceFrame: IBrowserFrame | undefined = undefined;

			vi.spyOn(BrowserFrameNavigator, 'navigate').mockImplementation(
				async ({ url, frame, sourceFrame }): Promise<Response | null> => {
					calledURL = url;
					calledFrame = frame;
					calledSourceFrame = sourceFrame;
					return null;
				}
			);

			location.assign(HREF);

			expect(calledURL).toBe(HREF);
			expect(calledFrame).toBe(browserFrame);
			expect(calledSourceFrame).toBe(browserFrame);
		});

		it('Handles promise rejections.', async () => {
			const location = new Location(browserFrame, browserFrame.window, 'about:blank');

			vi.spyOn(BrowserFrameNavigator, 'navigate').mockImplementation(
				(): Promise<Response | null> => {
					return Promise.reject(new Error('Test error'));
				}
			);

			location.assign(HREF);

			await new Promise((resolve) => setTimeout(resolve, 1));

			expect(
				browserFrame.page.virtualConsolePrinter.readAsString().startsWith('Error: Test error\n')
			).toBe(true);
		});

		it('Accepts url as URL object.', () => {
			const location = new Location(browserFrame, browserFrame.window, 'about:blank');
			let calledURL: string | null = null;

			vi.spyOn(BrowserFrameNavigator, 'navigate').mockImplementation(
				async ({ url }): Promise<Response | null> => {
					calledURL = url;
					return null;
				}
			);

			location.assign(new URL(HREF));
			expect(calledURL).toBe(HREF);
		});
	});

	describe('reload()', () => {
		it('Reloads the current history item of the frame.', () => {
			const location = new Location(browserFrame, browserFrame.window, 'about:blank');
			const reload = vi
				.spyOn(BrowserFrameNavigator, 'reload')
				.mockImplementation(async (): Promise<Response | null> => null);

			location.reload();

			expect(reload).toHaveBeenCalledOnce();
			expect(reload.mock.calls[0][0].frame).toBe(browserFrame);
		});

		it('Handles promise rejections.', async () => {
			const location = new Location(browserFrame, browserFrame.window, 'about:blank');

			vi.spyOn(BrowserFrameNavigator, 'navigate').mockImplementation(
				(): Promise<Response | null> => {
					return Promise.reject(new Error('Test error'));
				}
			);

			location.reload();

			await new Promise((resolve) => setTimeout(resolve, 1));

			expect(
				browserFrame.page.virtualConsolePrinter.readAsString().startsWith('Error: Test error\n')
			).toBe(true);
		});
	});
});
