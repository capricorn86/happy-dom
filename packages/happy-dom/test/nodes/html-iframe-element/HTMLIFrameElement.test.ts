import Window from '../../../src/window/Window.js';
import type Document from '../../../src/nodes/document/Document.js';
import type HTMLIFrameElement from '../../../src/nodes/html-iframe-element/HTMLIFrameElement.js';
import type Response from '../../../src/fetch/Response.js';
import type MessageEvent from '../../../src/event/events/MessageEvent.js';
import DOMExceptionNameEnum from '../../../src/exception/DOMExceptionNameEnum.js';
import DOMException from '../../../src/exception/DOMException.js';
import { beforeEach, describe, it, expect, vi, afterEach } from 'vitest';
import Headers from '../../../src/fetch/Headers.js';
import Browser from '../../../src/browser/Browser.js';
import DOMTokenList from '../../../src/dom/DOMTokenList.js';
import Event from '../../../src/event/Event.js';
import Fetch from '../../../src/fetch/Fetch.js';
import BrowserWindow from '../../../src/window/BrowserWindow.js';
import WindowBrowserContext from '../../../src/window/WindowBrowserContext.js';
import BrowserWindowProxyTestUtility from '../../window/BrowserWindowProxyTestUtility.js';

describe('HTMLIFrameElement', () => {
	let window: Window;
	let document: Document;
	let element: HTMLIFrameElement;

	beforeEach(() => {
		window = new Window({
			settings: {
				enableJavaScriptEvaluation: true,
				enableIframePageLoading: true,
				suppressCodeGenerationFromStringsWarning: true
			}
		});
		document = window.document;
		element = <HTMLIFrameElement>document.createElement('iframe');
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	describe('Object.prototype.toString', () => {
		it('Returns `[object HTMLIFrameElement]`', () => {
			expect(Object.prototype.toString.call(element)).toBe('[object HTMLIFrameElement]');
		});
	});

	for (const event of ['load', 'error']) {
		describe(`get on${event}()`, () => {
			it('Returns the event listener.', () => {
				element.setAttribute(`on${event}`, 'window.test = 1');
				expect((<any>element)[`on${event}`]).toBeTypeOf('function');
				(<any>element)[`on${event}`](new Event(event));
				expect((<any>window)['test']).toBe(1);
			});
		});

		describe(`set on${event}()`, () => {
			it('Sets the event listener.', () => {
				(<any>element)[`on${event}`] = () => {
					(<any>window)['test'] = 1;
				};
				element.dispatchEvent(new Event(event));
				expect(element.getAttribute(`on${event}`)).toBe(null);
				expect((<any>window)['test']).toBe(1);
			});
		});
	}

	for (const property of ['allow', 'height', 'width', 'name']) {
		describe(`get ${property}()`, () => {
			it(`Returns the "${property}" attribute.`, () => {
				element.setAttribute(property, 'value');
				expect((<any>element)[property]).toBe('value');
			});
		});

		describe(`set ${property}()`, () => {
			it(`Sets the attribute "${property}".`, () => {
				(<any>element)[property] = 'value';
				expect(element.getAttribute(property)).toBe('value');
			});
		});
	}

	describe('get src()', () => {
		it('Returns the "src" attribute.', () => {
			element.setAttribute('src', 'test');
			expect(element.src).toBe('test');
		});

		it('Returns URL relative to window location.', () => {
			window.happyDOM.setURL('https://localhost:8080/test/path/');
			element.setAttribute('src', 'test');
			expect(element.src).toBe('https://localhost:8080/test/path/test');
		});
	});

	describe('set src()', () => {
		it('Sets the attribute "src".', () => {
			element.src = 'test';
			expect(element.getAttribute('src')).toBe('test');
		});
	});

	describe('get sandbox()', () => {
		it('Returns DOMTokenList', () => {
			expect(element.sandbox).toBeInstanceOf(DOMTokenList);
			element.sandbox.add('allow-forms', 'allow-scripts');
			expect(element.sandbox.toString()).toBe('allow-forms allow-scripts');
		});

		it('Returns values from attribute', () => {
			element.setAttribute('sandbox', 'allow-forms allow-scripts');
			expect(element.sandbox.toString()).toBe('allow-forms allow-scripts');
		});
	});

	describe('set sandbox()', () => {
		it('Sets attribute', () => {
			element.sandbox = 'allow-forms allow-scripts';
			expect(element.getAttribute('sandbox')).toBe('allow-forms allow-scripts');

			element.sandbox =
				'allow-downloads allow-forms allow-modals allow-orientation-lock allow-pointer-lock allow-popups allow-popups-to-escape-sandbox allow-presentation allow-same-origin allow-scripts allow-top-navigation allow-top-navigation-by-user-activation allow-top-navigation-to-custom-protocols';
			expect(element.sandbox.toString()).toBe(
				'allow-downloads allow-forms allow-modals allow-orientation-lock allow-pointer-lock allow-popups allow-popups-to-escape-sandbox allow-presentation allow-same-origin allow-scripts allow-top-navigation allow-top-navigation-by-user-activation allow-top-navigation-to-custom-protocols'
			);
		});

		it('Updates the DOMTokenList indicies when setting the sandbox attribute', () => {
			element.sandbox = 'allow-forms allow-scripts';
			expect(element.sandbox.length).toBe(2);
			expect(element.sandbox[0]).toBe('allow-forms');
			expect(element.sandbox[1]).toBe('allow-scripts');

			element.sandbox = 'allow-scripts allow-forms';
			expect(element.sandbox.length).toBe(2);
			expect(element.sandbox[0]).toBe('allow-scripts');
			expect(element.sandbox[1]).toBe('allow-forms');

			element.sandbox = 'allow-forms';
			expect(element.sandbox.length).toBe(1);
			expect(element.sandbox[0]).toBe('allow-forms');
			expect(element.sandbox[1]).toBe(undefined);

			element.sandbox = '';

			expect(element.sandbox.length).toBe(0);
			expect(element.sandbox[0]).toBe(undefined);

			element.sandbox = 'allow-forms allow-scripts allow-forms';
			expect(element.sandbox.length).toBe(2);
			expect(element.sandbox[0]).toBe('allow-forms');
			expect(element.sandbox[1]).toBe('allow-scripts');

			element.sandbox = 'allow-forms allow-scripts allow-modals';
			expect(element.sandbox.length).toBe(3);
			expect(element.sandbox[0]).toBe('allow-forms');
			expect(element.sandbox[1]).toBe('allow-scripts');
			expect(element.sandbox[2]).toBe('allow-modals');
		});

		it('Console error occurs when add an invalid sandbox flag', () => {
			element.sandbox = 'invalid';
			expect(window.happyDOM.virtualConsolePrinter.readAsString()).toBe(
				`Error while parsing the 'sandbox' attribute: 'invalid' is an invalid sandbox flag.\n`
			);
			expect(element.sandbox.toString()).toBe('invalid');
			expect(element.getAttribute('sandbox')).toBe('invalid');

			element.setAttribute('sandbox', 'first-invalid second-invalid');
			expect(window.happyDOM.virtualConsolePrinter.readAsString()).toBe(
				`Error while parsing the 'sandbox' attribute: 'first-invalid', 'second-invalid' are invalid sandbox flags.\n`
			);
			expect(element.sandbox.toString()).toBe('first-invalid second-invalid');
			expect(element.getAttribute('sandbox')).toBe('first-invalid second-invalid');
		});
	});

	describe('get srcdoc()', () => {
		it('Returns string', () => {
			expect(element.srcdoc).toBe('');
			element.srcdoc = '<div></div>';
			expect(element.getAttribute('srcdoc')).toBe('<div></div>');
		});
	});

	describe('set srcdoc()', () => {
		it("Navigate the element's browsing context to a resource whose Content-Type is text/html", async () => {
			const actualHTML = await new Promise((resolve) => {
				element.srcdoc = '<div>TEST</div>';
				element.addEventListener('load', () => {
					resolve(element.contentDocument?.documentElement.innerHTML);
				});
				document.body.appendChild(element);
			});
			expect(actualHTML).toBe('<head></head><body><div>TEST</div></body>');
		});

		it('Takes priority, when the src attribute and the srcdoc attribute are both specified together', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			const window = page.mainFrame.window;
			const document = window.document;
			const element = <HTMLIFrameElement>document.createElement('iframe');
			const url = await new Promise((resolve) => {
				element.srcdoc = '<html><head></head><body>TEST</body></html>';
				element.src = 'https://localhost:8080/iframe.html';
				element.addEventListener('load', () => {
					resolve(page.mainFrame.childFrames[0].url);
				});
				document.body.appendChild(element);
			});
			expect(url).toBe('about:srcdoc');
		});

		it('Resolve the value of the src attribute when the srcdoc attribute has been removed', async () => {
			const browser = new Browser({ settings: { enableIframePageLoading: true } });
			const page = browser.newPage();
			const window = page.mainFrame.window;
			const document = window.document;
			const element = <HTMLIFrameElement>document.createElement('iframe');
			page.mainFrame.url = 'https://localhost:8080';
			const responseHTML = '<html><head></head><body>Test</body></html>';

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() => {
				return Promise.resolve(<Response>(<unknown>{
					text: () => Promise.resolve(responseHTML),
					ok: true,
					headers: new Headers()
				}));
			});
			const frameUrl = 'https://localhost:8080/iframe.html';
			const actualFrameUrl = await new Promise((resolve) => {
				element.srcdoc = responseHTML;
				element.src = frameUrl;
				const firstLoad = (): void => {
					expect(page.mainFrame.childFrames[0].url).toBe('about:srcdoc');
					element.removeEventListener('load', firstLoad);
					element.addEventListener('load', () => {
						resolve(page.mainFrame.childFrames[0].url);
					});
					element.removeAttribute('srcdoc');
				};
				element.addEventListener('load', firstLoad);
				document.body.appendChild(element);
			});
			expect(actualFrameUrl).toBe(frameUrl);
		});

		it('Execute code in the script', async () => {
			const message = await new Promise((resolve) => {
				element.srcdoc = `<!doctype html><html><head>
				<script>
				function handleMessage(e) {
					parent.postMessage({ msg: 'loaded' }, '*');
				}
				window.addEventListener('message', handleMessage, false);
				</script>
				</head><body></body></html>`;
				element.addEventListener('load', () => {
					element.contentWindow?.postMessage('MESSAGE', '*');
				});
				window.addEventListener(
					'message',
					(e) => {
						const data = (<MessageEvent>e).data;
						resolve(data);
					},
					false
				);
				document.body.appendChild(element);
				expect(element.contentWindow?.parent === window).toBe(true);
			});
			expect(message).toMatchObject({ msg: 'loaded' });
		});
	});

	describe('get contentWindow()', () => {
		it('Uses the "name" attribute as the name of the content window when the frame is created, but not when the attribute changes.', () => {
			element.setAttribute('name', 'frame-name');
			element.src = 'about:blank';
			document.body.appendChild(element);

			expect(element.contentWindow?.name).toBe('frame-name');

			element.setAttribute('name', 'changed-name');
			expect(element.contentWindow?.name).toBe('frame-name');

			element.removeAttribute('name');
			expect(element.contentWindow?.name).toBe('frame-name');
		});

		it('Returns content window for "about:blank".', () => {
			element.src = 'about:blank';
			expect(element.contentWindow).toBe(null);
			expect(element.contentDocument).toBe(null);
			document.body.appendChild(element);
			expect(element.contentWindow?.document).toBe(element.contentDocument);
			expect(element.contentDocument?.documentElement.innerHTML).toBe('<head></head><body></body>');
		});

		it('Returns content window for "javascript:scroll(10, 20)".', async () => {
			element.src = 'javascript:scroll(10, 20)';
			document.body.appendChild(element);
			expect(element.contentWindow?.document).toBe(element.contentDocument);

			await new Promise((resolve) => {
				element.addEventListener('load', (event) => {
					resolve(event);
				});
			});

			expect(element.contentWindow?.parent).toBe(window);
			expect(element.contentDocument?.documentElement.scrollLeft).toBe(10);
			expect(element.contentDocument?.documentElement.scrollTop).toBe(20);
		});

		it(`Doesn't load anything if the Happy DOM setting "disableIframePageLoading" is set to true.`, () => {
			const browser = new Browser({
				settings: { enableIframePageLoading: true, disableIframePageLoading: true }
			});
			const page = browser.newPage();
			const window = page.mainFrame.window;
			const document = window.document;
			const element = <HTMLIFrameElement>document.createElement('iframe');

			element.src = 'https://localhost:8080/iframe.html';
			document.body.appendChild(element);
			expect(element.contentWindow === null).toBe(true);
			expect(element.contentDocument === null).toBe(true);
		});

		it(`Doesn't load anything if the Happy DOM setting "enableIframePageLoading" is set to false.`, () => {
			const browser = new Browser();
			const page = browser.newPage();
			const window = page.mainFrame.window;
			const document = window.document;
			const element = <HTMLIFrameElement>document.createElement('iframe');

			element.src = 'https://localhost:8080/iframe.html';
			document.body.appendChild(element);
			expect(element.contentWindow === null).toBe(true);
			expect(element.contentDocument === null).toBe(true);
		});

		it(`Dispatches an error event if the response of the iframe page has an "x-frame-options" header set to "deny".`, async () => {
			const responseHTML = '<html><head></head><body>Test</body></html>';

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() => {
				return new Promise((resolve) => {
					setTimeout(() => {
						resolve(<Response>(<unknown>{
							text: () => Promise.resolve(responseHTML),
							ok: true,
							headers: new Headers({ 'x-frame-options': 'deny' })
						}));
					}, 1);
				});
			});

			window.happyDOM?.setURL('https://localhost:8080');
			element.src = 'https://localhost:8080/iframe.html';

			document.body.appendChild(element);

			const event: Event = await new Promise((resolve) => {
				element.addEventListener('error', (event) => {
					resolve(event);
				});
			});

			expect(event.type).toBe('error');

			expect(
				window.happyDOM.virtualConsolePrinter
					.readAsString()
					.startsWith(
						`Error: Refused to display 'https://localhost:8080/iframe.html' in a frame because it set 'X-Frame-Options' to 'deny'.`
					)
			).toBe(true);
		});

		it(`Dispatches an error event if the response of the iframe page has an "x-frame-options" header set to "sameorigin" when the origin is different.`, async () => {
			const responseHTML = '<html><head></head><body>Test</body></html>';

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() => {
				return new Promise((resolve) => {
					setTimeout(() => {
						resolve(<Response>(<unknown>{
							text: () => Promise.resolve(responseHTML),
							ok: true,
							headers: new Headers({ 'x-frame-options': 'sameorigin' })
						}));
					}, 1);
				});
			});

			window.happyDOM?.setURL('https://localhost:3000');
			element.src = 'https://localhost:8080/iframe.html';

			document.body.appendChild(element);

			const event: Event = await new Promise((resolve) => {
				element.addEventListener('error', (event) => {
					resolve(event);
				});
			});

			expect(event.type).toBe('error');

			expect(
				window.happyDOM.virtualConsolePrinter
					.readAsString()
					.startsWith(
						`Error: Refused to display 'https://localhost:8080/iframe.html' in a frame because it set 'X-Frame-Options' to 'sameorigin'.`
					)
			).toBe(true);
		});

		it('Returns content window for URL with same origin when the response has an "x-frame-options" set to "sameorigin".', async () => {
			const responseHTML = '<html><head></head><body>Test</body></html>';
			let fetchedURL: string | null = null;

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
				this: Fetch
			): Promise<Response> {
				fetchedURL = <string>(<any>this).request.url;
				return new Promise((resolve) => {
					setTimeout(() => {
						resolve(<Response>(<unknown>{
							text: () => Promise.resolve(responseHTML),
							ok: true,
							headers: new Headers({ 'x-frame-options': 'sameorigin' })
						}));
					}, 1);
				});
			});

			window.happyDOM?.setURL('https://localhost:8080');
			element.src = 'https://localhost:8080/iframe.html';

			document.body.appendChild(element);

			await new Promise((resolve) => {
				element.addEventListener('load', () => {
					resolve(null);
				});
			});

			expect(element.contentDocument?.location.href).toBe('https://localhost:8080/iframe.html');
			expect(fetchedURL).toBe('https://localhost:8080/iframe.html');
			expect(element.contentWindow?.document).toBe(element.contentDocument);
			expect(`<html>${element.contentDocument?.documentElement.innerHTML}</html>`).toBe(
				responseHTML
			);
		});

		it('Refuses to display a page with "x-frame-options" set to "sameorigin" when the parent is same-origin, but another ancestor is not.', async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
				this: Fetch
			): Promise<Response> {
				const url = <string>(<any>this).request.url;
				return Promise.resolve(<Response>(<unknown>{
					text: () =>
						Promise.resolve(
							url.endsWith('/outer.html')
								? '<html><body><iframe src="https://localhost:8080/inner.html"></iframe></body></html>'
								: '<html><body>Inner</body></html>'
						),
					ok: true,
					headers: new Headers(
						url.endsWith('/inner.html') ? { 'x-frame-options': 'sameorigin' } : {}
					)
				}));
			});

			window.happyDOM?.setURL('https://localhost:3000');
			element.src = 'https://localhost:8080/outer.html';
			document.body.appendChild(element);

			await window.happyDOM?.waitUntilComplete();

			const innerFrame = new WindowBrowserContext(window).getBrowserFrame()!.childFrames[0]
				.childFrames[0];

			expect(innerFrame.url).toBe('https://localhost:8080/inner.html');
			expect(innerFrame.document.body.textContent).not.toBe('Inner');
			expect(window.happyDOM.virtualConsolePrinter.readAsString()).toContain(
				`Refused to display 'https://localhost:8080/inner.html' in a frame because it set 'X-Frame-Options' to 'sameorigin'.`
			);
		});

		it('Dispatches an error event if "x-frame-options" is "sameorigin" and a same-origin URL redirects to another origin.', async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.resolve(<Response>(<unknown>{
					text: () => Promise.resolve('<html></html>'),
					ok: true,
					url: 'https://other.example/iframe.html',
					headers: new Headers({ 'x-frame-options': 'sameorigin' })
				}));
			});

			window.happyDOM?.setURL('https://localhost:8080');
			element.src = 'https://localhost:8080/redirect.html';

			const errorPromise = new Promise((resolve) => element.addEventListener('error', resolve));
			document.body.appendChild(element);
			await errorPromise;
		});

		it("Keeps the initial 'about:blank' document when child frame navigation is disabled.", async () => {
			const browser = new Browser({
				settings: {
					enableIframePageLoading: true,
					navigation: { disableChildFrameNavigation: true }
				}
			});
			const page = browser.newPage();
			page.mainFrame.url = 'https://localhost:8080/';
			const iframe = <HTMLIFrameElement>page.mainFrame.window.document.createElement('iframe');
			iframe.src = 'https://other.example/iframe.html';
			page.mainFrame.window.document.body.appendChild(iframe);

			await page.waitUntilComplete();

			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(iframe.contentWindow)).toBe(
				false
			);
			expect(iframe.contentWindow?.location.href).toBe('about:blank');
			expect(iframe.contentDocument?.body.innerHTML).toBe('');

			await browser.close();
		});

		it('Preserves opaque-origin isolation for nested "about:blank" iframes after history.replaceState().', async () => {
			const browser = new Browser({ settings: { enableIframePageLoading: true } });
			const page = browser.newPage();
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<html><body></body></html>'))
			);
			page.mainFrame.url = 'https://localhost:8080/';
			const iframe = <HTMLIFrameElement>page.mainFrame.window.document.createElement('iframe');
			iframe.src = 'data:text/html,<body></body>';
			page.mainFrame.window.document.body.appendChild(iframe);

			await page.waitUntilComplete();

			const dataFrame = page.mainFrame.childFrames[0];

			expect(() => dataFrame.window.history.replaceState(null, '', 'about:blank')).toThrowError(
				expect.objectContaining({
					name: 'SecurityError',
					constructor: dataFrame.window.DOMException
				})
			);
			expect(dataFrame.window.location.href).toBe('data:text/html,<body></body>');

			dataFrame.window.history.replaceState(null, '', 'data:text/html,<body></body>#hash');

			const nestedIframe = <HTMLIFrameElement>dataFrame.window.document.createElement('iframe');

			nestedIframe.src = 'about:blank';
			dataFrame.window.document.body.appendChild(nestedIframe);

			await page.waitUntilComplete();

			const nestedWindow = <BrowserWindow>dataFrame.childFrames[0].window;

			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(nestedWindow.top)).toBe(true);
			expect(nestedWindow.top.document).toBeUndefined();
			expect(nestedWindow.parent.document).toBe(dataFrame.document);

			await browser.close();
		});

		it('Returns content window for URL with same origin.', async () => {
			const responseHTML = '<html><head></head><body>Test</body></html>';
			let fetchedURL: string | null = null;

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
				this: Fetch
			): Promise<Response> {
				fetchedURL = <string>(<any>this).request.url;
				return Promise.resolve(<Response>(<unknown>{
					text: () => Promise.resolve(responseHTML),
					ok: true,
					headers: new Headers()
				}));
			});

			window.happyDOM?.setURL('https://localhost:8080');
			element.src = 'https://localhost:8080/iframe.html';

			document.body.appendChild(element);

			await new Promise((resolve) => {
				element.addEventListener('load', () => {
					resolve(null);
				});
			});

			expect(element.contentDocument?.location.href).toBe('https://localhost:8080/iframe.html');
			expect(fetchedURL).toBe('https://localhost:8080/iframe.html');
			expect(element.contentWindow?.document).toBe(element.contentDocument);
			expect(`<html>${element.contentDocument?.documentElement.innerHTML}</html>`).toBe(
				responseHTML
			);
		});

		it('Uses the origin of the parent document as referrer even if "window.location" has been overridden.', async () => {
			let referrer: string | null = null;

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
				this: Fetch
			): Promise<Response> {
				referrer = <string>(<any>this).request.referrer;
				return Promise.resolve(<Response>(<unknown>{
					text: () => Promise.resolve('<html><head></head><body>Test</body></html>'),
					ok: true,
					headers: new Headers()
				}));
			});

			window.happyDOM?.setURL('https://localhost:8080');
			Object.defineProperty(window, 'location', {
				value: { href: 'https://spoofed.example/', origin: 'https://spoofed.example' }
			});
			element.src = 'https://localhost:8080/iframe.html';

			document.body.appendChild(element);

			await new Promise((resolve) => element.addEventListener('load', resolve));

			expect(referrer).toBe('https://localhost:8080/');
			expect(element.contentDocument?.referrer).toBe('https://localhost:8080');
		});

		it('Returns content window for relative URL.', async () => {
			const responseHTML = '<html><head></head><body>Test</body></html>';

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() => {
				return Promise.resolve(<Response>(<unknown>{
					text: () => Promise.resolve(responseHTML),
					ok: true,
					headers: new Headers()
				}));
			});

			window.happyDOM?.setURL('https://localhost:8080');
			element.src = '/iframe.html';

			document.body.appendChild(element);

			await new Promise((resolve) => {
				element.addEventListener('load', () => {
					resolve(null);
				});
			});

			expect(element.contentDocument?.location.href).toBe('https://localhost:8080/iframe.html');
		});

		it('Returns content window for URL without protocol.', async () => {
			const browser = new Browser({ settings: { enableIframePageLoading: true } });
			const page = browser.newPage();
			const window = page.mainFrame.window;
			const document = window.document;
			const element = <HTMLIFrameElement>document.createElement('iframe');
			const responseHTML = '<html><head></head><body>Test</body></html>';

			page.mainFrame.url = 'https://localhost:8080';

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() => {
				return Promise.resolve(<Response>(<unknown>{
					text: () => Promise.resolve(responseHTML),
					ok: true,
					headers: new Headers()
				}));
			});

			element.src = '//www.github.com/iframe.html';

			document.body.appendChild(element);

			await new Promise((resolve) => {
				element.addEventListener('load', () => {
					resolve(null);
				});
			});

			expect(page.mainFrame.childFrames[0].url).toBe('https://www.github.com/iframe.html');
		});

		it('Returns a cross-origin window proxy for URL with different origin.', async () => {
			const browser = new Browser({ settings: { enableIframePageLoading: true }, console });
			const page = browser.newPage();
			const window = page.mainFrame.window;
			const document = window.document;
			const element = <HTMLIFrameElement>document.createElement('iframe');
			const iframeOrigin = 'https://other.origin.com';
			const iframeSrc = iframeOrigin + '/iframe.html';
			const documentOrigin = 'https://localhost:8080';
			let fetchedURL: string | null = null;

			page.mainFrame.url = documentOrigin;

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
				this: Fetch
			): Promise<Response> {
				fetchedURL = <string>(<any>this).request.url;
				return new Promise((resolve) => {
					setTimeout(() => {
						resolve(<Response>(<unknown>{
							text: () => Promise.resolve('<html><head></head><body>Test</body></html>'),
							ok: true,
							headers: new Headers()
						}));
					}, 1);
				});
			});

			document.body.appendChild(element);
			element.src = iframeSrc;
			await new Promise((resolve) => element.addEventListener('load', resolve));

			const message = 'test';
			let triggeredEvent: MessageEvent | null = null;
			expect(fetchedURL).toBe(iframeSrc);
			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(element.contentWindow)).toBe(
				true
			);

			expect(() => element.contentWindow?.location.href).toThrow(
				new DOMException(
					`Blocked a frame with origin "${documentOrigin}/" from accessing a cross-origin frame.`,
					DOMExceptionNameEnum.securityError
				)
			);
			expect(element.contentWindow?.self === element.contentWindow).toBe(true);
			expect(element.contentWindow?.window === element.contentWindow).toBe(true);
			expect(element.contentWindow?.parent === window).toBe(true);
			expect(element.contentWindow?.top === window).toBe(true);
			page.mainFrame.childFrames[0].window.addEventListener(
				'message',
				(event) => (triggeredEvent = <MessageEvent>event)
			);
			element.contentWindow?.postMessage(message, iframeOrigin);
			expect(triggeredEvent).toBe(null);

			await new Promise((resolve) => setTimeout(resolve, 10));

			expect(element.contentDocument).toBe(null);
			expect(triggeredEvent!.data).toBe(message);
			expect(triggeredEvent!.origin).toBe(documentOrigin);
			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(triggeredEvent!.source)).toBe(
				true
			);
			expect((<any>triggeredEvent!.source).document).toBe(undefined);
			expect((<MessageEvent>triggeredEvent!).lastEventId).toBe('');
		});

		it('Allows navigating a cross-origin iframe to a "data:" URL using "location.href".', async () => {
			const browser = new Browser({ settings: { enableIframePageLoading: true } });
			const page = browser.newPage();
			const document = page.mainFrame.document;
			const iframe = <HTMLIFrameElement>document.createElement('iframe');
			page.mainFrame.url = 'https://localhost:8080/';
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<body>Loaded</body>'))
			);

			iframe.src = 'https://other.origin.com/iframe.html';
			document.body.appendChild(iframe);
			await browser.waitUntilComplete();

			iframe.contentWindow!.location.href = 'data:text/html,<body>Data</body>';
			await browser.waitUntilComplete();

			expect(page.mainFrame.childFrames[0].url).toBe('data:text/html,<body>Data</body>');

			await browser.close();
		});

		it('Keeps the iframe isolated when "src" is changed to a "javascript:" URL and returns the same BrowserWindowProxy.', async () => {
			const browser = new Browser({
				settings: { enableJavaScriptEvaluation: true, enableIframePageLoading: true }
			});
			const page = browser.newPage();
			page.mainFrame.url = 'https://parent.example/';
			const iframe = <HTMLIFrameElement>page.mainFrame.window.document.createElement('iframe');
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<body>Child</body>'))
			);

			iframe.src = 'https://child.example/';
			page.mainFrame.window.document.body.appendChild(iframe);
			await page.waitUntilComplete();

			const childWindow = page.mainFrame.childFrames[0].window;
			const contentWindow = iframe.contentWindow;

			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(contentWindow)).toBe(true);
			expect(iframe.contentWindow).toBe(contentWindow);
			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(childWindow.parent)).toBe(true);

			iframe.src =
				'javascript:document.body.textContent = String([parent.document, top.document].join())';
			await page.waitUntilComplete();

			expect(page.mainFrame.childFrames[0].window).toBe(childWindow);
			expect(childWindow.document.body.textContent).toBe('Child');
			expect(iframe.contentWindow).toBe(contentWindow);
			expect(iframe.contentDocument).toBe(null);

			await browser.close();
		});

		it('Updates the content window when the origin of the iframe changes due to a redirect or navigation inside of the iframe.', async () => {
			const browser = new Browser({ settings: { enableIframePageLoading: true } });
			const page = browser.newPage();
			page.mainFrame.url = 'https://parent.example/';
			const iframe = <HTMLIFrameElement>page.mainFrame.window.document.createElement('iframe');
			const response = new page.mainFrame.window.Response('<body>Child</body>');
			Object.defineProperty(response, 'url', { value: 'https://child.example/' });
			vi.spyOn(Fetch.prototype, 'send')
				.mockResolvedValueOnce(response)
				.mockImplementation(() =>
					Promise.resolve(new page.mainFrame.window.Response('<body>Child</body>'))
				);

			iframe.src = 'https://parent.example/redirect';
			page.mainFrame.window.document.body.appendChild(iframe);
			const contentWindow = iframe.contentWindow;
			await page.waitUntilComplete();

			const frame = page.mainFrame.childFrames[0];

			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(iframe.contentWindow)).toBe(
				true
			);
			expect(iframe.contentWindow).toBe(contentWindow);
			expect(iframe.contentDocument).toBe(null);
			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.parent)).toBe(
				true
			);

			await frame.goto('https://parent.example/returned');
			expect(iframe.contentWindow).toBe(contentWindow);
			expect(iframe.contentWindow?.document).toBe(frame.document);
			expect(iframe.contentDocument).toBe(frame.document);
			expect(frame.window.parent.document).toBe(page.mainFrame.document);

			await frame.goto('https://other.example/');
			expect(iframe.contentWindow).toBe(contentWindow);
			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(iframe.contentWindow)).toBe(
				true
			);
			expect(iframe.contentDocument).toBe(null);
			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(frame.window.parent)).toBe(
				true
			);

			await browser.close();
		});

		it('Allows access between a same-origin iframe and its parent for "about:blank" and "srcdoc".', async () => {
			const browser = new Browser({ settings: { enableIframePageLoading: true } });
			const page = browser.newPage();
			page.mainFrame.url = 'https://parent.example/';
			const blank = <HTMLIFrameElement>page.mainFrame.window.document.createElement('iframe');
			const srcdoc = <HTMLIFrameElement>page.mainFrame.window.document.createElement('iframe');

			blank.src = 'about:blank';
			srcdoc.srcdoc = '<body>Test</body>';
			page.mainFrame.window.document.body.appendChild(blank);
			page.mainFrame.window.document.body.appendChild(srcdoc);
			await page.waitUntilComplete();

			for (const iframe of [blank, srcdoc]) {
				expect(iframe.contentWindow).toBeInstanceOf(BrowserWindow);
				expect(iframe.contentWindow?.parent).toBe(page.mainFrame.window);
				expect(iframe.contentWindow?.top).toBe(page.mainFrame.window);
				expect(iframe.contentDocument).toBeTruthy();
			}

			await browser.close();
		});

		it('Gives the iframe the origin of its parent when "src" is changed to "about:blank".', async () => {
			const browser = new Browser({ settings: { enableIframePageLoading: true } });
			const page = browser.newPage();
			page.mainFrame.url = 'https://parent.example/';
			const iframe = <HTMLIFrameElement>page.mainFrame.window.document.createElement('iframe');
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<body>Child</body>'))
			);

			iframe.src = 'https://child.example/';
			page.mainFrame.window.document.body.appendChild(iframe);
			await page.waitUntilComplete();
			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(iframe.contentWindow)).toBe(
				true
			);

			iframe.src = 'about:blank';
			await page.waitUntilComplete();
			expect(iframe.contentWindow?.document).toBe(page.mainFrame.childFrames[0].document);
			expect(iframe.contentDocument).toBe(page.mainFrame.childFrames[0].document);
			expect(iframe.contentWindow?.parent).toBe(page.mainFrame.window);

			await browser.close();
		});

		it('Restricts access between a data URL iframe and its parent.', async () => {
			const browser = new Browser({
				settings: {
					enableJavaScriptEvaluation: true,
					enableIframePageLoading: true
				}
			});
			const page = browser.newPage();
			const parentWindow = page.mainFrame.window;
			const iframe = <HTMLIFrameElement>parentWindow.document.createElement('iframe');

			page.mainFrame.url = 'https://parent.example/';
			iframe.src =
				'data:text/html,' +
				encodeURIComponent(
					'<body><script>try {' +
						'parent.document.body.setAttribute("data-pwned", "1");' +
						'document.body.setAttribute("data-parent-access", "allowed");' +
						'} catch (error) {' +
						'document.body.setAttribute("data-parent-access", error.name);' +
						'}</script></body>'
				);
			parentWindow.document.body.appendChild(iframe);

			await page.mainFrame.waitUntilComplete();

			const childWindow = page.mainFrame.childFrames[0].window;

			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(iframe.contentWindow)).toBe(
				true
			);
			expect(iframe.contentDocument).toBe(null);
			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(childWindow.parent)).toBe(true);
			expect(childWindow.top).toBe(childWindow.parent);
			expect(childWindow.parent.document).toBeUndefined();
			expect(childWindow.top.document).toBeUndefined();
			expect(childWindow.document.body.getAttribute('data-parent-access')).toBe('TypeError');
			expect(parentWindow.document.body.getAttribute('data-pwned')).toBe(null);
		});

		it('Dispatches an error event when the page fails to load.', async () => {
			const error = new Error('error');

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() => {
				return Promise.resolve(<Response>(<unknown>{
					text: () => Promise.reject(error),
					ok: true,
					headers: new Headers()
				}));
			});

			element.src = 'https://localhost:8080/iframe.html';
			document.body.appendChild(element);

			const event: Event = await new Promise((resolve) => {
				element.addEventListener('error', (event) => {
					resolve(event);
				});
			});

			expect(event.type).toBe('error');

			expect(
				window.happyDOM.virtualConsolePrinter.readAsString().startsWith(`Error: error\n`)
			).toBe(true);
		});

		it('Remain at the initial about:blank page when none of the srcdoc/src attributes are set', async () => {
			const browser = new Browser({ settings: { enableIframePageLoading: true } });
			const page = browser.newPage();
			const window = page.mainFrame.window;
			const document = window.document;
			const element = <HTMLIFrameElement>document.createElement('iframe');
			page.mainFrame.url = 'https://localhost:8080';

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() => {
				return Promise.resolve(<Response>(<unknown>{
					text: () => Promise.resolve('<html><head></head><body>Test</body></html>'),
					ok: true,
					headers: new Headers()
				}));
			});
			const actualFrameUrl = await new Promise((resolve) => {
				element.src = 'https://localhost:8080/iframe.html';
				const firstLoad = (): void => {
					element.removeEventListener('load', firstLoad);
					element.addEventListener('load', () => {
						resolve(page.mainFrame.childFrames[0].url);
					});
					element.removeAttribute('src');
				};
				element.addEventListener('load', firstLoad);
				document.body.appendChild(element);
			});
			expect(actualFrameUrl).toBe('about:blank');
		});
	});

	describe('get contentDocument()', () => {
		it('Returns content document for "about:blank".', () => {
			element.src = 'about:blank';
			expect(element.contentDocument).toBe(null);
			document.body.appendChild(element);
			expect(element.contentWindow?.parent === window).toBe(true);
			expect(element.contentDocument?.documentElement.innerHTML).toBe('<head></head><body></body>');
		});
	});

	describe('get tabIndex()', () => {
		it('Returns "0" by default.', () => {
			const element = document.createElement('iframe');
			expect(element.tabIndex).toBe(0);
		});

		it('Returns the attribute "tabindex" as a number.', () => {
			const element = document.createElement('iframe');
			element.setAttribute('tabindex', '5');
			expect(element.tabIndex).toBe(5);
		});

		it('Returns "0" for NaN numbers.', () => {
			const element = document.createElement('iframe');
			element.setAttribute('tabindex', 'invalid');
			expect(element.tabIndex).toBe(0);
		});
	});

	describe('set tabIndex()', () => {
		it('Sets the attribute "tabindex".', () => {
			const element = document.createElement('iframe');
			element.tabIndex = 5;
			expect(element.getAttribute('tabindex')).toBe('5');
			element.tabIndex = -1;
			expect(element.getAttribute('tabindex')).toBe('-1');
			element.tabIndex = <number>(<unknown>'invalid');
			expect(element.getAttribute('tabindex')).toBe('0');
		});
	});
});
