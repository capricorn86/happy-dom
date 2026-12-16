import Browser from '../../src/browser/Browser';
import BrowserFrame from '../../src/browser/BrowserFrame';
import BrowserWindow from '../../src/window/BrowserWindow';
import VirtualConsolePrinter from '../../src/console/VirtualConsolePrinter';
import VirtualConsole from '../../src/console/VirtualConsole';
import type Response from '../../src/fetch/Response';
import { describe, it, expect, afterEach, vi } from 'vitest';
import type IGoToOptions from '../../src/browser/types/IGoToOptions';
import BrowserFrameFactory from '../../src/browser/utilities/BrowserFrameFactory';
import Event from '../../src/event/Event';
import * as PropertySymbol from '../../src/PropertySymbol';
import Fetch from '../../src/fetch/Fetch';

describe('BrowserPage', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe('get virtualConsolePrinter()', () => {
		it('Returns the virtual console printer.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			expect(page.virtualConsolePrinter).toBeInstanceOf(VirtualConsolePrinter);
		});
	});

	describe('get mainFrame()', () => {
		it('Returns the mainFrame.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			expect(page.mainFrame).toBeInstanceOf(BrowserFrame);
			expect(page.mainFrame.window).toBeInstanceOf(BrowserWindow);
		});
	});

	describe('get context()', () => {
		it('Returns the context.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			expect(page.context).toBe(browser.defaultContext);
		});
	});

	describe('get console()', () => {
		it('Returns a virtual console by default.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			expect(page.console).toBeInstanceOf(VirtualConsole);
			page.console.log('test');
			expect(page.virtualConsolePrinter.readAsString()).toBe('test\n');
		});

		it('Returns the browser console if set.', () => {
			const browser = new Browser({ console });
			const page = browser.defaultContext.newPage();
			expect(page.console).toBe(console);
		});
	});

	describe('get viewport()', () => {
		it('Returns a default viewport.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			expect(page.viewport).toEqual({
				width: 1024,
				height: 768,
				devicePixelRatio: 1,
				screenX: 0,
				screenY: 0
			});
		});

		it('Returns viewport set in browser settings.', () => {
			const browser = new Browser({
				settings: {
					viewport: { width: 100, height: 100, devicePixelRatio: 2, screenX: 50, screenY: -20 }
				}
			});
			const page = browser.defaultContext.newPage();
			expect(page.viewport).toEqual({
				width: 100,
				height: 100,
				devicePixelRatio: 2,
				screenX: 50,
				screenY: -20
			});
			expect(page.mainFrame.window.screenX).toBe(50);
			expect(page.mainFrame.window.screenY).toBe(-20);
		});

		it('Returns defined viewport.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			page.setViewport({ width: 100, height: 100, devicePixelRatio: 2 });
			expect(page.viewport).toEqual({
				width: 100,
				height: 100,
				devicePixelRatio: 2,
				screenX: 0,
				screenY: 0
			});
		});
	});

	describe('get opener()', () => {
		it('Returns the page containing the frame that opened the popup until that page closes.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			const childFrame = BrowserFrameFactory.createChildFrame(page.mainFrame);
			childFrame.window.open('about:blank');
			const popupPage = browser.defaultContext.pages[1];

			expect(popupPage.opener).toBe(page);

			await page.close();

			expect(popupPage.opener).toBeNull();

			await browser.close();
		});

		it('Returns null for a popup opened with "noopener".', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.window.open('about:blank', '_blank', 'noopener');
			const popupPage = browser.defaultContext.pages[1];

			expect(popupPage.opener).toBeNull();

			await browser.close();
		});
	});

	describe('get frames()', () => {
		it('Returns the frames.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			const frame1 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const frame2 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			expect(page.frames).toEqual([page.mainFrame, frame1, frame2]);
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

	describe('set content()', () => {
		it('Sets the document HTML content.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			page.content = '<div>test</div>';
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
			expect(page.url).toBe('http://localhost:3000/');
		});
	});

	describe('set url()', () => {
		it('Sets the document URL.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			page.url = 'http://localhost:3000';
			expect(page.mainFrame.window.location.href).toBe('http://localhost:3000/');
		});
	});

	describe('get closed()', () => {
		it('Returns false by default.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			expect(page.mainFrame.closed).toBe(false);
			expect(page.closed).toBe(false);
		});

		it('Returns true after the page has been closed.', () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			page.close();
			expect(page.closed).toBe(true);
			expect(page.mainFrame.closed).toBe(true);
		});
	});

	describe('close()', () => {
		it('Closes the page.', async () => {
			const browser = new Browser();
			const page = browser.defaultContext.newPage();
			const mainFrame = page.mainFrame;
			const frame1 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const frame2 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const frame3 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const virtualConsolePrinter = page.virtualConsolePrinter;
			const context = page.context;

			// Should work even if the body is removed.
			frame2.document.body.remove();

			await page.close();

			expect(browser.defaultContext.pages.length).toBe(0);

			// Sets the closed property to true.
			expect(page.closed).toBe(true);
			expect(mainFrame.closed).toBe(true);
			expect(frame1.closed).toBe(true);
			expect(frame2.closed).toBe(true);

			// We should keep the references to the page, context, and frames.
			expect(page.virtualConsolePrinter).toBe(virtualConsolePrinter);
			expect(page.context).toBe(context);
			expect(page.mainFrame).toBe(mainFrame);
			expect(page.frames).toEqual([mainFrame]);

			// Window is replaced by an object with closed property.
			expect(mainFrame.window).toEqual({ closed: true });
			expect(frame1.window).toEqual({ closed: true });
			expect(frame2.window).toEqual({ closed: true });
			expect(frame3.window).toEqual({ closed: true });
		});

		it('Clears modules when closing.', async () => {
			const browser = new Browser({
				settings: {
					enableJavaScriptEvaluation: true,
					suppressCodeGenerationFromStringsWarning: true,
					fetch: {
						virtualServers: [
							{
								url: 'https://localhost:8080/base/js/',
								directory: './test/nodes/html-script-element/modules/'
							}
						]
					}
				},
				console
			});
			const page = browser.defaultContext.newPage();
			const mainFrame = page.mainFrame;
			const frame1 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const frame2 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const virtualConsolePrinter = page.virtualConsolePrinter;
			const context = page.context;

			mainFrame.url = 'https://localhost:8080/';

			const mainFrameWindow = mainFrame.window;
			const script = mainFrame.document.createElement('script');

			script.src = 'https://localhost:8080/base/js/TestModuleElement.js';
			script.type = 'module';
			script.onload = () => {
				mainFrame.document.body.appendChild(mainFrame.document.createElement('test-module'));
			};

			mainFrame.document.body.appendChild(script);

			await page.waitUntilComplete();

			expect(mainFrameWindow[PropertySymbol.modules].esm.size).toBe(5);
			expect(mainFrameWindow[PropertySymbol.modules].css.size).toBe(1);
			expect(mainFrameWindow[PropertySymbol.modules].json.size).toBe(1);

			await page.close();

			expect(browser.defaultContext.pages.length).toBe(0);

			// We should keep the references to the page, context, and frames.
			expect(page.virtualConsolePrinter).toBe(virtualConsolePrinter);
			expect(page.context).toBe(context);
			expect(page.mainFrame).toBe(mainFrame);
			expect(page.frames).toEqual([mainFrame]);
			expect(mainFrame.window).toEqual({ closed: true });
			expect(frame1.window).toEqual({ closed: true });
			expect(frame2.window).toEqual({ closed: true });

			// Window is replaced by an object with closed property.
			expect(mainFrameWindow.closed).toBe(true);
			expect(mainFrameWindow[PropertySymbol.modules].esm.size).toBe(0);
			expect(mainFrameWindow[PropertySymbol.modules].css.size).toBe(0);
			expect(mainFrameWindow[PropertySymbol.modules].json.size).toBe(0);
		});

		it('Clears event listeners of nodes when closing.', async () => {
			const browser = new Browser({ console });
			const page = browser.defaultContext.newPage();
			const mainFrame = page.mainFrame;
			const frame1 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const frame2 = BrowserFrameFactory.createChildFrame(page.mainFrame);

			const div1 = mainFrame.document.createElement('div');
			const div2 = frame1.document.createElement('div');
			const div3 = frame2.document.createElement('div');
			let mainFrameDivClicked = false;
			let frame1DivClicked = false;
			let frame2DivClicked = false;

			div1.addEventListener('click', () => {
				mainFrameDivClicked = true;
			});

			div2.addEventListener('click', () => {
				frame1DivClicked = true;
			});

			div3.addEventListener('click', () => {
				frame2DivClicked = true;
			});

			mainFrame.document.body.appendChild(div1);
			frame1.document.body.appendChild(div2);
			frame2.document.body.appendChild(div3);

			await page.close();

			// Simulate clicks after page is closed
			div1.dispatchEvent(new Event('click'));
			div2.dispatchEvent(new Event('click'));
			div3.dispatchEvent(new Event('click'));

			expect(mainFrameDivClicked).toBe(false);
			expect(frame1DivClicked).toBe(false);
			expect(frame2DivClicked).toBe(false);
		});
	});

	describe('waitUntilComplete()', () => {
		it('Waits for all pages to complete.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			const frame1 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const frame2 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			frame1.evaluate('setTimeout(() => { globalThis.test = 1; }, 10);');
			frame2.evaluate('setTimeout(() => { globalThis.test = 2; }, 10);');
			await page.waitUntilComplete();
			expect((<any>frame1.window)['test']).toBe(1);
			expect((<any>frame2.window)['test']).toBe(2);
		});
	});

	describe('waitForNavigation()', () => {
		it('Waits page to have been navigated.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			let isCalled = false;

			vi.spyOn(page.mainFrame, 'waitForNavigation').mockImplementation((): Promise<void> => {
				isCalled = true;
				return Promise.resolve();
			});

			await page.waitForNavigation();

			expect(isCalled).toBe(true);
		});
	});

	describe('abort()', () => {
		it('Aborts all ongoing operations.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			const frame1 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const frame2 = BrowserFrameFactory.createChildFrame(page.mainFrame);
			frame1.evaluate('setTimeout(() => { globalThis.test = 1; }, 10);');
			frame2.evaluate('setTimeout(() => { globalThis.test = 2; }, 10);');
			page.abort();
			await new Promise((resolve) => setTimeout(resolve, 50));
			expect((<any>frame1.window)['test']).toBeUndefined();
			expect((<any>frame2.window)['test']).toBeUndefined();
		});
	});

	describe('evaluate()', () => {
		it("Evaluates code in the page's context.", () => {
			const browser = new Browser();
			const page = browser.newPage();
			let evaluatedCode: string | null = null;
			vi.spyOn(page.mainFrame, 'evaluate').mockImplementation((code) => {
				evaluatedCode = <string>code;
				return 'returnValue';
			});
			expect(page.evaluate('test')).toBe('returnValue');
			expect(evaluatedCode).toBe('test');
		});
	});

	describe('setViewport()', () => {
		it('Updates screen position for all frames without resizing or moving other pages.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			const otherPage = browser.newPage();
			BrowserFrameFactory.createChildFrame(page.mainFrame);
			const onResize = vi.fn();
			page.mainFrame.window.addEventListener('resize', onResize);

			page.setViewport({ screenX: -100, screenY: 200 });

			for (const frame of page.frames) {
				expect(frame.window.screenX).toBe(-100);
				expect(frame.window.screenLeft).toBe(-100);
				expect(frame.window.screenY).toBe(200);
				expect(frame.window.screenTop).toBe(200);
			}
			expect(otherPage.mainFrame.window.screenX).toBe(0);
			expect(otherPage.mainFrame.window.screenY).toBe(0);

			page.setViewport({ screenX: 0 });
			expect(page.mainFrame.window.screenLeft).toBe(0);
			expect(page.mainFrame.window.screenTop).toBe(200);
			page.setViewport({ screenY: 0 });
			expect(page.mainFrame.window.screenTop).toBe(0);
			expect(page.mainFrame.window.innerWidth).toBe(1024);
			expect(page.mainFrame.window.innerHeight).toBe(768);
			expect(onResize).not.toHaveBeenCalled();

			await browser.close();
		});

		it('Sets the viewport width.', () => {
			const browser = new Browser();
			const page = browser.newPage();
			let event: Event | null = null;
			page.mainFrame.window.addEventListener('resize', (e) => (event = e));
			page.setViewport({ width: 100 });
			expect(page.viewport.width).toBe(100);
			expect(page.mainFrame.window.innerWidth).toBe(100);
			expect(page.mainFrame.window.outerWidth).toBe(100);
			expect(event).toBeInstanceOf(Event);
		});

		it('Sets the viewport height.', () => {
			const browser = new Browser();
			const page = browser.newPage();
			let event: Event | null = null;
			page.mainFrame.window.addEventListener('resize', (e) => (event = e));
			page.setViewport({ height: 100 });
			expect(page.viewport.height).toBe(100);
			expect(page.mainFrame.window.innerHeight).toBe(100);
			expect(page.mainFrame.window.outerHeight).toBe(100);
			expect(event).toBeInstanceOf(Event);
		});

		it('Sets the viewport width and height.', () => {
			const browser = new Browser();
			const page = browser.newPage();
			let event: Event | null = null;
			page.mainFrame.window.addEventListener('resize', (e) => (event = e));
			page.setViewport({ width: 100, height: 100 });
			expect(page.viewport.width).toBe(100);
			expect(page.viewport.height).toBe(100);
			expect(page.mainFrame.window.innerWidth).toBe(100);
			expect(page.mainFrame.window.outerWidth).toBe(100);
			expect(page.mainFrame.window.innerHeight).toBe(100);
			expect(page.mainFrame.window.outerHeight).toBe(100);
			expect(event).toBeInstanceOf(Event);
		});

		it('Sets the viewport device scale factor.', () => {
			const browser = new Browser();
			const page = browser.newPage();
			let event: Event | null = null;
			page.mainFrame.window.addEventListener('resize', (e) => (event = e));
			page.setViewport({ devicePixelRatio: 2 });
			expect(page.viewport.devicePixelRatio).toBe(2);
			expect(page.mainFrame.window.devicePixelRatio).toBe(2);
			expect(event).toBeInstanceOf(Event);
		});
	});

	describe('goto()', () => {
		it('Preserves screen position across same-origin and cross-origin navigations.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://example.com/';
			page.setViewport({ screenX: 120, screenY: -30 });
			vi.spyOn(Fetch.prototype, 'send').mockResolvedValue(
				new page.mainFrame.window.Response('<body>Test</body>')
			);

			const initialWindow = page.mainFrame.window;
			await page.goto('https://example.com/next');
			expect(page.mainFrame.window).not.toBe(initialWindow);
			expect(page.mainFrame.window.screenX).toBe(120);
			expect(page.mainFrame.window.screenY).toBe(-30);

			await page.goto('https://other.example/');
			expect(page.mainFrame.window.screenX).toBe(120);
			expect(page.mainFrame.window.screenLeft).toBe(120);
			expect(page.mainFrame.window.screenY).toBe(-30);
			expect(page.mainFrame.window.screenTop).toBe(-30);

			await browser.close();
		});

		it('Goes to a page.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			let usedURL: string | null = null;
			let usedOptions: IGoToOptions | null = null;

			vi.spyOn(page.mainFrame, 'goto').mockImplementation((url, options) => {
				usedURL = url;
				usedOptions = <IGoToOptions>options;
				return Promise.resolve(<Response>{ url });
			});

			const response = await page.goto('http://localhost:3000', { timeout: 10000 });
			expect((<Response>response).url).toBe('http://localhost:3000');
			expect(usedURL).toBe('http://localhost:3000');
			expect(usedOptions).toEqual({ timeout: 10000 });
		});
	});

	describe('goBack()', () => {
		it('Navigates back in history.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			let usedOptions: IGoToOptions | null = null;

			vi.spyOn(page.mainFrame, 'goBack').mockImplementation((options) => {
				usedOptions = <IGoToOptions>options;
				return Promise.resolve(<Response>{ status: 201 });
			});

			const response = await page.goBack({ timeout: 10000 });
			expect((<Response>response).status).toBe(201);
			expect(usedOptions).toEqual({ timeout: 10000 });
		});
	});

	describe('goForward()', () => {
		it('Navigates forward in history.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			let usedOptions: IGoToOptions | null = null;

			vi.spyOn(page.mainFrame, 'goForward').mockImplementation((options) => {
				usedOptions = <IGoToOptions>options;
				return Promise.resolve(<Response>{ status: 201 });
			});

			const response = await page.goForward({ timeout: 10000 });
			expect((<Response>response).status).toBe(201);
			expect(usedOptions).toEqual({ timeout: 10000 });
		});
	});

	describe('goSteps()', () => {
		it('Navigates a delta in history.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			let usedSteps: number | null = null;
			let usedOptions: IGoToOptions | null = null;

			vi.spyOn(page.mainFrame, 'goSteps').mockImplementation((steps, options) => {
				usedSteps = <number>steps;
				usedOptions = <IGoToOptions>options;
				return Promise.resolve(<Response>{ status: 201 });
			});

			const response = await page.goSteps(-2, { timeout: 10000 });
			expect((<Response>response).status).toBe(201);
			expect(usedSteps).toBe(-2);
			expect(usedOptions).toEqual({ timeout: 10000 });
		});
	});

	describe('reload()', () => {
		it('Reloads the frame.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			let usedOptions: IGoToOptions | null = null;

			vi.spyOn(page.mainFrame, 'reload').mockImplementation((options) => {
				usedOptions = <IGoToOptions>options;
				return Promise.resolve(<Response>{ status: 201 });
			});

			const response = await page.reload({ timeout: 10000 });
			expect((<Response>response).status).toBe(201);
			expect(usedOptions).toEqual({ timeout: 10000 });
		});
	});
});
