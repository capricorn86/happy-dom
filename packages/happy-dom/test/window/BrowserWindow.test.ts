import CSSStyleDeclaration from '../../src/css/declaration/CSSStyleDeclaration.js';
import Document from '../../src/nodes/document/Document.js';
import type HTMLLinkElement from '../../src/nodes/html-link-element/HTMLLinkElement.js';
import HTMLElement from '../../src/nodes/html-element/HTMLElement.js';
import ResourceFetch from '../../src/fetch/ResourceFetch.js';
import type HTMLScriptElement from '../../src/nodes/html-script-element/HTMLScriptElement.js';
import type Window from '../../src/window/Window.js';
import BrowserWindow from '../../src/window/BrowserWindow.js';
import Navigator from '../../src/navigator/Navigator.js';
import Headers from '../../src/fetch/Headers.js';
import Selection from '../../src/selection/Selection.js';
import DOMException from '../../src/exception/DOMException.js';
import DOMExceptionNameEnum from '../../src/exception/DOMExceptionNameEnum.js';
import CustomElement from '../CustomElement.js';
import Request from '../../src/fetch/Request.js';
import Response from '../../src/fetch/Response.js';
import Fetch from '../../src/fetch/Fetch.js';
import type MessageEvent from '../../src/event/events/MessageEvent.js';
import Event from '../../src/event/Event.js';
import type ErrorEvent from '../../src/event/events/ErrorEvent.js';
import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import Permissions from '../../src/permissions/Permissions.js';
import Clipboard from '../../src/clipboard/Clipboard.js';
import PackageVersion from '../../src/version.js';
import type HTMLDialogElement from '../../src/nodes/html-dialog-element/HTMLDialogElement.js';
import Browser from '../../src/browser/Browser.js';
import * as PropertySymbol from '../../src/PropertySymbol.js';
import type BrowserWindowProxy from '../../src/window/BrowserWindowProxy.js';
import BrowserFrameFactory from '../../src/browser/utilities/BrowserFrameFactory.js';
import BrowserFrameNavigator from '../../src/browser/utilities/BrowserFrameNavigator.js';
import BrowserWindowDestroyUtility from '../../src/window/BrowserWindowDestroyUtility.js';
import type IBrowser from '../../src/browser/types/IBrowser.js';
import type IBrowserFrame from '../../src/browser/types/IBrowserFrame.js';
import type IBrowserPage from '../../src/browser/types/IBrowserPage.js';
import AdoptedStyleSheetCustomElement from '../AdoptedStyleSheetCustomElement.js';
import Location from '../../src/location/Location.js';
import HTMLElementConfig from '../../src/config/HTMLElementConfig.js';

import '../types.d.js';
import type EventTarget from '../../src/event/EventTarget.js';
import EventPhaseEnum from '../../src/event/EventPhaseEnum.js';
import { PerformanceEntry, PerformanceObserver } from 'perf_hooks';
import { URLSearchParams } from 'url';
import Stream from 'stream';
import { ReadableStream } from 'stream/web';
import SVGElementConfig from '../../src/config/SVGElementConfig.js';
import BrowserWindowProxyTestUtility from './BrowserWindowProxyTestUtility.js';

const PLATFORM =
	'X11; ' +
	process.platform.charAt(0).toUpperCase() +
	process.platform.slice(1) +
	' ' +
	process.arch;

const PROPERTY_EVENTS = [
	'onsearch',
	'onappinstalled',
	'onbeforeinstallprompt',
	'onabort',
	'onbeforeinput',
	'onbeforematch',
	'onbeforetoggle',
	'onblur',
	'oncancel',
	'oncanplay',
	'oncanplaythrough',
	'onchange',
	'onclick',
	'onclose',
	'oncommand',
	'oncontentvisibilityautostatechange',
	'oncontextlost',
	'oncontextmenu',
	'oncontextrestored',
	'oncuechange',
	'ondblclick',
	'ondrag',
	'ondragend',
	'ondragenter',
	'ondragleave',
	'ondragover',
	'ondragstart',
	'ondrop',
	'ondurationchange',
	'onemptied',
	'onended',
	'onerror',
	'onfocus',
	'onformdata',
	'oninput',
	'oninvalid',
	'onkeydown',
	'onkeypress',
	'onkeyup',
	'onload',
	'onloadeddata',
	'onloadedmetadata',
	'onloadstart',
	'onmousedown',
	'onmouseenter',
	'onmouseleave',
	'onmousemove',
	'onmouseout',
	'onmouseover',
	'onmouseup',
	'onmousewheel',
	'onpause',
	'onplay',
	'onplaying',
	'onprogress',
	'onratechange',
	'onreset',
	'onresize',
	'onscroll',
	'onscrollend',
	'onsecuritypolicyviolation',
	'onseeked',
	'onseeking',
	'onselect',
	'onslotchange',
	'onstalled',
	'onsubmit',
	'onsuspend',
	'ontimeupdate',
	'ontoggle',
	'onvolumechange',
	'onwaiting',
	'onwebkitanimationend',
	'onwebkitanimationiteration',
	'onwebkitanimationstart',
	'onwebkittransitionend',
	'onwheel',
	'onauxclick',
	'ongotpointercapture',
	'onlostpointercapture',
	'onpointerdown',
	'onpointermove',
	'onpointerup',
	'onpointercancel',
	'onpointerover',
	'onpointerout',
	'onpointerenter',
	'onpointerleave',
	'onselectstart',
	'onselectionchange',
	'onanimationcancel',
	'onanimationend',
	'onanimationiteration',
	'onanimationstart',
	'ontransitionrun',
	'ontransitionstart',
	'ontransitionend',
	'ontransitioncancel',
	'onbeforexrselect',
	'onafterprint',
	'onbeforeprint',
	'onbeforeunload',
	'onhashchange',
	'onlanguagechange',
	'onmessage',
	'onmessageerror',
	'onoffline',
	'ononline',
	'onpagehide',
	'onpageshow',
	'onpopstate',
	'onrejectionhandled',
	'onstorage',
	'onunhandledrejection',
	'onunload',
	'ondevicemotion',
	'ondeviceorientation',
	'ondeviceorientationabsolute',
	'onpointerrawupdate',
	'onpageswap',
	'onpagereveal',
	'onscrollsnapchange',
	'onscrollsnapchanging',
	'ongamepadconnected',
	'ongamepaddisconnected'
];

