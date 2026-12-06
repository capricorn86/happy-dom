import type IBrowserFrame from '../types/IBrowserFrame.js';
import * as PropertySymbol from '../../PropertySymbol.js';
import BrowserFrameURL from './BrowserFrameURL.js';

/**
 * Browser frame target utility.
 */
export default class BrowserFrameTargetUtility {
	/**
	 * Returns the frame that a target name refers to.
	 *
	 * The keywords "_self", "_parent", "_top" and "_blank" are matched case-insensitively, while other names are matched against the names of frames that the source frame is familiar with.
	 *
	 * @see https://html.spec.whatwg.org/multipage/document-sequences.html#the-rules-for-choosing-a-navigable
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

		// Frames in the page of the source frame are searched before frames in other pages.
		const pages = [
			sourceFrame.page,
			...sourceFrame.page.context.pages.filter((page) => page !== sourceFrame.page)
		];

		for (const page of pages) {
			const frame = this.#findFamiliarFrameByName(sourceFrame, page.mainFrame, target);
			if (frame) {
				return frame;
			}
		}

		return null;
	}

	/**
	 * Returns true if a target is a keyword (e.g. "_blank") rather than a name.
	 *
	 * @param target Target.
	 * @returns True if keyword.
	 */
	public static isKeyword(target: string): boolean {
		const lowerCaseTarget = target.toLowerCase();
		return (
			lowerCaseTarget === '' ||
			lowerCaseTarget === '_self' ||
			lowerCaseTarget === '_parent' ||
			lowerCaseTarget === '_top' ||
			lowerCaseTarget === '_blank'
		);
	}

	/**
	 * Finds the first frame in a frame tree, in tree order, that has a name and that the source frame is familiar with.
	 *
	 * @param sourceFrame Source frame.
	 * @param frame Root frame.
	 * @param name Name.
	 * @returns Frame, or null if not found.
	 */
	static #findFamiliarFrameByName(
		sourceFrame: IBrowserFrame,
		frame: IBrowserFrame,
		name: string
	): IBrowserFrame | null {
		if (
			!frame.closed &&
			frame[PropertySymbol.history].currentItem.documentState.name === name &&
			this.#isFamiliarWith(sourceFrame, frame, new Set())
		) {
			return frame;
		}
		for (const childFrame of frame.childFrames) {
			const found = this.#findFamiliarFrameByName(sourceFrame, childFrame, name);
			if (found) {
				return found;
			}
		}
		return null;
	}

	/**
	 * Checks if a source frame is familiar with a target frame, which is required for finding the target frame by name.
	 *
	 * @see https://html.spec.whatwg.org/multipage/document-sequences.html#familiar-with
	 * @param sourceFrame Source frame.
	 * @param targetFrame Target frame.
	 * @param visitedFrames Frames that have already been checked, to prevent loops through openers.
	 * @returns True if familiar.
	 */
	static #isFamiliarWith(
		sourceFrame: IBrowserFrame,
		targetFrame: IBrowserFrame,
		visitedFrames: Set<IBrowserFrame>
	): boolean {
		const sourceOrigin = BrowserFrameURL.getOrigin(sourceFrame);

		if (
			sourceOrigin === BrowserFrameURL.getOrigin(targetFrame) ||
			sourceFrame.page.mainFrame === targetFrame
		) {
			return true;
		}

		for (let ancestor = targetFrame.parentFrame; ancestor; ancestor = ancestor.parentFrame) {
			if (BrowserFrameURL.getOrigin(ancestor) === sourceOrigin) {
				return true;
			}
		}

		const opener = targetFrame[PropertySymbol.opener];

		if (opener && !targetFrame.parentFrame && !visitedFrames.has(targetFrame)) {
			visitedFrames.add(targetFrame);
			return this.#isFamiliarWith(sourceFrame, opener, visitedFrames);
		}

		return false;
	}
}
