import type Document from '../nodes/document/Document.js';
import * as PropertySymbol from '../PropertySymbol.js';
import XMLParser from '../xml-parser/XMLParser.js';
import type BrowserWindow from '../window/BrowserWindow.js';
import HTMLParser from '../html-parser/HTMLParser.js';

/**
 * DOM parser.
 *
 * Reference:
 * https://developer.mozilla.org/en-US/docs/Web/API/DOMParser.
 */
export default class DOMParser {
	// Injected by WindowContextClassExtender
	protected declare [PropertySymbol.window]: BrowserWindow;

	/**
	 * Parses HTML or XML into a document without a browsing context.
	 *
	 * @param string HTML or XML data.
	 * @param mimeType Mime type.
	 * @returns Parsed document.
	 */
	public parseFromString(string: string, mimeType: string): Document {
		if (!mimeType) {
			throw new this[PropertySymbol.window].DOMException(
				'Second parameter "mimeType" is mandatory.'
			);
		}

		const window = this[PropertySymbol.window];

		switch (mimeType) {
			case 'text/html':
				const newDocument = new window.HTMLDocument();
				return <Document>new HTMLParser(this[PropertySymbol.window]).parse(string, newDocument);
			case 'image/svg+xml':
			case 'text/xml':
			case 'application/xml':
			case 'application/xhtml+xml':
				return <Document>new XMLParser(this[PropertySymbol.window]).parse(string);
			default:
				throw new window.DOMException(`Unknown mime type "${mimeType}".`);
		}
	}
}
