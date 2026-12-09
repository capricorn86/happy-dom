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

		return (
			this.findChild(sourceFrame, sourceFrame.page.mainFrame, target) ??
			this.findOpenedPage(sourceFrame, sourceFrame.page.mainFrame, target)
		);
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
		if (this.isFamiliar(sourceFrame, frame, name)) {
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
		if (this.isFamiliar(sourceFrame, frame, name)) {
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
	 * Checks if the source frame is familiar with the given frame and name.
	 *
	 * @param sourceFrame Source frame.
	 * @param targetFrame Target frame.
	 * @param name Name of the target frame.
	 */
	private static isFamiliar(
		sourceFrame: IBrowserFrame,
		targetFrame: IBrowserFrame,
		name: string
	): boolean {
		return (
			!targetFrame.closed &&
			targetFrame[PropertySymbol.history].currentItem.documentState.name === name &&
			(targetFrame.page.mainFrame === sourceFrame.page.mainFrame ||
				BrowserFrameURL.getOrigin(targetFrame) === BrowserFrameURL.getOrigin(sourceFrame) ||
				targetFrame[PropertySymbol.opener]?.page.mainFrame === sourceFrame.page.mainFrame)
		);
	}
}