describe('BrowserWindow', () => {
	let browser: IBrowser;
	let browserPage: IBrowserPage;
	let browserFrame: IBrowserFrame;
	let window: BrowserWindow;
	let document: Document;

	beforeEach(() => {
		browser = new Browser({
			settings: { enableJavaScriptEvaluation: true, suppressCodeGenerationFromStringsWarning: true }
		});
		browserPage = browser.newPage();
		browserFrame = browserPage.mainFrame;
		window = browserFrame.window;
		document = window.document;
		window.customElements.define('custom-element', CustomElement);
		window.customElements.define(
			'adopted-style-sheet-custom-element',
			AdoptedStyleSheetCustomElement
		);
	});

	afterEach(() => {
		resetMockedModules();
		vi.restoreAllMocks();
	});

	describe('constructor()', () => {
		it('Outputs a warning if "enableJavaScriptEvaluation" is enabled in an environment with code generation enabled.', () => {
			const consoleWarn: string[] = [];
			vi.spyOn(globalThis.console, 'warn').mockImplementation((...args: any[]) =>
				consoleWarn.push(args.join(' '))
			);
			const browser = new Browser({ settings: { enableJavaScriptEvaluation: true } });

			browser.newPage();

			expect(consoleWarn).toEqual([
				'\nWarning! Happy DOM has JavaScript evaluation enabled and is running in an insecure environment.' +
					'\n\nA VM Context is not an isolated environment, and if you run untrusted code you are at risk of RCE (Remote Code Execution) attacks. The attacker can escape the VM and run code at process level.' +
					'\n\nIt is recommended to disable code generation and freeze all builtins at process level by running node with the flags "--disallow-code-generation-from-strings" and "--frozen-intrinsics".' +
					' You can suppress this warning by setting "suppressInsecureJavaScriptEnvironmentWarning" to "true" at your own risk.' +
					'\n\nFor more information, see https://github.com/capricorn86/happy-dom/wiki/JavaScript-Evaluation-Warning\n\n'
			]);
		});

		it('Does not output a warning if "enableJavaScriptEvaluation" is disabled.', () => {
			const consoleWarn: string[] = [];
			vi.spyOn(globalThis.console, 'warn').mockImplementation((...args: any[]) =>
				consoleWarn.push(args.join(' '))
			);
			const browser = new Browser();

			new BrowserWindow(browser.newPage().mainFrame);

			expect(consoleWarn.length).toBe(0);
		});

		it('Does not output a warning if "suppressCodeGenerationFromStringsWarning" is enabled.', () => {
			const consoleWarn: string[] = [];
			vi.spyOn(globalThis.console, 'warn').mockImplementation((...args: any[]) =>
				consoleWarn.push(args.join(' '))
			);
			const browser = new Browser({
				settings: {
					enableJavaScriptEvaluation: true,
					suppressCodeGenerationFromStringsWarning: true
				}
			});

			new BrowserWindow(browser.newPage().mainFrame);

			expect(consoleWarn.length).toBe(0);
		});

		it('Does not output a warning if "suppressInsecureJavaScriptEnvironmentWarning" is enabled.', () => {
			const consoleWarn: string[] = [];
			vi.spyOn(globalThis.console, 'warn').mockImplementation((...args: any[]) =>
				consoleWarn.push(args.join(' '))
			);
			const browser = new Browser({
				settings: {
					enableJavaScriptEvaluation: true,
					suppressInsecureJavaScriptEnvironmentWarning: true
				}
			});

			new BrowserWindow(browser.newPage().mainFrame);

			expect(consoleWarn.length).toBe(0);
		});
	});

	describe('get on{event}()', () => {
		for (const event of PROPERTY_EVENTS) {
			it(`Returns null for "${event}" by default.`, () => {
				for (const event of PROPERTY_EVENTS) {
					expect((<any>window)[event]).toBeNull();
				}
			});

			it(`Sets and gets event handler for "${event}".`, () => {
				let isTriggered = false;
				const handler = (): boolean => (isTriggered = true);
				(<any>window)[event] = handler;
				expect((<any>window)[event]).toBe(handler);

				// Special case for "onload" event, as it is triggered during the initialization of the window.
				if (event !== 'onload') {
					const div = document.createElement('div');
					window.document.body.appendChild(div);
					div.dispatchEvent(new Event(event.slice(2), { bubbles: true }));
					expect(isTriggered).toBe(true);
				}
			});
		}
	});

	describe('get happyDOM()', () => {
		it('Returns "undefined" for an attached browser.', () => {
			expect((<any>browserFrame.window)['happyDOM']).toBeUndefined();
		});
	});

	describe('get closed()', () => {
		it('Returns false for an open window.', () => {
			expect(window.closed).toBe(false);
		});

		it('Returns true after the frame has navigated to a new document.', async () => {
			await browserFrame.goto('about:blank');
			expect(window.closed).toBe(true);
			expect(browserFrame.window.closed).toBe(false);
		});

		it('Returns true while the frame is being closed, before the window has been destroyed.', async () => {
			BrowserFrameFactory.createChildFrame(browserFrame);

			const promise = browserPage.close();

			expect(window.closed).toBe(true);
			expect(window.open('about:blank')).toBe(null);
			expect(browser.defaultContext.pages.length).toBe(0);

			await promise;
		});
	});

	describe('get document()', () => {
		it('Returns the document.', () => {
			expect(window.document).toBeInstanceOf(Document);

			expect(window.document.isConnected).toBe(true);
			expect(window.document.defaultView).toBe(window);

			expect(window.document.documentElement.ownerDocument).toBe(window.document);
			expect(window.document.documentElement.isConnected).toBe(true);
			expect(window.document.documentElement.getRootNode()).toBe(window.document);

			expect(window.document.head.ownerDocument).toBe(window.document);
			expect(window.document.head.isConnected).toBe(true);
			expect(window.document.head.getRootNode()).toBe(window.document);

			expect(window.document.body.ownerDocument).toBe(window.document);
			expect(window.document.body.isConnected).toBe(true);
			expect(window.document.body.getRootNode()).toBe(window.document);
		});
	});

	describe('get Object()', () => {
		it('Is not the same as {}.constructor when inside the VM.', () => {
			expect(typeof window.Object).toBe('function');
			expect({}.constructor).not.toBe(window.Object);
		});

		it('Is the same as {}.constructor when using eval().', () => {
			expect(window.eval('({}).constructor === window.Object')).toBe(true);
		});
	});

	describe('get Function()', () => {
		it('Is not the same as (() => {}).constructor when inside the VM.', () => {
			expect(typeof window.Function).toBe('function');
			expect((() => {}).constructor).not.toBe(window.Function);
		});

		it('Is the same as (() => {}).constructor when using eval().', () => {
			expect(window.Function('return (() => {}).constructor === window.Function')()).toBe(true);
		});

		it('Does not execute unsafe code using import', () => {
			expect(() => window.Function('return import("process")')()).rejects.toThrow();
		});
	});

	describe('get Array()', () => {
		it('Is not the same as [].constructor when inside the VM.', () => {
			expect(typeof window.Array).toBe('function');
			expect([].constructor).not.toBe(window.Array);
		});

		it('Is the same as [].constructor when using eval().', () => {
			expect(window.eval('[].constructor === window.Array')).toBe(true);
		});
	});

	describe('get ArrayBuffer()', () => {
		it('Is defined.', () => {
			expect(typeof window.ArrayBuffer).toBe('function');
		});
	});

	describe('get Buffer()', () => {
		it('Is defined.', () => {
			expect(typeof window.Buffer).toBe('function');
		});
	});

	describe('get Headers()', () => {
		it('Returns Headers class.', () => {
			expect(new window.Headers()).toBeInstanceOf(Headers);
		});
	});

	describe('get Response()', () => {
		it('Returns Response class.', () => {
			const response = new window.Response();
			expect(response instanceof Response).toBe(true);
		});
	});

	describe('get Request()', () => {
		it('Returns Request class.', () => {
			const request = new window.Request('https://localhost:8080/test/page/');
			expect(request instanceof Request).toBe(true);
		});
	});

	describe('get PerformanceObserver()', () => {
		it('Returns PerformanceObserver class.', () => {
			expect(window.PerformanceObserver).toBe(PerformanceObserver);
			expect(window.PerformanceEntry).toBe(PerformanceEntry);
			expect(window.PerformanceObserverEntryList.name).toBe('PerformanceObserverEntryList');

			expect(() => new window.PerformanceObserverEntryList()).toThrow(
				new TypeError('Illegal constructor')
			);
		});
	});

	describe('get {ElementClass}()', () => {
		for (const tagName of Object.keys(HTMLElementConfig)) {
			it(`Exposes the HTML element class "${HTMLElementConfig[tagName].className}" for tag name "${tagName}"`, () => {
				expect((<any>window)[HTMLElementConfig[tagName].className].name).toBe(
					HTMLElementConfig[tagName].className
				);
			});
		}

		for (const tagName of Object.keys(SVGElementConfig)) {
			it(`Exposes the SVG element class "${SVGElementConfig[tagName]}" for tag name "${tagName}"`, () => {
				expect((<any>window)[SVGElementConfig[tagName].className].name).toBe(
					SVGElementConfig[tagName].className
				);
			});
		}
	});

	describe('get performance()', () => {
		it('Exposes "performance" from NodeJS.', () => {
			expect(typeof window.performance.now()).toBe('number');
		});
	});

	describe('get process()', () => {
		it('Returns undefined.', () => {
			expect((<any>window)['process']).toBeUndefined();
		});
	});

	describe('get crypto()', () => {
		it('Exposes "crypto" from the NodeJS crypto package.', () => {
			const array = new Uint32Array(5);
			window.crypto.getRandomValues(array);
			expect(array[0]).toBeGreaterThan(0);
			expect(array[1]).toBeGreaterThan(0);
			expect(array[2]).toBeGreaterThan(0);
			expect(array[3]).toBeGreaterThan(0);
			expect(array[4]).toBeGreaterThan(0);
		});
	});

	describe('get TextEncoder()', () => {
		it('Returns an instance of TextEncoder.', () => {
			expect(window.TextEncoder).toBe(TextEncoder);
		});
	});

	describe('get TextDecoder()', () => {
		it('Returns an instance of TextDecoder.', () => {
			expect(window.TextDecoder).toBe(TextDecoder);
		});
	});

	describe('get location()', () => {
		it('Returns an instance of Location', () => {
			expect(window.location).toBeInstanceOf(Location);
		});
	});

	describe('set location()', () => {
		it('Sets the location.', async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
				this: Fetch
			): Promise<Response> {
				return Promise.resolve(new window.Response(''));
			});
			window.location = 'https://localhost:8080/test/page/';
			expect(window === browserFrame.window).toBe(false);
			expect(browserFrame.window.location.href).toBe('https://localhost:8080/test/page/');
		});
	});

	describe('get navigator()', () => {
		it('Returns an instance of Navigator with browser data.', () => {
			expect(window.navigator instanceof Navigator).toBe(true);

			const referenceValues = {
				appCodeName: 'Mozilla',
				appName: 'Netscape',
				appVersion: `5.0 (${PLATFORM}) AppleWebKit/537.36 (KHTML, like Gecko) HappyDOM/${PackageVersion.version}`,
				cookieEnabled: true,
				credentials: null,
				doNotTrack: 'unspecified',
				geolocation: null,
				hardwareConcurrency: 8,
				language: 'en-US',
				languages: ['en-US', 'en'],
				locks: null,
				maxTouchPoints: 0,
				mimeTypes: {
					length: 0
				},
				onLine: true,
				permissions: new Permissions(window),
				clipboard: new Clipboard(window),
				platform: PLATFORM,
				plugins: {
					length: 0
				},
				product: 'Gecko',
				productSub: '20100101',
				userAgent: `Mozilla/5.0 (${PLATFORM}) AppleWebKit/537.36 (KHTML, like Gecko) HappyDOM/${PackageVersion.version}`,
				vendor: '',
				vendorSub: '',
				webdriver: true
			};

			for (const propertyKey in referenceValues) {
				expect((<any>window.navigator)[propertyKey]).toEqual((<any>referenceValues)[propertyKey]);
			}
		});
	});

	for (const [property, coordinate, alias] of <const>[
		['screenX', 'screenX', 'screenLeft'],
		['screenLeft', 'screenX', 'screenX'],
		['screenY', 'screenY', 'screenTop'],
		['screenTop', 'screenY', 'screenY']
	]) {
		describe(`get ${property}()`, () => {
			it('Returns the screen position from the page viewport.', () => {
				browserPage.setViewport({ [coordinate]: -100 });
				expect(window[property]).toBe(-100);
				browserPage.setViewport({ [coordinate]: 0 });
				expect(window[property]).toBe(0);
			});
		});

		describe(`set ${property}()`, () => {
			it('Overrides the property without moving the window or changing its alias.', () => {
				browserPage.setViewport({ [coordinate]: 100 });
				window[property] = 200;
				browserPage.setViewport({ [coordinate]: 300 });
				expect(window[property]).toBe(200);
				expect(window[alias]).toBe(300);
				expect(browserPage.viewport[coordinate]).toBe(300);
			});
		});
	}

	describe('get innerWidth()', () => {
		it('Returns the viewport width.', () => {
			browserPage.setViewport({ width: 100 });
			expect(window.innerWidth).toBe(100);
		});
	});

	describe('set innerWidth()', () => {
		it('Sets inner width.', () => {
			window.innerWidth = 100;
			expect(window.innerWidth).toBe(100);
			expect(browserPage.viewport.width).toBe(1024);
		});
	});

	describe('get innerHeight()', () => {
		it('Returns the viewport height.', () => {
			browserPage.setViewport({ height: 100 });
			expect(window.innerHeight).toBe(100);
		});
	});

	describe('set innerHeight()', () => {
		it('Sets inner height.', () => {
			window.innerHeight = 100;
			expect(window.innerHeight).toBe(100);
			expect(browserPage.viewport.height).toBe(768);
		});
	});

	describe('get outerWidth()', () => {
		it('Returns the viewport width.', () => {
			browserPage.setViewport({ width: 100 });
			expect(window.outerWidth).toBe(100);
		});
	});

	describe('set outerWidth()', () => {
		it('Sets outer width.', () => {
			window.outerWidth = 100;
			expect(window.outerWidth).toBe(100);
			expect(browserPage.viewport.width).toBe(1024);
		});
	});

	describe('get outerHeight()', () => {
		it('Returns the viewport height.', () => {
			browserPage.setViewport({ height: 100 });
			expect(window.outerHeight).toBe(100);
		});
	});

	describe('set outerHeight()', () => {
		it('Sets outer height.', () => {
			window.outerHeight = 100;
			expect(window.outerHeight).toBe(100);
			expect(browserPage.viewport.height).toBe(768);
		});
	});

	describe('get devicePixelRatio()', () => {
		it('Returns the viewport devicePixelRatio.', () => {
			browserPage.setViewport({ devicePixelRatio: 2 });
			expect(window.devicePixelRatio).toBe(2);
		});
	});

	describe('set devicePixelRatio()', () => {
		it('Sets devicePixelRatio.', () => {
			window.devicePixelRatio = 2;
			expect(window.devicePixelRatio).toBe(2);
			expect(browserPage.viewport.devicePixelRatio).toBe(1);
		});
	});

	describe('get screen()', () => {
		it('Returns the "Screen" object.', () => {
			expect(window.screen).toBeInstanceOf(window.Screen);
		});
	});

	describe('get localStorage()', () => {
		it('Returns the "localStorage" object.', () => {
			expect(window.localStorage).toBeInstanceOf(window.Storage);
		});
	});

	describe('get sessionStorage()', () => {
		it('Returns the "sessionStorage" object.', () => {
			expect(window.sessionStorage).toBeInstanceOf(window.Storage);
		});
	});

	describe('get URLSearchParams()', () => {
		it('Returns the URLSearchParams class.', () => {
			expect(window.URLSearchParams).toBe(URLSearchParams);
		});
	});

	describe('get WritableStream()', () => {
		it('Returns the WritableStream class.', () => {
			expect(window.WritableStream).toBe(Stream.Writable);
		});
	});

	describe('get ReadableStream()', () => {
		it('Returns the ReadableStream class.', () => {
			expect(window.ReadableStream).toBe(ReadableStream);
		});
	});

	describe('get TransformStream()', () => {
		it('Returns the TransformStream class.', () => {
			expect(window.TransformStream).toBe(Stream.Transform);
		});
	});

	describe('eval()', () => {
		it('Respects direct eval.', () => {
			const result = window.eval(`
			variable = 'globally defined';
			(function () {
				var variable = 'locally defined';
				return eval('variable');
			})()`);
			expect(result).toBe('locally defined');
			expect((<any>window)['variable']).toBe('globally defined');
		});

		it('Respects indirect eval.', () => {
			const result = window.eval(`
			variable = 'globally defined';
			(function () {
				var variable = 'locally defined';
				return (0,eval)('variable');
			})()`);
			expect(result).toBe('globally defined');
			expect((<any>window)['variable']).toBe('globally defined');
		});

		it('Has access to the window and document.', () => {
			window.eval(`window.variable = document.characterSet;`);
			expect((<any>window)['variable']).toBe('UTF-8');
		});
	});

	describe('getComputedStyle()', () => {
		it('Handles default properties "display" and "direction".', () => {
			const element = document.createElement('div');
			const computedStyle = window.getComputedStyle(element);

			expect(computedStyle.display).toBe('');

			window.document.body.appendChild(element);

			expect(computedStyle.direction).toBe('ltr');
			expect(computedStyle.display).toBe('block');
		});

		it('Handles default properties "display" on a dialog element.', () => {
			const element = <HTMLDialogElement>document.createElement('dialog');
			const computedStyle = window.getComputedStyle(element);

			expect(computedStyle.display).toBe('');

			window.document.body.appendChild(element);

			expect(computedStyle.display).toBe('none');

			element.show();

			expect(computedStyle.display).toBe('block');

			element.close();

			expect(computedStyle.display).toBe('none');
		});

		it('Returns a CSSStyleDeclaration object with computed styles that are live updated whenever the element styles are changed.', () => {
			const element = document.createElement('div');
			const computedStyle = window.getComputedStyle(element);

			element.style.color = 'red';

			expect(computedStyle instanceof CSSStyleDeclaration).toBe(true);

			expect(computedStyle.color).toBe('');

			window.document.body.appendChild(element);

			expect(computedStyle.color).toBe('red');

			element.style.color = 'green';

			expect(computedStyle.color).toBe('green');
		});

		it('Updates inherited values in the whole subtree when an ancestor is changed.', () => {
			document.head.innerHTML = '<style>.red { color: rgb(255, 0, 0); }</style>';
			document.body.innerHTML =
				'<div id="d0" class="red"><div id="d1"><div id="d2"><div id="d3"><span id="d4">Test</span></div></div></div></div>';

			const ids = ['d0', 'd1', 'd2', 'd3', 'd4'];
			const color = (id: string): string =>
				window.getComputedStyle(document.getElementById(id)!).color;

			expect(ids.map(color)).toEqual([
				'rgb(255, 0, 0)',
				'rgb(255, 0, 0)',
				'rgb(255, 0, 0)',
				'rgb(255, 0, 0)',
				'rgb(255, 0, 0)'
			]);

			document.getElementById('d0')!.classList.remove('red');

			expect(ids.map(color)).toEqual(['', '', '', '', '']);

			(<HTMLElement>document.getElementById('d2')).style.color = 'rgb(0, 128, 0)';

			expect(ids.map(color)).toEqual([
				'',
				'',
				'rgb(0, 128, 0)',
				'rgb(0, 128, 0)',
				'rgb(0, 128, 0)'
			]);
		});

		it('Returns a CSSStyleDeclaration object with computed styles from style sheets.', () => {
			const parent = document.createElement('div');
			const element = document.createElement('span');
			const computedStyle = window.getComputedStyle(element);
			const parentStyle = document.createElement('style');
			const elementStyle = document.createElement('style');

			browserFrame.page.setViewport({ width: 1024 });

			parentStyle.innerHTML = `
				div {
					font: 12px/1.5 "Helvetica Neue", Helvetica, Arial,sans-serif;
					color: red !important;
					cursor: pointer;
				}

				div span {
					border-radius: 1px !important;
                    direction: ltr;
				}

				.mySpan {
                    /* Should have higher priority because of the specifity of the rule */
                    direction: rtl;
				}

				@media (min-width: 1024px) {
					div {
						font-size: 14px;
					}
				}

				@media (max-width: ${768 / 16}rem) {
					div {
						font-size: 20px;
					}
				}
			`;

			element.className = 'mySpan';
			elementStyle.innerHTML = `
				span {
					border: 1px solid #000;
					border-radius: 2px;
					color: green;
					cursor: default;
                    direction: ltr;
				}
			`;

			parent.appendChild(elementStyle);
			parent.appendChild(element);

			document.body.appendChild(parentStyle);
			document.body.appendChild(parent);

			expect(computedStyle.font).toBe('14px / 1.5 "Helvetica Neue", Helvetica, Arial, sans-serif');
			expect(computedStyle.border).toBe('1px solid #000');
			expect(computedStyle.borderRadius).toBe('1px');
			expect(computedStyle.color).toBe('red');
			expect(computedStyle.cursor).toBe('default');
			expect(computedStyle.direction).toBe('rtl');
		});

		it('Returns a CSSStyleDeclaration object with computed styles from style sheets for elements in a HTMLShadowRoot.', () => {
			const element = document.createElement('span');
			const elementStyle = document.createElement('style');
			const customElement = <CustomElement>document.createElement('custom-element');
			const elementComputedStyle = window.getComputedStyle(element);

			elementStyle.innerHTML = `
				span {
					color: green;
				}
			`;

			document.body.appendChild(elementStyle);
			document.body.appendChild(element);
			document.body.appendChild(customElement);

			const customElementComputedStyle = window.getComputedStyle(
				<HTMLElement>customElement.shadowRoot?.querySelector('span')
			);

			// Default value on HTML is "16px Times New Roman"
			expect(elementComputedStyle.font).toBe('16px "Times New Roman"');
			expect(elementComputedStyle.color).toBe('green');

			expect(customElementComputedStyle.color).toBe('yellow');
			expect(customElementComputedStyle.font).toBe(
				'14px "Lucida Grande", Helvetica, Arial, sans-serif'
			);
		});

		it('Returns a CSSStyleDeclaration object with computed styles from adopted style sheets for elements in a HTMLShadowRoot.', () => {
			const element = document.createElement('span');
			const customElement = <CustomElement>(
				document.createElement('adopted-style-sheet-custom-element')
			);
			const elementComputedStyle = window.getComputedStyle(element);

			const styleSheet = new window.CSSStyleSheet();
			styleSheet.replaceSync(`
                span {
					color: green;
                }
            `);
			document.adoptedStyleSheets = [styleSheet];

			document.body.appendChild(element);
			document.body.appendChild(customElement);

			const customElementComputedStyle = window.getComputedStyle(
				<HTMLElement>customElement.shadowRoot?.querySelector('span')
			);

			// Default value on HTML is "16px Times New Roman"
			expect(elementComputedStyle.font).toBe('16px "Times New Roman"');
			expect(elementComputedStyle.color).toBe('green');

			expect(customElementComputedStyle.color).toBe('yellow');
			expect(customElementComputedStyle.font).toBe(
				'14px "Lucida Grande", Helvetica, Arial, sans-serif'
			);
		});

		it('Returns values defined by a CSS variables.', () => {
			const parent = document.createElement('div');
			const element = document.createElement('span');
			const computedStyle = window.getComputedStyle(element);
			const parentStyle = document.createElement('style');
			const elementStyle = document.createElement('style');

			browserFrame.page.setViewport({ width: 1024 });

			parentStyle.innerHTML = `
                html {
                    font: 14px "Times New Roman";
                }

				div {
					--color-variable: #000;
					--border-variable: 1px solid var(--color-variable);
					--font-variable: 1rem "Tahoma";
				}
			`;

			elementStyle.innerHTML = `
				span {
					border: var(--border-variable);
					font: var(--font-variable);
                    color: var(--invalid-variable);
				}
			`;

			parent.appendChild(elementStyle);
			parent.appendChild(element);

			document.body.appendChild(parentStyle);
			document.body.appendChild(parent);

			expect(computedStyle.border).toBe('1px solid #000');
			expect(computedStyle.font).toBe('14px Tahoma');
			expect(computedStyle.color).toBe('');
		});

		it('Returns values defined by a CSS variables when a fallback is used.', () => {
			const parent = document.createElement('div');
			const element = document.createElement('span');
			const computedStyle = window.getComputedStyle(element);
			const parentStyle = document.createElement('style');
			const elementStyle = document.createElement('style');

			browserFrame.page.setViewport({ width: 1024 });

			parentStyle.innerHTML = `
                html {
                    font: 14px "Times New Roman";
                }

				div {
					--border-variable: 1px solid var(--color-variable, #000);
					--font-variable: 1rem "Tahoma";
				}
			`;

			elementStyle.innerHTML = `
				span {
					border: var(--border-variable);
					font: var(--font-variable);
                    color: var(--invalid-variable);
				}
			`;

			parent.appendChild(elementStyle);
			parent.appendChild(element);

			document.body.appendChild(parentStyle);
			document.body.appendChild(parent);

			expect(computedStyle.border).toBe('1px solid #000');
			expect(computedStyle.font).toBe('14px Tahoma');
			expect(computedStyle.color).toBe('');
		});

		it('Returns values defined by a CSS variables when multiple fallbacks are used', () => {
			const div = document.createElement('div');
			const divStyle = document.createElement('style');

			divStyle.innerHTML = `
				div {
					color: var(--my-var, var(--my-background, pink));

					--color1: red;
					--color2: blue;
					--result1: var(--color1, var(--unknown, var(--unknown, green)));
					--result2: var(--unknown, var(--color1, var(--unknown, green)));
					--result3: var(--unknown, var(--unknown, var(--color1, green)));

					--result4: var(--unknown, var(--unknown, var(--unknown, var(--unknown, white))));

					--result5: var(--color1, var(--color2));
					--result6: var(--unknown, var(--color2));
					--result7: var(--unknown, blue);
				}
			`;

			document.body.appendChild(divStyle);
			document.body.appendChild(div);

			const computedStyle = window.getComputedStyle(div);
			expect(computedStyle.color).toBe('pink');

			expect(computedStyle.getPropertyValue('--result1')).toBe('red');
			expect(computedStyle.getPropertyValue('--result2')).toBe('red');
			expect(computedStyle.getPropertyValue('--result2')).toBe('red');

			expect(computedStyle.getPropertyValue('--result4')).toBe('white');

			expect(computedStyle.getPropertyValue('--result5')).toBe('red');
			expect(computedStyle.getPropertyValue('--result6')).toBe('blue');
			expect(computedStyle.getPropertyValue('--result7')).toBe('blue');
		});

		it('Returns values defined by a CSS variables when multiple chained variables are used.', () => {
			const div = document.createElement('div');
			const divStyle = document.createElement('style');

			divStyle.innerHTML = `
				div {
					--my-var1: var(--my-var2);
					--my-var2: var(--my-var3);
					--my-var3: var(--my-var4);
					--my-var4: pink;


					--color1: red;
					--color2: blue;
					--case1-result1: var(--case1-result2);
					--case1-result2: var(--case1-result3);
					--case1-result3: var(--case1-result4);
					--case1-result4: var(--color1, var(--color2));

					--case2-result1: var(--case2-result2);
					--case2-result2: var(--case2-result3);
					--case2-result3: var(--case2-result4);
					--case2-result4: var(--unknown, var(--color2));
				}
			`;

			document.body.appendChild(divStyle);
			document.body.appendChild(div);

			const computedStyle = window.getComputedStyle(div);

			expect(computedStyle.getPropertyValue('--my-var1')).toBe('pink');
			expect(computedStyle.getPropertyValue('--my-var2')).toBe('pink');
			expect(computedStyle.getPropertyValue('--my-var3')).toBe('pink');
			expect(computedStyle.getPropertyValue('--my-var4')).toBe('pink');

			expect(computedStyle.getPropertyValue('--case1-result1')).toBe('red');
			expect(computedStyle.getPropertyValue('--case1-result2')).toBe('red');
			expect(computedStyle.getPropertyValue('--case1-result3')).toBe('red');
			expect(computedStyle.getPropertyValue('--case1-result4')).toBe('red');

			expect(computedStyle.getPropertyValue('--case2-result1')).toBe('blue');
			expect(computedStyle.getPropertyValue('--case2-result2')).toBe('blue');
			expect(computedStyle.getPropertyValue('--case2-result3')).toBe('blue');
			expect(computedStyle.getPropertyValue('--case2-result4')).toBe('blue');
		});

		it('Resolves rgb values defined by a CSS variable in head when used in a rgb color.', () => {
			const div = document.createElement('div');
			div.style.cssText = 'background: rgb(var(--my-var1))';

			const rootStyle = document.createElement('style');

			rootStyle.innerHTML = `
				:root {
					--my-var1: 255 255 255;
				}
			`;

			document.head.appendChild(rootStyle);
			document.body.appendChild(div);

			const computedStyle = window.getComputedStyle(div);
			expect(computedStyle.backgroundColor).toBe('rgb(255 255 255)');
		});

		it('Returns a CSSStyleDeclaration object with computed styles containing "rem" and "em" measurement values converted to pixels.', () => {
			const parent = document.createElement('div');
			const element = document.createElement('span');
			const computedStyle = window.getComputedStyle(element);
			const parentStyle = document.createElement('style');
			const elementStyle = document.createElement('style');

			browserFrame.page.setViewport({ width: 1024 });

			parentStyle.innerHTML = `
                html {
                    font-size: 10px;
                }

				div {
                    font-size: 1.5rem;
				}
			`;

			elementStyle.innerHTML = `
                span {
					width: 10rem;
                    height: 10em;
                }
			`;

			parent.appendChild(elementStyle);
			parent.appendChild(element);

			document.body.appendChild(parentStyle);
			document.body.appendChild(parent);

			expect(computedStyle.width).toBe('100px');
			expect(computedStyle.height).toBe('150px');
		});

		it('Returns a CSSStyleDeclaration object with computed styles containing "%" measurement values that have not been converted, as it is not supported yet.', () => {
			const parent = document.createElement('div');
			const element = document.createElement('span');
			const computedStyle = window.getComputedStyle(element);
			const parentStyle = document.createElement('style');
			const elementStyle = document.createElement('style');

			browserFrame.page.setViewport({ width: 1024 });

			parentStyle.innerHTML = `
                html {
                    font-size: 62.5%;
                }

				div {
                    font-size: 1.5rem;
				}
			`;

			elementStyle.innerHTML = `
                span {
					width: 80%;
                    height: 10em;
                }
			`;

			parent.appendChild(elementStyle);
			parent.appendChild(element);

			document.body.appendChild(parentStyle);
			document.body.appendChild(parent);

			expect(computedStyle.width).toBe('80%');
			expect(computedStyle.height).toBe('150px');
		});

		it('Returns a CSSStyleDeclaration object with computed styles containing "rem" and "em" measurement values that has not been converted to pixels if the Happy DOM setting "disableComputedStyleRendering" is set to "true".', () => {
			browser.settings.disableComputedStyleRendering = true;
			document = window.document;

			const parent = document.createElement('div');
			const element = document.createElement('span');
			const computedStyle = window.getComputedStyle(element);
			const parentStyle = document.createElement('style');
			const elementStyle = document.createElement('style');

			parentStyle.innerHTML = `
                html {
                    font-size: 10px;
                }

				div {
                    font-size: 1.5rem;
				}
			`;

			elementStyle.innerHTML = `
                span {
					width: 10rem;
                    height: 10em;
                }
			`;

			parent.appendChild(elementStyle);
			parent.appendChild(element);

			document.body.appendChild(parentStyle);
			document.body.appendChild(parent);

			expect(computedStyle.width).toBe('10rem');
			expect(computedStyle.height).toBe('10em');
		});

		it('Returns a CSSStyleDeclaration object with computed styles from style sheets using :is() and where().', () => {
			const parent = document.createElement('div');
			const element = document.createElement('span');
			const computedStyle = window.getComputedStyle(element);
			const elementStyle = document.createElement('style');

			elementStyle.innerHTML = `
                /* Should have 10 priority as :is() will use the tag match as priority */
				:is(span) {
					color: green;
				}

                /* Should have 0 priority as :is() will have 0 in priority */
				:where(span) {
					color: red;
				}
			`;

			parent.appendChild(elementStyle);
			parent.appendChild(element);

			document.body.appendChild(parent);

			expect(computedStyle.color).toBe('green');
		});

		it('Handles variables in style attributes.', () => {
			const div = document.createElement('div');

			div.setAttribute('style', '--my-color1: pink;');

			const style = document.createElement('style');

			style.textContent = `
              div {
                border-color: var(--my-color1);
              }
            `;

			document.head.appendChild(style);
			document.body.appendChild(div);

			expect(window.getComputedStyle(div).getPropertyValue('border-color')).toBe('pink');
		});

		it('Handles variables in root pseudo element (:root).', () => {
			const div = document.createElement('div');
			const style = document.createElement('style');

			style.textContent = `
              :root {
                --my-color1: pink;
              }
              div {
                border-color: var(--my-color1);
              }
            `;

			document.head.appendChild(style);
			document.body.appendChild(div);

			expect(window.getComputedStyle(div).getPropertyValue('border-color')).toBe('pink');
		});

		it('Handles CSS in root pseudo element (:root).', () => {
			const div = document.createElement('div');
			const style = document.createElement('style');

			style.textContent = `
              :root {
                border-color: pink;
                font-size: 20px;
              }
            `;

			document.head.appendChild(style);
			document.body.appendChild(div);

			expect(
				window.getComputedStyle(document.documentElement).getPropertyValue('border-color')
			).toBe('pink');

			expect(window.getComputedStyle(div).getPropertyValue('font-size')).toBe('20px');
		});

		it('Handles CSS in scope pseudo element (:scope).', () => {
			const div = document.createElement('div');
			const style = document.createElement('style');

			style.textContent = `
              :scope {
                border-color: pink;
                font-size: 20px;
              }
            `;

			document.head.appendChild(style);
			document.body.appendChild(div);

			expect(
				window.getComputedStyle(document.documentElement).getPropertyValue('border-color')
			).toBe('pink');

			expect(window.getComputedStyle(div).getPropertyValue('font-size')).toBe('20px');
		});

		it('Handles CSS in a defined scope pseudo element (@scope).', () => {
			const div = document.createElement('div');
			const style = document.createElement('style');

			div.innerHTML = `
                <div class="light-theme">
                    <p>
                        Happy DOM
                        <a href="https://github.com/capricorn86/happy-dom">Link</a>,
                    </p>
                </div>

                <div class="dark-theme">
                    <p>
                        Happy DOM
                        <a href="https://github.com/capricorn86/happy-dom">Link</a>,
                    </p>
                </div>

                <div class="cool-theme">
                    <p>
                        Happy DOM
                        <a href="https://github.com/capricorn86/happy-dom">Link</a>,
                    </p>
                </div>
            `;

			style.textContent = `
              @scope (.light-theme) {
                :scope {
                    background-color: plum;
                }

                a {
                    color: darkmagenta;
                }
              }

              @scope (.dark-theme) {
                :scope {
                    background-color: darkmagenta;
                    color: antiquewhite;
                }

                a {
                    color: plum;
                }
              }

              @scope (.cool-theme) to (a) {
                :scope {
                    background-color: lightblue;
                }

                p {
                    font-size: 20px;
                }

                a {
                    color: blue;
                }
              }
            `;

			document.head.appendChild(style);
			document.body.appendChild(div);

			expect(
				window
					.getComputedStyle(document.querySelector('.light-theme')!)
					.getPropertyValue('background-color')
			).toBe('plum');

			expect(
				window.getComputedStyle(document.querySelector('.light-theme a')!).getPropertyValue('color')
			).toBe('darkmagenta');

			expect(
				window
					.getComputedStyle(document.querySelector('.dark-theme')!)
					.getPropertyValue('background-color')
			).toBe('darkmagenta');

			expect(
				window.getComputedStyle(document.querySelector('.dark-theme')!).getPropertyValue('color')
			).toBe('antiquewhite');

			expect(
				window.getComputedStyle(document.querySelector('.dark-theme a')!).getPropertyValue('color')
			).toBe('plum');

			expect(
				window
					.getComputedStyle(document.querySelector('.cool-theme')!)
					.getPropertyValue('background-color')
			).toBe('lightblue');

			// Should be empty as "a" ends the scope
			expect(
				window.getComputedStyle(document.querySelector('.cool-theme a')!).getPropertyValue('color')
			).toBe('');

			expect(
				window
					.getComputedStyle(document.querySelector('.cool-theme a')!)
					.getPropertyValue('font-size')
			).toBe('20px');
		});

		it('Handles CSS in a defined :host element with selector (":host(:root .class1.class2)").', () => {
			/**
			 *
			 */
			class TestElement extends HTMLElement {
				/**
				 *
				 */
				constructor() {
					super();
					const shadow = this.attachShadow({ mode: 'open' });
					shadow.innerHTML = `
                        <style>
                            :host(:root .class1.class2) {
                                background-color: pink;
                            }
                        </style>
                        <span>Test</span>
                    `;
				}
			}

			window.customElements.define('test-element', TestElement);

			const div = document.createElement('div');
			const testElement = document.createElement('test-element');

			div.appendChild(testElement);
			document.body.appendChild(div);

			const computedStyle = window.getComputedStyle(testElement);

			expect(computedStyle.getPropertyValue('background-color')).toBe('');

			testElement.className = 'class1 class2';

			expect(computedStyle.getPropertyValue('background-color')).toBe('pink');
		});

		it('Handles CSS in a defined :host-context element with selector (":host-context(:root .class1.class2)").', () => {
			/**
			 *
			 */
			class TestElement extends HTMLElement {
				/**
				 *
				 */
				constructor() {
					super();
					const shadow = this.attachShadow({ mode: 'open' });
					shadow.innerHTML = `
                        <style>
                            :host-context(:root .class1.class2) {
                                background-color: pink;
                            }
                        </style>
                        <span>Test</span>
                    `;
				}
			}

			window.customElements.define('test-element', TestElement);

			const div = document.createElement('div');
			const testElement = document.createElement('test-element');

			div.appendChild(testElement);
			document.body.appendChild(div);

			const computedStyle = window.getComputedStyle(testElement);

			expect(computedStyle.getPropertyValue('background-color')).toBe('');

			testElement.className = 'class1 class2';

			expect(computedStyle.getPropertyValue('background-color')).toBe('pink');
		});

		it('Handles CSS in a defined :host-context element with selector (":host-context(:root .class1.class2) span").', () => {
			/**
			 *
			 */
			class TestElement extends HTMLElement {
				/**
				 *
				 */
				constructor() {
					super();
					const shadow = this.attachShadow({ mode: 'open' });
					shadow.innerHTML = `
                        <style>
                            :host-context(:root .class1.class2) span {
                                background-color: pink;
                            }
                        </style>
                        <span>Test</span>
                    `;
				}
			}

			window.customElements.define('test-element', TestElement);

			const div = document.createElement('div');
			const testElement = document.createElement('test-element');

			div.appendChild(testElement);
			document.body.appendChild(div);

			const computedStyle = window.getComputedStyle(testElement.shadowRoot!.querySelector('span')!);

			expect(computedStyle.getPropertyValue('background-color')).toBe('');

			testElement.className = 'class1 class2';

			expect(computedStyle.getPropertyValue('background-color')).toBe('pink');
		});

		it('Ignores invalid selectors in parsed CSS.', () => {
			const parent = document.createElement('div');
			const element = document.createElement('span');
			const computedStyle = window.getComputedStyle(element);
			const elementStyle = document.createElement('style');

			elementStyle.innerHTML = `
                span {
                    color: green;
                }

                :not {
                    color: red;
                }

                %test {
                    color: red;
                }

                span:not {
                    color: red;
                }
			`;

			parent.appendChild(elementStyle);
			parent.appendChild(element);

			document.body.appendChild(parent);

			expect(computedStyle.color).toBe('green');
		});

		it('Uses inherited color when color is set to "inherit".', () => {
			const parent = document.createElement('div');
			const element = document.createElement('span');
			const computedStyle = window.getComputedStyle(element);
			const parentStyle = document.createElement('style');
			const elementStyle = document.createElement('style');

			parentStyle.innerHTML = `
                div {
                    color: red;
                }
            `;

			elementStyle.innerHTML = `
                span {
                    color: inherit;
                }
            `;

			parent.appendChild(elementStyle);
			parent.appendChild(element);

			document.body.appendChild(parentStyle);
			document.body.appendChild(parent);

			expect(computedStyle.color).toBe('red');
		});

		for (const measurement of [
			{ value: '100vw', result: '1024px' },
			{ value: '100vh', result: '768px' },
			{ value: '100vmin', result: '768px' },
			{ value: '100vmax', result: '1024px' },
			{ value: '1cm', result: '37.7812px' },
			{ value: '1mm', result: '3.7781px' },
			{ value: '1in', result: '96px' },
			{ value: '1pt', result: '1.3281px' },
			{ value: '1pc', result: '16px' },
			{ value: '1Q', result: '0.945px' }
		]) {
			it(`Returns a CSSStyleDeclaration object with computed styles for a "${measurement.value}" measurement value converted to pixels.`, () => {
				const element = document.createElement('div');
				element.style.width = measurement.value;
				document.body.appendChild(element);
				expect(window.getComputedStyle(element).width).toBe(measurement.result);
			});
		}
	});

	describe('eval()', () => {
		it('Evaluates code and returns the result.', () => {
			const result = <() => number>window.eval('() => 5');
			expect(result()).toBe(5);
		});
	});

	describe('setTimeout()', () => {
		it('Sets a timeout.', async () => {
			await new Promise((resolve) => {
				const timeoutId = window.setTimeout(resolve);
				expect(timeoutId.constructor.name).toBe('Timeout');
			});
		});

		it('Sets a timeout with single argument.', async () => {
			await new Promise((resolve) => {
				const callbackArgumentOne = 'hello';
				const timeoutId = window.setTimeout(
					(message: string) => {
						expect(message).toBe(callbackArgumentOne);
						resolve(null);
					},
					0,
					callbackArgumentOne
				);
				expect(timeoutId.constructor.name).toBe('Timeout');
			});
		});

		it('Sets a timeout with multiple arguments.', async () => {
			await new Promise((resolve) => {
				const callbackArgumentOne = 'hello';
				const callbackArgumentTwo = 1337;
				const timeoutId = window.setTimeout(
					(message: string, num: number) => {
						expect(message).toBe(callbackArgumentOne);
						expect(num).toBe(callbackArgumentTwo);
						resolve(null);
					},
					0,
					callbackArgumentOne,
					callbackArgumentTwo
				);
				expect(timeoutId.constructor.name).toBe('Timeout');
			});
		});

		it('Catches errors thrown in the callback.', async () => {
			await new Promise((resolve) => {
				let errorEvent: ErrorEvent | null = null;
				window.addEventListener('error', (event) => (errorEvent = <ErrorEvent>event));
				window.setTimeout(() => {
					throw new window.Error('Test error');
				});
				setTimeout(() => {
					expect((<ErrorEvent>(<unknown>errorEvent)).error).instanceOf(window.Error);
					expect((<ErrorEvent>(<unknown>errorEvent)).error?.message).toBe('Test error');
					expect((<ErrorEvent>(<unknown>errorEvent)).message).toBe('Test error');
					resolve(null);
				}, 2);
			});
		});

		it('Catches async errors thrown in the callback.', async () => {
			await new Promise((resolve) => {
				let errorEvent: ErrorEvent | null = null;
				window.addEventListener('error', (event) => (errorEvent = <ErrorEvent>event));
				window.setTimeout(async () => {
					await new Promise((resolve) => setTimeout(resolve, 0));
					throw new window.Error('Test error');
				});
				setTimeout(() => {
					expect((<ErrorEvent>(<unknown>errorEvent)).error).instanceOf(window.Error);
					expect((<ErrorEvent>(<unknown>errorEvent)).error?.message).toBe('Test error');
					expect((<ErrorEvent>(<unknown>errorEvent)).message).toBe('Test error');
					resolve(null);
				}, 20);
			});
		});

		it('Supports preventing timeout loops when the setting "preventTimerLoops" is set to "true".', async () => {
			let loopCount = 0;

			browser.settings.timer.preventTimerLoops = false;

			const timeoutLoop = (): void => {
				if (loopCount < 10) {
					loopCount++;
					window.setTimeout(timeoutLoop, loopCount < 3 ? 1 : 0);
				}
			};

			timeoutLoop();

			await new Promise((resolve) => setTimeout(resolve, 100));

			expect(loopCount).toBe(10);

			browser.settings.timer.preventTimerLoops = true;

			loopCount = 0;

			timeoutLoop();

			await new Promise((resolve) => setTimeout(resolve, 100));

			expect(loopCount).toBe(3);
		});

		it('Supports preventing timeout loops when the setting "preventTimerLoops" is set to an object with a limit.', async () => {
			let loopCount = 0;

			browser.settings.timer.preventTimerLoops = false;

			const timeoutLoop = (): void => {
				if (loopCount < 10) {
					loopCount++;
					window.setTimeout(timeoutLoop, loopCount < 3 ? 1 : 0);
				}
			};

			timeoutLoop();

			await new Promise((resolve) => setTimeout(resolve, 100));

			expect(loopCount).toBe(10);

			browser.settings.timer.preventTimerLoops = {
				timeout: 3
			};

			loopCount = 0;

			timeoutLoop();

			await new Promise((resolve) => setTimeout(resolve, 100));

			expect(loopCount).toBe(7);
		});
	});

	describe('queueMicrotask()', () => {
		it('Queues a microtask.', async () => {
			await new Promise((resolve) => {
				window.queueMicrotask(() => {
					resolve(null);
				});
			});
		});

		it('Makes it possible to cancel an ongoing microtask.', async () => {
			await new Promise((resolve) => {
				let isCallbackCalled = false;
				process.nextTick(() => {});
				window.queueMicrotask(() => {
					isCallbackCalled = true;
					resolve(null);
				});
				browserFrame.abort();
				setTimeout(() => {
					expect(isCallbackCalled).toBe(false);
					resolve(null);
				});
			});
		});

		it('Catches errors thrown in the callback.', async () => {
			await new Promise((resolve) => {
				let errorEvent: ErrorEvent | null = null;
				window.addEventListener('error', (event) => (errorEvent = <ErrorEvent>event));
				window.queueMicrotask(() => {
					throw new window.Error('Test error');
				});
				setTimeout(() => {
					expect((<ErrorEvent>(<unknown>errorEvent)).error).instanceOf(window.Error);
					expect((<ErrorEvent>(<unknown>errorEvent)).error?.message).toBe('Test error');
					expect((<ErrorEvent>(<unknown>errorEvent)).message).toBe('Test error');
					resolve(null);
				}, 2);
			});
		});

		it('Catches async errors thrown in the callback.', async () => {
			await new Promise((resolve) => {
				let errorEvent: ErrorEvent | null = null;
				window.addEventListener('error', (event) => (errorEvent = <ErrorEvent>event));
				window.queueMicrotask(async () => {
					await new Promise((resolve) => setTimeout(resolve, 0));
					throw new window.Error('Test error');
				});
				setTimeout(() => {
					expect((<ErrorEvent>(<unknown>errorEvent)).error).instanceOf(window.Error);
					expect((<ErrorEvent>(<unknown>errorEvent)).error?.message).toBe('Test error');
					expect((<ErrorEvent>(<unknown>errorEvent)).message).toBe('Test error');
					resolve(null);
				}, 20);
			});
		});
	});

	describe('clearTimeout()', () => {
		it('Clears a timeout.', () => {
			const timeoutId = window.setTimeout(() => {
				throw new Error('This timeout should have been canceled.');
			});
			window.clearTimeout(timeoutId);
		});

		it('Supports number values.', () => {
			window.clearTimeout(<NodeJS.Timeout>(<unknown>-1));
		});
	});

	describe('setInterval()', () => {
		it('Sets an interval.', async () => {
			await new Promise((resolve) => {
				let count = 0;
				const intervalId = window.setInterval(() => {
					count++;
					if (count > 2) {
						clearInterval(intervalId);
						resolve(null);
					}
				});
			});
		});

		it('Sets an interval with single argument.', async () => {
			await new Promise((resolve) => {
				const callbackArgumentOne = 'hello';
				let count = 0;
				const intervalId = window.setInterval(
					(message: string) => {
						expect(message).toBe(callbackArgumentOne);
						count++;
						if (count > 2) {
							clearInterval(intervalId);
							resolve(null);
						}
					},
					0,
					callbackArgumentOne
				);
			});
		});

		it('Sets an interval with multiple arguments.', async () => {
			await new Promise((resolve) => {
				const callbackArgumentOne = 'hello';
				const callbackArgumentTwo = 1337;
				let count = 0;
				const intervalId = window.setInterval(
					(message: string, num: number) => {
						expect(message).toBe(callbackArgumentOne);
						expect(num).toBe(callbackArgumentTwo);
						count++;
						if (count > 2) {
							clearInterval(intervalId);
							resolve(null);
						}
					},
					0,
					callbackArgumentOne,
					callbackArgumentTwo
				);
			});
		});

		it('Catches errors thrown in the callback.', async () => {
			await new Promise((resolve) => {
				let errorEvent: ErrorEvent | null = null;
				window.addEventListener('error', (event) => (errorEvent = <ErrorEvent>event));
				window.setInterval(() => {
					throw new window.Error('Test error');
				});
				setTimeout(() => {
					expect((<ErrorEvent>(<unknown>errorEvent)).error).instanceOf(window.Error);
					expect((<ErrorEvent>(<unknown>errorEvent)).error?.message).toBe('Test error');
					expect((<ErrorEvent>(<unknown>errorEvent)).message).toBe('Test error');
					resolve(null);
				}, 2);
			});
		});

		it('Catches async errors thrown in the callback.', async () => {
			await new Promise((resolve) => {
				let errorEvent: ErrorEvent | null = null;
				window.addEventListener('error', (event) => (errorEvent = <ErrorEvent>event));
				window.setInterval(async () => {
					await new Promise((resolve) => setTimeout(resolve, 0));
					throw new window.Error('Test error');
				});
				setTimeout(() => {
					expect((<ErrorEvent>(<unknown>errorEvent)).error).instanceOf(window.Error);
					expect((<ErrorEvent>(<unknown>errorEvent)).error?.message).toBe('Test error');
					expect((<ErrorEvent>(<unknown>errorEvent)).message).toBe('Test error');
					resolve(null);
				}, 20);
			});
		});
	});

	describe('clearInterval()', () => {
		it('Clears an interval.', () => {
			const intervalId = window.setInterval(() => {
				throw new Error('This interval should have been canceled.');
			});
			window.clearInterval(intervalId);
		});

		it('Supports number values.', () => {
			window.clearInterval(<NodeJS.Timeout>(<unknown>-1));
		});
	});

	describe('requestAnimationFrame()', () => {
		it('Requests an animation frame.', async () => {
			await new Promise((resolve) => {
				const timeoutId = window.requestAnimationFrame(resolve);
				expect(timeoutId.constructor.name).toBe('Immediate');
			});
		});

		it('Calls passed callback with current time', async () => {
			await new Promise((resolve) => {
				window.requestAnimationFrame((now) => {
					expect(Math.abs(now - window.performance.now())).toBeLessThan(100);
					resolve(null);
				});
			});
		});

		it('Catches errors thrown in the callback.', async () => {
			await new Promise((resolve) => {
				let errorEvent: ErrorEvent | null = null;
				window.addEventListener('error', (event) => (errorEvent = <ErrorEvent>event));
				window.requestAnimationFrame(() => {
					throw new window.Error('Test error');
				});
				setTimeout(() => {
					expect((<ErrorEvent>(<unknown>errorEvent)).error).instanceOf(window.Error);
					expect((<ErrorEvent>(<unknown>errorEvent)).error?.message).toBe('Test error');
					expect((<ErrorEvent>(<unknown>errorEvent)).message).toBe('Test error');
					resolve(null);
				}, 2);
			});
		});

		it('Catches async errors thrown in the callback.', async () => {
			await new Promise((resolve) => {
				let errorEvent: ErrorEvent | null = null;
				window.addEventListener('error', (event) => (errorEvent = <ErrorEvent>event));
				window.requestAnimationFrame(() => {
					throw new window.Error('Test error');
				});
				setTimeout(() => {
					expect((<ErrorEvent>(<unknown>errorEvent)).error).instanceOf(window.Error);
					expect((<ErrorEvent>(<unknown>errorEvent)).error?.message).toBe('Test error');
					expect((<ErrorEvent>(<unknown>errorEvent)).message).toBe('Test error');
					resolve(null);
				}, 20);
			});
		});

		it('Supports preventing timeout loops when the setting "preventTimerLoops" is set to "true".', async () => {
			let loopCount = 0;

			browser.settings.timer.preventTimerLoops = false;

			const timeoutLoop = (): void => {
				if (loopCount < 10) {
					loopCount++;
					window.requestAnimationFrame(timeoutLoop);
				}
			};

			timeoutLoop();

			await new Promise((resolve) => setTimeout(resolve, 100));

			expect(loopCount).toBe(10);

			browser.settings.timer.preventTimerLoops = true;

			loopCount = 0;

			timeoutLoop();

			await new Promise((resolve) => setTimeout(resolve, 100));

			expect(loopCount).toBe(3);
		});

		it('Supports preventing timeout loops when the setting "preventTimerLoops" is set to an object with a limit.', async () => {
			let loopCount = 0;

			browser.settings.timer.preventTimerLoops = false;

			const timeoutLoop = (): void => {
				if (loopCount < 10) {
					loopCount++;
					window.requestAnimationFrame(timeoutLoop);
				}
			};

			timeoutLoop();

			await new Promise((resolve) => setTimeout(resolve, 100));

			expect(loopCount).toBe(10);

			browser.settings.timer.preventTimerLoops = {
				requestAnimationFrame: 3
			};

			loopCount = 0;

			timeoutLoop();

			await new Promise((resolve) => setTimeout(resolve, 100));

			expect(loopCount).toBe(5);
		});
	});

	describe('cancelAnimationFrame()', () => {
		it('Cancels an animation frame.', () => {
			const timeoutId = window.requestAnimationFrame(() => {
				throw new Error('This timeout should have been canceled.');
			});
			window.cancelAnimationFrame(timeoutId);
		});

		it('Supports number values.', () => {
			window.cancelAnimationFrame(<NodeJS.Immediate>(<unknown>-1));
		});
	});

	describe('matchMedia()', () => {
		it('Returns a new MediaQueryList object that can then be used to determine if the document matches the media query string.', () => {
			browserFrame.page.setViewport({ width: 1024 });

			const mediaQueryString = '(max-width: 512px)';
			const mediaQueryList = window.matchMedia(mediaQueryString);
			expect(mediaQueryList.matches).toBe(false);
			expect(mediaQueryList.media).toBe(mediaQueryString);
			expect(mediaQueryList.onchange).toBe(null);

			expect(window.matchMedia('(max-width: 1024px)').matches).toBe(true);

			expect(typeof mediaQueryList.addEventListener).toBe('function');
			expect(typeof mediaQueryList.removeEventListener).toBe('function');
		});
	});

	describe('fetch()', () => {
		it(`Forwards the request to Fetch and calls Fetch.send().`, async () => {
			const expectedURL = 'https://localhost:8080/path/';
			const expectedResponse = <Response>{};
			const requestInit = {
				method: 'PUT',
				headers: {
					'test-header': 'test-value'
				}
			};
			let request: Request | null = null;

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
				this: Fetch
			): Promise<Response> {
				request = <Request>(<any>this).request;
				return Promise.resolve(expectedResponse);
			});

			const response = await window.fetch(expectedURL, requestInit);

			expect(response).toBe(expectedResponse);
			expect((<Request>(<unknown>request)).url).toBe(expectedURL);
			expect((<Request>(<unknown>request)).headers.get('test-header')).toBe('test-value');
		});
	});

	for (const functionName of ['scroll', 'scrollTo']) {
		describe(`${functionName}()`, () => {
			it('Sets the properties scrollTop, scrollLeft, scrollY, scrollX, pageXOffset and pageYOffset', () => {
				(<any>window)[functionName](50, 60);
				expect(window.document.documentElement.scrollLeft).toBe(50);
				expect(window.document.documentElement.scrollTop).toBe(60);
				expect(window.pageXOffset).toBe(50);
				expect(window.pageYOffset).toBe(60);
				expect(window.scrollX).toBe(50);
				expect(window.scrollY).toBe(60);
			});

			it('Sets the properties scrollTop, scrollLeft, scrollY, scrollX, pageXOffset and pageYOffset using object.', () => {
				(<any>window)[functionName]({ left: 50, top: 60 });
				expect(window.document.documentElement.scrollLeft).toBe(50);
				expect(window.document.documentElement.scrollTop).toBe(60);
				expect(window.pageXOffset).toBe(50);
				expect(window.pageYOffset).toBe(60);
				expect(window.scrollX).toBe(50);
				expect(window.scrollY).toBe(60);
			});

			it('Sets only the property scrollTop, pageYOffset, and scrollY', () => {
				(<any>window)[functionName]({ top: 60 });
				expect(window.document.documentElement.scrollLeft).toBe(0);
				expect(window.document.documentElement.scrollTop).toBe(60);
				expect(window.pageXOffset).toBe(0);
				expect(window.pageYOffset).toBe(60);
				expect(window.scrollX).toBe(0);
				expect(window.scrollY).toBe(60);
			});

			it('Sets only the property scrollLeft, pageXOffset, and scrollX', () => {
				(<any>window)[functionName]({ left: 60 });
				expect(window.document.documentElement.scrollLeft).toBe(60);
				expect(window.document.documentElement.scrollTop).toBe(0);
				expect(window.document.documentElement.scrollLeft).toBe(60);
				expect(window.document.documentElement.scrollTop).toBe(0);
				expect(window.pageXOffset).toBe(60);
				expect(window.pageYOffset).toBe(0);
				expect(window.scrollX).toBe(60);
				expect(window.scrollY).toBe(0);
			});

			it('Sets the properties scrollTop, scrollLeft, scrollY, scrollX, pageXOffset and pageYOffset with animation.', async () => {
				(<any>window)[functionName]({ left: 50, top: 60, behavior: 'smooth' });
				expect(window.document.documentElement.scrollLeft).toBe(0);
				expect(window.document.documentElement.scrollTop).toBe(0);
				expect(window.pageXOffset).toBe(0);
				expect(window.pageYOffset).toBe(0);
				expect(window.scrollX).toBe(0);
				expect(window.scrollY).toBe(0);
				await browserFrame.waitUntilComplete();
				expect(window.document.documentElement.scrollLeft).toBe(50);
				expect(window.document.documentElement.scrollTop).toBe(60);
				expect(window.pageXOffset).toBe(50);
				expect(window.pageYOffset).toBe(60);
				expect(window.scrollX).toBe(50);
				expect(window.scrollY).toBe(60);
			});

			it('Throws an exception if the there is only one argument and it is not an object.', () => {
				expect(() => (<any>window)[functionName](10)).toThrow(
					new TypeError(
						`Failed to execute '${functionName}' on 'Window': The provided value is not of type 'ScrollToOptions'.`
					)
				);
			});
		});
	}

	describe('scrollBy()', () => {
		it('Append the values to the current scroll position.', () => {
			window.scroll(50, 60);
			window.scrollBy(10, 20);
			expect(window.document.documentElement.scrollLeft).toBe(60);
			expect(window.document.documentElement.scrollTop).toBe(80);
			expect(window.pageXOffset).toBe(60);
			expect(window.pageYOffset).toBe(80);
			expect(window.scrollX).toBe(60);
			expect(window.scrollY).toBe(80);
		});

		it('Append the values to the current scroll position with object.', () => {
			window.scroll(50, 60);
			window.scrollBy({ left: 10, top: 20 });
			expect(window.document.documentElement.scrollLeft).toBe(60);
			expect(window.document.documentElement.scrollTop).toBe(80);
			expect(window.pageXOffset).toBe(60);
			expect(window.pageYOffset).toBe(80);
			expect(window.scrollX).toBe(60);
			expect(window.scrollY).toBe(80);
		});

		it('Supports smooth behavior.', async () => {
			window.scroll(50, 60);
			window.scrollBy({ left: 10, top: 20, behavior: 'smooth' });
			expect(window.document.documentElement.scrollLeft).toBe(50);
			expect(window.document.documentElement.scrollTop).toBe(60);
			expect(window.pageXOffset).toBe(50);
			expect(window.pageYOffset).toBe(60);
			expect(window.scrollX).toBe(50);
			expect(window.scrollY).toBe(60);
			await browserFrame.waitUntilComplete();
			expect(window.document.documentElement.scrollLeft).toBe(60);
			expect(window.document.documentElement.scrollTop).toBe(80);
			expect(window.pageXOffset).toBe(60);
			expect(window.pageYOffset).toBe(80);
			expect(window.scrollX).toBe(60);
			expect(window.scrollY).toBe(80);
		});

		it('Throws an exception if the there is only one argument and it is not an object.', () => {
			expect(() => window.scrollBy(10)).toThrow(
				new TypeError(
					"Failed to execute 'scrollBy' on 'Window': The provided value is not of type 'ScrollToOptions'."
				)
			);
		});
	});

	describe('getSelection()', () => {
		it('Returns selection.', () => {
			expect(window.getSelection() instanceof Selection).toBe(true);
		});
	});

	describe('addEventListener()', () => {
		it('Triggers "load" event if no resources needs to be loaded.', async () => {
			await new Promise((resolve) => {
				let event: Event | null = null;
				let target: EventTarget | null = null;
				let currentTarget: EventTarget | null = null;

				window.addEventListener('load', (e) => {
					event = e;
					target = e.target;
					currentTarget = e.currentTarget;
				});

				setTimeout(() => {
					expect((<Event>event).target).toBe(document);
					expect((<Event>event).currentTarget).toBe(null);
					expect((<Event>event).eventPhase).toBe(EventPhaseEnum.none);
					expect(target).toBe(document);
					expect(currentTarget).toBe(window);
					resolve(null);
				}, 20);
			});
		});

		it('Triggers "load" event when all resources have been loaded.', async () => {
			browser.settings.enableCSSFileLoading = true;
			await new Promise((resolve) => {
				const cssURL = 'https://localhost:8080/path/to/file.css';
				const jsURL = 'https://localhost:8080/path/to/file.js';
				const cssResponse = 'body { background-color: red; }';
				const jsResponse = 'globalThis.test = "test";';
				let resourceFetchCSSWindow: BrowserWindow | null = null;
				let resourceFetchCSSURL: string | null = null;
				let resourceFetchJSWindow: BrowserWindow | null = null;
				let resourceFetchJSURL: string | null = null;
				let loadEvent: Event | null = null;
				let loadEventTarget: EventTarget | null = null;
				let loadEventCurrentTarget: EventTarget | null = null;

				vi.spyOn(ResourceFetch.prototype, 'fetch').mockImplementation(async function (
					this: ResourceFetch,
					url: string | URL
				) {
					if ((<string>url).endsWith('.css')) {
						resourceFetchCSSWindow = (<any>this).window;
						resourceFetchCSSURL = <string>url;
						return { content: cssResponse, virtualServerFile: null };
					}

					resourceFetchJSWindow = (<any>this).window;
					resourceFetchJSURL = <string>url;
					return { content: jsResponse, virtualServerFile: null };
				});

				window.addEventListener('load', (event) => {
					loadEvent = event;
					loadEventTarget = event.target;
					loadEventCurrentTarget = event.currentTarget;
				});

				const script = <HTMLScriptElement>document.createElement('script');
				script.async = true;
				script.src = jsURL;

				const link = <HTMLLinkElement>document.createElement('link');
				link.href = cssURL;
				link.rel = 'stylesheet';

				document.body.appendChild(script);
				document.body.appendChild(link);

				setTimeout(() => {
					expect(resourceFetchCSSWindow === window).toBe(true);
					expect(resourceFetchCSSURL).toBe(cssURL);
					expect(resourceFetchJSWindow === window).toBe(true);
					expect(resourceFetchJSURL).toBe(jsURL);
					expect((<Event>loadEvent).target).toBe(document);
					expect((<Event>loadEvent).currentTarget).toBe(null);
					expect((<Event>loadEvent).eventPhase).toBe(EventPhaseEnum.none);
					expect(loadEventTarget).toBe(document);
					expect(loadEventCurrentTarget).toBe(window);
					expect(document.styleSheets.length).toBe(1);
					expect(document.styleSheets[0].cssRules[0].cssText).toBe(cssResponse);

					expect((<any>window)['test']).toBe('test');

					resolve(null);
				}, 20);
			});
		});

		it('Triggers "error" when an error occurs in the executed code.', async () => {
			await new Promise((resolve) => {
				const errorEvents: ErrorEvent[] = [];

				window.addEventListener('error', (event) => {
					expect(event.target).toBe(window);
					errorEvents.push(<ErrorEvent>event);
				});

				const script = <HTMLScriptElement>document.createElement('script');
				script.innerText = 'throw new Error("Script error");';
				document.body.appendChild(script);

				window.setTimeout(() => {
					throw new Error('Timeout error');
				});

				setTimeout(() => {
					expect(errorEvents.length).toBe(2);
					expect(errorEvents[0].target).toBe(window);
					expect((<Error>errorEvents[0].error).message).toBe('Script error');
					expect(errorEvents[1].target).toBe(window);
					expect((<Error>errorEvents[1].error).message).toBe('Timeout error');

					resolve(null);
				}, 20);
			});
		});
	});

	describe('atob()', () => {
		it('Decode "hello my happy dom!"', () => {
			const encoded = 'aGVsbG8gbXkgaGFwcHkgZG9tIQ==';
			const decoded = window.atob(encoded);
			expect(decoded).toBe('hello my happy dom!');
		});

		it('Decode Unicode (throw error)', () => {
			expect(() => {
				const data = '😄 hello my happy dom! 🐛';
				window.atob(data);
			}).toThrow(
				new DOMException(
					"Failed to execute 'atob' on 'Window': The string to be decoded contains characters outside of the Latin1 range.",
					DOMExceptionNameEnum.invalidCharacterError
				)
			);
		});

		it('Data not in base64list', () => {
			expect(() => {
				const data = '\x11GVsbG8gbXkgaGFwcHkgZG9tIQ==';
				window.atob(data);
			}).toThrow(
				new DOMException(
					"Failed to execute 'atob' on 'Window': The string to be decoded is not correctly encoded.",
					DOMExceptionNameEnum.invalidCharacterError
				)
			);
		});
		it('Data length not valid', () => {
			expect(() => {
				const data = 'aGVsbG8gbXkgaGFwcHkgZG9tI';
				window.atob(data);
			}).toThrow(
				new DOMException(
					"Failed to execute 'atob' on 'Window': The string to be decoded is not correctly encoded.",
					DOMExceptionNameEnum.invalidCharacterError
				)
			);
		});
	});

	describe('btoa()', () => {
		it('Encode "hello my happy dom!"', () => {
			const data = 'hello my happy dom!';
			const encoded = window.btoa(data);
			expect(encoded).toBe('aGVsbG8gbXkgaGFwcHkgZG9tIQ==');
		});

		it('Encode Unicode (throw error)', () => {
			expect(() => {
				const data = '😄 hello my happy dom! 🐛';
				window.btoa(data);
			}).toThrow(
				new DOMException(
					"Failed to execute 'btoa' on 'Window': The string to be encoded contains characters outside of the Latin1 range.",
					DOMExceptionNameEnum.invalidCharacterError
				)
			);
		});
	});

	describe('get frames()', () => {
		it('Returns the window itself.', () => {
			expect(window.frames === window).toBe(true);
		});
	});

	describe('get length()', () => {
		it('Returns the number of child frames, and updates when a frame is removed.', () => {
			const iframe1 = document.createElement('iframe');
			const iframe2 = document.createElement('iframe');
			iframe1.srcdoc = 'First';
			iframe2.srcdoc = 'Second';
			document.body.append(iframe1, iframe2);

			expect(window.length).toBe(2);
			expect((<any>window)[0]).toBe(iframe1.contentWindow);
			expect((<any>window).frames[1]).toBe(iframe2.contentWindow);

			iframe1.remove();

			expect(window.length).toBe(1);
			expect((<any>window)[0]).toBe(iframe2.contentWindow);
			expect((<any>window)[1]).toBe(undefined);
		});

		it('Returns the number of child frames of a cross-origin window, and child windows relative to the accessing window.', () => {
			browserFrame.url = 'https://parent.example/';
			const childFrame = BrowserFrameFactory.createChildFrame(browserFrame);
			const siblingFrame = BrowserFrameFactory.createChildFrame(browserFrame);
			childFrame.url = 'https://child.example/';
			siblingFrame.url = 'https://child.example/sibling';
			const parent = childFrame.window.parent;

			expect(() => parent.location.href).toThrow();
			expect(parent.length).toBe(2);
			expect((<any>parent)[0]).toBe(childFrame.window);
			expect((<any>parent)[1]).toBe(
				siblingFrame[PropertySymbol.windowAccess].getWindow(childFrame.window)
			);
			expect((<any>parent)[1].document).toBe(siblingFrame.document);
			expect((<any>parent)[2]).toBe(undefined);
		});
	});

	describe('structuredClone()', () => {
		it('Returns a deep clone of the value.', () => {
			const value = window.eval(`
				const value = { map: new Map([['date', new Date(0)]]), array: [1, { two: 2 }] };
				value.self = value;
				value;
			`);
			const clone = window.structuredClone(value);

			expect(clone).not.toBe(value);
			expect(clone.self).toBe(clone);
			expect(clone.constructor).toBe(window.Object);
			expect(clone.array).toEqual([1, { two: 2 }]);
			expect(clone.array[1]).not.toBe(value.array[1]);
			expect(clone.map).toBeInstanceOf(window.Map);
			expect(clone.map.get('date')).toBeInstanceOf(window.Date);
			expect(clone.map.get('date')).not.toBe(value.map.get('date'));
			expect(clone.map.get('date').getTime()).toBe(0);
		});

		it('Throws a DataCloneError if the value contains a function.', () => {
			expect(() => window.structuredClone({ callback: function test() {} })).toThrow(
				new window.DOMException(
					`Failed to execute 'structuredClone' on 'Window': function test() {} could not be cloned.`,
					DOMExceptionNameEnum.dataCloneError
				)
			);
		});

		it('Throws a TypeError if no value is provided.', () => {
			expect(() => (<() => void>window.structuredClone)()).toThrow(
				new window.TypeError(
					`Failed to execute 'structuredClone' on 'Window': 1 argument required, but only 0 present.`
				)
			);
		});
	});

	describe('postMessage()', () => {
		it('Does not pass the sender frame to methods a cross-origin target window can override.', async () => {
			browserFrame.url = 'https://parent.example/';
			const frame = BrowserFrameFactory.createChildFrame(browserFrame);
			frame.url = 'https://child.example/';
			const overrides: ReturnType<typeof vi.fn>[] = [];
			for (
				let prototype: object | null = frame.window;
				prototype;
				prototype = Object.getPrototypeOf(prototype)
			) {
				for (const symbol of Object.getOwnPropertySymbols(prototype)) {
					if (symbol.description === 'postMessage') {
						const override = vi.fn();
						(<Record<symbol, unknown>>(<unknown>frame.window))[symbol] = override;
						overrides.push(override);
					}
				}
			}
			const messages: MessageEvent[] = [];
			frame.window.addEventListener('message', (event) => messages.push(<MessageEvent>event));

			frame[PropertySymbol.windowAccess].getWindow(window).postMessage('test');
			await frame.waitUntilComplete();

			for (const override of overrides) {
				expect(override).not.toHaveBeenCalled();
			}
			expect(messages).toHaveLength(1);
			expect(messages[0].data).toBe('test');
			expect(messages[0].origin).toBe('https://parent.example');
			expect(messages[0].source).toBe(
				browserFrame[PropertySymbol.windowAccess].getWindow(frame.window)
			);
			expect(Reflect.get(messages[0].source!, 'document')).toBeUndefined();
		});

		it('Posts a message.', async () => {
			await new Promise((resolve) => {
				const frame = BrowserFrameFactory.createChildFrame(browserFrame);

				const message = 'test';
				let triggeredEvent: MessageEvent | null = null;

				browserFrame.url = 'https://localhost:8080/test/';

				frame.url = 'https://localhost:8080/iframe.html';
				frame.window.addEventListener('message', (event) => (triggeredEvent = <MessageEvent>event));
				frame.window.postMessage(message);

				expect(triggeredEvent).toBe(null);

				setTimeout(() => {
					expect((<MessageEvent>triggeredEvent).data).toBe(message);
					expect((<MessageEvent>triggeredEvent).origin).toBe('https://localhost:8080');
					expect((<MessageEvent>triggeredEvent).source).toBe(frame.window);
					expect((<MessageEvent>triggeredEvent).lastEventId).toBe('');

					triggeredEvent = null;
					frame.window.postMessage(message, '*');
					expect(triggeredEvent).toBe(null);

					setTimeout(() => {
						expect((<MessageEvent>triggeredEvent).data).toBe(message);
						expect((<MessageEvent>triggeredEvent).origin).toBe('https://localhost:8080');
						expect((<MessageEvent>triggeredEvent).source).toBe(frame.window);
						expect((<MessageEvent>triggeredEvent).lastEventId).toBe('');
						resolve(null);
					}, 20);
				}, 20);
			});
		});

		it('Posts a message from the accessing window through a cross-origin window reference.', async () => {
			const frame = BrowserFrameFactory.createChildFrame(browserFrame);
			browserFrame.url = 'https://parent.example/';
			frame.url = 'https://child.example/';

			let triggeredEvent: MessageEvent | null = null;
			frame.window.addEventListener('message', (event) => (triggeredEvent = <MessageEvent>event));

			expect(
				BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(
					frame[PropertySymbol.windowAccess].getWindow(browserFrame.window)
				)
			).toBe(true);
			frame[PropertySymbol.windowAccess].getWindow(browserFrame.window).postMessage('test');
			await new Promise((resolve) => setTimeout(resolve, 20));

			expect(triggeredEvent!.data).toBe('test');
			expect(triggeredEvent!.origin).toBe('https://parent.example');
			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(triggeredEvent!.source)).toBe(
				true
			);
			expect((<any>triggeredEvent!.source).document).toBe(undefined);
		});

		it('Uses the posting document as the source instead of exposing its parent.', async () => {
			const frame = BrowserFrameFactory.createChildFrame(browserFrame);
			browserFrame.url = 'https://parent.example/';
			frame.url = 'https://child.example/';

			let triggeredEvent: MessageEvent | null = null;
			frame.window.addEventListener('message', (event) => (triggeredEvent = <MessageEvent>event));
			frame.window.postMessage('test');
			await new Promise((resolve) => setTimeout(resolve, 20));

			expect(triggeredEvent!.origin).toBe('https://child.example');
			expect(triggeredEvent!.source).toBe(frame.window);
		});

		it('Posts a clone of a data object as message.', async () => {
			const message = { test: 'test' };
			let triggeredEvent: MessageEvent | null = null;

			window.addEventListener('message', (event) => (triggeredEvent = <MessageEvent>event));
			window.postMessage(message);

			expect(triggeredEvent).toBe(null);

			await new Promise((resolve) => setTimeout(resolve, 20));

			expect(triggeredEvent!.data).toEqual(message);
			expect(triggeredEvent!.data).not.toBe(message);
		});

		it('Clones the message into the realm of the target window, so that a cross-origin target cannot get hold of objects of the source realm.', async () => {
			browserFrame.url = 'https://parent.example/';
			const frame = BrowserFrameFactory.createChildFrame(browserFrame);
			frame.url = 'https://child.example/';
			const childWindow = frame[PropertySymbol.windowAccess].getWindow(window);
			let triggeredEvent: MessageEvent | null = null;
			frame.window.addEventListener('message', (event) => (triggeredEvent = <MessageEvent>event));

			const message = window.eval(`
				const message = {
					object: { value: 1 },
					array: [1, 'two'],
					map: new Map([['key', new Date(0)]]),
					set: new Set([/test/gi]),
					typedArray: new Uint8Array([1, 2, 3]),
					error: new TypeError('Error message'),
					boxed: new String('boxed')
				};
				message.self = message;
				message;
			`);
			childWindow.postMessage(message, '*');
			await new Promise((resolve) => setTimeout(resolve, 20));

			const data: any = triggeredEvent!.data;
			const realm = <typeof globalThis>(<unknown>frame.window);

			expect(data.constructor).toBe(realm.Object);
			expect(data.constructor).not.toBe(window.Object);
			expect(data.self).toBe(data);
			expect(data.object).toEqual({ value: 1 });
			expect(data.object.constructor).toBe(realm.Object);
			expect(data.array).toEqual([1, 'two']);
			expect(data.array.constructor).toBe(realm.Array);
			expect(data.map).toBeInstanceOf(realm.Map);
			expect(data.map.get('key')).toBeInstanceOf(realm.Date);
			expect(data.map.get('key').getTime()).toBe(0);
			expect(data.set).toBeInstanceOf(realm.Set);
			expect([...data.set][0]).toBeInstanceOf(realm.RegExp);
			expect(String([...data.set][0])).toBe('/test/gi');
			expect(data.typedArray).toBeInstanceOf(realm.Uint8Array);
			expect(Array.from(data.typedArray)).toEqual([1, 2, 3]);
			expect(data.error).toBeInstanceOf(realm.TypeError);
			expect(data.error.message).toBe('Error message');
			expect(data.boxed).toBeInstanceOf(realm.String);
			expect(String(data.boxed)).toBe('boxed');
		});

		it('Only copies the bytes in the view of a typed array, even if the target has replaced the typed array constructor.', async () => {
			browserFrame.url = 'https://parent.example/';
			const frame = BrowserFrameFactory.createChildFrame(browserFrame);
			frame.url = 'https://child.example/';
			const childWindow = frame[PropertySymbol.windowAccess].getWindow(window);
			let receivedBuffer: ArrayBuffer | null = null;
			frame.window.eval(`
				window.Uint8Array = function (buffer) {
					window.receivedBuffer = buffer;
				};
				window.Uint8Array.BYTES_PER_ELEMENT = 8;
			`);
			frame.window.addEventListener(
				'message',
				() => (receivedBuffer = (<any>frame.window).receivedBuffer)
			);

			const secret = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
			childWindow.postMessage(secret.subarray(0, 1), '*');
			await new Promise((resolve) => setTimeout(resolve, 20));

			expect(receivedBuffer!.byteLength).toBe(1);
			expect(Array.from(new Uint8Array(receivedBuffer!))).toEqual([1]);
		});

		it('Posts a clone of a blob as message.', async () => {
			const message = new window.Blob(['test'], { type: 'text/plain' });
			let triggeredEvent: MessageEvent | null = null;

			window.addEventListener('message', (event) => (triggeredEvent = <MessageEvent>event));
			window.postMessage(message);
			await new Promise((resolve) => setTimeout(resolve, 20));

			expect(triggeredEvent!.data).not.toBe(message);
			expect(triggeredEvent!.data).toBeInstanceOf(window.Blob);
			expect((<any>triggeredEvent!.data).type).toBe('text/plain');
			expect(await (<any>triggeredEvent!.data).text()).toBe('test');
		});

		it('Throws a DataCloneError if the message contains a function.', () => {
			expect(() => window.postMessage({ callback: function test() {} })).toThrow(
				new window.DOMException(
					`Failed to execute 'postMessage' on 'Window': function test() {} could not be cloned.`,
					DOMExceptionNameEnum.dataCloneError
				)
			);
		});

		it('Throws a DataCloneError if the message contains a platform object that cannot be cloned.', () => {
			for (const message of [window, document.body]) {
				expect(() => window.postMessage(message)).toThrow(
					new window.DOMException(
						`Failed to execute 'postMessage' on 'Window': The object could not be cloned.`,
						DOMExceptionNameEnum.dataCloneError
					)
				);
			}
		});

		it('Silently drops a message if the target origin differs from the document origin.', async () => {
			const message = 'test';
			const targetOrigin = 'https://localhost:8081';
			browserFrame.url = 'https://localhost:8080';
			let triggeredEvent: MessageEvent | null = null;
			window.addEventListener('message', (event) => (triggeredEvent = <MessageEvent>event));

			expect(() => window.postMessage(message, targetOrigin)).not.toThrow();
			await new Promise((resolve) => setTimeout(resolve, 20));
			expect(triggeredEvent).toBe(null);
		});

		it('Drops a message if the recipient navigates to a different origin before delivery.', async () => {
			const frame = BrowserFrameFactory.createChildFrame(browserFrame);
			frame.url = 'https://target.example/';
			let triggeredEvent: MessageEvent | null = null;
			frame.window.addEventListener('message', (event) => (triggeredEvent = <MessageEvent>event));

			frame.window.postMessage('test', 'https://target.example');
			frame.url = 'https://other.example/';
			await new Promise((resolve) => setTimeout(resolve, 20));

			expect(triggeredEvent).toBe(null);
		});

		it('Uses the origin of the source document when posting, even if the source navigates to another origin before delivery.', async () => {
			const frame = BrowserFrameFactory.createChildFrame(browserFrame);
			browserFrame.url = 'https://parent.example/';
			frame.url = 'https://child.example/';
			let triggeredEvent: MessageEvent | null = null;
			window.addEventListener('message', (event) => (triggeredEvent = <MessageEvent>event));

			frame.window.parent.postMessage('test', '*');
			frame.url = 'https://parent.example/child';
			await new Promise((resolve) => setTimeout(resolve, 20));

			expect(triggeredEvent!.origin).toBe('https://child.example');
		});

		it('Delivers a message when the target origin is a URL with a path.', async () => {
			const frame = BrowserFrameFactory.createChildFrame(browserFrame);
			browserFrame.url = 'https://parent.example/';
			frame.url = 'https://child.example/';
			const messages: unknown[] = [];
			frame.window.addEventListener('message', (event) =>
				messages.push((<MessageEvent>event).data)
			);
			const childWindow = frame[PropertySymbol.windowAccess].getWindow(browserFrame.window);

			childWindow.postMessage('origin', 'https://child.example');
			childWindow.postMessage('path', 'https://child.example/some/path?query');
			childWindow.postMessage('other', 'https://other.example/');
			await new Promise((resolve) => setTimeout(resolve, 20));

			expect(messages).toEqual(['origin', 'path']);
		});

		it('Only delivers a message to a document with the same origin as the source when the target origin is "/".', async () => {
			const sameOriginFrame = BrowserFrameFactory.createChildFrame(browserFrame);
			const crossOriginFrame = BrowserFrameFactory.createChildFrame(browserFrame);
			browserFrame.url = 'https://parent.example/';
			sameOriginFrame.url = 'https://parent.example/child';
			crossOriginFrame.url = 'https://child.example/';
			const messages: unknown[] = [];
			for (const frame of [sameOriginFrame, crossOriginFrame]) {
				frame.window.addEventListener('message', (event) =>
					messages.push((<MessageEvent>event).data)
				);
			}

			sameOriginFrame[PropertySymbol.windowAccess]
				.getWindow(browserFrame.window)
				.postMessage('same-origin', '/');
			crossOriginFrame[PropertySymbol.windowAccess]
				.getWindow(browserFrame.window)
				.postMessage('cross-origin', '/');
			await new Promise((resolve) => setTimeout(resolve, 20));

			expect(messages).toEqual(['same-origin']);
		});

		it('Throws a SyntaxError if the target origin is not a valid URL.', () => {
			expect(() => window.postMessage('test', 'invalid')).toThrow(
				new window.DOMException(
					`Failed to execute 'postMessage' on 'Window': Invalid target origin 'invalid' in a call to 'postMessage'.`,
					DOMExceptionNameEnum.syntaxError
				)
			);
		});
	});

	describe('open()', () => {
		it("Returns null when the window has been replaced by a navigation, even if the window hasn't been destroyed.", async () => {
			const browser = new Browser();
			const frame = browser.newPage().mainFrame;
			const previousWindow = frame.window;

			vi.spyOn(BrowserWindowDestroyUtility, 'destroyWindow').mockImplementation(() => {});
			await frame.goto('about:blank');

			const navigate = vi.spyOn(BrowserFrameNavigator.prototype, 'goto');

			expect(previousWindow.open('javascript:void 0', '_self')).toBe(null);
			expect(navigate).not.toHaveBeenCalled();

			await browser.close();
		});

		it('Restricts a retained window reference when a same-origin URL redirects to another origin.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://opener.example/';
			const response = new page.mainFrame.window.Response('<body>Cross origin</body>');
			Object.defineProperties(response, {
				url: { value: 'https://other.example/final' },
				redirected: { value: true }
			});
			vi.spyOn(Fetch.prototype, 'send').mockResolvedValue(response);

			const popup = <BrowserWindow>(
				page.mainFrame.window.open('/redirect', 'redirected', 'popup,width=320,left=42,top=24')
			);
			const popupFrame = browser.defaultContext.pages[1].mainFrame;

			expect(popup.document).toBe(popupFrame.document);
			expect(popup.window).toBe(popup);
			expect(popup.self).toBe(popup);
			const documentDescriptor = Object.getOwnPropertyDescriptor(popup, 'document');
			const initialWindow = popup.document.defaultView!;
			Object.defineProperty(initialWindow, 'screenX', {
				get() {
					throw new Error('Navigation must not read overridden screen coordinates.');
				}
			});

			await browser.waitUntilComplete();

			expect(popupFrame.url).toBe('https://other.example/final');
			expect(popup.document).toBeUndefined();
			expect(initialWindow.document).not.toBe(popupFrame.document);
			expect(initialWindow.document.body.textContent).not.toBe('Cross origin');
			expect(initialWindow.top).toBe(initialWindow);
			expect(initialWindow.parent).toBe(initialWindow);
			expect(initialWindow.opener).toBeNull();
			expect(initialWindow.open()).toBeNull();
			initialWindow.close();
			expect(popup.closed).toBe(false);
			expect(popupFrame.window.name).toBe('redirected');
			expect(popupFrame.window.innerWidth).toBe(320);
			expect(popupFrame.window.innerHeight).toBe(768);
			expect(popupFrame.window.screenX).toBe(42);
			expect(popupFrame.window.screenLeft).toBe(42);
			expect(popupFrame.window.screenY).toBe(24);
			expect(popupFrame.window.screenTop).toBe(24);
			expect(documentDescriptor?.get?.()).toBeUndefined();
			expect(() => popup.location.href).toThrowError(
				expect.objectContaining({
					name: 'SecurityError',
					constructor: page.mainFrame.window.DOMException
				})
			);
			expect(() => Reflect.set(popup, 'name', 'changed')).toThrowError(
				expect.objectContaining({ name: 'SecurityError' })
			);
			expect(() => Object.getOwnPropertyDescriptor(popup, 'document')).toThrowError(
				expect.objectContaining({ name: 'SecurityError' })
			);

			await browser.close();
		});

		it('Retargets a retained popup reference when it navigates between origins.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://opener.example/';
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<body>Loaded</body>'))
			);

			const popup = <BrowserWindow>page.mainFrame.window.open('about:blank');
			const popupFrame = browser.defaultContext.pages[1].mainFrame;
			popup.name = 'test';
			expect(popup.name).toBe('test');
			popup.parent = page.mainFrame.window;
			expect(popup.parent).toBe(page.mainFrame.window);
			popup.parent = null;
			expect(popup.parent).toBe(popup);

			await popupFrame.goto('https://other.example/');
			expect(popup.document).toBeUndefined();
			expect(popup.closed).toBe(false);

			await popupFrame.goto('https://opener.example/returned');
			expect(popup.document).toBe(popupFrame.document);
			expect(popup.document.body.textContent).toBe('Loaded');
			expect(popup.window).toBe(popup);
			popup.close();
			expect(popup.closed).toBe(true);

			await browser.close();
		});

		it('Retargets a cross-origin popup reference when a redirect returns to the opener origin.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://opener.example/';
			const response = new page.mainFrame.window.Response('<body>Same origin</body>');
			Object.defineProperty(response, 'url', { value: 'https://opener.example/final' });
			vi.spyOn(Fetch.prototype, 'send').mockResolvedValue(response);

			const popup = <BrowserWindow>page.mainFrame.window.open('https://other.example/redirect');
			expect(popup.document).toBeUndefined();

			await browser.waitUntilComplete();

			expect(popup.document).toBe(browser.defaultContext.pages[1].mainFrame.document);
			expect(popup.document.body.textContent).toBe('Same origin');

			await browser.close();
		});

		it('Rechecks access to a retained popup when the source origin changes.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://opener.example/';
			const popup = <BrowserWindow>page.mainFrame.window.open('about:blank');
			const popupFrame = browser.defaultContext.pages[1].mainFrame;

			expect(popup.document).toBe(popupFrame.document);
			page.mainFrame.url = 'https://other.example/';
			expect(popup.document).toBeUndefined();
			page.mainFrame.url = 'https://opener.example/again';
			expect(popup.document).toBe(popupFrame.document);

			await browser.close();
		});

		it('Keeps checking the source origin after its frame is closed.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://opener.example/';
			const popup = <BrowserWindow>page.mainFrame.window.open('about:blank');
			const sourceWindow = page.mainFrame.window;
			const popupFrame = browser.defaultContext.pages[1].mainFrame;
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new sourceWindow.Response('<body>Other origin</body>'))
			);

			await page.close();

			expect(popup.document).toBe(popupFrame.document);
			await popupFrame.goto('https://other.example/');
			expect(popup.document).toBeUndefined();
			expect(() => popup.location.href).toThrowError(
				expect.objectContaining({ name: 'SecurityError', constructor: sourceWindow.DOMException })
			);
			expect(popup.closed).toBe(false);

			await browser.close();
		});

		it('Does not give an old source document the origin of its replacement.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://opener.example/';
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<body>Private</body>'))
			);
			const popup = <BrowserWindow>page.mainFrame.window.open('about:blank');
			const popupFrame = browser.defaultContext.pages[1].mainFrame;

			await page.mainFrame.goto('https://other.example/source');
			await popupFrame.goto('https://other.example/popup');

			expect(popup.document).toBeUndefined();
			expect(popup.parent).toBe(popup);
			expect(popup.top).toBe(popup);
			expect(popup.parent.document).toBeUndefined();
			const newReference = <BrowserWindow>(
				popupFrame[PropertySymbol.windowAccess].getWindow(page.mainFrame.window)
			);
			expect(newReference.document).toBe(popupFrame.document);

			await browser.close();
		});

		it('Navigates a cross-origin popup by setting "location.href" relative to the opener.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://opener.example/path/';
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<body>Loaded</body>'))
			);
			const popup = <BrowserWindow>page.mainFrame.window.open('https://other.example/');
			const popupFrame = browser.defaultContext.pages[1].mainFrame;
			await browser.waitUntilComplete();
			const location = popup.location;

			expect(popup.location).toBe(location);

			location.href = 'returned';
			await browser.waitUntilComplete();

			expect(popupFrame.url).toBe('https://opener.example/path/returned');
			expect(popup.document).toBe(popupFrame.document);
			expect(popup.location).toBe(popupFrame.window.location);

			await browser.close();
		});

		it('Navigates a cross-origin popup with "location.replace()".', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://opener.example/';
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<body>Loaded</body>'))
			);
			const popup = <BrowserWindow>page.mainFrame.window.open('https://other.example/');
			const popupFrame = browser.defaultContext.pages[1].mainFrame;
			await browser.waitUntilComplete();
			const historyLength = popupFrame.window.history.length;

			popup.location.replace('https://third.example/');
			await browser.waitUntilComplete();

			expect(popupFrame.url).toBe('https://third.example/');
			expect(popupFrame.window.history.length).toBe(historyLength);

			await browser.close();
		});

		it('Navigates a cross-origin popup by setting "location".', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://opener.example/';
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<body>Loaded</body>'))
			);
			const popup = <BrowserWindow>page.mainFrame.window.open('https://other.example/');
			const popupFrame = browser.defaultContext.pages[1].mainFrame;
			await browser.waitUntilComplete();

			(<string>(<unknown>popup.location)) = 'https://third.example/';
			await browser.waitUntilComplete();

			expect(popupFrame.url).toBe('https://third.example/');

			await browser.close();
		});

		it('Blocks navigating a cross-origin popup to a "data:" URL, as it is a top-level frame.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://opener.example/';
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<body>Loaded</body>'))
			);
			const popup = <BrowserWindow>page.mainFrame.window.open('https://other.example/');
			const popupFrame = browser.defaultContext.pages[1].mainFrame;
			await browser.waitUntilComplete();

			popup.location.href = 'data:text/html,<body>Data</body>';
			await browser.waitUntilComplete();

			expect(popupFrame.url).toBe('https://other.example/');
			expect(page.virtualConsolePrinter.readAsString()).toContain(
				'Not allowed to navigate top frame to data URL: data:text/html,<body>Data</body>'
			);

			await browser.close();
		});

		it('Ignores cross-origin location navigation when the source window has been replaced.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://opener.example/';
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<body>Loaded</body>'))
			);
			const sourceWindow = page.mainFrame.window;
			const popup = <BrowserWindow>sourceWindow.open('https://other.example/');
			const popupFrame = browser.defaultContext.pages[1].mainFrame;

			await browser.waitUntilComplete();
			await page.mainFrame.goto('https://opener.example/replaced');
			const popupURL = popupFrame.url;

			popup.location.href = 'https://third.example/';
			await browser.waitUntilComplete();

			expect(page.mainFrame.window).not.toBe(sourceWindow);
			expect(popupFrame.url).toBe(popupURL);

			await browser.close();
		});

		it('Ignores cross-origin location navigation after the target window is closed.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://opener.example/';
			const fetchSpy = vi
				.spyOn(Fetch.prototype, 'send')
				.mockImplementation(() =>
					Promise.resolve(new page.mainFrame.window.Response('<body>Loaded</body>'))
				);
			const popup = <BrowserWindow>page.mainFrame.window.open('https://other.example/');
			const popupFrame = browser.defaultContext.pages[1].mainFrame;

			await browser.waitUntilComplete();
			expect(popupFrame.url).toBe('https://other.example/');
			const requestCount = fetchSpy.mock.calls.length;
			const consoleOutput = page.virtualConsolePrinter.readAsString();
			popup.close();

			popup.location.href = 'https://third.example/';
			await new Promise((resolve) => setTimeout(resolve, 1));

			expect(popup.closed).toBe(true);
			expect(fetchSpy).toHaveBeenCalledTimes(requestCount);
			expect(page.virtualConsolePrinter.readAsString()).toBe(consoleOutput);

			await browser.close();
		});

		it('Blocks a same-origin top-level window from navigating to a "data:" URL.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://opener.example/';

			page.mainFrame.window.location.href = 'data:text/html,<body>Data</body>';

			expect(page.mainFrame.url).toBe('https://opener.example/');
			expect(page.virtualConsolePrinter.readAsString()).toContain(
				'Not allowed to navigate top frame to data URL: data:text/html,<body>Data</body>'
			);

			await browser.close();
		});

		it('Blocks access to other properties of the location of a cross-origin popup.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://opener.example/';
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<body>Loaded</body>'))
			);
			const popup = <BrowserWindow>page.mainFrame.window.open('https://other.example/');
			const popupFrame = browser.defaultContext.pages[1].mainFrame;
			await browser.waitUntilComplete();
			const securityError = expect.objectContaining({
				name: 'SecurityError',
				constructor: page.mainFrame.window.DOMException
			});

			expect(() => popup.location.href).toThrowError(securityError);
			expect(() => popup.location.assign).toThrowError(securityError);
			expect(() => (popup.location.hash = '#hash')).toThrowError(securityError);
			expect(() => 'href' in popup.location).toThrowError(securityError);
			expect(() => Object.keys(popup.location)).toThrowError(securityError);
			expect(popupFrame.url).toBe('https://other.example/');

			await browser.close();
		});

		it('Doesn\'t evaluate a "javascript:" URL set as location of a cross-origin popup.', async () => {
			const browser = new Browser({
				settings: {
					enableJavaScriptEvaluation: true,
					suppressInsecureJavaScriptEnvironmentWarning: true
				}
			});
			const page = browser.newPage();
			page.mainFrame.url = 'https://opener.example/';
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<body>Loaded</body>'))
			);
			const popup = <BrowserWindow>page.mainFrame.window.open('https://other.example/');
			const popupFrame = browser.defaultContext.pages[1].mainFrame;
			await browser.waitUntilComplete();

			popup.location.href = 'javascript:document.body.textContent = "Evaluated"';
			await browser.waitUntilComplete();

			expect(popupFrame.document.body.textContent).toBe('Loaded');
			expect(page.virtualConsolePrinter.readAsString()).toContain(
				'Unsafe attempt to initiate navigation'
			);

			await browser.close();
		});

		it('Opens a new window without URL.', () => {
			const newWindow = <Window>window.open();
			expect(newWindow).toBeInstanceOf(BrowserWindow);
			expect(newWindow.location.href).toBe('about:blank');
		});

		it('Opens a URL with Javascript.', async () => {
			const newWindow = <Window>window.open(`javascript:document.write('Test');`);
			expect(newWindow).toBeInstanceOf(BrowserWindow);
			expect(newWindow.location.href).toBe('about:blank');
			await browser.waitUntilComplete();
			expect(newWindow.document.body.innerHTML).toBe('Test');
		});

		it('Dispatches error event when the Javascript code is invalid.', async () => {
			const newWindow = <Window>window.open(`javascript:document.write(test);`);
			let errorEvent: ErrorEvent | null = null;
			newWindow.addEventListener('error', (event) => (errorEvent = <ErrorEvent>event));
			expect(newWindow).toBeInstanceOf(BrowserWindow);
			expect(newWindow.location.href).toBe('about:blank');
			await browser.waitUntilComplete();
			expect(String((<ErrorEvent>(<unknown>errorEvent)).error)).toBe(
				'ReferenceError: test is not defined'
			);
		});

		for (const target of ['_parent', '_top']) {
			it(`Doesn't evaluate a "javascript:" URL in a cross-origin window when target is "${target}".`, async () => {
				const browser = new Browser({
					settings: {
						enableJavaScriptEvaluation: true,
						suppressInsecureJavaScriptEnvironmentWarning: true
					}
				});
				const page = browser.newPage();
				page.mainFrame.url = 'https://parent.example/';
				const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
				vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
					Promise.resolve(new page.mainFrame.window.Response('<body>Child</body>'))
				);
				await frame.goto('https://child.example/');
				const errorSpy = vi.spyOn(page.console, 'error').mockImplementation(() => {});

				frame.window.open('javascript:document.body.textContent = "Hijacked"', target);
				await browser.waitUntilComplete();

				expect(page.mainFrame.document.body.textContent).toBe('');
				expect(String(errorSpy.mock.calls[0][0])).toContain(
					'The frame attempting navigation must be same-origin with the target if navigating to a javascript: url'
				);

				await browser.close();
			});
		}

		it('Evaluates a "javascript:" URL in a same-origin parent window when target is "_parent".', async () => {
			const browser = new Browser({
				settings: {
					enableJavaScriptEvaluation: true,
					suppressInsecureJavaScriptEnvironmentWarning: true
				}
			});
			const page = browser.newPage();
			page.mainFrame.url = 'https://parent.example/';
			const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() =>
				Promise.resolve(new page.mainFrame.window.Response('<body>Child</body>'))
			);
			await frame.goto('https://parent.example/child');

			frame.window.open('javascript:document.body.textContent = "Navigated"', '_parent');
			await browser.waitUntilComplete();

			expect(page.mainFrame.document.body.textContent).toBe('Navigated');

			await browser.close();
		});

		it('Returns a closed window as opener when the opener has been closed.', async () => {
			browserFrame.url = 'https://localhost:8080/';
			const popup = <BrowserWindow>window.open('', 'popup-name');
			const popupFrame = browser.defaultContext.pages.at(-1)!.mainFrame;
			const fetchSpy = vi.spyOn(Fetch.prototype, 'send');

			await browserPage.close();

			const opener = popup.opener!;

			expect(popupFrame.page[PropertySymbol.openerReferrer]).toBe(true);
			// The proxy is compared with "===", as "expect()" would access properties that are blocked on a closed window.
			expect(opener === null).toBe(false);
			expect(popup.opener === opener).toBe(true);
			expect(opener.closed).toBe(true);
			expect(opener.window === opener).toBe(true);
			expect(opener.self === opener).toBe(true);
			expect(opener.frames === opener).toBe(true);
			expect(opener.parent).toBe(null);
			expect(opener.top).toBe(null);
			expect(opener.opener).toBe(null);
			expect(opener.document).toBe(undefined);
			expect(() => opener.focus()).not.toThrow();
			expect(() => opener.blur()).not.toThrow();
			expect(() => opener.close()).not.toThrow();
			expect(() => opener.postMessage('message', '*')).not.toThrow();
			expect(() => (opener.location.href = 'https://localhost:8080/page.html')).not.toThrow();
			expect(() => ((<{ test?: boolean }>(<unknown>opener)).test = true)).toThrowError(
				expect.objectContaining({ name: 'SecurityError' })
			);

			await browser.waitUntilComplete();

			expect(fetchSpy).not.toHaveBeenCalled();
			expect(popup.closed).toBe(false);
		});

		describe('Named targets', () => {
			const mockResponse = (): void => {
				vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
					this: Fetch
				): Promise<Response> {
					return Promise.resolve(<Response>(<unknown>{
						url: (<Request>(<any>this).request).url,
						ok: true,
						headers: new Headers(),
						text: () => Promise.resolve('<body>Navigated</body>')
					}));
				});
			};

			it('Navigates a frame with a matching name instead of opening a new page, and returns its window.', async () => {
				mockResponse();
				browserFrame.url = 'https://localhost:8080/';
				const frame = BrowserFrameFactory.createChildFrame(browserFrame);
				frame.window.name = 'frame-name';
				const pageCount = browser.defaultContext.pages.length;

				const frameWindow = window.open('/page.html', 'frame-name');
				await browser.waitUntilComplete();

				expect(browser.defaultContext.pages.length).toBe(pageCount);
				expect(frame.url).toBe('https://localhost:8080/page.html');
				expect(frameWindow).toBe(frame[PropertySymbol.windowAccess].getWindow(window));
				expect(frameWindow?.document.body.textContent).toBe('Navigated');
			});

			it('Returns a frame with a matching name without navigating it when the URL is empty.', async () => {
				const send = vi.spyOn(Fetch.prototype, 'send');
				browserFrame.url = 'https://localhost:8080/';
				const frame = BrowserFrameFactory.createChildFrame(browserFrame);
				frame.url = 'https://localhost:8080/frame';
				frame.window.name = 'frame-name';
				frame.document.body.textContent = 'Existing';
				const frameWindow = frame.window;

				const result = window.open('', 'frame-name');
				await browser.waitUntilComplete();

				expect(result).toBe(frame[PropertySymbol.windowAccess].getWindow(window));
				expect(frame.window === frameWindow).toBe(true);
				expect(frame.url).toBe('https://localhost:8080/frame');
				expect(frame.document.body.textContent).toBe('Existing');
				expect(send).not.toHaveBeenCalled();
			});

			it('Reuses a page that was opened with the same name.', () => {
				const firstWindow = window.open('', 'popup-name');
				const pageCount = browser.defaultContext.pages.length;

				const secondWindow = window.open('', 'popup-name');

				expect(browser.defaultContext.pages.length).toBe(pageCount);
				expect(secondWindow).toBe(firstWindow);
				expect(secondWindow?.name).toBe('popup-name');
			});

			it('Navigates a cross-origin frame with a matching name in the same page.', async () => {
				mockResponse();
				browserFrame.url = 'https://parent.example/';
				const sourceFrame = BrowserFrameFactory.createChildFrame(browserFrame);
				const targetFrame = BrowserFrameFactory.createChildFrame(browserFrame);
				sourceFrame.url = 'https://source.example/';
				targetFrame.url = 'https://target.example/';
				targetFrame.window.name = 'target-name';

				sourceFrame.window.open('https://source.example/page.html', 'target-name');
				await browser.waitUntilComplete();

				expect(targetFrame.url).toBe('https://source.example/page.html');
			});

			it('Navigates a frame with a matching name in the same page before a popup with the same name.', async () => {
				mockResponse();
				browserFrame.url = 'https://localhost:8080/';
				const sourceFrame = BrowserFrameFactory.createChildFrame(browserFrame);
				const siblingFrame = BrowserFrameFactory.createChildFrame(browserFrame);
				sourceFrame.url = 'https://localhost:8080/source';
				siblingFrame.url = 'https://localhost:8080/sibling';
				sourceFrame.window.open('', 'shared-name');
				const popupFrame = browser.defaultContext.pages.at(-1)!.mainFrame;
				siblingFrame.window.name = 'shared-name';

				sourceFrame.window.open('/page.html', 'shared-name');
				await browser.waitUntilComplete();

				expect(siblingFrame.url).toBe('https://localhost:8080/page.html');
				expect(popupFrame.url).toBe('about:blank');
			});

			it('Navigates a popup with a matching name after the popup has navigated to another origin.', async () => {
				mockResponse();
				browserFrame.url = 'https://localhost:8080/';
				const popup = <BrowserWindow>window.open('', 'popup-name');
				const popupFrame = browser.defaultContext.pages.at(-1)!.mainFrame;
				popupFrame.url = 'https://other.example/';
				const pageCount = browser.defaultContext.pages.length;

				expect(window.open('/page.html', 'popup-name')).toBe(popup);
				await browser.waitUntilComplete();

				expect(browser.defaultContext.pages.length).toBe(pageCount);
				expect(popupFrame.url).toBe('https://localhost:8080/page.html');
			});

			it('Navigates a popup with a matching name opened by a popup after the opener of the popup has been closed.', async () => {
				mockResponse();
				browserFrame.url = 'https://localhost:8080/';
				window.open('', 'popup-name');
				const popupFrame = browser.defaultContext.pages.at(-1)!.mainFrame;
				popupFrame.url = 'https://localhost:8080/popup';
				popupFrame.window.open('', 'child-popup-name');
				const childPopupFrame = browser.defaultContext.pages.at(-1)!.mainFrame;
				childPopupFrame.url = 'https://localhost:8080/child-popup';

				await browserPage.close();
				const pageCount = browser.defaultContext.pages.length;

				popupFrame.window.open('/page.html', 'child-popup-name');
				await browser.waitUntilComplete();

				expect(childPopupFrame.url).toBe('https://localhost:8080/page.html');
				expect(browser.defaultContext.pages.length).toBe(pageCount);
			});

			it('Navigates the same-origin opener of a popup with a matching name.', async () => {
				mockResponse();
				browserFrame.url = 'https://localhost:8080/';
				window.name = 'opener-name';
				window.open('', 'popup-name');
				const popupFrame = browser.defaultContext.pages.at(-1)!.mainFrame;
				popupFrame.url = 'https://localhost:8080/popup';
				const pageCount = browser.defaultContext.pages.length;

				popupFrame.window.open('/page.html', 'opener-name');
				await browser.waitUntilComplete();

				expect(browserFrame.url).toBe('https://localhost:8080/page.html');
				expect(browser.defaultContext.pages.length).toBe(pageCount);
			});

			it('Navigates a same-origin popup with a matching name that was opened by the same opener.', async () => {
				mockResponse();
				browserFrame.url = 'https://localhost:8080/';
				window.open('', 'first-name');
				const firstFrame = browser.defaultContext.pages.at(-1)!.mainFrame;
				window.open('', 'second-name');
				const secondFrame = browser.defaultContext.pages.at(-1)!.mainFrame;
				firstFrame.url = 'https://localhost:8080/first';
				secondFrame.url = 'https://localhost:8080/second';
				const pageCount = browser.defaultContext.pages.length;

				firstFrame.window.open('/page.html', 'second-name');
				await browser.waitUntilComplete();

				expect(secondFrame.url).toBe('https://localhost:8080/page.html');
				expect(browser.defaultContext.pages.length).toBe(pageCount);
			});

			it(`Doesn't navigate a frame with a matching name in a page that isn't linked through an opener, even if it is same-origin.`, async () => {
				mockResponse();
				browserFrame.url = 'https://localhost:8080/';
				const otherPage = browser.newPage();
				otherPage.mainFrame.url = 'https://localhost:8080/other';
				otherPage.mainFrame.window.name = 'other-name';
				const pageCount = browser.defaultContext.pages.length;

				window.open('/page.html', 'other-name');
				await browser.waitUntilComplete();

				expect(otherPage.mainFrame.url).toBe('https://localhost:8080/other');
				expect(browser.defaultContext.pages.length).toBe(pageCount + 1);
			});

			it(`Doesn't navigate a frame with a matching name in a linked page that it isn't familiar with.`, async () => {
				mockResponse();
				browserFrame.url = 'https://localhost:8080/';
				window.open('', 'popup-name');
				const popupFrame = browser.defaultContext.pages.at(-1)!.mainFrame;
				popupFrame.url = 'https://popup.example/';
				const childFrame = BrowserFrameFactory.createChildFrame(popupFrame);
				childFrame.url = 'https://child.example/';
				childFrame.window.name = 'child-name';
				const pageCount = browser.defaultContext.pages.length;

				window.open('/page.html', 'child-name');
				await browser.waitUntilComplete();

				expect(childFrame.url).toBe('https://child.example/');
				expect(browser.defaultContext.pages.length).toBe(pageCount + 1);
			});
		});

		it('Opens a new window with URL.', async () => {
			const html = '<html><body>Test</body></html>';
			let request: Request | null = null;

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
				this: Fetch
			): Promise<Response> {
				request = <Request>(<any>this).request;
				return Promise.resolve(<Response>{
					text: () => new Promise((resolve) => setTimeout(() => resolve(html)))
				});
			});

			browserFrame.url = 'https://localhost:8080/test/';

			const newWindow = <Window>window.open('/path/to/file.html');
			expect(newWindow).toBeInstanceOf(BrowserWindow);
			expect(newWindow.location.href).toBe('https://localhost:8080/path/to/file.html');
			expect((<Request>(<unknown>request)).url).toBe('https://localhost:8080/path/to/file.html');

			await new Promise((resolve) => {
				newWindow.addEventListener('load', () => {
					expect(newWindow.document.body.innerHTML).toBe('Test');
					expect(newWindow.opener).toBe(window);
					resolve(null);
				});
			});
		});

		it('Sets width, height, top and left when popup is set as a feature.', () => {
			const newWindow = <Window>(
				window.open('', '', 'popup=yes,width=100,height=200,top=300,left=400')
			);
			expect(newWindow).toBeInstanceOf(BrowserWindow);
			expect(newWindow.innerWidth).toBe(100);
			expect(newWindow.innerHeight).toBe(200);
			expect(newWindow.screenLeft).toBe(400);
			expect(newWindow.screenX).toBe(400);
			expect(newWindow.screenTop).toBe(300);
			expect(newWindow.screenY).toBe(300);
		});

		it('Sets zero and negative popup positions using screenX and screenY features.', async () => {
			const browser = new Browser({
				settings: { viewport: { screenX: 100, screenY: 200 } }
			});
			const page = browser.newPage();
			const popup = page.mainFrame.window.open('', '', 'popup,screenX=0,screenY=-50')!;
			const popupPage = browser.defaultContext.pages[1];

			expect(popup.screenX).toBe(0);
			expect(popup.screenLeft).toBe(0);
			expect(popup.screenY).toBe(-50);
			expect(popup.screenTop).toBe(-50);
			expect(popupPage.viewport.screenX).toBe(0);
			expect(popupPage.viewport.screenY).toBe(-50);

			await browser.close();
		});

		it('Preserves unspecified popup coordinates from browser settings.', async () => {
			const browser = new Browser({
				settings: { viewport: { screenX: 100, screenY: 200 } }
			});
			const page = browser.newPage();
			const popup = page.mainFrame.window.open('', '', 'popup,left=0')!;

			expect(popup.screenLeft).toBe(0);
			expect(popup.screenTop).toBe(200);

			await browser.close();
		});

		it(`Doesn't Sets width, height, top and left when popup is set as a feature.`, () => {
			const newWindow = <Window>window.open('', '', 'width=100,height=200,top=300,left=400');
			expect(newWindow).toBeInstanceOf(BrowserWindow);
			expect(newWindow.innerWidth).toBe(1024);
			expect(newWindow.innerHeight).toBe(768);
			expect(newWindow.screenLeft).toBe(0);
			expect(newWindow.screenX).toBe(0);
			expect(newWindow.screenTop).toBe(0);
			expect(newWindow.screenY).toBe(0);
		});

		it(`Doesn't open a "data:" URL in a new top-level page.`, async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://www.example.com/';

			expect(page.mainFrame.window.open('data:text/html,<body>Data</body>')).toBeNull();

			expect(browser.defaultContext.pages.length).toBe(1);
			expect(page.virtualConsolePrinter.readAsString()).toContain(
				'Not allowed to navigate top frame to data URL: data:text/html,<body>Data</body>'
			);

			await browser.close();
		});

		it(`Doesn't navigate the main frame to a "data:" URL with target "_top".`, async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://www.example.com/';
			const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);
			const mainWindow = page.mainFrame.window;

			expect(frame.window.open('data:text/html,<body>Data</body>', '_top')).toBeNull();
			await browser.waitUntilComplete();

			expect(page.mainFrame.window).toBe(mainWindow);
			expect(page.mainFrame.url).toBe('https://www.example.com/');
			expect(page.virtualConsolePrinter.readAsString()).toContain(
				'Not allowed to navigate top frame to data URL: data:text/html,<body>Data</body>'
			);

			await browser.close();
		});

		it('Navigates a child frame to a "data:" URL with target "_self".', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://www.example.com/';
			const frame = BrowserFrameFactory.createChildFrame(page.mainFrame);

			frame.window.open('data:text/html,<body>Data</body>', '_self');
			await browser.waitUntilComplete();

			expect(frame.url).toBe('data:text/html,<body>Data</body>');
			expect(frame.document.body.textContent).toBe('Data');

			await browser.close();
		});

		it('Sets the target as name on the Window instance.', () => {
			const newWindow = <Window>window.open('', 'test');
			expect(newWindow).toBeInstanceOf(BrowserWindow);
			expect(newWindow.name).toBe('test');
		});

		it('Does not expose a page opener to child frames.', async () => {
			const browser = new Browser();
			const openerPage = browser.newPage();
			openerPage.mainFrame.url = 'https://example.com/';
			const popupWindow = <BrowserWindow>openerPage.mainFrame.window.open('about:blank');
			const popupPage = browser.defaultContext.pages.at(-1)!;
			const childFrame = BrowserFrameFactory.createChildFrame(popupPage.mainFrame);

			expect(popupWindow.opener).toBe(openerPage.mainFrame.window);
			expect(childFrame.window.opener).toBe(null);

			await browser.close();
		});

		it(`Doesn't set opener if "noopener" has been specified as a feature without an URL.`, () => {
			const browser = new Browser();
			const page = browser.newPage();
			const newWindow = <Window>page.mainFrame.window.open('', '', 'noopener');
			expect(newWindow).toBe(null);
			expect(browser.defaultContext.pages[1].mainFrame.window.opener).toBe(null);
		});

		it(`Doesn't set opener if "noopener" has been specified as a feature when opening an URL.`, () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.resolve(<Response>{
					text: () => Promise.resolve('<html><body>Test</body></html>')
				});
			});

			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://www.github.com/capricorn86/happy-dom/';
			const newWindow = <Window>page.mainFrame.window.open('/test/', '', 'noopener');
			expect(newWindow).toBe(null);
			expect(browser.defaultContext.pages[1].mainFrame.window.opener).toBe(null);
		});

		it('Opens a new window with a CORS URL.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			const html = '<html><body>Test</body></html>';
			let request: Request | null = null;

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
				this: Fetch
			): Promise<Response> {
				request = <Request>(<any>this).request;
				return Promise.resolve(<Response>{
					text: () => new Promise((resolve) => setTimeout(() => resolve(html)))
				});
			});

			page.mainFrame.url = 'https://www.github.com/capricorn86/happy-dom/';

			const newWindow = <BrowserWindowProxy>(
				page.mainFrame.window.open('https://developer.mozilla.org/en-US/docs/Web/API/Window/open')
			);

			expect(BrowserWindowProxyTestUtility.isCrossOriginWindowProxy(newWindow)).toBe(true);
			expect(browser.defaultContext.pages.length).toBe(2);
			expect(browser.defaultContext.pages[0]).toBe(page);
			expect(
				<BrowserWindowProxy>(<unknown>browser.defaultContext.pages[1].mainFrame.window) ===
					newWindow
			).toBe(false);
			expect(browser.defaultContext.pages[1].mainFrame.url).toBe(
				'https://developer.mozilla.org/en-US/docs/Web/API/Window/open'
			);
			expect((<Request>(<unknown>request)).url).toBe(
				'https://developer.mozilla.org/en-US/docs/Web/API/Window/open'
			);

			await new Promise((resolve) => {
				browser.defaultContext.pages[1].mainFrame.window.addEventListener('load', () => {
					expect(browser.defaultContext.pages[1].mainFrame.content).toBe(
						'<html><head></head><body>Test</body></html>'
					);

					newWindow.close();

					expect(browser.defaultContext.pages.length).toBe(1);
					expect(browser.defaultContext.pages[0]).toBe(page);
					expect(newWindow.closed).toBe(true);
					resolve(null);
				});
			});
		});

		it("Outputs error to the console if the request can't be resolved.", async () => {
			const browser = new Browser();
			const page = browser.newPage();

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				return Promise.reject(new Error('Test error'));
			});

			<Window>page.mainFrame.window.open('https://www.github.com/');

			await new Promise((resolve) => setTimeout(resolve, 1));

			expect(
				browser.defaultContext.pages[0].virtualConsolePrinter
					.readAsString()
					.startsWith('Error: Test error\n')
			).toBe(true);
		});
	});

	describe('resizeTo()', () => {
		it(`Doesn't resize a non-popup window.`, () => {
			window.resizeTo(100, 200);
			expect(window.innerWidth).toBe(1024);
			expect(window.innerHeight).toBe(768);
			expect(window.outerWidth).toBe(1024);
			expect(window.outerHeight).toBe(768);
		});

		it(`Resize a popup window.`, () => {
			const newWindow = <Window>window.open('', '', 'popup');
			newWindow.resizeTo(100, 200);
			expect(newWindow.innerWidth).toBe(100);
			expect(newWindow.innerHeight).toBe(200);
			expect(newWindow.outerWidth).toBe(100);
			expect(newWindow.outerHeight).toBe(200);
		});
	});

	describe('resizeBy()', () => {
		it(`Doesn't resize a non-popup window.`, () => {
			window.resizeBy(-100, -200);
			expect(window.innerWidth).toBe(1024);
			expect(window.innerHeight).toBe(768);
			expect(window.outerWidth).toBe(1024);
			expect(window.outerHeight).toBe(768);
		});

		it(`Resize a popup window.`, () => {
			const newWindow = <Window>window.open('', '', 'popup');
			newWindow.resizeBy(-100, -200);
			expect(newWindow.innerWidth).toBe(1024 - 100);
			expect(newWindow.innerHeight).toBe(768 - 200);
			expect(newWindow.outerWidth).toBe(1024 - 100);
			expect(newWindow.outerHeight).toBe(768 - 200);
		});
	});
	describe('Object.getOwnPropertyNames()', () => {
		it('Returns property names for Vitest.', () => {
			const expected = [
				'location',
				'history',
				'navigator',
				'screen',
				'sessionStorage',
				'localStorage',
				'opener',
				'scrollX',
				'pageXOffset',
				'scrollY',
				'pageYOffset',
				'CSS',
				'innerWidth',
				'innerHeight',
				'outerWidth',
				'outerHeight',
				'devicePixelRatio'
			];
			const included: string[] = [];
			const propertyNames = Object.getOwnPropertyNames(window);
			for (const name of expected) {
				if (propertyNames.includes(name)) {
					included.push(name);
				}
			}

			expect(included).toEqual(expected);
		});
	});
});
