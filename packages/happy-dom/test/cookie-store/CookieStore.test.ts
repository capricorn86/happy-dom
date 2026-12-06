import { beforeEach, afterEach, describe, it, expect } from 'vitest';
import Window from '../../src/window/Window.js';
import type BrowserWindow from '../../src/window/BrowserWindow.js';
import CookieStore from '../../src/cookie-store/CookieStore.js';
import CookieChangeEvent from '../../src/event/events/CookieChangeEvent.js';
import DOMException from '../../src/exception/DOMException.js';
import DOMExceptionNameEnum from '../../src/exception/DOMExceptionNameEnum.js';
import WindowBrowserContext from '../../src/window/WindowBrowserContext.js';
import * as PropertySymbol from '../../src/PropertySymbol.js';
import URL from '../../src/url/URL.js';

describe('CookieStore', () => {
	let window: Window;

	beforeEach(() => {
		window = new Window({ url: 'https://example.com/' });
	});

	describe('constructor', () => {
		it('Throws "Illegal constructor" error when constructed.', () => {
			expect(() => new CookieStore(Symbol('test'), <BrowserWindow>(<unknown>null))).toThrow(
				new TypeError('Illegal constructor')
			);
		});

		it('Is exposed on window.', () => {
			expect(window.cookieStore).toBeInstanceOf(CookieStore);
			expect(window.CookieStore).toBe(CookieStore);
		});
	});

	describe('set()', () => {
		it('Does not read or write cookies from an overridden window location.', async () => {
			const browserContext = new WindowBrowserContext(window).getBrowserContext()!;
			const victimURL = new URL('https://victim.com/');
			browserContext.cookieContainer.addCookies([
				{
					key: 'session',
					value: 'secret',
					originURL: victimURL,
					domain: 'victim.com',
					path: '/',
					httpOnly: false,
					secure: true
				}
			]);

			window[PropertySymbol.location] = <(typeof window)[PropertySymbol.location]>(
				(<unknown>victimURL)
			);

			expect(window.document.cookie).toBe('');
			window.document.cookie = 'planted=1';
			expect(
				browserContext.cookieContainer.getCookies(victimURL).map((cookie) => cookie.key)
			).toEqual(['session']);

			await expect(window.cookieStore.getAll({ url: victimURL.href })).rejects.toThrow(
				window.DOMException
			);
			await expect(
				window.cookieStore.set({ name: 'planted', value: '1', domain: 'victim.com' })
			).rejects.toThrow(window.TypeError);
			expect((await window.cookieStore.getAll()).map((cookie) => cookie.name)).toEqual(['planted']);
		});

		it.each([
			['https://attacker.co.uk/', 'co.uk'],
			['https://attacker.github.io/', 'github.io'],
			['https://notexample.com/', 'example.com']
		])(
			'Rejects cookies from %s with Domain=%s through document.cookie and Cookie Store.',
			async (origin, domain) => {
				window.happyDOM.setURL(origin);
				const cookieContainer = new WindowBrowserContext(window).getBrowserContext()!
					.cookieContainer;
				window.document.cookie = `session=forged; Domain=${domain}; SameSite=None; Secure`;
				expect(cookieContainer.getCookies()).toEqual([]);
				await expect(
					window.cookieStore.set({ name: 'session', value: 'forged', domain })
				).rejects.toThrow(window.TypeError);
				await expect(window.cookieStore.delete({ name: 'session', domain })).rejects.toThrow(
					window.TypeError
				);
				expect(cookieContainer.getCookies()).toEqual([]);
			}
		);

		it.each(['other.com', 'com', '.example.com', 'example.com.'])(
			'Rejects invalid domain "%s" without storing cookies or emitting change events.',
			async (domain) => {
				let changes = 0;
				window.cookieStore.addEventListener('change', () => changes++);
				await expect(
					window.cookieStore.set({ name: 'session', value: 'forged', domain })
				).rejects.toThrow(window.TypeError);
				expect(
					new WindowBrowserContext(window).getBrowserContext()!.cookieContainer.getCookies()
				).toEqual([]);
				expect(changes).toBe(0);
			}
		);

		it('Preserves host-only scope when the document navigates.', async () => {
			await window.cookieStore.set({ name: 'session', value: 'secret', sameSite: 'none' });
			window.document.cookie = 'documentSession=secret; SameSite=None; Secure';
			window.happyDOM.setURL('https://attacker.net/');
			expect(await window.cookieStore.getAll()).toEqual([]);
			expect(window.document.cookie).toBe('');
			window.happyDOM.setURL('https://example.com/');
			expect(await window.cookieStore.getAll()).toHaveLength(2);
		});

		it('Sets a cookie with name and value.', async () => {
			await window.cookieStore.set('testCookie', 'testValue');
			const cookie = await window.cookieStore.get('testCookie');
			expect(cookie?.name).toBe('testCookie');
			expect(cookie?.value).toBe('testValue');
		});

		it('Sets a cookie with options object including expires, path, and sameSite.', async () => {
			const expires = Date.now() + 86400000;
			await window.cookieStore.set({
				name: 'optionsCookie',
				value: 'optionsValue',
				path: '/',
				expires,
				sameSite: 'strict'
			});
			const cookie = await window.cookieStore.get('optionsCookie');
			expect(cookie?.name).toBe('optionsCookie');
			expect(cookie?.value).toBe('optionsValue');
			expect(cookie?.path).toBe('/');
			expect(cookie?.expires).toBe(expires);
			expect(cookie?.sameSite).toBe('strict');
			expect(cookie?.partitioned).toBe(false);
		});

		it('Defaults value to empty string when not provided in options object.', async () => {
			await window.cookieStore.set({ name: 'emptyValue' });
			const cookie = await window.cookieStore.get('emptyValue');
			expect(cookie?.name).toBe('emptyValue');
			expect(cookie?.value).toBe('');
		});

		it('Defaults sameSite to strict.', async () => {
			await window.cookieStore.set('defaultSameSite', 'val');
			const cookie = await window.cookieStore.get('defaultSameSite');
			expect(cookie?.sameSite).toBe('strict');
		});

		it('Sets secure to true even with sameSite none.', async () => {
			await window.cookieStore.set({
				name: 'noneCookie',
				value: 'val',
				sameSite: 'none'
			});
			const cookie = await window.cookieStore.get('noneCookie');
			expect(cookie?.sameSite).toBe('none');
			expect(cookie?.secure).toBe(true);
		});

		it('Sets a cookie with domain option.', async () => {
			await window.cookieStore.set({
				name: 'domainCookie',
				value: 'val',
				domain: 'example.com'
			});
			const cookie = await window.cookieStore.get('domainCookie');
			expect(cookie?.name).toBe('domainCookie');
			expect(cookie?.domain).toBe('example.com');
		});

		it('Accepts expires as a Date object.', async () => {
			const expiresDate = new Date(Date.now() + 86400000);
			await window.cookieStore.set({
				name: 'dateExpires',
				value: 'val',
				expires: expiresDate
			});
			const cookie = await window.cookieStore.get('dateExpires');
			expect(cookie?.expires).toBe(expiresDate.getTime());
		});

		it('Does not return a cookie with a past expires date.', async () => {
			await window.cookieStore.set({
				name: 'expiredCookie',
				value: 'val',
				expires: new Date(0)
			});
			const cookie = await window.cookieStore.get('expiredCookie');
			expect(cookie).toBeNull();
		});

		it('Overwrites an existing cookie with the same name.', async () => {
			await window.cookieStore.set('overwrite', 'first');
			await window.cookieStore.set('overwrite', 'second');
			const cookie = await window.cookieStore.get('overwrite');
			expect(cookie?.value).toBe('second');
			const all = await window.cookieStore.getAll('overwrite');
			expect(all.length).toBe(1);
		});

		it('Throws TypeError for invalid arguments.', async () => {
			await expect(window.cookieStore.set({ name: '', value: 'test' })).rejects.toThrow(
				new TypeError(
					`Failed to execute 'set' on 'CookieStore': Required member name is undefined.`
				)
			);
			await expect(window.cookieStore.set('testCookie')).rejects.toThrow(
				new TypeError(
					`Failed to execute 'set' on 'CookieStore': Value is required when name is provided as a string.`
				)
			);
		});

		it('Cookies are shared between cookieStore and document.cookie.', async () => {
			await window.cookieStore.set('storeCookie', 'storeValue');
			expect(window.document.cookie).toContain('storeCookie=storeValue');

			window.document.cookie = 'docCookie=docValue';
			const cookie = await window.cookieStore.get('docCookie');
			expect(cookie?.name).toBe('docCookie');
			expect(cookie?.value).toBe('docValue');
		});
	});

	describe('get()', () => {
		it('Returns null when cookie does not exist.', async () => {
			expect(await window.cookieStore.get('nonexistent')).toBeNull();
		});

		it('Gets a cookie by name string or options object.', async () => {
			await window.cookieStore.set('getCookie', 'getValue');
			expect((await window.cookieStore.get('getCookie'))?.value).toBe('getValue');
			expect((await window.cookieStore.get({ name: 'getCookie' }))?.value).toBe('getValue');
		});
	});

	describe('getAll()', () => {
		it('Returns empty array when no cookies exist.', async () => {
			expect(await window.cookieStore.getAll()).toEqual([]);
		});

		it('Returns all cookies and filters by name.', async () => {
			await window.cookieStore.set('cookie1', 'value1');
			await window.cookieStore.set('cookie2', 'value2');
			expect((await window.cookieStore.getAll()).length).toBe(2);
			expect((await window.cookieStore.getAll('cookie1')).length).toBe(1);
			expect((await window.cookieStore.getAll({ name: 'cookie2' }))[0].name).toBe('cookie2');
		});

		it('Returns cookies matching a same-origin url option.', async () => {
			await window.cookieStore.set('urlCookie', 'urlValue');
			const cookies = await window.cookieStore.getAll({ url: 'https://example.com/path' });
			expect(cookies.length).toBeGreaterThanOrEqual(1);
			expect(cookies.some((c) => c.name === 'urlCookie')).toBe(true);
		});

		it('Throws on cross-origin url option.', async () => {
			await expect(window.cookieStore.getAll({ url: 'https://other.com/' })).rejects.toThrow(
				new window.DOMException(
					`Failed to execute 'getAll' on 'CookieStore': URL must match the document origin`,
					DOMExceptionNameEnum.securityError
				)
			);
		});
	});

	describe('delete()', () => {
		it('Deletes a cookie by name string or options object.', async () => {
			await window.cookieStore.set('deleteName', 'val');
			await window.cookieStore.delete('deleteName');
			expect(await window.cookieStore.get('deleteName')).toBeNull();

			await window.cookieStore.set({ name: 'deletePath', value: 'val', path: '/' });
			await window.cookieStore.delete({ name: 'deletePath', path: '/' });
			expect(await window.cookieStore.get('deletePath')).toBeNull();
		});

		it('Does not throw when deleting non-existent cookie.', async () => {
			await expect(window.cookieStore.delete('nonexistent')).resolves.toBeUndefined();
		});
	});

	describe('addEventListener()', () => {
		it('Fires a change event with changed array when a cookie is set.', async () => {
			let event: CookieChangeEvent | null = null;
			window.cookieStore.addEventListener('change', (e) => {
				event = <CookieChangeEvent>e;
			});
			await window.cookieStore.set('newCookie', 'newValue');
			expect(event).toBeInstanceOf(CookieChangeEvent);
			expect(event!.changed.length).toBe(1);
			expect(event!.changed[0].name).toBe('newCookie');
			expect(event!.changed[0].value).toBe('newValue');
			expect(event!.deleted.length).toBe(0);
		});

		it('Fires a change event with deleted array when a cookie is deleted.', async () => {
			await window.cookieStore.set('toDelete', 'val');
			let event: CookieChangeEvent | null = null;
			window.cookieStore.addEventListener('change', (e) => {
				event = <CookieChangeEvent>e;
			});
			await window.cookieStore.delete('toDelete');
			expect(event).toBeInstanceOf(CookieChangeEvent);
			expect(event!.deleted.length).toBe(1);
			expect(event!.deleted[0].name).toBe('toDelete');
			expect(event!.changed.length).toBe(0);
		});

		it('Is exposed on window as CookieChangeEvent.', () => {
			expect(window.CookieChangeEvent).toBe(CookieChangeEvent);
		});
	});
});
