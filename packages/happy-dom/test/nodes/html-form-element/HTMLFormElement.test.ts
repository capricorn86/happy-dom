import Window from '../../../src/window/Window.js';
import type Document from '../../../src/nodes/document/Document.js';
import type HTMLFormElement from '../../../src/nodes/html-form-element/HTMLFormElement.js';
import RadioNodeList from '../../../src/nodes/html-form-element/RadioNodeList.js';
import type HTMLInputElement from '../../../src/nodes/html-input-element/HTMLInputElement.js';
import Event from '../../../src/event/Event.js';
import SubmitEvent from '../../../src/event/events/SubmitEvent.js';
import type HTMLSelectElement from '../../../src/nodes/html-select-element/HTMLSelectElement.js';
import type HTMLTextAreaElement from '../../../src/nodes/html-text-area-element/HTMLTextAreaElement.js';
import type HTMLButtonElement from '../../../src/nodes/html-button-element/HTMLButtonElement.js';
import Fetch from '../../../src/fetch/Fetch.js';
import type Request from '../../../src/fetch/Request.js';
import type Response from '../../../src/fetch/Response.js';
import Browser from '../../../src/browser/Browser.js';
import type File from '../../../src/file/File.js';
import type HTMLElement from '../../../src/nodes/html-element/HTMLElement.js';
import type HTMLIFrameElement from '../../../src/nodes/html-iframe-element/HTMLIFrameElement.js';
import type BrowserWindow from '../../../src/window/BrowserWindow.js';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import type HTMLOutputElement from '../../../src/nodes/html-output-element/HTMLOutputElement.js';
import BrowserFrameFactory from '../../../src/browser/utilities/BrowserFrameFactory.js';
import type EventTarget from '../../../src/event/EventTarget.js';
import type { THTMLFormControlElement } from '../../../src/nodes/html-form-element/THTMLFormControlElement.js';

