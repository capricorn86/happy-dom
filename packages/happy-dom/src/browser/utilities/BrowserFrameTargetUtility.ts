import type IBrowserFrame from '../types/IBrowserFrame.js';
import * as PropertySymbol from '../../PropertySymbol.js';
import BrowserFrameURL from './BrowserFrameURL.js';
import type DOMTokenList from '../../dom/DOMTokenList.js';

/**
 * Browser frame target utility.
 */
export default class BrowserFrameTargetUtility {
	/**
	 * Returns the frame that a target name refers to.
	 *
	 * The keywords "_self", "_parent", "_top" and "_blank" are matched case-insensitively, while other names are matched against the names of frames.
	 *
	 * @see https://html.spec.whatwg.org/multipage/document-sequences.html#the-rules-for-choosing-a-navigable
	 * @see https://html.spec.whatwg.org/multipage/document-sequences.html#find-a-navigable-by-target-name
	 * @param sourceFrame Source frame.
	 * @param target Target name or keyword. An empty string is treated as "_self".
	 * @returns Frame, or null if a new page should be opened.
	 */
	public static getTargetFrame(sourceFrame: IBrowserFrame, target: string): IBrowserFrame | null {
		switch (target.toLowerCase()) {
			case '':
			case '_self':
				return sourceFrame;
			case '_parent':
				return sourceFrame.parentFrame ?? sourceFrame;
			case '_top':
				return sourceFrame.page.mainFrame;
			case '_blank':
				return null;
		}

		// Pages connected by openers form a group, which is searched from the page that opened the others.
		// A closed opener no longer has any opened pages, so the search starts below it.
		let rootFrame = sourceFrame.page.mainFrame;
		while (
			rootFrame.page[PropertySymbol.openerReferrer] &&
			rootFrame.page[PropertySymbol.openerFrame] &&
			!rootFrame.page[PropertySymbol.openerFrame].closed
		) {
			rootFrame = rootFrame.page[PropertySymbol.openerFrame].page.mainFrame;
		}

		return (
			this.findChild(sourceFrame, sourceFrame.page.mainFrame, target) ??
			this.findOpenedPage(sourceFrame, rootFrame, target)
		);
	}

	/**
	 * Returns the opener and referrer rules for following a hyperlink or submitting a form.
	 *
	 * Links and forms targeting "_blank" have no opener, unless the "opener" link type is set.
	 *
	 * @see https://html.spec.whatwg.org/multipage/links.html#get-an-element's-noopener
	 * @param relList Link types of the element.
	 * @param target Target name or keyword.
	 * @returns Features.
	 */
	public static getLinkFeatures(
		relList: DOMTokenList,
		target: string
	): { noopener: boolean; noreferrer: boolean } {
		const noreferrer = relList.contains('noreferrer');
		return {
			noopener:
				noreferrer ||
				relList.contains('noopener') ||
				(!relList.contains('opener') && target.toLowerCase() === '_blank'),
			noreferrer
		};
	}

	/**
	 * Searches a frames children.
	 *
	 * @param sourceFrame Source frame.
	 * @param frame Frame.
	 * @param name Name of the target frame.
	 * @returns Matching frame.
	 */
	private static findChild(
		sourceFrame: IBrowserFrame,
		frame: IBrowserFrame,
		name: string
	): IBrowserFrame | null {
		if (this.isNamedAndFamiliar(sourceFrame, frame, name)) {
			return frame;
		}

		for (const child of frame.childFrames) {
			const found = this.findChild(sourceFrame, child, name);
			if (found) {
				return found;
			}
		}

		return null;
	}

	/**
	 * Searches opened pages and their child frames.
	 *
	 * @param sourceFrame Source frame.
	 * @param frame Frame.
	 * @param name Name of the target frame.
	 * @returns Matching frame.
	 */
	private static findOpenedPage(
		sourceFrame: IBrowserFrame,
		frame: IBrowserFrame,
		name: string
	): IBrowserFrame | null {
		if (this.isNamedAndFamiliar(sourceFrame, frame, name)) {
			return frame;
		}

		for (const child of frame.childFrames) {
			const found = this.findOpenedPage(sourceFrame, child, name);
			if (found) {
				return found;
			}
		}

		for (const page of frame[PropertySymbol.openedPages] ?? []) {
			const found = this.findOpenedPage(sourceFrame, page.mainFrame, name);
			if (found) {
				return found;
			}
		}

		return null;
	}

	/**
	 * Checks if the target frame has the given name and the source frame is familiar with it.
	 *
	 * @param sourceFrame Source frame.
	 * @param targetFrame Target frame.
	 * @param name Name of the target frame.
	 * @returns True if the target frame matches.
	 */
	private static isNamedAndFamiliar(
		sourceFrame: IBrowserFrame,
		targetFrame: IBrowserFrame,
		name: string
	): boolean {
		return (
			!targetFrame.closed &&
			targetFrame[PropertySymbol.history].currentItem.documentState.name === name &&
			this.isFamiliar(sourceFrame, targetFrame)
		);
	}

	/**
	 * Checks if the source frame is familiar with the target frame.
	 *
	 * @see https://html.spec.whatwg.org/multipage/document-sequences.html#familiar-with
	 * @param sourceFrame Source frame.
	 * @param targetFrame Target frame.
	 * @returns True if familiar.
	 */
	private static isFamiliar(sourceFrame: IBrowserFrame, targetFrame: IBrowserFrame): boolean {
		if (
			targetFrame.page.mainFrame === sourceFrame.page.mainFrame ||
			BrowserFrameURL.isSameOriginFrame(sourceFrame, targetFrame)
		) {
			return true;
		}

		for (let ancestor = targetFrame.parentFrame; ancestor; ancestor = ancestor.parentFrame) {
			if (BrowserFrameURL.isSameOriginFrame(sourceFrame, ancestor)) {
				return true;
			}
		}

		const opener =
			targetFrame.page.mainFrame === targetFrame &&
			targetFrame.page[PropertySymbol.openerReferrer] &&
			targetFrame.page[PropertySymbol.openerFrame];
		return !!opener && !opener.closed && this.isFamiliar(sourceFrame, opener);
	}
}
