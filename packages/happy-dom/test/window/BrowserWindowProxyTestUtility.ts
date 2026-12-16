import { types } from 'util';

/**
 * Window proxy test utility.
 */
export default class BrowserWindowProxyTestUtility {
	/**
	 * Returns "true" if the value is a BrowserWindowProxy restricted to cross-origin access.
	 *
	 * "instanceof BrowserWindowProxy" can't be used, as a cross-origin BrowserWindowProxy hides its prototype by returning "null" from Object.getPrototypeOf(), like browsers do.
	 * A Window is never a Proxy, and a same-origin BrowserWindowProxy returns the prototype of the Window it forwards to.
	 *
	 * @param value Value.
	 * @returns "true" if the value is a cross-origin window proxy.
	 */
	public static isCrossOriginWindowProxy(value: unknown): boolean {
		return (
			typeof value === 'object' &&
			value !== null &&
			types.isProxy(value) &&
			Object.getPrototypeOf(value) === null
		);
	}
}
