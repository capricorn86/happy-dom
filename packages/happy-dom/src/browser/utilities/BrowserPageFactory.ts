import type IBrowserFrame from '../types/IBrowserFrame.js';
import * as PropertySymbol from '../../PropertySymbol.js';
import type IBrowserPage from '../types/IBrowserPage.js';
import type IBrowserContext from '../types/IBrowserContext.js';
import BrowserFrameURL from './BrowserFrameURL.js';

/**
 * Browser page factory.
 */
export default class BrowserPageFactory {
	/**
	 * Creates a new blank page from a given opener frame.
	 *
	 * @param openerFrame Opener frame.
	 * @param [options] Options.
	 * @param [options.popup] True if the page is a popup.
	 * @param [options.noreferrer] True if the page should not refer to the opener (set for both "noopener" and "noreferrer").
	 * @returns Frame.
	 */
	public static createBlankPage(
		openerFrame: IBrowserFrame,
		options?: { popup?: boolean; noreferrer?: boolean }
	): IBrowserPage {
		const page = new (<new (context: IBrowserContext) => IBrowserPage>openerFrame.page.constructor)(
			openerFrame.page.context
		);

		const frame = page.mainFrame;

		frame.page[PropertySymbol.popup] = options?.popup ?? false;
		frame[PropertySymbol.openerFrame] = openerFrame;
		frame[PropertySymbol.openerReferrer] = !options?.noreferrer;

		if (frame[PropertySymbol.openerReferrer]) {
			frame[PropertySymbol.history].currentItem.documentState.inheritedOrigin =
				BrowserFrameURL.getOrigin(openerFrame);
			openerFrame[PropertySymbol.openedPages].push(page);
		}

		openerFrame.page.context.pages.push(page);

		return page;
	}
}
