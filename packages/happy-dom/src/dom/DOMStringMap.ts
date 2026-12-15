import type Element from '../nodes/element/Element.js';
import * as PropertySymbol from '../PropertySymbol.js';
import DOMStringMapUtility from './DOMStringMapUtility.js';

const ATTRIBUTE_NAME_CACHE_MAX_SIZE = 1000;
const attributeNames = new Map<string, string>();

/**
 * Returns the attribute name for a dataset property, caching the conversion
 * so that repeated reads of the same key do not run the camelCase to kebab
 * case conversion and string concatenation on every access.
 *
 * The cache is cleared once it grows past a thousand entries, so that
 * code using generated keys cannot grow it without limit.
 *
 * @param property Dataset property name.
 * @returns Attribute name.
 */
function getAttributeName(property: string): string {
	let name = attributeNames.get(property);
	if (name === undefined) {
		name = 'data-' + DOMStringMapUtility.camelCaseToKebab(property);
		if (attributeNames.size >= ATTRIBUTE_NAME_CACHE_MAX_SIZE) {
			attributeNames.clear();
		}
		attributeNames.set(property, name);
	}
	return name;
}

/**
 * Dataset factory.
 *
 * Reference:
 * https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/dataset
 */
export default class DOMStringMap {
	[key: string]: string;

	/**
	 * Constructor.
	 *
	 * @param illegalConstructorSymbol Illegal constructor symbol.
	 * @param element Element.
	 */
	constructor(illegalConstructorSymbol: symbol, element: Element) {
		if (illegalConstructorSymbol !== PropertySymbol.illegalConstructor) {
			throw new TypeError('Illegal constructor');
		}

		// Documentation for Proxy:
		// https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy
		return new Proxy(this, {
			get(_target, property: string): string | void {
				const attribute = element.getAttribute(getAttributeName(property));
				if (attribute !== null) {
					return attribute;
				}
			},
			set(_target, property: string, value: string): boolean {
				element.setAttribute(getAttributeName(property), value);
				return true;
			},
			deleteProperty(_target, property: string): boolean {
				element.removeAttribute(getAttributeName(property));
				return true;
			},
			ownKeys(_target): string[] {
				// According to Mozilla we have to update the dataset object (target) to contain the same keys as what we return:
				// https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy/Proxy/ownKeys
				// "The result List must contain the keys of all non-configurable own properties of the target object."
				const keys = [];
				for (const items of element[PropertySymbol.attributes][
					PropertySymbol.itemsByName
				].values()) {
					if (items[0][PropertySymbol.name]!.startsWith('data-')) {
						keys.push(
							DOMStringMapUtility.kebabToCamelCase(
								items[0][PropertySymbol.name]!.replace('data-', '')
							)
						);
					}
				}
				return keys;
			},
			has(_target, property: string): boolean {
				return element.hasAttribute(getAttributeName(property));
			},
			defineProperty(_target, property: string, descriptor): boolean {
				if (descriptor.value === undefined) {
					return false;
				}

				element.setAttribute(getAttributeName(property), descriptor.value);

				return true;
			},
			getOwnPropertyDescriptor(_target, property: string): PropertyDescriptor | undefined {
				const attribute = element.getAttribute(getAttributeName(property));
				if (!attribute) {
					return;
				}
				return {
					value: attribute,
					writable: true,
					enumerable: true,
					configurable: true
				};
			}
		});
	}
}
