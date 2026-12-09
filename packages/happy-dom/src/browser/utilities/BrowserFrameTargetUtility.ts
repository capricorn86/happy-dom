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

		return this.find(
			sourceFrame,
			sourceFrame.page.mainFrame,
			BrowserFrameURL.getOrigin(sourceFrame),
			target
		);
	}

	/**
	 * Searches a frames children.
	 *
	 * @param sourceFrame Source frame.
	 * @param frame Frame.
	 * @param origin Origin of the source frame.
	 * @param name Name of the target frame.
	 * @param [openerFrame] Opener frame, if any.
	 * @returns Matching frame.
	 */
	private static find(
		sourceFrame: IBrowserFrame,
		frame: IBrowserFrame,
		origin: string,
		name: string,
		openerFrame?: IBrowserFrame
	): IBrowserFrame | null {
		if (
			frame !== sourceFrame &&
			!frame.closed &&
			frame[PropertySymbol.history].currentItem.documentState.name === name &&
			BrowserFrameURL.getOrigin(frame) === origin
		) {
			return frame;
		}

		for (const child of frame.childFrames) {
			const found = this.find(sourceFrame, child, origin, name);
			if (found) {
				return found;
			}
		}

		for (const page of frame[PropertySymbol.openedPages] ?? []) {
			const found = this.find(sourceFrame, page.mainFrame, origin, name, page.mainFrame);
			if (found) {
				return found;
			}
		}

		if (frame[PropertySymbol.opener] && openerFrame && frame !== openerFrame) {
			const found = this.find(
				sourceFrame,
				frame[PropertySymbol.opener].page.mainFrame,
				origin,
				name
			);
			if (found) {
				return found;
			}
		}

		return null;
	}
}
