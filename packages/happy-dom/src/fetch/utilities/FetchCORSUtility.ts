import { URL } from 'url';

/**
 * Fetch CORS utility.
 */
export default class FetchCORSUtility {
	/**
	 * Returns "true" if a request from the origin to the target URL is cross-origin.
	 *
	 * An opaque origin ("null") is cross-origin with every URL.
	 *
	 * @param origin Origin, or a URL to get the origin from.
	 * @param targetURL Target URL.
	 * @returns "true" if cross-origin.
	 */
	public static isCORS(origin: URL | string, targetURL: URL | string): boolean {
		const serializedOrigin =
			typeof origin === 'string'
				? origin === 'null'
					? origin
					: new URL(origin).origin
				: origin.origin;
		targetURL = typeof targetURL === 'string' ? new URL(<string>targetURL) : <URL>targetURL;

		if (targetURL.protocol === 'about:' || targetURL.protocol === 'javascript:') {
			return false;
		}

		return serializedOrigin === 'null' || serializedOrigin !== targetURL.origin;
	}
}
