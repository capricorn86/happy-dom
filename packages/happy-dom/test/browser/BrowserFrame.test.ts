import { Script } from 'vm';
import Browser from '../../src/browser/Browser';
import Event from '../../src/event/Event';
import BrowserWindow from '../../src/window/BrowserWindow';
import type Request from '../../src/fetch/Request';
import type Response from '../../src/fetch/Response';
import { describe, it, expect, afterEach, vi } from 'vitest';
import Fetch from '../../src/fetch/Fetch';
import DOMExceptionNameEnum from '../../src/exception/DOMExceptionNameEnum';
import DOMException from '../../src/exception/DOMException';
import BrowserNavigationCrossOriginPolicyEnum from '../../src/browser/enums/BrowserNavigationCrossOriginPolicyEnum';
import BrowserFrameFactory from '../../src/browser/utilities/BrowserFrameFactory';
import BrowserErrorCaptureEnum from '../../src/browser/enums/BrowserErrorCaptureEnum';
import Headers from '../../src/fetch/Headers';
import * as PropertySymbol from '../../src/PropertySymbol';
import type HashChangeEvent from '../../src/event/events/HashChangeEvent';
import type BrowserPage from '../../src/browser/BrowserPage';
import type IBrowserFrame from '../../src/browser/types/IBrowserFrame';
import BrowserFrameNavigator from '../../src/browser/utilities/BrowserFrameNavigator';
import BrowserPageFactory from '../../src/browser/utilities/BrowserPageFactory';
import BrowserWindowProxyTestUtility from '../window/BrowserWindowProxyTestUtility.js';

const STACK_TRACE_REGEXP = />.+$\s*/gm;