describe('HTMLFormElement', () => {
	let window: Window;
	let document: Document;
	let element: HTMLFormElement;

	beforeEach(() => {
		window = new Window();
		document = window.document;
		element = <HTMLFormElement>document.createElement('form');
	});

	describe('Object.prototype.toString', () => {
		it('Returns `[object HTMLFormElement]`', () => {
			expect(Object.prototype.toString.call(element)).toBe('[object HTMLFormElement]');
		});
	});

	describe('constructor()', () => {
		it('Matches snapshot.', () => {
			element.innerHTML = `
                <input type="text" name="text1" value="value1">
                <input type="hidden" name="text2" value="value2">
                <input type="checkbox" name="checkbox1" value="value1" checked>
                <input type="checkbox" name="checkbox2" value="value2">
                <input type="radio" name="radio1" value="value1">
                <input type="radio" name="radio1" value="value2" checked>
                <input type="radio" name="radio1" value="value3">
                <input type="submit" name="button1">
            `;
			expect(element).toMatchSnapshot();
		});
	});

	for (const property of [
		'name',
		'target',
		'encoding',
		'enctype',
		'acceptCharset',
		'autocomplete'
	]) {
		describe(`get ${property}()`, () => {
			it('Returns attribute value.', () => {
				expect((<any>element)[property]).toBe('');
				element.setAttribute(property, 'value');
				expect((<any>element)[property]).toBe('value');
			});
		});

		describe(`set ${property}()`, () => {
			it('Sets attribute value.', () => {
				(<any>element)[property] = 'value';
				expect(element.getAttribute(property)).toBe('value');
			});
		});
	}

	describe('get action()', () => {
		it('Returns attribute value.', () => {
			expect(element.action).toBe('about:blank');

			element.setAttribute('action', '/test/');

			expect(element.action).toBe('');

			window.happyDOM.setURL('https://localhost/path/');

			expect(element.action).toBe('https://localhost/test/');

			element.setAttribute('action', 'https://example.com');

			expect(element.action).toBe('https://example.com/');
		});
	});

	describe('set action()', () => {
		it('Sets attribute value.', () => {
			element.action = '/test/';

			expect(element.getAttribute('action')).toBe('/test/');

			element.action = 'https://example.com';

			expect(element.getAttribute('action')).toBe('https://example.com');
		});
	});

	describe('get noValidate()', () => {
		it('Returns "true" if defined.', () => {
			expect(element.noValidate).toBe(false);
			element.setAttribute('novalidate', '');
			expect(element.noValidate).toBe(true);
		});
	});

	describe('set noValidate()', () => {
		it('Sets attribute value.', () => {
			element.noValidate = true;
			expect(element.getAttribute('novalidate')).toBe('');
		});
	});

	describe('get method()', () => {
		it('Returns attribute value.', () => {
			expect(element.method).toBe('get');
			element.setAttribute('method', 'post');
			expect(element.method).toBe('post');
		});
	});

	describe('set method()', () => {
		it('Sets attribute value.', () => {
			element.method = 'post';
			expect(element.getAttribute('method')).toBe('post');
		});
	});

	describe('get elements()', () => {
		it('Returns control elements.', () => {
			element.innerHTML = `
                <div>
                    <input type="text" name="text1" value="value1">
					<button name="button1" value="value1"></button>
                    <input type="checkbox" name="checkbox1" value="value1">
                    <input type="checkbox" name="checkbox1" value="value2" checked>
                    <input type="checkbox" name="checkbox1" value="value3">
                    <input type="radio" name="radio1" value="value1">
                    <input type="radio" name="radio1" value="value2" checked>
                    <input type="radio" name="radio1" value="value3">
                    <input type="hidden" name="1" value="value1">
                </div>
            `;
			const elements = element.elements;
			const root = element.children[0];

			expect(element.length).toBe(9);
			expect(elements.length).toBe(9);

			expect((<any>element)[0] === root.children[0]).toBe(true);
			expect((<any>element)[1] === root.children[1]).toBe(true);
			expect((<any>element)[2] === root.children[2]).toBe(true);
			expect((<any>element)[3] === root.children[3]).toBe(true);
			expect((<any>element)[4] === root.children[4]).toBe(true);
			expect((<any>element)[5] === root.children[5]).toBe(true);
			expect((<any>element)[6] === root.children[6]).toBe(true);
			expect((<any>element)[7] === root.children[7]).toBe(true);
			expect((<any>element)[8] === root.children[8]).toBe(true);

			expect(elements[0] === root.children[0]).toBe(true);
			expect(elements[1] === root.children[1]).toBe(true);
			expect(elements[2] === root.children[2]).toBe(true);
			expect(elements[3] === root.children[3]).toBe(true);
			expect(elements[4] === root.children[4]).toBe(true);
			expect(elements[5] === root.children[5]).toBe(true);
			expect(elements[6] === root.children[6]).toBe(true);
			expect(elements[7] === root.children[7]).toBe(true);
			expect(elements[8] === root.children[8]).toBe(true);

			expect(elements.item(0) === root.children[0]).toBe(true);
			expect(elements.item(1) === root.children[1]).toBe(true);
			expect(elements.item(2) === root.children[2]).toBe(true);
			expect(elements.item(3) === root.children[3]).toBe(true);
			expect(elements.item(4) === root.children[4]).toBe(true);
			expect(elements.item(5) === root.children[5]).toBe(true);
			expect(elements.item(6) === root.children[6]).toBe(true);
			expect(elements.item(7) === root.children[7]).toBe(true);
			expect(elements.item(8) === root.children[8]).toBe(true);

			expect((<any>element)['text1'] === root.children[0]).toBe(true);
			expect((<any>element)['button1'] === root.children[1]).toBe(true);
			expect((<any>element)['checkbox1']).toBeInstanceOf(RadioNodeList);
			expect(Array.from(<any>(<any>element)['checkbox1'])).toEqual([
				<THTMLFormControlElement>root.children[2],
				<THTMLFormControlElement>root.children[3],
				<THTMLFormControlElement>root.children[4]
			]);
			expect((<any>element)['radio1']).toBeInstanceOf(RadioNodeList);
			expect(Array.from(<any>(<any>element)['radio1'])).toEqual([
				<THTMLFormControlElement>root.children[5],
				<THTMLFormControlElement>root.children[6],
				<THTMLFormControlElement>root.children[7]
			]);

			expect((<any>elements)['text1'] === root.children[0]).toBe(true);
			expect((<any>elements)['button1'] === root.children[1]).toBe(true);
			expect((<any>elements)['checkbox1']).toBeInstanceOf(RadioNodeList);
			expect(Array.from(<any>(<any>elements)['checkbox1'])).toEqual([
				<THTMLFormControlElement>root.children[2],
				<THTMLFormControlElement>root.children[3],
				<THTMLFormControlElement>root.children[4]
			]);
			expect((<any>elements)['radio1']).toBeInstanceOf(RadioNodeList);
			expect(Array.from(<any>(<any>elements)['radio1'])).toEqual([
				<THTMLFormControlElement>root.children[5],
				<THTMLFormControlElement>root.children[6],
				<THTMLFormControlElement>root.children[7]
			]);

			expect(elements.namedItem('text1') === root.children[0]).toBe(true);
			expect(elements.namedItem('button1') === root.children[1]).toBe(true);
			expect(elements.namedItem('checkbox1')).toBeInstanceOf(RadioNodeList);
			expect(Array.from(<any>elements.namedItem('checkbox1'))).toEqual([
				<THTMLFormControlElement>root.children[2],
				<THTMLFormControlElement>root.children[3],
				<THTMLFormControlElement>root.children[4]
			]);
			expect((<HTMLInputElement>elements.namedItem('checkbox1')).value).toBe('value2');
			expect(elements.namedItem('radio1')).toBeInstanceOf(RadioNodeList);
			expect(Array.from(<any>elements.namedItem('radio1'))).toEqual([
				<THTMLFormControlElement>root.children[5],
				<THTMLFormControlElement>root.children[6],
				<THTMLFormControlElement>root.children[7]
			]);
			expect((<HTMLInputElement>elements.namedItem('radio1')).value).toBe('value2');
			expect((<HTMLInputElement>elements.namedItem('1')).value).toBe('value1');

			(<HTMLInputElement>elements.namedItem('text1')).name = 'text2';
			(<HTMLInputElement>elements.namedItem('text2')).id = 'text3';

			expect((<any>element)['text2'] === root.children[0]).toBe(true);
			expect((<any>element)['text3'] === root.children[0]).toBe(true);

			expect((<any>elements)['text2'] === root.children[0]).toBe(true);
			expect((<any>elements)['text3'] === root.children[0]).toBe(true);

			const anotherElement = document.createElement('div');
			anotherElement.innerHTML = `
                <span>
                    <input type="text" name="anotherText1" value="value1">
                    <button name="anotherButton1" value="value1"></button>
                    <input type="checkbox" name="anotherCheckbox1" value="value1">
                    <input type="checkbox" name="anotherCheckbox1" value="value2" checked>
                    <input type="checkbox" name="anotherCheckbox1" value="value3">
                    <input type="radio" name="anotherRadio1" value="value1">
                    <input type="radio" name="anotherRadio1" value="value2" checked>
                    <input type="radio" name="anotherRadio1" value="value3">
                </span>
            `;

			const anotherRoot = anotherElement.children[0];

			root.appendChild(anotherElement);

			expect(element.length).toBe(17);
			expect(elements.length).toBe(17);

			expect((<any>element)[9] === anotherRoot.children[0]).toBe(true);
			expect((<any>element)[10] === anotherRoot.children[1]).toBe(true);
			expect((<any>element)[11] === anotherRoot.children[2]).toBe(true);
			expect((<any>element)[12] === anotherRoot.children[3]).toBe(true);
			expect((<any>element)[13] === anotherRoot.children[4]).toBe(true);
			expect((<any>element)[14] === anotherRoot.children[5]).toBe(true);
			expect((<any>element)[15] === anotherRoot.children[6]).toBe(true);
			expect((<any>element)[16] === anotherRoot.children[7]).toBe(true);

			expect(elements[9] === anotherRoot.children[0]).toBe(true);
			expect(elements[10] === anotherRoot.children[1]).toBe(true);
			expect(elements[11] === anotherRoot.children[2]).toBe(true);
			expect(elements[12] === anotherRoot.children[3]).toBe(true);
			expect(elements[13] === anotherRoot.children[4]).toBe(true);
			expect(elements[14] === anotherRoot.children[5]).toBe(true);
			expect(elements[15] === anotherRoot.children[6]).toBe(true);
			expect(elements[16] === anotherRoot.children[7]).toBe(true);

			expect((<any>element)['anotherText1'] === anotherRoot.children[0]).toBe(true);
			expect((<any>element)['anotherButton1'] === anotherRoot.children[1]).toBe(true);

			expect((<any>element)['anotherCheckbox1']).toBeInstanceOf(RadioNodeList);
			expect(Array.from(<any>(<any>element)['anotherCheckbox1'])).toEqual([
				<THTMLFormControlElement>anotherRoot.children[2],
				<THTMLFormControlElement>anotherRoot.children[3],
				<THTMLFormControlElement>anotherRoot.children[4]
			]);
			expect((<any>element)['anotherRadio1']).toBeInstanceOf(RadioNodeList);
			expect(Array.from(<any>(<any>element)['anotherRadio1'])).toEqual([
				<THTMLFormControlElement>anotherRoot.children[5],
				<THTMLFormControlElement>anotherRoot.children[6],
				<THTMLFormControlElement>anotherRoot.children[7]
			]);

			expect((<any>elements)['anotherText1'] === anotherRoot.children[0]).toBe(true);
			expect((<any>elements)['anotherButton1'] === anotherRoot.children[1]).toBe(true);

			expect((<any>elements)['anotherCheckbox1']).toBeInstanceOf(RadioNodeList);
			expect(Array.from(<any>(<any>elements)['anotherCheckbox1'])).toEqual([
				<THTMLFormControlElement>anotherRoot.children[2],
				<THTMLFormControlElement>anotherRoot.children[3],
				<THTMLFormControlElement>anotherRoot.children[4]
			]);
			expect((<any>elements)['anotherRadio1']).toBeInstanceOf(RadioNodeList);
			expect(Array.from(<any>(<any>elements)['anotherRadio1'])).toEqual([
				<THTMLFormControlElement>anotherRoot.children[5],
				<THTMLFormControlElement>anotherRoot.children[6],
				<THTMLFormControlElement>anotherRoot.children[7]
			]);

			for (const child of Array.from(root.children)) {
				if (child !== anotherElement) {
					root.removeChild(child);
				}
			}

			expect(element.length).toBe(8);
			expect(elements.length).toBe(8);

			expect((<any>element)[0] === anotherRoot.children[0]).toBe(true);
			expect((<any>element)[1] === anotherRoot.children[1]).toBe(true);
			expect((<any>element)[2] === anotherRoot.children[2]).toBe(true);
			expect((<any>element)[3] === anotherRoot.children[3]).toBe(true);
			expect((<any>element)[4] === anotherRoot.children[4]).toBe(true);
			expect((<any>element)[5] === anotherRoot.children[5]).toBe(true);
			expect((<any>element)[6] === anotherRoot.children[6]).toBe(true);
			expect((<any>element)[7] === anotherRoot.children[7]).toBe(true);

			expect(elements[0] === anotherRoot.children[0]).toBe(true);
			expect(elements[1] === anotherRoot.children[1]).toBe(true);
			expect(elements[2] === anotherRoot.children[2]).toBe(true);
			expect(elements[3] === anotherRoot.children[3]).toBe(true);
			expect(elements[4] === anotherRoot.children[4]).toBe(true);
			expect(elements[5] === anotherRoot.children[5]).toBe(true);
			expect(elements[6] === anotherRoot.children[6]).toBe(true);
			expect(elements[7] === anotherRoot.children[7]).toBe(true);

			expect((<any>element)['text1'] === undefined).toBe(true);
			expect((<any>element)['button1'] === undefined).toBe(true);
			expect((<any>element)['checkbox1'] === undefined).toBe(true);
			expect((<any>element)['radio1'] === undefined).toBe(true);

			expect((<any>elements)['text1'] === undefined).toBe(true);
			expect((<any>elements)['button1'] === undefined).toBe(true);
			expect((<any>elements)['checkbox1'] === undefined).toBe(true);
			expect((<any>elements)['radio1'] === undefined).toBe(true);
		});

		it('Returns control elements using the same name as properties and methods of the HTMLCollection class.', () => {
			element.innerHTML = `
                <div>
                    <input type="text" name="length" value="value1">
                    <input type="checkbox" name="namedItem" value="value1">
                    <input type="checkbox" name="namedItem" value="value2" checked>
                    <input type="checkbox" name="namedItem" value="value3">
                    <input type="hidden" name="item" value="value1">
                </div>
            `;
			const elements = element.elements;
			const root = element.children[0];

			expect(element.length).toBe(5);
			expect(elements.length).toBe(5);

			expect((<any>element)[0] === root.children[0]).toBe(true);
			expect((<any>element)[1] === root.children[1]).toBe(true);
			expect((<any>element)[2] === root.children[2]).toBe(true);
			expect((<any>element)[3] === root.children[3]).toBe(true);
			expect((<any>element)[4] === root.children[4]).toBe(true);

			expect(elements[0] === root.children[0]).toBe(true);
			expect(elements[1] === root.children[1]).toBe(true);
			expect(elements[2] === root.children[2]).toBe(true);
			expect(elements[3] === root.children[3]).toBe(true);
			expect(elements[4] === root.children[4]).toBe(true);

			expect(elements.item(0) === root.children[0]).toBe(true);
			expect(elements.item(1) === root.children[1]).toBe(true);
			expect(elements.item(2) === root.children[2]).toBe(true);
			expect(elements.item(3) === root.children[3]).toBe(true);
			expect(elements.item(4) === root.children[4]).toBe(true);

			expect(typeof elements.item).toBe('function');
			expect(typeof elements.namedItem).toBe('function');
			expect(elements.namedItem('length') === root.children[0]).toBe(true);
			expect(elements.namedItem('namedItem')).toBeInstanceOf(RadioNodeList);
			expect(Array.from(<any>elements.namedItem('namedItem'))).toEqual([
				<THTMLFormControlElement>root.children[1],
				<THTMLFormControlElement>root.children[2],
				<THTMLFormControlElement>root.children[3]
			]);
			expect(elements.namedItem('item') === root.children[4]).toBe(true);

			const children = Array.from(root.children);

			for (const child of children) {
				root.removeChild(child);
			}

			expect(element.length).toBe(0);

			for (const child of children) {
				root.appendChild(child);
			}

			expect(element.length).toBe(5);
			expect(elements.length).toBe(5);

			expect(elements[0] === root.children[0]).toBe(true);
			expect(elements[1] === root.children[1]).toBe(true);
			expect(elements[2] === root.children[2]).toBe(true);
			expect(elements[3] === root.children[3]).toBe(true);
			expect(elements[4] === root.children[4]).toBe(true);

			expect(typeof elements.item).toBe('function');
			expect(typeof elements.namedItem).toBe('function');
			expect(elements.namedItem('length') === root.children[0]).toBe(true);
			expect(elements.namedItem('namedItem')).toBeInstanceOf(RadioNodeList);
			expect(Array.from(<any>elements.namedItem('namedItem'))).toEqual([
				<THTMLFormControlElement>root.children[1],
				<THTMLFormControlElement>root.children[2],
				<THTMLFormControlElement>root.children[3]
			]);
			expect(elements.namedItem('item') === root.children[4]).toBe(true);
		});

		it('Returns control elements referenced by "form" attribute.', () => {
			const div = document.createElement('div');
			div.innerHTML = `
                <div>
                    <input form="testForm" type="text" name="length" value="value1">
                    <input form="testForm" type="checkbox" name="namedItem" value="value1">
                    <input form="testForm" type="checkbox" name="namedItem" value="value2" checked>
                    <input form="testForm" type="checkbox" name="namedItem" value="value3">
                    <input form="testForm" type="hidden" name="item" value="value1">
                </div>
            `;
			element.id = 'testForm';
			document.body.appendChild(element);
			document.body.appendChild(div);

			const elements = element.elements;
			const root = div.children[0];

			expect(element.length).toBe(5);
			expect(elements.length).toBe(5);

			expect((<any>element)[0] === root.children[0]).toBe(true);
			expect((<any>element)[1] === root.children[1]).toBe(true);
			expect((<any>element)[2] === root.children[2]).toBe(true);
			expect((<any>element)[3] === root.children[3]).toBe(true);
			expect((<any>element)[4] === root.children[4]).toBe(true);

			expect(elements[0] === root.children[0]).toBe(true);
			expect(elements[1] === root.children[1]).toBe(true);
			expect(elements[2] === root.children[2]).toBe(true);
			expect(elements[3] === root.children[3]).toBe(true);
			expect(elements[4] === root.children[4]).toBe(true);

			expect(elements.item(0) === root.children[0]).toBe(true);
			expect(elements.item(1) === root.children[1]).toBe(true);
			expect(elements.item(2) === root.children[2]).toBe(true);
			expect(elements.item(3) === root.children[3]).toBe(true);
			expect(elements.item(4) === root.children[4]).toBe(true);

			expect(elements[0].form === element).toBe(true);
			expect(elements[1].form === element).toBe(true);
			expect(elements[2].form === element).toBe(true);
			expect(elements[3].form === element).toBe(true);
			expect(elements[4].form === element).toBe(true);

			expect(typeof elements.item).toBe('function');
			expect(typeof elements.namedItem).toBe('function');
			expect(elements.namedItem('length') === root.children[0]).toBe(true);
			expect(elements.namedItem('namedItem')).toBeInstanceOf(RadioNodeList);
			expect(Array.from(<any>elements.namedItem('namedItem'))).toEqual([
				<THTMLFormControlElement>root.children[1],
				<THTMLFormControlElement>root.children[2],
				<THTMLFormControlElement>root.children[3]
			]);
			expect(elements.namedItem('item') === root.children[4]).toBe(true);

			const children = Array.from(root.children);

			for (const child of children) {
				root.removeChild(child);
			}

			expect(element.length).toBe(0);
			expect(elements.length).toBe(0);

			for (const child of children) {
				root.appendChild(child);
			}

			expect(element.length).toBe(5);
			expect(elements.length).toBe(5);

			expect(elements[0] === root.children[0]).toBe(true);
			expect(elements[1] === root.children[1]).toBe(true);
			expect(elements[2] === root.children[2]).toBe(true);
			expect(elements[3] === root.children[3]).toBe(true);
			expect(elements[4] === root.children[4]).toBe(true);

			expect(typeof elements.item).toBe('function');
			expect(typeof elements.namedItem).toBe('function');
			expect(elements.namedItem('length') === root.children[0]).toBe(true);
			expect(elements.namedItem('namedItem')).toBeInstanceOf(RadioNodeList);
			expect(Array.from(<any>elements.namedItem('namedItem'))).toEqual([
				<THTMLFormControlElement>root.children[1],
				<THTMLFormControlElement>root.children[2],
				<THTMLFormControlElement>root.children[3]
			]);
			expect(elements.namedItem('item') === root.children[4]).toBe(true);

			element.id = 'testForm2';

			expect(element.length).toBe(0);
			expect(elements.length).toBe(0);

			element.id = 'testForm';

			expect(element.length).toBe(5);
			expect(elements.length).toBe(5);

			for (const child of children) {
				child.removeAttribute('form');
			}

			expect(element.length).toBe(0);
			expect(elements.length).toBe(0);
		});
	});

	describe('get previousSibling()', () => {
		it('Returns the previous sibling.', () => {
			const form = document.createElement('form');
			const span1 = document.createElement('span');
			const span2 = document.createElement('span');

			document.body.appendChild(span1);
			document.body.appendChild(form);
			document.body.appendChild(span2);

			expect(form.previousSibling).toBe(span1);
		});
	});

	describe('get nextSibling()', () => {
		it('Returns the next sibling.', () => {
			const form = document.createElement('form');
			const span1 = document.createElement('span');
			const span2 = document.createElement('span');

			document.body.appendChild(span1);
			document.body.appendChild(form);
			document.body.appendChild(span2);

			expect(form.nextSibling).toBe(span2);
		});
	});

	describe('submit()', () => {
		it('Fallbacks to set location URL when in the main frame of a detached Window.', () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				throw new Error('Request should not be sent.');
			});

			expect(window.location.href).toBe('about:blank');

			element.action = 'https://localhost:3000';
			element.submit();

			expect(window.location.href).toBe('https://localhost:3000/');
		});

		it('Submits form as query string when method is "GET".', async () => {
			let request: Request | null = null;

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (this: any): Promise<Response> {
				request = this.request;
				return Promise.resolve(<Response>{
					url: request?.url,
					text: () =>
						new Promise((resolve) => setTimeout(() => resolve('<html><body>Test</body></html>'), 2))
				});
			});

			const browser = new Browser();
			const page = browser.newPage();
			const oldWindow = page.mainFrame.window;

			page.mainFrame.url = 'http://referrer.example.com';

			oldWindow.document.write(`
                <form action="http://example.com">
                    <input type="text" name="text1" value="value1">
                    <input type="hidden" name="text2" value="value2">
                    <input type="checkbox" name="checkbox1" value="value1" checked>
                    <input type="checkbox" name="checkbox2" value="value2">
                    <input type="radio" name="radio1" value="value1">
                    <input type="radio" name="radio1" value="value2" checked>
                    <input type="radio" name="radio1" value="value3">
                    <input type="submit" name="button1">
                </form>
            `);

			(<any>oldWindow.document.body.children)[0]['button1'].click();

			await page.mainFrame.waitForNavigation();

			expect((<Request>(<unknown>request)).referrer).toBe('about:client');
			expect((<Request>(<unknown>request)).referrerPolicy).toBe('origin');
			expect((<Request>(<unknown>request)).method).toBe('GET');

			expect(page.mainFrame.url).toBe(
				'http://example.com/?text1=value1&text2=value2&checkbox1=value1&radio1=value2'
			);
			expect(page.mainFrame.window).not.toBe(oldWindow);
			expect(oldWindow.location.href).toBe('http://referrer.example.com/');
			expect(page.mainFrame.window.location.href).toBe(
				'http://example.com/?text1=value1&text2=value2&checkbox1=value1&radio1=value2'
			);
			expect(page.mainFrame.window.document.body.innerHTML).toBe('Test');
		});

		it('Overwrites existing URL query string on form submit when method is "GET".', async () => {
			let request: Request | null = null;

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (this: any): Promise<Response> {
				request = this.request;
				return Promise.resolve(<Response>{
					url: request?.url,
					text: () =>
						new Promise((resolve) => setTimeout(() => resolve('<html><body>Test</body></html>'), 2))
				});
			});

			const browser = new Browser();
			const page = browser.newPage();
			page.url = 'http://example.com/?text1=value1&text2=value1';

			page.mainFrame.document.write(`
                <form method="get">
                    <input type="text" name="text1" value="value2">
                    <input type="text" name="text2" value="value2">
                    <input type="text" name="text2" value="value3">
                    <input type="submit" name="button1">
                </form>
            `);

			(<any>page.mainFrame.document.body.children)[0]['button1'].click();

			await page.mainFrame.waitForNavigation();

			expect(page.mainFrame.url).toBe('http://example.com/?text1=value2&text2=value2&text2=value3');
			expect(page.mainFrame.window.document.body.innerHTML).toBe('Test');
		});

		for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) {
			it(`Submits form as form data when method is "${method}".`, async () => {
				let request: Request | null = null;

				vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (
					this: any
				): Promise<Response> {
					request = this.request;
					return Promise.resolve(<Response>{
						url: request?.url,
						text: () =>
							new Promise((resolve) =>
								setTimeout(() => resolve('<html><body>Test</body></html>'), 2)
							)
					});
				});

				const browser = new Browser();
				const page = browser.newPage();
				const oldWindow = page.mainFrame.window;

				page.mainFrame.url = 'http://referrer.example.com';

				oldWindow.document.write(`
                    <button form="form-id">Submit</button>
                    <form id="form-id" action="http://example.com" method="${method}">
                        <input type="text" name="text1" value="value1">
                        <input type="hidden" name="text2" value="value2">
                        <input type="checkbox" name="checkbox1" value="value1" checked>
                        <input type="checkbox" name="checkbox2" value="value2">
                        <input type="radio" name="radio1" value="value1">
                        <input type="radio" name="radio1" value="value2" checked>
                        <input type="radio" name="radio1" value="value3">
                    </form>
                `);

				(<HTMLElement>oldWindow.document.body.children[0]).click();

				await page.mainFrame.waitForNavigation();

				expect((<Request>(<unknown>request)).referrer).toBe('about:client');
				expect((<Request>(<unknown>request)).referrerPolicy).toBe('origin');
				expect((<Request>(<unknown>request)).method).toBe(method);
				expect(
					(<Request>(<unknown>request)).headers
						.get('Content-Type')
						?.startsWith('multipart/form-data; boundary=----HappyDOMFormDataBoundary')
				).toBe(true);

				const requestFormData = await (<Request>(<unknown>request)).formData();
				const list: Array<{ key: string; value: string | File }> = [];

				for (const [key, value] of requestFormData) {
					list.push({ key, value });
				}

				expect(list).toEqual([
					{ key: 'text1', value: 'value1' },
					{ key: 'text2', value: 'value2' },
					{ key: 'checkbox1', value: 'value1' },
					{ key: 'radio1', value: 'value2' }
				]);

				expect(page.mainFrame.url).toBe('http://example.com/');
				expect(page.mainFrame.window).not.toBe(oldWindow);
				expect(oldWindow.location.href).toBe('http://referrer.example.com/');
				expect(page.mainFrame.window.location.href).toBe('http://example.com/');
				expect(page.mainFrame.window.document.body.innerHTML).toBe('Test');
			});
		}

		it(`Supports "_self" as target.`, async () => {
			let request: Request | null = null;

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (this: any): Promise<Response> {
				request = this.request;
				return Promise.resolve(<Response>{
					url: request?.url,
					text: () =>
						new Promise((resolve) => setTimeout(() => resolve('<html><body>Test</body></html>'), 2))
				});
			});

			const browser = new Browser();
			const page = browser.newPage();
			const oldWindow = page.mainFrame.window;

			oldWindow.document.write(`
                    <button form="form-id">Submit</button>
                    <form id="form-id" action="http://example.com" target="_self">
                        <input type="text" name="text1" value="value1">
                        <input type="hidden" name="text2" value="value2">
                        <input type="checkbox" name="checkbox1" value="value1" checked>
                        <input type="checkbox" name="checkbox2" value="value2">
                        <input type="radio" name="radio1" value="value1">
                        <input type="radio" name="radio1" value="value2" checked>
                        <input type="radio" name="radio1" value="value3">
                    </form>
                `);

			(<HTMLElement>oldWindow.document.body.children[0]).click();

			await page.mainFrame.waitForNavigation();

			expect(page.mainFrame.url).toBe(
				'http://example.com/?text1=value1&text2=value2&checkbox1=value1&radio1=value2'
			);
		});

		it(`Supports the name of an iframe as target.`, async () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (this: any): Promise<Response> {
				return Promise.resolve(<Response>{
					url: this.request.url,
					text: () => Promise.resolve('Test')
				});
			});

			const browser = new Browser({ settings: { enableIframePageLoading: true } });
			const page = browser.newPage();
			page.mainFrame.url = 'http://example.com/';

			page.mainFrame.document.write(`
				<iframe name="frame-name" src="about:blank"></iframe>
				<form action="http://example.com/form" target="frame-name">
					<input type="text" name="text1" value="value1">
				</form>
			`);
			const frame = page.mainFrame.childFrames[0];

			(<HTMLFormElement>page.mainFrame.document.querySelector('form')).submit();
			await browser.waitUntilComplete();

			expect(frame.url).toBe('http://example.com/form?text1=value1');
			expect(frame.document.body.innerHTML).toBe('Test');
			expect(page.mainFrame.url).toBe('http://example.com/');

			await browser.close();
		});

		it(`Supports "_top" as target.`, async () => {
			let request: Request | null = null;

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (this: any): Promise<Response> {
				request = this.request;
				return Promise.resolve(<Response>{
					url: request?.url,
					text: () =>
						new Promise((resolve) =>
							setTimeout(
								() =>
									resolve(
										request?.url === 'http://example.com/iframe'
											? `
                                <button form="form-id">Submit</button>
                                <form id="form-id" action="http://example.com" target="_top">
                                    <input type="text" name="text1" value="value1">
                                    <input type="hidden" name="text2" value="value2">
                                    <input type="checkbox" name="checkbox1" value="value1" checked>
                                    <input type="checkbox" name="checkbox2" value="value2">
                                    <input type="radio" name="radio1" value="value1">
                                    <input type="radio" name="radio1" value="value2" checked>
                                    <input type="radio" name="radio1" value="value3">
                                </form>
                                `
											: 'Test'
									),
								2
							)
						)
				});
			});

			const browser = new Browser({ settings: { enableIframePageLoading: true } });
			const page = browser.newPage();
			const oldWindow = page.mainFrame.window;

			page.mainFrame.url = 'http://example.com';

			oldWindow.document.write(`<iframe src="http://example.com/iframe"></iframe>`);

			await new Promise((resolve) =>
				oldWindow.document.querySelector('iframe')?.addEventListener('load', resolve)
			);

			(<BrowserWindow>(
				(<HTMLIFrameElement>oldWindow.document.body.children[0]).contentWindow
			)).document.body
				.querySelector('button')
				?.click();

			await page.mainFrame.waitForNavigation();

			expect(page.mainFrame.url).toBe(
				'http://example.com/?text1=value1&text2=value2&checkbox1=value1&radio1=value2'
			);
		});

		it(`Supports "_parent" as target.`, async () => {
			let request: Request | null = null;

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (this: any): Promise<Response> {
				request = this.request;
				return Promise.resolve(<Response>{
					url: request?.url,
					text: () =>
						new Promise((resolve) =>
							setTimeout(
								() =>
									resolve(
										request?.url === 'http://example.com/iframe'
											? `
                                <button form="form-id">Submit</button>
                                <form id="form-id" action="http://example.com" target="_parent">
                                    <input type="text" name="text1" value="value1">
                                    <input type="hidden" name="text2" value="value2">
                                    <input type="checkbox" name="checkbox1" value="value1" checked>
                                    <input type="checkbox" name="checkbox2" value="value2">
                                    <input type="radio" name="radio1" value="value1">
                                    <input type="radio" name="radio1" value="value2" checked>
                                    <input type="radio" name="radio1" value="value3">
                                </form>
                                `
											: 'Test'
									),
								2
							)
						)
				});
			});

			const browser = new Browser({ settings: { enableIframePageLoading: true } });
			const page = browser.newPage();
			const oldWindow = page.mainFrame.window;

			page.mainFrame.url = 'http://example.com';

			oldWindow.document.write(`<iframe src="http://example.com/iframe"></iframe>`);

			await new Promise((resolve) =>
				oldWindow.document.querySelector('iframe')?.addEventListener('load', resolve)
			);

			(<BrowserWindow>(
				(<HTMLIFrameElement>oldWindow.document.body.children[0]).contentWindow
			)).document.body
				.querySelector('button')
				?.click();

			await page.mainFrame.waitForNavigation();

			expect(page.mainFrame.url).toBe(
				'http://example.com/?text1=value1&text2=value2&checkbox1=value1&radio1=value2'
			);
		});

		it(`Doesn't evaluate a "javascript:" action in a cross-origin parent when target is "_parent".`, async () => {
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
				Promise.resolve(
					new page.mainFrame.window.Response(
						'<form action="javascript:document.body.textContent = \'Hijacked\'" target="_parent"></form>'
					)
				)
			);
			await frame.goto('https://child.example/');
			const errorSpy = vi.spyOn(page.console, 'error').mockImplementation(() => {});

			(<HTMLFormElement>frame.document.querySelector('form')).submit();
			await browser.waitUntilComplete();

			expect(page.mainFrame.document.body.textContent).toBe('');
			expect(String(errorSpy.mock.calls[0][0])).toContain(
				'The frame attempting navigation must be same-origin with the target if navigating to a javascript: url'
			);

			await browser.close();
		});

		it(`Supports "_blank" as target.`, async () => {
			let request: Request | null = null;

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (this: any): Promise<Response> {
				request = this.request;
				return Promise.resolve(<Response>{
					url: request?.url,
					text: () =>
						new Promise((resolve) => setTimeout(() => resolve('<html><body>Test</body></html>'), 2))
				});
			});

			const browser = new Browser();
			const page = browser.newPage();
			const oldWindow = page.mainFrame.window;

			oldWindow.document.write(`
                    <form action="http://example.com" target="_blank">
                        <input type="text" name="text1" value="value1">
                        <input type="hidden" name="text2" value="value2">
                        <input type="checkbox" name="checkbox1" value="value1" checked>
                        <input type="checkbox" name="checkbox2" value="value2">
                        <input type="radio" name="radio1" value="value1">
                        <input type="radio" name="radio1" value="value2" checked>
                        <input type="radio" name="radio1" value="value3">
                        <button>Submit</button>
                    </form>
                `);

			oldWindow.document.body.querySelector('button')?.click();

			const newPage = page.context.pages[1];

			expect(newPage.mainFrame.url).toBe(
				'http://example.com/?text1=value1&text2=value2&checkbox1=value1&radio1=value2'
			);

			await newPage.waitForNavigation();

			expect(newPage.mainFrame.document.body.innerHTML).toBe('Test');
		});

		it(`Doesn't set an opener when target is "_blank".`, () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() => new Promise(() => {}));
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://opener.example/';
			page.mainFrame.document.write(`<form action="/page" target="_blank"></form>`);

			(<HTMLFormElement>page.mainFrame.document.querySelector('form')).submit();

			const newWindow = page.context.pages[1].mainFrame.window;
			expect(newWindow.opener).toBeNull();
		});

		it(`Sets an opener when target is "_blank" and "rel" contains "opener".`, () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(() => new Promise(() => {}));
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://opener.example/';
			page.mainFrame.document.write(`<form action="/page" target="_blank" rel="opener"></form>`);

			(<HTMLFormElement>page.mainFrame.document.querySelector('form')).submit();

			const newWindow = page.context.pages[1].mainFrame.window;
			expect(newWindow.opener.document).toBe(page.mainFrame.document);
		});

		it(`Doesn't send or set a referrer when "rel" contains "noreferrer".`, async () => {
			let request: Request | null = null;
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (this: any): Promise<Response> {
				request = this.request;
				return Promise.resolve(<Response>{
					url: request?.url,
					text: () => Promise.resolve('<html><body>Test</body></html>')
				});
			});
			const browser = new Browser();
			const page = browser.newPage();
			page.mainFrame.url = 'https://opener.example/';
			page.mainFrame.document.write(
				`<form action="/page" target="_blank" rel="noreferrer opener"></form>`
			);

			(<HTMLFormElement>page.mainFrame.document.querySelector('form')).submit();

			const newPage = page.context.pages[1];
			await newPage.waitForNavigation();

			expect(newPage.mainFrame.window.opener).toBeNull();
			expect((<Request>(<unknown>request)).referrer).toBe('');
			expect(newPage.mainFrame.document.referrer).toBe('');
		});

		it(`Uses "action" from button when "formaction" is set as an attribute on the button.`, async () => {
			let request: Request | null = null;

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (this: any): Promise<Response> {
				request = this.request;
				return Promise.resolve(<Response>{
					url: request?.url,
					text: () =>
						new Promise((resolve) => setTimeout(() => resolve('<html><body>Test</body></html>'), 2))
				});
			});

			const browser = new Browser();
			const page = browser.newPage();
			const oldWindow = page.mainFrame.window;

			oldWindow.document.write(`
                    <button form="form-id" formaction="http://button.example.com">Submit</button>
                    <form id="form-id" action="http://example.com" method="POST">
                        <input type="text" name="text1" value="value1">
                        <input type="hidden" name="text2" value="value2">
                        <input type="checkbox" name="checkbox1" value="value1" checked>
                        <input type="checkbox" name="checkbox2" value="value2">
                        <input type="radio" name="radio1" value="value1">
                        <input type="radio" name="radio1" value="value2" checked>
                        <input type="radio" name="radio1" value="value3">
                    </form>
                `);

			(<HTMLElement>oldWindow.document.body.children[0]).click();

			await page.mainFrame.waitForNavigation();

			expect(page.mainFrame.url).toBe('http://button.example.com/');
			expect(page.mainFrame.window.location.href).toBe('http://button.example.com/');
		});

		it(`Sets hash to "#blocked" when action is invalid.`, async () => {
			const browser = new Browser();
			const page = browser.newPage();
			const oldWindow = page.mainFrame.window;

			oldWindow.document.write(`
                    <form action="/not-possible-to-be-relative-to-about-blank/">
                        <input type="text" name="text1" value="value1">
                        <input type="hidden" name="text2" value="value2">
                        <input type="checkbox" name="checkbox1" value="value1" checked>
                        <input type="checkbox" name="checkbox2" value="value2">
                        <input type="radio" name="radio1" value="value1">
                        <input type="radio" name="radio1" value="value2" checked>
                        <input type="radio" name="radio1" value="value3">
                        <button>Submit</button>
                    </form>
                `);

			oldWindow.document.querySelector('button')?.click();

			expect(page.mainFrame.url).toBe('about:blank#blocked');
		});

		it('Supports form method "dialog"', () => {
			const container = document.body;
			container.innerHTML = `<dialog>
										<form method="dialog">
											<input name="test123" value="">
											<button value="buttonValue">Close</button>
										</form>
									</dialog>`;
			const dialog = container.querySelector('dialog')!;
			const form = dialog.querySelector('form')!;
			const button = dialog.querySelector('button')!;
			const input = dialog.querySelector('input')!;

			input.value = 'test';

			expect(dialog.returnValue).toBe('');
			expect(dialog.open).toBe(false);

			dialog.showModal();

			expect(dialog.open).toBe(true);

			let submitEvent: SubmitEvent | null = null;
			dialog.addEventListener('submit', (event) => (submitEvent = <SubmitEvent>event));
			button.click();
			expect(dialog.open).toBe(false);
			expect((<SubmitEvent>(<unknown>submitEvent)).submitter).toBe(button);
			expect((<SubmitEvent>(<unknown>submitEvent)).target).toBe(form);
			expect(dialog.returnValue).toBe('buttonValue');

			dialog.showModal();
			expect(dialog.open).toBe(true);

			form.submit();
			expect(dialog.open).toBe(false);
			expect(dialog.returnValue).toBe('');

			expect(input.value).toBe('test');
		});
	});

	describe('requestSubmit()', () => {
		it('Validates form and triggers a "submit" event when valid.', () => {
			element.innerHTML = `
                <div>
                    <input type="text" name="text1" required>
					<button name="button1"></button>
                    <input type="checkbox" name="checkbox1" value="value1" required>
                    <input type="checkbox" name="checkbox1" value="value2">
                    <input type="checkbox" name="checkbox1" value="value3">
                    <input type="radio" name="radio1" value="value1" required>
                    <input type="radio" name="radio1" value="value2" required>
                    <input type="radio" name="radio1" value="value3" required>
                </div>
            `;

			document.body.appendChild(element);

			const root = element.children[0];
			let submitEvent: Event | null = null;

			element.addEventListener('submit', (event: Event) => (submitEvent = event));

			element.action = 'https://localhost:3000';

			element.noValidate = true;
			element.requestSubmit();

			expect(submitEvent).toBeInstanceOf(SubmitEvent);
			expect((<SubmitEvent>(<unknown>submitEvent)).type).toBe('submit');
			expect((<SubmitEvent>(<unknown>submitEvent)).submitter === element).toBe(true);

			submitEvent = null;

			element.noValidate = false;
			element.requestSubmit();

			expect(submitEvent).toBe(null);

			(<HTMLInputElement>root.children[0]).value = 'value';
			(<HTMLInputElement>root.children[2]).click();
			(<HTMLInputElement>root.children[6]).click();

			element.requestSubmit(<HTMLButtonElement>root.children[1]);

			expect((<SubmitEvent>(<unknown>submitEvent)).type).toBe('submit');
			expect((<SubmitEvent>(<unknown>submitEvent)).submitter).toBe(root.children[1]);

			expect(window.location.href).toBe(
				'https://localhost:3000/?text1=value&checkbox1=value1&radio1=value2'
			);
		});

		it('Skips validating if a submitter is sent that has "formNoValidate" set to "true".', () => {
			element.innerHTML = `
                <div>
                    <input type="text" name="text1" required>
                    <input type="checkbox" name="checkbox1" value="value1" required>
                    <input type="checkbox" name="checkbox1" value="value2">
                    <input type="checkbox" name="checkbox1" value="value3">
                    <input type="radio" name="radio1" value="value1" required>
                    <input type="radio" name="radio1" value="value2" required>
                    <input type="radio" name="radio1" value="value3" required>
					<input type="submit" name="button1">
                </div>
            `;

			document.body.appendChild(element);

			const root = element.children[0];
			const submitter = <HTMLInputElement>root.children[7];
			let submitEvent: Event | null = null;

			element.addEventListener('submit', (event: Event) => (submitEvent = event));

			submitter.formNoValidate = true;
			element.requestSubmit(submitter);

			expect((<SubmitEvent>(<unknown>submitEvent)).type).toBe('submit');
		});

		it('Fallbacks to set location URL when in the main frame of a detached Window.', () => {
			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (): Promise<Response> {
				throw new Error('Request should not be sent.');
			});

			expect(window.location.href).toBe('about:blank');

			element.action = 'https://localhost:3000';
			element.requestSubmit();

			expect(window.location.href).toBe('https://localhost:3000/');
		});

		it('Submits form as query string when method is "GET".', async () => {
			let request: Request | null = null;

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (this: any): Promise<Response> {
				request = this.request;
				return Promise.resolve(<Response>{
					url: request?.url,
					text: () =>
						new Promise((resolve) => setTimeout(() => resolve('<html><body>Test</body></html>'), 2))
				});
			});

			const browser = new Browser();
			const page = browser.newPage();
			const oldWindow = page.mainFrame.window;

			page.mainFrame.url = 'http://referrer.example.com';

			oldWindow.document.write(`
                <form action="http://example.com">
                    <input type="text" name="text1" value="value1" pattern="^test$" required>
                    <input type="hidden" name="text2" value="value2">
                    <input type="checkbox" name="checkbox1" value="value1" checked>
                    <input type="checkbox" name="checkbox2" value="value2">
                    <input type="radio" name="radio1" value="value1">
                    <input type="radio" name="radio1" value="value2" checked>
                    <input type="radio" name="radio1" value="value3">
                    <input type="submit" name="button1">
                </form>
            `);

			(<HTMLInputElement>oldWindow.document.querySelector('input[name="text1"]')).value = 'invalid';

			(<any>oldWindow.document.body.children)[0]['button1'].click();

			await new Promise((resolve) => setTimeout(resolve, 2));

			expect(page.mainFrame.url).toBe('http://referrer.example.com/');

			(<HTMLInputElement>oldWindow.document.querySelector('input[name="text1"]')).value = 'test';

			(<any>oldWindow.document.body.children)[0]['button1'].click();

			await page.mainFrame.waitForNavigation();

			expect((<Request>(<unknown>request)).referrer).toBe('about:client');
			expect((<Request>(<unknown>request)).referrerPolicy).toBe('origin');
			expect((<Request>(<unknown>request)).method).toBe('GET');

			expect(page.mainFrame.url).toBe(
				'http://example.com/?text1=test&text2=value2&checkbox1=value1&radio1=value2'
			);
			expect(page.mainFrame.window).not.toBe(oldWindow);
			expect(oldWindow.location.href).toBe('http://referrer.example.com/');
			expect(page.mainFrame.window.location.href).toBe(
				'http://example.com/?text1=test&text2=value2&checkbox1=value1&radio1=value2'
			);
			expect(page.mainFrame.window.document.body.innerHTML).toBe('Test');
		});

		it('Does not submit form when calling event.preventDefault() on "submit" event.', async () => {
			const browser = new Browser();
			const page = browser.newPage();
			const window = page.mainFrame.window;

			window.document.write(`
                <form action="http://example.com">
                    <input type="text" name="text1" value="value1">
                    <input type="hidden" name="text2" value="value2">
                    <input type="checkbox" name="checkbox1" value="value1" checked>
                    <input type="checkbox" name="checkbox2" value="value2">
                    <input type="radio" name="radio1" value="value1">
                    <input type="radio" name="radio1" value="value2" checked>
                    <input type="radio" name="radio1" value="value3">
                    <input type="submit" name="button1">
                </form>
            `);

			const form = window.document.querySelector('form');

			form?.addEventListener('submit', (event) => {
				event.preventDefault();
			});

			form?.requestSubmit();

			await new Promise((resolve) => setTimeout(resolve, 10));

			expect(page.mainFrame.url).toBe('about:blank');
		});

		it('Only includes the button value of the submitting button', async () => {
			let request: Request | null = null;

			vi.spyOn(Fetch.prototype, 'send').mockImplementation(function (this: any): Promise<Response> {
				request = this.request;
				return Promise.resolve(<Response>{
					url: request?.url,
					text: () =>
						new Promise((resolve) => setTimeout(() => resolve('<html><body>Test</body></html>'), 2))
				});
			});

			const browser = new Browser();
			const page = browser.newPage();
			const document = page.mainFrame.window.document;

			document.write(`
                <form method="post" action="http://example.com">
                    <input type="submit" name="action" value="submitted">
                    <input type="submit" name="action" value="notSubmitted">
                    <input type="reset" name="action" value="reset">
                    <input type="button" name="action" value="inputButton">
                    <button name="action" value="vanillaButton"></button>
                </form>
            `);

			const submitButton = <HTMLInputElement>document.querySelector('input[value="submitted"]');
			submitButton.click();
			await page.mainFrame.waitForNavigation();

			const formData = await request!.formData();
			expect(formData.getAll('action')).toEqual(['submitted']);
		});
	});

	describe('reset()', () => {
		it('Resets the form.', () => {
			element.innerHTML = `
                <div>
                    <input type="text" name="text1" value="Default value">
                    <select>
                        <option value="value1"></option>
                        <option value="value2" selected></option>
                        <option value="value3"></option>
                    </select>
                    <textarea name="textarea1">Default value</textarea>
                    <input type="checkbox" name="checkbox1" value="value1">
                    <input type="checkbox" name="checkbox1" value="value2" checked>
                    <input type="checkbox" name="checkbox1" value="value3">
                    <input type="radio" name="radio1" value="value1">
                    <input type="radio" name="radio1" value="value2" checked>
                    <input type="radio" name="radio1" value="value3">
                    <output>Value</output>
                </div>
            `;

			document.body.appendChild(element);

			const root = element.children[0];
			let resetEvent: Event | null = null;

			(<HTMLInputElement>root.children[0]).value = 'New value';
			(<HTMLSelectElement>root.children[1]).value = 'value3';
			(<HTMLTextAreaElement>root.children[2]).value = 'New value';
			(<HTMLInputElement>root.children[3]).click();
			(<HTMLInputElement>root.children[5]).click();
			(<HTMLInputElement>root.children[7]).click();
			(<HTMLOutputElement>root.children[9]).defaultValue = 'Default value';

			element.addEventListener('reset', (event: Event) => (resetEvent = event));

			element.reset();

			expect((<Event>(<unknown>resetEvent)).type).toBe('reset');

			expect((<HTMLInputElement>root.children[0]).value).toBe('Default value');
			expect((<HTMLSelectElement>root.children[1]).value).toBe('value2');
			expect((<HTMLTextAreaElement>root.children[2]).value).toBe('Default value');

			expect((<HTMLInputElement>root.children[3]).checked).toBe(false);
			expect((<HTMLInputElement>root.children[4]).checked).toBe(true);
			expect((<HTMLInputElement>root.children[5]).checked).toBe(false);

			expect((<HTMLInputElement>root.children[6]).checked).toBe(false);
			expect((<HTMLInputElement>root.children[7]).checked).toBe(true);
			expect((<HTMLInputElement>root.children[8]).checked).toBe(false);

			expect((<HTMLOutputElement>root.children[9]).value).toBe('Default value');
			expect((<HTMLOutputElement>root.children[9]).textContent).toBe('Default value');
		});
	});

	describe('appendChild()', () => {
		it('Sets "parentNode" of child elements to the proxy and not the original element.', () => {
			const child = document.createElement('input');
			const child2 = document.createElement('textarea');
			const child3 = document.createElement('select');

			element.appendChild(child);
			element.appendChild(child2);
			element.appendChild(child3);

			expect(child.parentNode).toBe(element);
			expect(child2.parentNode).toBe(element);
			expect(child3.parentNode).toBe(element);

			expect(child.parentElement).toBe(element);
			expect(child2.parentElement).toBe(element);
			expect(child3.parentElement).toBe(element);
		});
	});

	describe('insertBefore()', () => {
		it('Sets "parentNode" of child elements to the proxy and not the original element.', () => {
			const child = document.createElement('input');
			const child2 = document.createElement('textarea');
			const child3 = document.createElement('select');

			element.appendChild(child);
			element.appendChild(child2);
			element.insertBefore(child3, child2);

			expect(child.parentNode).toBe(element);
			expect(child2.parentNode).toBe(element);
			expect(child3.parentNode).toBe(element);

			expect(child.parentElement).toBe(element);
			expect(child2.parentElement).toBe(element);
			expect(child3.parentElement).toBe(element);
		});
	});

	describe('remove()', () => {
		it('Sets "parentNode" of child elements to the proxy and not the original element.', () => {
			document.body.innerHTML = '<section><form>Foo</form></section>';

			const form = <HTMLFormElement>document.querySelector('form');

			form.remove();

			expect(document.body.children[0].children.length).toBe(0);
		});
	});

	describe('replaceWith()', () => {
		it('Sets "parentNode" of child elements to the proxy and not the original element.', () => {
			document.body.innerHTML = '<section><form>Foo</form></section>';

			const form = <HTMLFormElement>document.querySelector('form');

			form.replaceWith(document.createElement('div'));

			expect(document.body.children[0].children[0].tagName).toBe('DIV');
		});
	});

	describe('before()', () => {
		it('Sets "parentNode" of child elements to the proxy and not the original element.', () => {
			document.body.innerHTML = '<section><form>Foo</form></section>';

			const form = <HTMLFormElement>document.querySelector('form');

			form.before(document.createElement('div'));

			expect(document.body.children[0].children[0].tagName).toBe('DIV');
		});
	});

	describe('after()', () => {
		it('Sets "parentNode" of child elements to the proxy and not the original element.', () => {
			document.body.innerHTML = '<section><form>Foo</form></section>';

			const form = <HTMLFormElement>document.querySelector('form');

			form.after(document.createElement('div'));

			expect(document.body.children[0].children[1].tagName).toBe('DIV');
		});
	});

	describe('append()', () => {
		it('Sets "parentNode" of child elements to the proxy and not the original element.', () => {
			document.body.innerHTML = '<section><form>Foo</form></section>';

			const form = <HTMLFormElement>document.querySelector('form');

			form.append(document.createElement('div'));

			expect(form.children[0].tagName).toBe('DIV');
		});
	});

	describe('prepend()', () => {
		it('Sets "parentNode" of child elements to the proxy and not the original element.', () => {
			document.body.innerHTML = '<section><form>Foo</form></section>';

			const form = <HTMLFormElement>document.querySelector('form');

			form.prepend(document.createElement('div'));

			expect(form.children[0].tagName).toBe('DIV');
		});
	});

	describe('replaceChildren()', () => {
		it('Sets "parentNode" of child elements to the proxy and not the original element.', () => {
			document.body.innerHTML = '<section><form>Foo</form></section>';

			const form = <HTMLFormElement>document.querySelector('form');

			form.replaceChildren(document.createElement('div'));

			expect(form.children[0].tagName).toBe('DIV');
		});
	});

	describe('insertAdjacentElement()', () => {
		it('Sets "parentNode" of child elements to the proxy and not the original element.', () => {
			document.body.innerHTML = '<section><form>Foo</form></section>';

			const form = <HTMLFormElement>document.querySelector('form');

			form.insertAdjacentElement('beforebegin', document.createElement('div'));

			expect(document.body.children[0].children[0].tagName).toBe('DIV');
		});
	});

	for (const method of ['checkValidity', 'reportValidity']) {
		describe(`${method}()`, () => {
			it('Validates the form.', () => {
				element.innerHTML = `
                <div>
                    <input type="text" name="text1" required>
                    <select required>
                        <option></option>
                    </select>
                    <textarea name="textarea1" required></textarea>
                    <input type="checkbox" name="checkbox1" value="value1" required>
                    <input type="checkbox" name="checkbox1" value="value2" required>
                    <input type="checkbox" name="checkbox1" value="value3" required>
                    <input type="radio" name="radio1" value="value1" required>
                    <input type="radio" name="radio1" value="value2" required>
                    <input type="radio" name="radio1" value="value3" required>
                </div>
            `;

				document.body.appendChild(element);

				const root = element.children[0];
				let invalidEvents: Event[] = [];

				element.addEventListener('invalid', (event: Event) => invalidEvents.push(event));

				expect((<any>element)[method]()).toBe(false);
				expect(invalidEvents.length).toBe(7);
				invalidEvents = [];

				(<HTMLInputElement>root.children[0]).value = 'value';
				(<HTMLSelectElement>root.children[1]).options[0].value = 'value';
				(<HTMLTextAreaElement>root.children[2]).value = 'value';
				(<HTMLInputElement>root.children[3]).click();
				(<HTMLInputElement>root.children[4]).click();
				(<HTMLInputElement>root.children[5]).click();
				(<HTMLInputElement>root.children[7]).click();

				expect((<any>element)[method]()).toBe(true);
				expect(invalidEvents.length).toBe(0);
			});
		});
	}

	describe('dispatchEvent()', () => {
		it('Dispatches events using the proxy as the target.', () => {
			const event = new Event('test');
			let target: EventTarget | null = null;
			let currentTarget: EventTarget | null = null;

			element.addEventListener('test', (event: Event) => {
				target = event.target;
				currentTarget = event.currentTarget;
			});

			element.dispatchEvent(event);

			expect(target).toBe(element);
			expect(currentTarget).toBe(element);
		});
	});
});