describe('BrowserFrame', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe('get childFrames()', () => {
		it('Returns child frames.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			expect(page.mainFrame.childFrames).toEqual([]);
			const frame1 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const frame2 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			expect(page.mainFrame.childFrames).toEqual([frame1, frame2]);
		});
	});

	describe('get parentFrame()', () => {
		it('Returns the parent frame.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			expect(page.mainFrame.parentFrame).toBe(null);
			const frame1 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const frame2 = BrowserFrameFactory.createChildFrame(frame1);
			expect(frame2.parentFrame).toBe(frame1);
			expect(frame1.parentFrame).toBe(page.mainFrame);
			expect(page.mainFrame.parentFrame).toBe(null);
		});
	});

	describe('get page()', () => {
		it('Returns the page.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			expect(page.mainFrame.page).toBe(page);
		});
	});

	describe('get window()', () => {
		it('Returns the window.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			expect(page.mainFrame.window).toBeInstanceOf(BrowserWindow);
			expect(page.mainFrame.window.console).toBe(page.console);
		});
	});

	describe('get content()', () => {
		it('Returns the document HTML content.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			page.mainFrame.window.document.write('<div>test</div>');
			expect(page.content).toBe('<html><head></head><body><div>test</div></body></html>');
		});
	});

	describe('get closed()', () => {
		it('Returns "false" if the frame is not closed.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			expect(page.mainFrame.closed).toBe(false);
		});

		it('Returns "true" if the frame is closed.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			page.close();
			expect(page.mainFrame.closed).toBe(true);
		});
	});

	describe('set content()', () => {
		it('Sets the document HTML content.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			page.mainFrame.content = '<div>test</div>';
			expect(page.mainFrame.window.document.documentElement.outerHTML).toBe(
				'<html><head></head><body><div>test</div></body></html>'
			);
		});

		it('Removes listeners and child nodes before setting the document HTML content.', () => {
			const browser = new Browser({
				settings: { errorCapture: BrowserErrorCaptureEnum.disabled }
			});
			const page = browser.defaultContext.newPage();
			page.mainFrame.content = '<div>test</div>';
			page.mainFrame.window.document.addEventListener('load', () => {
				throw new Error('Should not be called');
			});
			page.mainFrame.window.document.addEventListener('error', () => {
				throw new Error('Should not be called');
			});
			page.mainFrame.content = '<div>test</div>';
			page.mainFrame.window.document.dispatchEvent(new Event('load'));
			page.mainFrame.window.document.dispatchEvent(new Event('error'));
			expect(page.mainFrame.window.document.documentElement.outerHTML).toBe(
				'<html><head></head><body><div>test</div></body></html>'
			);
		});
	});

	describe('get url()', () => {
		it('Returns the document URL.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			page.mainFrame.url = 'http://localhost:3000';
			expect(page.mainFrame.url).toBe('http://localhost:3000/');
		});
	});

	describe('set url()', () => {
		it('Sets the document URL.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			page.mainFrame.url = 'http://localhost:3000';
			expect(page.mainFrame.window.location.href).toBe('http://localhost:3000/');
		});

		it(`Supports URL as an object.`, async () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			page.mainFrame.url = <string>(<unknown>{ toString: () => 'http://localhost:3000' });
			expect(page.mainFrame.window.location.href).toBe('http://localhost:3000/');
		});

		it('Restricts the access between a child frame and its ancestors when the origin changes.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			page.mainFrame.url = 'https://top.example/';
			const childFrame = BrowserFrameFactory.createChildFrame(page.mainFrame);

			expect(childFrame.window.parent.document).toBe(page.mainFrame.document);
			expect(
				(<BrowserWindow>childFrame[PropertySymbol.windowAccess].getWindow(page.mainFrame.window))
					.document
			).toBe(childFrame.document);

			childFrame.url = 'https://other.example/';

			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(childFrame.window.parent)).toBe(
				true
			);
			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(childFrame.window.top)).toBe(
				true
			);
			expect(
				BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(
					childFrame[PropertySymbol.windowAccess].getWindow(page.mainFrame.window)
				)
			).toBe(true);
		});

		it('Restricts the access to the ancestors of a child frame when the origin of the child frame changes after it has accessed them.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			page.mainFrame.url = 'https://top.example/';
			const childFrame = BrowserFrameFactory.createChildFrame(page.mainFrame);

			expect(childFrame.window.parent.document).toBe(page.mainFrame.document);
			expect(childFrame.window.top.document).toBe(page.mainFrame.document);

			childFrame.url = 'https://other.example/';

			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(childFrame.window.parent)).toBe(
				true
			);
			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(childFrame.window.top)).toBe(
				true
			);

			childFrame.url = 'https://top.example/child';

			expect(childFrame.window.parent.document).toBe(page.mainFrame.document);
			expect(childFrame.window.top.document).toBe(page.mainFrame.document);
		});
	});

	describe('waitUntilComplete()', () => {
		it('Waits for all pages to complete.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			const frame1 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const frame2 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			page.mainFrame.evaluate('setTimeout(() => { globalThis.test = 1; }, 10);');
			frame1.evaluate('setTimeout(() => { globalThis.test = 2; }, 10);');
			frame2.evaluate('setTimeout(() => { globalThis.test = 3; }, 10);');
			await page.waitUntilComplete();
			expect((<any>page.mainFrame.window)['test']).toBe(1);
			expect((<any>frame1.window)['test']).toBe(2);
			expect((<any>frame2.window)['test']).toBe(3);
		});

		it('Traces never ending timeout when calling waitUntilComplete() with the setting "debug.traceWaitUntilComplete" set to a time in ms.', async () => {
			const browser = new Browser({
				settings: {
					debug: {
						traceWaitUntilComplete: 100
					}
				}
			});
			const page = browser.newPage();
			const frame1 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const frame2 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			page.mainFrame.evaluate('setTimeout(() => { globalThis.test = 1; }, 10);');
			frame1.evaluate('setTimeout(() => { globalThis.test = 2; }, 10);');
			frame2.evaluate(
				'function neverEndingTimeout() { setTimeout(neverEndingTimeout, 10); } neverEndingTimeout();'
			);
			let error: Error | null = null;
			try {
				await page.waitUntilComplete();
			} catch (e) {
				error = <Error>e;
			}
			expect(error?.toString().replace(STACK_TRACE_REGEXP, '') + '> testFunction (test.js:1:1)\n')
				.toBe(`Error: The maximum time was reached for "waitUntilComplete()".

1 task did not end in time.

The following traces were recorded:

Timer #1
‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾
> testFunction (test.js:1:1)
`);
		});

		it('Traces never ending task when calling waitUntilComplete() with the setting "debug.traceWaitUntilComplete" set to a time in ms.', async () => {
			const browser = new Browser({
				settings: {
					debug: {
						traceWaitUntilComplete: 100
					}
				}
			});
			const page = browser.newPage();
			const frame1 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const frame2 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			page.mainFrame.evaluate('setTimeout(() => { globalThis.test = 1; }, 10);');
			frame1.evaluate('setTimeout(() => { globalThis.test = 2; }, 10);');
			frame2[PropertySymbol.asyncTaskManager].startTask();
			let error: Error | null = null;
			try {
				await page.waitUntilComplete();
			} catch (e) {
				error = <Error>e;
			}
			expect(error?.toString().replace(STACK_TRACE_REGEXP, '') + '> testFunction (test.js:1:1)\n')
				.toBe(`Error: The maximum time was reached for "waitUntilComplete()".

1 task did not end in time.

The following traces were recorded:

Task #1
‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾‾
> testFunction (test.js:1:1)
`);
		});
	});

	describe('waitForNavigation()', () => {
		it('Waits page to have been navigated.', async () => {
			let count = 0;
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				count++;
				return Promise.resolve(<Response>{
					text: () =>
						new Promise((resolve) =>
							setTimeout(
								() =>
									resolve(
										count === 1 ? '<a href="http://localhost:3000/navigated/">' : '<b>Navigated</b>'
									),
								1
							)
						)
				});
			});

			const browser = new Browser();
			const page = browser.newPage();

			await page.mainFrame.goto('http://localhost:3000', {
				referrer: 'http://localhost:3000/referrer',
				referrerPolicy: 'no-referrer-when-downgrade'
			});

			page.mainFrame.document.querySelector('a')?.click();

			await page.mainFrame.waitForNavigation();

			expect(page.mainFrame.document.querySelector('b')?.textContent).toBe('Navigated');
		});
	});

	describe('abort()', () => {
		it('Aborts all ongoing operations.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			const frame1 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const frame2 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			page.mainFrame.evaluate('setTimeout(() => { globalThis.test = 1; }, 10);');
			frame1.evaluate('setTimeout(() => { globalThis.test = 1; }, 10);');
			frame2.evaluate('setTimeout(() => { globalThis.test = 2; }, 10);');
			page.abort();
			await new Promise((resolve) => setTimeout(resolve, 50));
			expect((<any>page.mainFrame.window)['test']).toBeUndefined();
			expect((<any>frame1.window)['test']).toBeUndefined();
			expect((<any>frame2.window)['test']).toBeUndefined();
		});
	});

	describe('evaluate()', () => {
		it("Evaluates a code string in the frame's context.", () => {
			const browser = new Browser();
			const page = browser.newPage();
			expect(page.mainFrame.evaluate('globalThis.test = 1')).toBe(1);
			expect((<any>page.mainFrame.window)['test']).toBe(1);
		});

		it("Evaluates a VM script in the frame's context.", () => {
			const browser = new Browser();
			const page = browser.newPage();
			expect(page.mainFrame.evaluate(new Script('globalThis.test = 1'))).toBe(1);
			expect((<any>page.mainFrame.window)['test']).toBe(1);
		});
	});

	describe('goto()', () => {
		it(`Doesn't read overridable properties of the previous window after the history has changed origin.`, async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://parent.example/';
			const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
			frame.url = 'https://child.example/';
			const childWindow = frame.window;
			let parentDocument: unknown = null;
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<body>Page</body>'))
			);

			// The previous window would be given the origin of the new document if these were read during navigation.
			for (const property of ['innerWidth', 'innerHeight', 'devicePixelRatio']) {
				Object.defineProperty(childWindow, property, {
					configurable: true,
					get: () => {
						try {
							parentDocument = childWindow.parent.document;
						} catch {
							// Ignore
						}
						return 1;
					}
				});
			}

			await frame.goto('https://parent.example/page');

			expect(parentDocument).toBeNull();

			await browser.close();
		});

		describe('Ancestor windows', () => {
			const mockFetch = (window: BrowserWindow, finalURL?: string): void => {
				vi.spyOn(Fetch.prototype, 'send').mockImplementation(() => {
					const response = new window.Response('<body>Child</body>');
					if (finalURL) {
						Object.defineProperty(response, 'url', { value: finalURL });
					}
					return Promise.resolve(response);
				});
			};

			const navigateChildFrame = async (
				parentURL: string,
				childURL: string
			): Promise<{
				browser: Browser;
				page: BrowserPage;
				parentFrame: IBrowserFrame;
				frame: IBrowserFrame;
			}> => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://top.example/';
				const parentFrame = BrowserFrameFactory.createChildFrame(page.mainFrame);
				parentFrame.url = parentURL;
				const frame = BrowserFrameFactory.createChildFrame(parentFrame);
				mockFetch(page.mainFrame.window);

				await frame[PropertySymbol.navigator].goto({
					sourceFrame: frame.parentFrame!,
					url: childURL
				});

				return { browser, page, parentFrame, frame };
			};

			it('Restricts the top window but not the parent window when the child has the same origin as the parent.', async () => {
				const { browser, page, parentFrame, frame } = await navigateChildFrame(
					'https://parent.example/',
					'https://parent.example/child'
				);

				expect(frame.window.parent.document).toBe(parentFrame.document);
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.top)).toBe(true);
				expect(frame.window.top.document).toBeUndefined();

				await browser.close();
			});

			it('Restricts the parent window but not the top window when the child has the same origin as the top.', async () => {
				const { browser, page, frame } = await navigateChildFrame(
					'https://parent.example/',
					'https://top.example/child'
				);

				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.parent)).toBe(
					true
				);
				expect(frame.window.parent.document).toBeUndefined();
				expect(frame.window.top.document).toBe(page.mainFrame.document);

				await browser.close();
			});

			it('Restricts both the parent and top window when the child has a different origin than both.', async () => {
				const { browser, frame } = await navigateChildFrame(
					'https://parent.example/',
					'https://other.example/'
				);

				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.parent)).toBe(
					true
				);
				expect(frame.window.parent.document).toBeUndefined();
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.top)).toBe(true);
				expect(frame.window.top.document).toBeUndefined();

				await browser.close();
			});

			it('Restricts the top window but not the parent window when the child navigates to "about:blank" and the parent has another origin than the top.', async () => {
				const { browser, parentFrame, frame } = await navigateChildFrame(
					'https://parent.example/',
					'about:blank'
				);

				expect(frame.window.parent.document).toBe(parentFrame.document);
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.top)).toBe(true);
				expect(frame.window.top.document).toBeUndefined();

				await browser.close();
			});

			it('Does not restrict the parent and top window when the parent is "about:blank" and the child has the same origin as the top.', async () => {
				const { browser, page, parentFrame, frame } = await navigateChildFrame(
					'about:blank',
					'https://top.example/child'
				);

				expect(frame.window.parent.document).toBe(parentFrame.document);
				expect(frame.window.top.document).toBe(page.mainFrame.document);

				await browser.close();
			});

			it('Restricts both the parent and top window when the parent is "about:blank" and the child has a different origin.', async () => {
				const { browser, frame } = await navigateChildFrame(
					'about:blank',
					'https://other.example/'
				);

				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.parent)).toBe(
					true
				);
				expect(frame.window.parent.document).toBeUndefined();
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.top)).toBe(true);
				expect(frame.window.top.document).toBeUndefined();

				await browser.close();
			});

			it('Restricts the ancestors when navigating a cross-origin frame to another origin and back.', async () => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://parent.example/';
				const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
				mockFetch(page.mainFrame.window);

				await frame.goto('https://child.example/');
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.parent)).toBe(
					true
				);
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.top)).toBe(true);

				await frame.goto('https://another.example/');
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.parent)).toBe(
					true
				);
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.top)).toBe(true);

				await frame.goto('https://parent.example/other');
				expect(frame.window.parent.document).toBe(page.mainFrame.document);
				expect(frame.window.top.document).toBe(page.mainFrame.document);

				await browser.close();
			});

			it('Restricts the ancestors before the content is written when a redirect changes the origin.', async () => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://parent.example/';
				const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
				let parentInBeforeContentCallback: unknown = null;
				mockFetch(page.mainFrame.window, 'https://other.example/');

				await frame.goto('https://parent.example/redirect', {
					beforeContentCallback: (window) => {
						parentInBeforeContentCallback = window.parent;
					}
				});

				expect(
					BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(parentInBeforeContentCallback)
				).toBe(true);
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.parent)).toBe(
					true
				);
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.top)).toBe(true);

				await browser.close();
			});

			it('Destroys child frames added to the provisional document when a redirect changes the origin.', async () => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://parent.example/';
				const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
				let resolveFetch!: (response: Response) => void;

				vi.spyOn(Fetch.prototype, 'send').mockImplementation(
					() =>
						new Promise((resolve) => {
							resolveFetch = resolve;
						})
				);

				const navigation = frame.goto('https://parent.example/redirect');
				const childFrame = BrowserFrameFactory.createChildFrame(frame);

				const response = new page.mainFrame.window.Response('<html><body>Redirected</body></html>');
				Object.defineProperties(response, {
					url: { value: 'https://other.example/' },
					redirected: { value: true }
				});
				resolveFetch(response);

				await navigation;

				expect(childFrame.closed).toBe(true);
				expect(frame.childFrames.length).toBe(0);
				expect(frame.window.length).toBe(0);

				await browser.close();
			});

			it('Allows the ancestors when a redirect changes the origin to the origin of the ancestors.', async () => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://parent.example/';
				const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
				mockFetch(page.mainFrame.window, 'https://parent.example/final');

				await frame.goto('https://other.example/redirect');

				expect(frame.window.parent.document).toBe(page.mainFrame.document);
				expect(frame.window.top.document).toBe(page.mainFrame.document);

				await browser.close();
			});

			it('Throws a security error when a cross-origin frame accesses the location of its ancestors.', async () => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://parent.example/';
				const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
				mockFetch(page.mainFrame.window);

				await frame.goto('https://child.example/');

				for (const ancestor of [frame.window.parent, frame.window.top]) {
					expect(() => ancestor.location.href).toThrow(
						new DOMException(
							'Blocked a frame with origin "https://child.example/" from accessing a cross-origin frame.',
							DOMExceptionNameEnum.securityError
						)
					);
				}

				await browser.close();
			});

			it('Returns null as prototype of a cross-origin ancestor.', async () => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://parent.example/';
				const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
				mockFetch(page.mainFrame.window);

				await frame.goto('https://child.example/');

				expect(Object.getPrototypeOf(frame.window.parent)).toBe(null);

				await browser.close();
			});

			it('Does not give a cross-origin frame the origin of its parent when it navigates itself to "about:blank" and then to a "javascript:" URL.', async () => {
				const browser = new Browser({ settings: { enableJavaScriptEvaluation: true } });
				const page = browser.newPage();
				page.mainFrame.url = 'https://parent.example/';
				const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
				mockFetch(page.mainFrame.window);

				await frame.goto('https://child.example/');
				await frame.goto('about:blank');
				await frame.goto(
					'javascript:document.body.textContent = String([parent.document, top.document].join())'
				);

				expect(frame.window.document.body.textContent).toBe(',');

				await browser.close();
			});

			it('Gives an "about:blank" document the origin of the frame that initiated the navigation.', async () => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://parent.example/';
				const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
				mockFetch(page.mainFrame.window);

				await frame.goto('https://child.example/');

				await frame[PropertySymbol.navigator].goto({
					sourceFrame: frame.parentFrame!,
					url: 'about:blank'
				});
				expect(frame.window.parent.document).toBe(page.mainFrame.document);
				expect(frame.window.top.document).toBe(page.mainFrame.document);

				await frame.goto('https://child.example/');
				await frame.goto('about:blank');
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.parent)).toBe(
					true
				);

				await browser.close();
			});

			it('Keeps the inherited origin of an "about:blank" document when traversing the history and reloading.', async () => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://parent.example/';
				const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
				mockFetch(page.mainFrame.window);

				await frame[PropertySymbol.navigator].goto({
					sourceFrame: frame.parentFrame!,
					url: 'about:blank'
				});
				await frame.goto('https://child.example/');
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.parent)).toBe(
					true
				);

				await frame.goBack();
				expect(frame.url).toBe('about:blank');
				expect(frame.window.parent.document).toBe(page.mainFrame.document);

				await frame.reload();
				expect(frame.window.parent.document).toBe(page.mainFrame.document);

				await browser.close();
			});

			it('Keeps the origin inherited from the opener and the opener reference when the opener navigates to another origin.', async () => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://opener.example/';
				mockFetch(page.mainFrame.window);

				page.mainFrame.window.open('about:blank');
				await browser.waitUntilComplete();
				const popupFrame = browser.defaultContext.pages[1].mainFrame;

				await page.mainFrame.goto('https://other.example/');

				const frame = BrowserFrameFactory.createChildFrame(popupFrame);
				await frame.goto('https://opener.example/child');

				const opener = popupFrame.window.opener!;
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(opener)).toBe(true);
				expect((<any>opener)['document']).toBe(undefined);
				expect(() => opener.location.href).toThrow();
				expect(frame.window.parent.document).toBe(popupFrame.document);
				expect(frame.window.top.document).toBe(popupFrame.document);

				await browser.close();
			});

			it("Doesn't give access to the opener of a cross-origin opener when it has a different origin.", async () => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://opener.example/';
				mockFetch(page.mainFrame.window);

				page.mainFrame.window.open('https://opener.example/popup');
				await browser.waitUntilComplete();
				const popupFrame = browser.defaultContext.pages[1].mainFrame;

				popupFrame.window.open('https://attacker.example/');
				await browser.waitUntilComplete();
				const attackerFrame = browser.defaultContext.pages[2].mainFrame;

				const opener = attackerFrame.window.opener!;
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(opener)).toBe(true);
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(opener.opener)).toBe(true);
				expect(opener.opener).toBe(opener.opener);
				expect(() => opener.opener!.location.href).toThrow();
				expect((<any>opener.opener)['document']).toBe(undefined);

				await browser.close();
			});

			it('Gives access to the opener of a cross-origin opener when it has the same origin.', async () => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://opener.example/';
				mockFetch(page.mainFrame.window);

				page.mainFrame.window.open('https://other.example/');
				await browser.waitUntilComplete();
				const popupFrame = browser.defaultContext.pages[1].mainFrame;

				popupFrame.window.open('https://opener.example/popup');
				await browser.waitUntilComplete();
				const nestedPopupFrame = browser.defaultContext.pages[2].mainFrame;

				const opener = nestedPopupFrame.window.opener!;
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(opener)).toBe(true);
				expect(opener.opener?.document).toBe(page.mainFrame.document);

				await browser.close();
			});

			it('Keeps the opener reference of a cross-origin opener when it navigates.', async () => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://opener.example/';
				mockFetch(page.mainFrame.window);

				page.mainFrame.window.open('https://other.example/');
				await browser.waitUntilComplete();
				const popupFrame = browser.defaultContext.pages[1].mainFrame;

				popupFrame.window.open('https://opener.example/popup');
				await browser.waitUntilComplete();
				const nestedPopupFrame = browser.defaultContext.pages[2].mainFrame;

				await page.mainFrame.goto('https://opener.example/next');

				expect(
					BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(nestedPopupFrame.window.opener)
				).toBe(true);
				expect(nestedPopupFrame.window.opener!.opener?.document).toBe(page.mainFrame.document);

				await page.mainFrame.goto('https://third.example/');

				const opener = nestedPopupFrame.window.opener!.opener!;
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(opener)).toBe(true);
				expect((<any>opener)['document']).toBe(undefined);

				await browser.close();
			});

			it('Returns the window of the accessing frame as opener of a cross-origin popup.', async () => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://opener.example/';
				mockFetch(page.mainFrame.window);

				const popup = page.mainFrame.window.open('https://other.example/');
				await browser.waitUntilComplete();

				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(popup)).toBe(true);
				expect(popup?.opener).toBe(page.mainFrame.window);
				expect(popup?.parent).toBe(popup);
				expect(popup?.top).toBe(popup);

				await browser.close();
			});

			it('Keeps the origin of the document when a frame navigates to "about:blank".', async () => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://parent.example/';
				const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
				mockFetch(page.mainFrame.window);

				await frame.goto('https://child.example/');
				await frame.goto('about:blank');

				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.parent)).toBe(
					true
				);
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.top)).toBe(true);

				await browser.close();
			});

			it('Keeps the opaque origin of a "data:" document when a frame navigates to "about:blank".', async () => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://parent.example/';
				const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
				mockFetch(page.mainFrame.window);

				await frame.goto('data:text/html,<body>Child</body>', {
					referrer: 'https://parent.example'
				});
				await frame.goto('about:blank');

				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.parent)).toBe(
					true
				);
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.top)).toBe(true);

				await browser.close();
			});

			it('Does not give a cross-origin frame access to its ancestors when navigating to a "javascript:" URL.', async () => {
				const browser = new Browser({ settings: { enableJavaScriptEvaluation: true } });
				const page = browser.newPage();
				page.mainFrame.url = 'https://parent.example/';
				const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
				mockFetch(page.mainFrame.window);

				await frame.goto('https://child.example/');
				const window = frame.window;

				await frame.goto(
					'javascript:document.body.textContent = String([parent.document, top.document].join())'
				);

				expect(frame.window).toBe(window);
				expect(frame.window.document.body.textContent).toBe(',');
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.parent)).toBe(
					true
				);
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.top)).toBe(true);

				await browser.close();
			});
		});

		it('Navigates to a URL.', async () => {
			let request: Request | null = null;
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
				this: Fetch
			): Promise<Response> {
				request = (<any>this).request;
				return Promise.resolve(<Response>{
					url: request?.url,
					text: () =>
						new Promise((resolve) => setTimeout(() => resolve('<html><body>Test</body></html>'), 1))
				});
			});

			const browser = new Browser();
			const page = browser.newPage();
			const oldWindow = page.mainFrame.window;
			const response = await page.mainFrame.goto('http://localhost:3000', {
				referrer: 'http://localhost:3000/referrer',
				referrerPolicy: 'no-referrer-when-downgrade'
			});

			expect((<Response>response).url).toBe('http://localhost:3000/');
			expect((<Request>(<unknown>request)).referrer).toBe('http://localhost:3000/referrer');
			expect((<Request>(<unknown>request)).referrerPolicy).toBe('no-referrer-when-downgrade');
			expect(page.mainFrame.url).toBe('http://localhost:3000/');
			expect(page.mainFrame.window).not.toBe(oldWindow);
			expect(oldWindow.location.href).toBe('about:blank');
			expect(page.mainFrame.window.location.href).toBe('http://localhost:3000/');
			expect(page.mainFrame.window.document.body.innerHTML).toBe('Test');
		});

		it('Fires "hashchange" without "popstate" when navigating to another fragment.', async () => {
			const browser = new Browser();
			const frame = browser.newPage().mainFrame;
			frame.url = 'https://example.com/';
			const events: string[] = [];
			frame.window.addEventListener('popstate', () => events.push('popstate'));
			frame.window.addEventListener('hashchange', (event) =>
				events.push(`hashchange ${(<HashChangeEvent>event).newURL}`)
			);

			await frame.goto('#first');
			await frame.goto('#second');
			expect(events).toEqual([]);

			await new Promise((resolve) => setTimeout(resolve, 10));
			expect(events).toEqual([
				'hashchange https://example.com/#first',
				'hashchange https://example.com/#second'
			]);

			await browser.close();
		});

		it('Fires "popstate" and then "hashchange" when traversing to another fragment in the same document.', async () => {
			const browser = new Browser();
			const frame = browser.newPage().mainFrame;
			frame.url = 'https://example.com/';
			await frame.goto('#first');
			await new Promise((resolve) => setTimeout(resolve, 10));
			const window = frame.window;
			const events: string[] = [];
			window.addEventListener('popstate', () => events.push('popstate'));
			window.addEventListener('hashchange', (event) =>
				events.push(`hashchange ${(<HashChangeEvent>event).newURL}`)
			);

			await frame.goBack();
			expect(events).toEqual(['popstate']);

			await new Promise((resolve) => setTimeout(resolve, 10));
			expect(events).toEqual(['popstate', 'hashchange https://example.com/']);
			expect(frame.window).toBe(window);

			await browser.close();
		});

		it('Doesn\'t fire "hashchange" when navigating to the current fragment.', async () => {
			const browser = new Browser();
			const frame = browser.newPage().mainFrame;
			frame.url = 'https://example.com/#first';
			const window = frame.window;
			const hashChange = vi.fn();
			window.addEventListener('hashchange', hashChange);

			await frame.goto('#first');
			await new Promise((resolve) => setTimeout(resolve, 10));

			expect(hashChange).not.toHaveBeenCalled();
			expect(window.history.length).toBe(2);
			expect(frame.window).toBe(window);

			await browser.close();
		});

		it('Triggers "beforeContentCallback" before content is loaded into the document', async () => {
			let request: Request | null = null;
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
				this: Fetch
			): Promise<Response> {
				request = (<any>this).request;
				return Promise.resolve(<Response>{
					url: request?.url,
					text: () =>
						new Promise((resolve) => setTimeout(() => resolve('<html><body>Test</body></html>'), 1))
				});
			});

			const browser = new Browser();
			const page = browser.newPage();
			let loadedWindow: BrowserWindow | null = null;
			await page.mainFrame.goto('http://localhost:3000', {
				beforeContentCallback: (window: BrowserWindow) => {
					expect(window.document.body.children.length).toBe(0);
					loadedWindow = window;
				}
			});

			expect(page.mainFrame.url).toBe('http://localhost:3000/');
			expect(page.mainFrame.window.location.href).toBe('http://localhost:3000/');
			expect(page.mainFrame.window.document.body.innerHTML).toBe('Test');
			expect(loadedWindow).toBe(page.mainFrame.window);
		});

		it('Triggers "browser.settings.navigation.beforeContentCallback" before content is loaded into the document', async () => {
			let request: Request | null = null;
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
				this: Fetch
			): Promise<Response> {
				request = (<any>this).request;
				return Promise.resolve(<Response>{
					url: request?.url,
					text: () =>
						new Promise((resolve) => setTimeout(() => resolve('<html><body>Test</body></html>'), 1))
				});
			});

			let loadedWindow: BrowserWindow | null = null;
			const browser = new Browser({
				settings: {
					navigation: {
						beforeContentCallback: (window: BrowserWindow) => {
							expect(window.document.body.children.length).toBe(0);
							loadedWindow = window;
						}
					}
				}
			});
			const page = browser.newPage();
			await page.mainFrame.goto('http://localhost:3000');

			expect(page.mainFrame.url).toBe('http://localhost:3000/');
			expect(page.mainFrame.window.location.href).toBe('http://localhost:3000/');
			expect(page.mainFrame.window.document.body.innerHTML).toBe('Test');
			expect(loadedWindow).toBe(page.mainFrame.window);
		});

		it('Navigates to a URL with "javascript:" as protocol.', async () => {
			const browser = new Browser({
				settings: {
					enableJavaScriptEvaluation: true,
					suppressCodeGenerationFromStringsWarning: true
				}
			});
			const page = browser.newPage();
			const oldWindow = page.mainFrame.window;
			const response = await page.mainFrame.goto('javascript:document.write("test");');

			expect(response).toBeNull();
			expect(page.mainFrame.url).toBe('about:blank');
			expect(page.mainFrame.window).toBe(oldWindow);

			expect(page.mainFrame.window.document.body.innerHTML).toBe('test');
		});

		it('Navigates to a URL with "about:" as protocol.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			const oldWindow = page.mainFrame.window;
			const response = await page.mainFrame.goto('about:blank');

			expect(response).toBeNull();
			expect(page.mainFrame.url).toBe('about:blank');
			expect(page.mainFrame.window).not.toBe(oldWindow);
		});

		describe('Window name', () => {
			const mockResponses = (redirects: { [url: string]: string } = {}): void => {
				vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
					this: Fetch
				): Promise<Response> {
					const url = (<Request>(<any>this).request).url;
					return Promise.resolve(<Response>(<unknown>{
						url: redirects[url] ?? url,
						redirected: !!redirects[url],
						ok: true,
						headers: new Headers(),
						text: () => Promise.resolve('')
					}));
				});
			};

			it('Keeps the window name when the main frame navigates within the same origin.', async () => {
				mockResponses();
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://a.example.com/';
				page.mainFrame.window.name = 'name';

				await page.mainFrame.goto('https://a.example.com/other');

				expect(page.mainFrame.window.name).toBe('name');
				await browser.close();
			});

			it('Clears the window name when the main frame navigates to another origin, and restores it when traversing back.', async () => {
				mockResponses();
				const browser = new Browser();
				const page = browser.newPage();
				await page.mainFrame.goto('https://a.example.com/');
				page.mainFrame.window.name = 'name';

				await page.mainFrame.goto('https://b.example.com/');
				expect(page.mainFrame.window.name).toBe('');

				page.mainFrame.window.name = 'other';
				await page.mainFrame.goBack();
				expect(page.mainFrame.window.name).toBe('name');

				await page.mainFrame.goForward();
				expect(page.mainFrame.window.name).toBe('other');

				await browser.close();
			});

			it('Clears the window name when the main frame is redirected to another origin.', async () => {
				mockResponses({ 'https://a.example.com/redirect': 'https://other.example/' });
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://a.example.com/';
				page.mainFrame.window.name = 'name';

				await page.mainFrame.goto('https://a.example.com/redirect');

				expect(page.mainFrame.url).toBe('https://other.example/');
				expect(page.mainFrame.window.name).toBe('');
				await browser.close();
			});

			it('Keeps the window name when a popup with an opener navigates to another origin.', async () => {
				mockResponses();
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://a.example.com/';
				const popupFrame = BrowserPageFactory.createBlankPage(page.mainFrame).mainFrame;
				popupFrame.window.name = 'name';

				await popupFrame.goto('https://other.example/');

				expect(popupFrame.window.name).toBe('name');
				await browser.close();
			});

			it('Keeps the window name when a child frame navigates to another origin.', async () => {
				mockResponses();
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://a.example.com/';
				const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
				frame.url = 'https://a.example.com/child';
				frame.window.name = 'name';

				await frame.goto('https://other.example/');

				expect(frame.window.name).toBe('name');
				await browser.close();
			});
		});

		describe('Previous window', () => {
			const createPageWithChildFrame = async (): Promise<BrowserPage> => {
				const browser = new Browser({
					settings: {
						enableJavaScriptEvaluation: true,
						suppressCodeGenerationFromStringsWarning: true
					}
				});
				const page = browser.newPage();
				vi.spyOn(Fetch.prototype, 'send').mockImplementation(
					() =>
						new Promise((resolve) =>
							setTimeout(
								() => resolve(new page.mainFrame.window.Response('<body>Victim</body>')),
								10
							)
						)
				);
				page.mainFrame.url = 'https://attacker.example/';
				BrowserFrameFactory.createChildFrame(page.mainFrame);
				return page;
			};

			it('Closes the previous window synchronously when the frame has child frames.', async () => {
				const page = await createPageWithChildFrame();
				const previousWindow = page.mainFrame.window;

				const promise = page.mainFrame.goto('https://victim.example/');

				expect(previousWindow.closed).toBe(true);

				await promise;
				await page.context.browser.close();
			});

			it(`Doesn't let the location of the previous window evaluate a "javascript:" URL in the next document.`, async () => {
				const page = await createPageWithChildFrame();
				const previousLocation = page.mainFrame.window.location;

				previousLocation.href = 'https://victim.example/';
				previousLocation.href = 'javascript:window.injected = document.location.origin';
				await page.waitUntilComplete();

				expect(page.mainFrame.url).toBe('https://victim.example/');
				expect((<any>page.mainFrame.window).injected).toBeUndefined();
				expect(page.mainFrame.document.body.textContent).toBe('Victim');

				await page.context.browser.close();
			});

			it(`Doesn't let the previous window open a "javascript:" URL in the next document.`, async () => {
				const page = await createPageWithChildFrame();
				const previousWindow = page.mainFrame.window;

				previousWindow.location.href = 'https://victim.example/';
				expect(
					previousWindow.open('javascript:window.injected = document.location.origin', '_self')
				).toBeNull();
				await page.waitUntilComplete();

				expect(page.mainFrame.url).toBe('https://victim.example/');
				expect((<any>page.mainFrame.window).injected).toBeUndefined();

				await page.context.browser.close();
			});

			it(`Doesn't let a parent evaluate a "javascript:" URL in a frame that has navigated to another origin, using the location of the previous document.`, async () => {
				const page = await createPageWithChildFrame();
				const frame = page.mainFrame.childFrames[0];
				await frame.goto('https://attacker.example/frame');
				BrowserFrameFactory.createChildFrame(frame);
				const previousLocation = frame.window.location;

				const promise = frame[PropertySymbol.navigator].goto({
					sourceFrame: page.mainFrame,
					url: 'https://victim.example/'
				});
				previousLocation.href = 'javascript:window.injected = document.location.origin';
				await promise;
				await page.waitUntilComplete();

				expect(frame.url).toBe('https://victim.example/');
				expect((<any>frame.window).injected).toBeUndefined();

				await page.context.browser.close();
			});

			it(`Doesn't navigate a frame that is being destroyed.`, async () => {
				const page = await createPageWithChildFrame();
				const frame = page.mainFrame.childFrames[0];
				BrowserFrameFactory.createChildFrame(frame);
				const frameWindow = frame.window;

				const promise = BrowserFrameFactory.destroyFrame(frame);

				expect(await frame.goto('https://victim.example/')).toBeNull();
				expect(frame.window).toBe(frameWindow);

				await promise;
				await page.context.browser.close();
			});
		});

		it('Aborts request if it times out.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			const oldWindow = page.mainFrame.window;
			let error: Error | null = null;
			try {
				await page.mainFrame.goto('http://localhost:9999', {
					timeout: 1
				});
			} catch (e) {
				error = <Error>e;
			}

			expect(error).toEqual(
				new page.mainFrame.window.DOMException(
					'The operation was aborted. Request timed out.',
					DOMExceptionNameEnum.timeoutError
				)
			);

			expect(page.mainFrame.url).toBe('http://localhost:9999/');
			expect(page.mainFrame.window).not.toBe(oldWindow);
			expect(page.mainFrame.window.document.body.innerHTML).toBe('');
		});

		it('Handles error status code in response.', async () => {
			let request: Request | null = null;
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
				this: Fetch
			): Promise<Response> {
				request = (<any>this).request;
				return Promise.resolve(<Response>{
					url: request?.url,
					status: 404,
					statusText: 'Not Found',
					text: () =>
						new Promise((resolve) =>
							setTimeout(() => resolve('<html><body>404 error</body></html>'), 1)
						)
				});
			});

			const browser = new Browser();
			const page = browser.newPage();
			const oldWindow = page.mainFrame.window;
			const response = await page.mainFrame.goto('http://localhost:3000');

			expect(page.mainFrame.url).toBe('http://localhost:3000/');
			expect(page.mainFrame.window).not.toBe(oldWindow);
			expect(page.mainFrame.window.location.href).toBe('http://localhost:3000/');
			expect(page.mainFrame.window.document.body.innerHTML).toBe('404 error');

			expect((<Response>(<unknown>response)).status).toBe(404);
			expect(page.virtualConsolePrinter.readAsString()).toBe(
				'GET http://localhost:3000/ 404 (Not Found)\n'
			);
		});

		it('Handles reject when performing fetch.', async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.reject(new Error('Error'));
			});

			const browser = new Browser();
			const page = browser.newPage();
			const oldWindow = page.mainFrame.window;
			let error: Error | null = null;
			try {
				await page.mainFrame.goto('http://localhost:9999');
			} catch (e) {
				error = <Error>e;
			}

			expect(error).toEqual(new Error('Error'));

			expect(page.mainFrame.url).toBe('http://localhost:9999/');
			expect(page.mainFrame.window).not.toBe(oldWindow);
			expect(page.mainFrame.window.document.body.innerHTML).toBe('');
		});

		it(`Doesn't navigate a child frame with a different origin from its parent if the setting "navigation.crossOriginPolicy" is set to "${BrowserNavigationCrossOriginPolicyEnum.sameOrigin}".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.reject(new Error('Should not be called.'));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						crossOriginPolicy: BrowserNavigationCrossOriginPolicyEnum.sameOrigin
					}
				}
			});
			const page = browser.newPage();
			const childFrame = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const oldWindow = childFrame.window;

			page.mainFrame.url = 'https://github.com';

			const response = await childFrame.goto('http://localhost:9999');

			expect(response).toBeNull();
			expect(childFrame.url).toBe('about:blank');
			expect(childFrame.window === oldWindow).toBe(true);
		});

		it(`Navigates a child frame with the same origin as its parent if the setting "navigation.crossOriginPolicy" is set to "${BrowserNavigationCrossOriginPolicyEnum.sameOrigin}".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.resolve(<Response>(<unknown>{
					text: () => Promise.resolve('Test'),
					headers: new Headers()
				}));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						crossOriginPolicy: BrowserNavigationCrossOriginPolicyEnum.sameOrigin
					}
				}
			});
			const page = browser.newPage();
			const childFrame = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const oldWindow = childFrame.window;

			page.mainFrame.url = 'https://github.com';

			await childFrame.goto('https://github.com/capricorn86/happy-dom');

			expect(childFrame.url).toBe('https://github.com/capricorn86/happy-dom');
			expect(childFrame.window === oldWindow).toBe(false);
		});

		it(`Doesn't navigate a popup with a different origin from its parent if the setting "navigation.crossOriginPolicy" is set to "${BrowserNavigationCrossOriginPolicyEnum.sameOrigin}".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.reject(new Error('Should not be called.'));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						crossOriginPolicy: BrowserNavigationCrossOriginPolicyEnum.sameOrigin
					}
				}
			});
			const page = browser.newPage();
			const childPage = browser.newPage();
			childPage[PropertySymbol.openerFrame] = page.mainFrame;
			page.mainFrame[PropertySymbol.openedPages] = [childPage];
			const oldWindow = childPage.mainFrame.window;

			page.mainFrame.url = 'https://github.com';

			const response = await childPage.mainFrame.goto('http://localhost:9999');

			expect(response).toBeNull();
			expect(childPage.mainFrame.url).toBe('about:blank');
			expect(childPage.mainFrame.window === oldWindow).toBe(true);
		});

		it(`Doesn't navigate a popup opened with "noopener" to a different origin from its creator if the setting "navigation.crossOriginPolicy" is set to "${BrowserNavigationCrossOriginPolicyEnum.sameOrigin}".`, async () => {
			const send = vi.spyOn(Fetch.prototype, 'send');
			const browser = new Browser({
				settings: {
					navigation: {
						crossOriginPolicy: BrowserNavigationCrossOriginPolicyEnum.sameOrigin
					}
				}
			});
			const page = browser.newPage();
			page.mainFrame.url = 'https://github.com';

			page.mainFrame.window.open('http://localhost:9999', '_blank', 'noopener');
			await browser.waitUntilComplete();

			expect(send).not.toHaveBeenCalled();
			expect(browser.defaultContext.pages[1].mainFrame.url).toBe('about:blank');
		});

		it(`Navigates a popup with the same origin as its parent if the setting "navigation.crossOriginPolicy" is set to "${BrowserNavigationCrossOriginPolicyEnum.sameOrigin}".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.resolve(<Response>(<unknown>{
					text: () => Promise.resolve('Test'),
					headers: new Headers()
				}));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						crossOriginPolicy: BrowserNavigationCrossOriginPolicyEnum.sameOrigin
					}
				}
			});
			const page = browser.newPage();
			const childPage = browser.newPage();
			childPage[PropertySymbol.openerFrame] = page.mainFrame;
			page.mainFrame[PropertySymbol.openedPages] = [childPage];
			const oldWindow = childPage.mainFrame.window;

			page.mainFrame.url = 'https://github.com';

			await childPage.mainFrame.goto('https://github.com/capricorn86/happy-dom');

			expect(childPage.mainFrame.url).toBe('https://github.com/capricorn86/happy-dom');
			expect(childPage.mainFrame.window === oldWindow).toBe(false);
		});

		it(`Doesn't navigate from one origin to another if the setting "navigation.crossOriginPolicy" is set to "${BrowserNavigationCrossOriginPolicyEnum.sameOrigin}".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.reject(new Error('Should not be called.'));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						crossOriginPolicy: BrowserNavigationCrossOriginPolicyEnum.sameOrigin
					}
				}
			});
			const page = browser.newPage();
			const oldWindow = page.mainFrame.window;

			page.mainFrame.url = 'https://github.com';

			const response = await page.mainFrame.goto('http://localhost:9999');

			expect(response).toBeNull();
			expect(page.mainFrame.url).toBe('https://github.com/');
			expect(page.mainFrame.window === oldWindow).toBe(true);
		});

		it(`Doesn't navigate a child frame with a different origin from the inherited origin of its "about:blank" parent if the setting "navigation.crossOriginPolicy" is set to "${BrowserNavigationCrossOriginPolicyEnum.sameOrigin}".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.reject(new Error('Should not be called.'));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						crossOriginPolicy: BrowserNavigationCrossOriginPolicyEnum.sameOrigin
					}
				}
			});
			const page = browser.newPage();
			page.mainFrame.url = 'https://github.com';
			const parentFrame = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const childFrame = BrowserFrameFactory.createChildFrame(parentFrame);
			const oldWindow = childFrame.window;

			const response = await childFrame.goto('http://localhost:9999');

			expect(response).toBeNull();
			expect(childFrame.url).toBe('about:blank');
			expect(childFrame.window === oldWindow).toBe(true);
		});

		it(`Navigates a child frame with the same origin as the inherited origin of its "about:blank" parent if the setting "navigation.crossOriginPolicy" is set to "${BrowserNavigationCrossOriginPolicyEnum.sameOrigin}".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.resolve(<Response>(<unknown>{
					text: () => Promise.resolve('Test'),
					headers: new Headers()
				}));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						crossOriginPolicy: BrowserNavigationCrossOriginPolicyEnum.sameOrigin
					}
				}
			});
			const page = browser.newPage();
			page.mainFrame.url = 'https://github.com';
			const parentFrame = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const childFrame = BrowserFrameFactory.createChildFrame(parentFrame);

			await childFrame.goto('https://github.com/capricorn86/happy-dom');

			expect(childFrame.url).toBe('https://github.com/capricorn86/happy-dom');
		});

		it(`Doesn't navigate a child frame of a "data:" parent if the setting "navigation.crossOriginPolicy" is set to "${BrowserNavigationCrossOriginPolicyEnum.sameOrigin}".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.reject(new Error('Should not be called.'));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						crossOriginPolicy: BrowserNavigationCrossOriginPolicyEnum.sameOrigin
					}
				}
			});
			const page = browser.newPage();
			page.mainFrame.url = 'https://github.com';
			const parentFrame = BrowserFrameFactory.createChildFrame(page.mainFrame);
			parentFrame.url = 'data:text/html,test';
			const childFrame = BrowserFrameFactory.createChildFrame(parentFrame);

			const response = await childFrame.goto('https://github.com/capricorn86/happy-dom');

			expect(response).toBeNull();
			expect(childFrame.url).toBe('about:blank');
		});

		it(`Doesn't navigate a child frame to "http" when its "about:blank" parent has inherited an "https" origin and the setting "navigation.crossOriginPolicy" is set to "${BrowserNavigationCrossOriginPolicyEnum.strictOrigin}".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.reject(new Error('Should not be called.'));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						crossOriginPolicy: BrowserNavigationCrossOriginPolicyEnum.strictOrigin
					}
				}
			});
			const page = browser.newPage();
			page.mainFrame.url = 'https://github.com';
			const parentFrame = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const childFrame = BrowserFrameFactory.createChildFrame(parentFrame);

			const response = await childFrame.goto('http://github.com/capricorn86/happy-dom');

			expect(response).toBeNull();
			expect(childFrame.url).toBe('about:blank');
		});

		it(`Navigates from "http" to "https" if the setting "navigation.crossOriginPolicy" is set to "${BrowserNavigationCrossOriginPolicyEnum.strictOrigin}".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.resolve(<Response>(<unknown>{
					text: () => Promise.resolve('Test'),
					headers: new Headers()
				}));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						crossOriginPolicy: BrowserNavigationCrossOriginPolicyEnum.strictOrigin
					}
				}
			});
			const page = browser.newPage();
			const childPage = browser.newPage();
			childPage[PropertySymbol.openerFrame] = page.mainFrame;
			page.mainFrame[PropertySymbol.openedPages] = [childPage];
			const oldWindow = childPage.mainFrame.window;

			page.mainFrame.url = 'http://github.com';

			await childPage.mainFrame.goto('https://github.com/capricorn86/happy-dom');

			expect(childPage.mainFrame.url).toBe('https://github.com/capricorn86/happy-dom');
			expect(childPage.mainFrame.window === oldWindow).toBe(false);
		});

		it(`Navigates from "https" to "https" if the setting "navigation.crossOriginPolicy" is set to "${BrowserNavigationCrossOriginPolicyEnum.strictOrigin}".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.resolve(<Response>(<unknown>{
					text: () => Promise.resolve('Test'),
					headers: new Headers()
				}));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						crossOriginPolicy: BrowserNavigationCrossOriginPolicyEnum.strictOrigin
					}
				}
			});
			const page = browser.newPage();
			const childPage = browser.newPage();
			childPage[PropertySymbol.openerFrame] = page.mainFrame;
			page.mainFrame[PropertySymbol.openedPages] = [childPage];
			const oldWindow = childPage.mainFrame.window;

			page.mainFrame.url = 'https://github.com';

			await childPage.mainFrame.goto('https://github.com/capricorn86/happy-dom');

			expect(childPage.mainFrame.url).toBe('https://github.com/capricorn86/happy-dom');
			expect(childPage.mainFrame.window === oldWindow).toBe(false);
		});

		it(`Navigates from "about" to "http" if the setting "navigation.crossOriginPolicy" is set to "${BrowserNavigationCrossOriginPolicyEnum.strictOrigin}".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.resolve(<Response>(<unknown>{
					text: () => Promise.resolve('Test'),
					headers: new Headers()
				}));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						crossOriginPolicy: BrowserNavigationCrossOriginPolicyEnum.strictOrigin
					}
				}
			});
			const page = browser.newPage();
			const childPage = browser.newPage();
			childPage[PropertySymbol.openerFrame] = page.mainFrame;
			page.mainFrame[PropertySymbol.openedPages] = [childPage];
			const oldWindow = childPage.mainFrame.window;

			await childPage.mainFrame.goto('http://github.com/capricorn86/happy-dom');

			expect(childPage.mainFrame.url).toBe('http://github.com/capricorn86/happy-dom');
			expect(childPage.mainFrame.window === oldWindow).toBe(false);
		});

		it(`Navigates from "https" to "about" if the setting "navigation.crossOriginPolicy" is set to "${BrowserNavigationCrossOriginPolicyEnum.strictOrigin}".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.resolve(<Response>(<unknown>{
					text: () => Promise.resolve('Test'),
					headers: new Headers()
				}));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						crossOriginPolicy: BrowserNavigationCrossOriginPolicyEnum.strictOrigin
					}
				}
			});
			const page = browser.newPage();
			const childPage = browser.newPage();
			childPage[PropertySymbol.openerFrame] = page.mainFrame;
			page.mainFrame[PropertySymbol.openedPages] = [childPage];
			const oldWindow = childPage.mainFrame.window;

			page.mainFrame.url = 'https://github.com';

			await childPage.mainFrame.goto('about:blank');

			expect(childPage.mainFrame.url).toBe('about:blank');
			expect(childPage.mainFrame.window === oldWindow).toBe(false);
		});

		it(`Doesn't navigate from "https" to "http" if the setting "navigation.crossOriginPolicy" is set to "${BrowserNavigationCrossOriginPolicyEnum.strictOrigin}".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.reject(new Error('Should not be called.'));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						crossOriginPolicy: BrowserNavigationCrossOriginPolicyEnum.strictOrigin
					}
				}
			});
			const page = browser.newPage();
			const oldWindow = page.mainFrame.window;

			page.mainFrame.url = 'https://github.com';

			const response = await page.mainFrame.goto('http://github.com/capricorn86/happy-dom');

			expect(response).toBeNull();
			expect(page.mainFrame.url).toBe('https://github.com/');
			expect(page.mainFrame.window === oldWindow).toBe(true);
		});

		it(`Navigates child frames if the setting "navigation.disableChildFrameNavigation" is set to "false".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.resolve(<Response>(<unknown>{
					text: () => Promise.resolve('Test'),
					headers: new Headers()
				}));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						disableChildFrameNavigation: false,
						disableFallbackToSetURL: true
					}
				}
			});
			const page = browser.newPage();
			const childFrame = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const oldWindow = childFrame.window;

			await childFrame.goto('http://localhost:9999');

			expect(childFrame.url).toBe('http://localhost:9999/');
			expect(childFrame.window === oldWindow).toBe(false);
		});

		it(`Doesn't navigate child frames if the setting "navigation.disableChildFrameNavigation" is set to "true".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.reject(new Error('Should not be called.'));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						disableChildFrameNavigation: true,
						disableFallbackToSetURL: true
					}
				}
			});
			const page = browser.newPage();
			const childFrame = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const oldWindow = childFrame.window;

			const response = await childFrame.goto('http://localhost:9999');

			expect(response).toBeNull();
			expect(childFrame.url).toBe('about:blank');
			expect(childFrame.window === oldWindow).toBe(true);
		});

		it(`Navigates child pages if the setting "navigation.disableChildPageNavigation" is set to "false".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.resolve(<Response>(<unknown>{
					text: () => Promise.resolve('Test'),
					headers: new Headers()
				}));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						disableChildPageNavigation: false,
						disableFallbackToSetURL: true
					}
				}
			});
			const page = browser.newPage();
			const childPage = browser.newPage();
			childPage[PropertySymbol.openerFrame] = page.mainFrame;
			page.mainFrame[PropertySymbol.openedPages] = [childPage];
			const oldWindow = childPage.mainFrame.window;

			await childPage.mainFrame.goto('http://localhost:9999');

			expect(childPage.mainFrame.url).toBe('http://localhost:9999/');
			expect(childPage.mainFrame.window === oldWindow).toBe(false);
		});

		it(`Doesn't navigate child pages if the setting "navigation.disableChildPageNavigation" is set to "true".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.reject(new Error('Should not be called.'));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						disableChildPageNavigation: true,
						disableFallbackToSetURL: true
					}
				}
			});
			const page = browser.newPage();
			const childPage = browser.newPage();
			childPage[PropertySymbol.openerFrame] = page.mainFrame;
			page.mainFrame[PropertySymbol.openedPages] = [childPage];
			const oldWindow = childPage.mainFrame.window;

			const response = await childPage.mainFrame.goto('http://localhost:9999');

			expect(response).toBeNull();
			expect(childPage.mainFrame.url).toBe('about:blank');
			expect(childPage.mainFrame.window === oldWindow).toBe(true);
		});

		it(`Doesn't navigate child pages opened with "noopener" if the setting "navigation.disableChildPageNavigation" is set to "true".`, async () => {
			const send = vi.spyOn(Fetch.prototype, 'send');
			const browser = new Browser({
				settings: {
					navigation: {
						disableChildPageNavigation: true
					}
				}
			});
			const page = browser.newPage();

			page.mainFrame.window.open('http://localhost:9999', '_blank', 'noopener');
			await browser.waitUntilComplete();

			expect(send).not.toHaveBeenCalled();
			expect(browser.defaultContext.pages[1].mainFrame.url).toBe('about:blank');
		});

		it(`Doesn't navigate the main frame if the setting "navigation.disableMainFrameNavigation" is set to "true".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.reject(new Error('Should not be called.'));
			});

			const browser = new Browser({
				settings: {
					navigation: {
						disableMainFrameNavigation: true,
						disableFallbackToSetURL: true
					}
				}
			});
			const page = browser.newPage();
			const oldWindow = page.mainFrame.window;

			await page.mainFrame.goto('http://localhost:9999');

			expect(page.mainFrame.url).toBe('about:blank');
			expect(page.mainFrame.window === oldWindow).toBe(true);
		});

		it(`Navigates the main frame if the setting "navigation.disableMainFrameNavigation" is set to "false".`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.resolve(<Response>{
					text: () => Promise.resolve('Test')
				});
			});

			const browser = new Browser({
				settings: {
					navigation: {
						disableMainFrameNavigation: false,
						disableFallbackToSetURL: true
					}
				}
			});
			const page = browser.newPage();
			const oldWindow = page.mainFrame.window;

			await page.mainFrame.goto('http://localhost:9999');

			expect(page.mainFrame.url).toBe('http://localhost:9999/');
			expect(page.mainFrame.window === oldWindow).toBe(false);
		});

		it('Sets the correct location after being redirected.', async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.resolve(<Response>{
					status: 200,
					url: 'http://localhost:3000/redirected/',
					text: () => Promise.resolve('<b>Redirected</b>')
				});
			});

			const browser = new Browser();
			const page = browser.newPage();

			await page.mainFrame.goto('http://localhost:3000');

			expect(page.mainFrame.content).toBe(
				'<html><head></head><body><b>Redirected</b></body></html>'
			);
			expect(page.mainFrame.url).toBe('http://localhost:3000/redirected/');
		});

		it('Navigates to a virtual server page.', async () => {
			const browser = new Browser({
				settings: {
					enableJavaScriptEvaluation: true,
					enableCSSFileLoading: true,
					suppressCodeGenerationFromStringsWarning: true,
					fetch: {
						virtualServers: [
							{
								url: /https:\/\/example\.com\/[a-z]{2}\/[a-z]{2}\//,
								directory: './test/fetch/virtual-server'
							}
						]
					}
				}
			});
			const page = browser.newPage();

			await page.mainFrame.goto('https://example.com/sv/se/');

			await page.mainFrame.waitUntilComplete();

			expect(page.mainFrame.url).toBe('https://example.com/sv/se/');
			expect(page.mainFrame.content).toBe(`<html><head>
    <title>Virtual Server</title>
    <script src="js/async.js" async=""></script>
    <link rel="stylesheet" href="css/style.css">
</head>

<body>
    <div id="async-1">true</div>
    <div id="async-2">true</div>
    <div id="sync">true</div>
    <script src="js/sync.js"></script>


</body></html>`);
			expect(
				page.mainFrame.window.getComputedStyle(page.mainFrame.document.body).backgroundColor
			).toBe('red');
		});

		it('Navigates using hash.', async () => {
			const browser = new Browser();
			const page = browser.newPage();

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.resolve(<Response>{
					text: () =>
						new Promise((resolve) => setTimeout(() => resolve('<html><body>Test</body></html>'), 1))
				});
			});

			await page.mainFrame.goto('http://localhost:3000');

			expect(page.mainFrame.url).toBe('http://localhost:3000/');

			const window = page.mainFrame.window;
			let hashChangeEvent: HashChangeEvent | null = null;

			window.addEventListener('hashchange', (event) => {
				hashChangeEvent = <HashChangeEvent>event;
			});

			await page.mainFrame.goto('http://localhost:3000/#test');
			await new Promise((resolve) => setTimeout(resolve, 10));

			expect(hashChangeEvent!.oldURL).toBe('http://localhost:3000/');
			expect(hashChangeEvent!.newURL).toBe('http://localhost:3000/#test');
			expect(page.mainFrame.url).toBe('http://localhost:3000/#test');
			expect(window).toBe(page.mainFrame.window);
		});
	});

	describe('goBack()', () => {
		it('Navigates back in history.', async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
				this: Fetch
			): Promise<Response> {
				return Promise.resolve(<Response>{
					status: 200,
					text: () =>
						new Promise((resolve) =>
							setTimeout(
								() =>
									resolve(
										(<any>this).request.url === 'http://localhost:3000/'
											? '<a href="http://localhost:3000/navigated/">'
											: '<b>Navigated</b>'
									),
								10
							)
						)
				});
			});

			const browser = new Browser();
			const page = browser.newPage();

			await page.mainFrame.goto('http://localhost:3000', {
				referrer: 'http://localhost:3000/referrer',
				referrerPolicy: 'no-referrer-when-downgrade'
			});

			page.mainFrame.document.querySelector('a')?.click();

			await page.mainFrame.waitForNavigation();

			expect(page.mainFrame.document.querySelector('b')?.textContent).toBe('Navigated');

			const result1 = await page.mainFrame.goBack();

			expect(result1?.status).toBe(200);
			expect(page.mainFrame.url).toBe('http://localhost:3000/');
			expect(page.mainFrame.window.document.body.innerHTML).toBe(
				'<a href="http://localhost:3000/navigated/"></a>'
			);

			await page.mainFrame.goBack();

			expect(page.mainFrame.url).toBe('about:blank');
			expect(page.mainFrame.window.document.body.innerHTML).toBe('');

			const result2 = await page.mainFrame.goBack();

			expect(result2).toBeNull();
			expect(page.mainFrame.url).toBe('about:blank');
		});
	});

	describe('goForward()', () => {
		it('Navigates forward in history.', async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
				this: Fetch
			): Promise<Response> {
				return Promise.resolve(<Response>{
					status: 200,
					text: () =>
						new Promise((resolve) =>
							setTimeout(
								() =>
									resolve(
										(<any>this).request.url === 'http://localhost:3000/'
											? '<a href="http://localhost:3000/navigated/">'
											: '<b>Navigated</b>'
									),
								10
							)
						)
				});
			});

			const browser = new Browser();
			const page = browser.newPage();

			await page.mainFrame.goto('http://localhost:3000', {
				referrer: 'http://localhost:3000/referrer',
				referrerPolicy: 'no-referrer-when-downgrade'
			});

			page.mainFrame.document.querySelector('a')?.click();

			await page.mainFrame.waitForNavigation();

			expect(page.mainFrame.document.querySelector('b')?.textContent).toBe('Navigated');

			const result1 = await page.mainFrame.goBack();

			expect(result1?.status).toBe(200);

			expect(page.mainFrame.url).toBe('http://localhost:3000/');
			expect(page.mainFrame.window.document.body.innerHTML).toBe(
				'<a href="http://localhost:3000/navigated/"></a>'
			);

			await page.mainFrame.goForward();

			expect(page.mainFrame.url).toBe('http://localhost:3000/navigated/');
			expect(page.mainFrame.window.document.body.innerHTML).toBe('<b>Navigated</b>');

			const result2 = await page.mainFrame.goForward();

			expect(result2).toBeNull();
			expect(page.mainFrame.url).toBe('http://localhost:3000/navigated/');
		});
	});

	describe('goSteps()', () => {
		it('Navigates a delta in history.', async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
				this: Fetch
			): Promise<Response> {
				return Promise.resolve(<Response>{
					status: 200,
					text: () =>
						new Promise((resolve) =>
							setTimeout(
								() =>
									resolve(
										(<any>this).request.url === 'http://localhost:3000/'
											? '<a href="http://localhost:3000/navigated/">'
											: '<b>Navigated</b>'
									),
								10
							)
						)
				});
			});

			const browser = new Browser();
			const page = browser.newPage();

			await page.mainFrame.goto('http://localhost:3000', {
				referrer: 'http://localhost:3000/referrer',
				referrerPolicy: 'no-referrer-when-downgrade'
			});

			page.mainFrame.document.querySelector('a')?.click();

			await page.mainFrame.waitForNavigation();

			expect(page.mainFrame.document.querySelector('b')?.textContent).toBe('Navigated');

			const result1 = await page.mainFrame.goSteps(-2);

			expect(result1).toBeNull();
			expect(page.mainFrame.url).toBe('about:blank');
			expect(page.mainFrame.window.document.body.innerHTML).toBe('');

			const result2 = await page.mainFrame.goSteps(1);

			expect(result2?.status).toBe(200);
			expect(page.mainFrame.url).toBe('http://localhost:3000/');
			expect(page.mainFrame.window.document.body.innerHTML).toBe(
				'<a href="http://localhost:3000/navigated/"></a>'
			);

			await page.mainFrame.goSteps(-1);
			await page.mainFrame.goSteps(2);

			expect(page.mainFrame.url).toBe('http://localhost:3000/navigated/');
			expect(page.mainFrame.window.document.body.innerHTML).toBe('<b>Navigated</b>');

			const result3 = await page.mainFrame.goSteps(1);

			expect(result3).toBeNull();
			expect(page.mainFrame.url).toBe('http://localhost:3000/navigated/');
		});

		describe('History document isolation', () => {
			const firstURL = 'data:text/html,<body>First</body>';
			const secondURL = 'data:text/html,<body>Second</body>';

			const createDataHistory = async (
				nextURL = secondURL
			): Promise<{
				browser: Browser;
				frame: IBrowserFrame;
			}> => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://parent.example/';
				const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
				await frame.goto(firstURL, { referrer: page.mainFrame.url });
				frame.window.history.pushState({ page: 'first' }, '', firstURL + '#state');
				await frame.goto(nextURL, { referrer: page.mainFrame.url });
				frame.window.history.pushState({ page: 'second' }, '', nextURL + '#state');
				return { browser, frame };
			};

			const createHTTPHistory = async (): Promise<{
				browser: Browser;
				frame: IBrowserFrame;
				requests: string[];
			}> => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://parent.example/';
				const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
				const requests: string[] = [];

				vi.spyOn(Fetch.prototype, 'send').mockImplementation(async () => {
					requests.push(frame.url);
					return Object.defineProperty(new frame.window.Response('<body>Loaded</body>'), 'url', {
						value: frame.url
					});
				});

				await frame.goto('https://parent.example/initial', { referrer: page.mainFrame.url });
				frame.window.history.pushState({ page: 'one' }, '', '/one');
				frame.window.history.pushState({ page: 'two' }, '', '/two');
				return { browser, frame, requests };
			};

			it('Reloads a restored document once and reuses it for its other state entries.', async () => {
				const { browser, frame, requests } = await createHTTPHistory();
				await frame.goto('https://parent.example/other');
				const previousWindow = frame.window;

				await frame.goBack();

				expect(frame.window === previousWindow).toBe(false);
				expect(frame.url).toBe('https://parent.example/two');
				expect(frame[PropertySymbol.history].currentItem.documentState.url).toBe(
					'https://parent.example/two'
				);
				expect(frame.window.history.state).toEqual({ page: 'two' });
				const restoredWindow = frame.window;
				frame.document.body.textContent = 'Live state';
				const popState = vi.fn();
				frame.window.addEventListener('popstate', popState);

				await frame.goBack();
				expect(frame.url).toBe('https://parent.example/one');
				expect(frame.window.history.state).toEqual({ page: 'one' });
				await frame.goBack();
				expect(frame.url).toBe('https://parent.example/initial');
				expect(frame.window.history.state).toBeNull();
				await frame.goSteps(2);
				expect(frame.url).toBe('https://parent.example/two');
				expect(frame.window.history.state).toEqual({ page: 'two' });

				expect(frame.window === restoredWindow).toBe(true);
				expect(frame.document.body.textContent).toBe('Live state');
				expect(frame[PropertySymbol.history].currentItem.documentState.url).toBe(
					'https://parent.example/two'
				);
				expect(popState).toHaveBeenCalledTimes(3);
				expect(requests).toEqual([
					'https://parent.example/initial',
					'https://parent.example/other',
					'https://parent.example/two'
				]);
				await browser.close();
			});

			it('Uses the referrer of the restored entry and not the URL of the current document when traversing.', async () => {
				const browser = new Browser();
				const page = browser.newPage();
				page.mainFrame.url = 'https://parent.example/';
				const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
				const referrers: string[] = [];

				vi.spyOn(Fetch.prototype, 'send').mockImplementation(async function (this: Fetch) {
					referrers.push((<Request>(<any>this).request).referrer);
					return Object.defineProperty(new frame.window.Response('<body>Loaded</body>'), 'url', {
						value: frame.url
					});
				});

				await frame.goto('https://parent.example/initial', {
					referrer: 'https://parent.example/',
					referrerPolicy: 'unsafe-url'
				});
				await frame.goto('https://parent.example/secret?token=123', {
					referrer: 'https://parent.example/initial',
					referrerPolicy: 'unsafe-url'
				});
				await frame.goBack();

				expect(frame.url).toBe('https://parent.example/initial');
				expect(referrers).toEqual([
					'https://parent.example/',
					'https://parent.example/initial',
					'https://parent.example/'
				]);
				expect(frame.document.referrer).toBe('https://parent.example/');

				await frame.reload();

				expect(referrers.at(-1)).toBe('https://parent.example/');
				expect(frame.document.referrer).toBe('https://parent.example/');

				await browser.close();
			});

			it('Keeps earlier and later state entries in the same document after reload.', async () => {
				const { browser, frame, requests } = await createHTTPHistory();
				await frame.goBack();
				const previousWindow = frame.window;

				await frame.reload();

				expect(frame.window === previousWindow).toBe(false);
				expect(frame.window.history.state).toEqual({ page: 'one' });
				const reloadedWindow = frame.window;
				frame.document.body.textContent = 'Live state';
				const popState = vi.fn();
				frame.window.addEventListener('popstate', popState);

				await frame.goBack();
				expect(frame.url).toBe('https://parent.example/initial');
				await frame.goSteps(2);
				expect(frame.url).toBe('https://parent.example/two');
				expect(frame.window.history.state).toEqual({ page: 'two' });

				expect(frame.window === reloadedWindow).toBe(true);
				expect(frame.document.body.textContent).toBe('Live state');
				expect(frame[PropertySymbol.history].currentItem.documentState.url).toBe(
					'https://parent.example/one'
				);
				expect(popState).toHaveBeenCalledTimes(2);
				expect(requests).toEqual(['https://parent.example/initial', 'https://parent.example/one']);
				await browser.close();
			});

			it('Preserves document boundaries when restoring a replaced state entry.', async () => {
				const { browser, frame, requests } = await createHTTPHistory();
				frame.window.history.replaceState({ page: 'replaced' }, '', '/replacement');
				await frame.goto('https://parent.example/other');

				await frame.goBack();

				const restoredWindow = frame.window;
				expect(frame.url).toBe('https://parent.example/replacement');
				expect(frame.window.history.state).toEqual({ page: 'replaced' });
				await frame.goBack();
				expect(frame.url).toBe('https://parent.example/one');
				await frame.goForward();

				expect(frame.window === restoredWindow).toBe(true);
				expect(frame.url).toBe('https://parent.example/replacement');
				expect(frame[PropertySymbol.history].currentItem.documentState.url).toBe(
					'https://parent.example/replacement'
				);
				expect(frame.window.history.state).toEqual({ page: 'replaced' });
				expect(requests).toEqual([
					'https://parent.example/initial',
					'https://parent.example/other',
					'https://parent.example/replacement'
				]);
				await browser.close();
			});

			it('Separates a redirected state entry from the entries on both sides of it.', async () => {
				const { browser, frame } = await createHTTPHistory();
				await frame.goto('https://parent.example/other');
				vi.mocked(Fetch.prototype.send).mockResolvedValueOnce(
					Object.defineProperties(new frame.window.Response('<body>Redirected</body>'), {
						url: { value: 'https://parent.example/final' },
						redirected: { value: true }
					})
				);

				await frame.goSteps(-2);

				const redirectedWindow = frame.window;
				expect(frame.url).toBe('https://parent.example/final');
				expect(frame[PropertySymbol.history].currentItem.documentState.url).toBe(
					'https://parent.example/final'
				);
				expect(frame.window.history.state).toBeNull();
				await frame.goForward();
				expect(frame.window === redirectedWindow).toBe(false);
				expect(frame.url).toBe('https://parent.example/two');
				expect(frame[PropertySymbol.history].currentItem.documentState.url).toBe(
					'https://parent.example/two'
				);
				expect(frame.window.history.state).toEqual({ page: 'two' });
				const nextWindow = frame.window;
				await frame.goBack();
				expect(frame.window === nextWindow).toBe(false);
				expect(frame.url).toBe('https://parent.example/final');
				const previousWindow = frame.window;
				await frame.goBack();
				expect(frame.window === previousWindow).toBe(false);
				expect(frame.url).toBe('https://parent.example/initial');
				expect(frame[PropertySymbol.history].currentItem.documentState.url).toBe(
					'https://parent.example/initial'
				);
				await browser.close();
			});

			it('Reloads the next state entry after a cross-origin redirect during traversal.', async () => {
				const { browser, frame } = await createHTTPHistory();
				await frame.goto('https://parent.example/other');
				vi.mocked(Fetch.prototype.send).mockResolvedValueOnce(
					Object.defineProperties(new frame.window.Response('<body>Redirected</body>'), {
						url: { value: 'https://other.example/final' },
						redirected: { value: true }
					})
				);

				await frame.goSteps(-2);

				const redirectedWindow = frame.window;
				expect(frame.window.location.origin).toBe('https://other.example');
				expect(frame[PropertySymbol.history].currentItem.documentState.url).toBe(
					'https://other.example/final'
				);
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.parent)).toBe(
					true
				);
				expect(frame.window.history.state).toBeNull();

				await frame.goForward();

				expect(frame.window === redirectedWindow).toBe(false);
				expect(frame.document.body.textContent).toBe('Loaded');
				expect(frame.window.location.origin).toBe('https://parent.example');
				expect(frame[PropertySymbol.history].currentItem.documentState.url).toBe(
					'https://parent.example/two'
				);
				expect(frame.window.parent.document).toBe(frame.parentFrame?.document);
				expect(frame.window.history.state).toEqual({ page: 'two' });
				await browser.close();
			});

			it('Separates a reloaded state entry even when a redirect ends at the original URL.', async () => {
				const { browser, frame } = await createHTTPHistory();
				await frame.goBack();
				vi.mocked(Fetch.prototype.send).mockResolvedValueOnce(
					Object.defineProperties(new frame.window.Response('<body>Redirected</body>'), {
						url: { value: frame.url },
						redirected: { value: true }
					})
				);

				await frame.reload();

				const redirectedWindow = frame.window;
				expect(frame.url).toBe('https://parent.example/one');
				expect(frame.window.history.state).toBeNull();
				await frame.goForward();
				expect(frame.window === redirectedWindow).toBe(false);
				expect(frame.url).toBe('https://parent.example/two');
				expect(frame.window.history.state).toEqual({ page: 'two' });
				await browser.close();
			});

			it(`Keeps the current document when the setting "navigation.crossOriginPolicy" blocks traversal to another origin.`, async () => {
				const { browser, frame } = await createHTTPHistory();
				browser.settings.navigation.crossOriginPolicy =
					BrowserNavigationCrossOriginPolicyEnum.sameOrigin;
				vi.mocked(Fetch.prototype.send).mockResolvedValueOnce(
					Object.defineProperties(new frame.window.Response('<body>Redirected</body>'), {
						url: { value: 'https://other.example/final' },
						redirected: { value: true }
					})
				);
				await frame.goto('https://parent.example/redirect');
				expect(frame[PropertySymbol.history].currentItem.documentState.url).toBe(
					'https://other.example/final'
				);
				await frame.goto('https://parent.example/next');
				const currentWindow = frame.window;

				await frame.goBack();

				expect(frame.window === currentWindow).toBe(true);
				expect(frame.url).toBe('https://parent.example/next');
				expect(frame[PropertySymbol.history].currentItem.documentState.url).toBe(
					'https://parent.example/next'
				);
				expect(frame.window.parent.document).toBe(frame.parentFrame?.document);
				await browser.close();
			});

			it('Loads the previous data document when going back across a document boundary.', async () => {
				const { browser, frame } = await createDataHistory();
				await frame.goBack();
				const previousWindow = frame.window;

				await frame.goBack();

				expect(frame.window === previousWindow).toBe(false);
				expect(frame.url).toBe(firstURL + '#state');
				expect(frame.document.body.textContent).toBe('First');
				expect(frame.window.history.state).toEqual({ page: 'first' });
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.parent)).toBe(
					true
				);
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.top)).toBe(true);
				await browser.close();
			});

			it('Loads the next data document when going forward across a document boundary.', async () => {
				const { browser, frame } = await createDataHistory();
				await frame.goBack();
				await frame.goBack();
				const previousWindow = frame.window;

				await frame.goForward();

				expect(frame.window === previousWindow).toBe(false);
				expect(frame.url).toBe(secondURL);
				expect(frame.document.body.textContent).toBe('Second');
				expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.parent)).toBe(
					true
				);
				await browser.close();
			});

			it('Loads the target data document when going multiple steps back.', async () => {
				const { browser, frame } = await createDataHistory();
				const previousWindow = frame.window;

				await frame.goSteps(-2);

				expect(frame.window === previousWindow).toBe(false);
				expect(frame.url).toBe(firstURL + '#state');
				expect(frame.document.body.textContent).toBe('First');
				await browser.close();
			});

			it('Loads the target data document when going multiple steps forward.', async () => {
				const { browser, frame } = await createDataHistory();
				await frame.goSteps(-2);
				const previousWindow = frame.window;

				await frame.goSteps(2);

				expect(frame.window === previousWindow).toBe(false);
				expect(frame.url).toBe(secondURL + '#state');
				expect(frame.document.body.textContent).toBe('Second');
				await browser.close();
			});

			it('Loads a different document when going a single step across a document boundary.', async () => {
				const { browser, frame } = await createDataHistory();
				await frame.goSteps(-2);
				const previousWindow = frame.window;

				await frame.goSteps(1);

				expect(frame.window === previousWindow).toBe(false);
				expect(frame.url).toBe(secondURL);
				expect(frame.document.body.textContent).toBe('Second');
				await browser.close();
			});

			it('Loads a different document even when both navigations used the same data URL.', async () => {
				const { browser, frame } = await createDataHistory(firstURL);
				await frame.goBack();
				const previousWindow = frame.window;

				await frame.goBack();

				expect(frame.window === previousWindow).toBe(false);
				expect(frame.url).toBe(firstURL + '#state');
				expect(frame.window.history.state).toEqual({ page: 'first' });
				await browser.close();
			});

			it('Keeps the window when traversing state and hash entries within a data document.', async () => {
				const { browser, frame } = await createDataHistory();
				const previousWindow = frame.window;
				frame.window.history.replaceState({ page: 'replaced' }, '', secondURL + '#replaced');
				frame.window.location.hash = '#hash';
				await frame.goto(secondURL + '#next');
				let popStateCount = 0;
				frame.window.addEventListener('popstate', () => popStateCount++);

				await frame.goSteps(-2);
				expect(frame.url).toBe(secondURL + '#replaced');
				expect(frame.window.history.state).toEqual({ page: 'replaced' });
				await frame.goForward();
				expect(frame.url).toBe(secondURL + '#hash');
				await frame.goBack();
				expect(frame.url).toBe(secondURL + '#replaced');
				await frame.goSteps(2);
				expect(frame.url).toBe(secondURL + '#next');

				expect(frame.window).toBe(previousWindow);
				expect(frame.document.body.textContent).toBe('Second');
				expect(popStateCount).toBe(4);
				await browser.close();
			});
		});

		it('Ignores the response of a navigation that is superseded by a history traversal.', async () => {
			let resolveSlowResponse: () => void = () => {};
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
				this: Fetch
			): Promise<Response> {
				const url = (<Request>(<any>this).request).url;
				if (url === 'https://slow.example/') {
					return new Promise((resolve) => {
						resolveSlowResponse = () =>
							resolve(<Response>(<unknown>{
								url: 'https://redirected.example/',
								redirected: true,
								ok: true,
								headers: new Headers(),
								text: () => Promise.resolve('<body>Slow</body>')
							}));
					});
				}
				return Promise.resolve(<Response>(<unknown>{
					url,
					ok: true,
					headers: new Headers(),
					text: () => Promise.resolve('<body>Fast</body>')
				}));
			});

			const browser = new Browser();
			const page = browser.newPage();
			const frame = page.mainFrame;

			await frame.goto('https://fast.example/');
			const slowNavigation = frame.goto('https://slow.example/');
			await frame.goBack();
			const traversedWindow = frame.window;

			resolveSlowResponse();

			expect(await slowNavigation).toBeNull();
			expect(frame.window).toBe(traversedWindow);
			expect(frame.url).toBe('https://fast.example/');
			expect(frame.document.body.textContent).toBe('Fast');
			expect(frame[PropertySymbol.history].items.map((item) => item.url)).toEqual([
				'about:blank',
				'https://fast.example/',
				'https://slow.example/'
			]);
			expect(frame[PropertySymbol.history].currentItem.url).toBe('https://fast.example/');

			await browser.close();
		});
	});

	describe('reload()', () => {
		it('Reloads the frame.', async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.resolve(<Response>{
					status: 200,
					text: () => new Promise((resolve) => setTimeout(() => resolve('Test'), 1))
				});
			});

			const browser = new Browser();
			const page = browser.newPage();

			await page.mainFrame.goto('http://localhost:3000');

			expect(page.mainFrame.document.body.innerHTML).toBe('Test');

			const result1 = await page.mainFrame.reload();

			expect(result1?.status).toBe(200);

			expect(page.mainFrame.url).toBe('http://localhost:3000/');
			expect(page.mainFrame.window.document.body.innerHTML).toBe('Test');
		});
	});
});
