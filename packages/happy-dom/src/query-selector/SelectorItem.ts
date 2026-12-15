import * as PropertySymbol from '../PropertySymbol.js';
import NamespaceURI from '../config/NamespaceURI.js';
import type Element from '../nodes/element/Element.js';
import type HTMLInputElement from '../nodes/html-input-element/HTMLInputElement.js';
import SelectorCombinatorEnum from './SelectorCombinatorEnum.js';
import type ISelectorAttribute from './ISelectorAttribute.js';
import type ISelectorMatch from './ISelectorMatch.js';
import type ISelectorPseudo from './ISelectorPseudo.js';
import type DocumentFragment from '../nodes/document-fragment/DocumentFragment.js';
import type Node from '../nodes/node/Node.js';
import NodeTypeEnum from '../nodes/node/NodeTypeEnum.js';
import type ShadowRoot from '../nodes/shadow-root/ShadowRoot.js';
import type { TGlobalMatchFunction } from './TGlobalMatchFunction.js';

const DISABLED_ELEMENT_TAG_NAMES = new Set([
	'BUTTON',
	'INPUT',
	'SELECT',
	'TEXTAREA',
	'OPTGROUP',
	'OPTION',
	'FIELDSET'
]);

const FIELDSET_INHERITING_TAG_NAMES = new Set(['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA']);

const CSS_UNESCAPE_REGEXP = /\\([0-9a-fA-F]{1,6})\s?|\\(.)/g;

const LANG_RANGE_REGEXP = /^(?:\*|[a-zA-Z0-9]+)(?:-(?:\*|[a-zA-Z0-9]+))*$/;

/**
 * Selector item.
 */
export default class SelectorItem {
	public tagName: string | null;
	public id: string | null;
	public classNames: string[] | null;
	public attributes: ISelectorAttribute[] | null;
	public pseudos: ISelectorPseudo[] | null;
	public isPseudoElement: boolean;
	public combinator: SelectorCombinatorEnum;
	public globalMatchFunction: TGlobalMatchFunction;

	/**
	 * Constructor.
	 *
	 * @param options Options.
	 * @param options.globalMatchFunction Global match function.
	 * @param [options.combinator] Combinator.
	 * @param [options.tagName] Tag name.
	 * @param [options.id] ID.
	 * @param [options.classNames] Class names.
	 * @param [options.attributes] Attributes.
	 * @param [options.pseudos] Pseudos.
	 * @param [options.isPseudoElement] Is pseudo element.
	 * @param [options.ignoreErrors] Ignore errors.
	 */
	constructor(options: {
		globalMatchFunction: TGlobalMatchFunction;
		tagName?: string;
		id?: string;
		classNames?: string[];
		attributes?: ISelectorAttribute[];
		pseudos?: ISelectorPseudo[];
		isPseudoElement?: boolean;
		combinator?: SelectorCombinatorEnum;
	}) {
		this.globalMatchFunction = options!.globalMatchFunction;
		this.tagName = options?.tagName || null;
		this.id = options?.id || null;
		this.classNames = options?.classNames || null;
		this.attributes = options?.attributes || null;
		this.pseudos = options?.pseudos || null;
		this.isPseudoElement = options?.isPseudoElement || false;
		this.combinator = options?.combinator || SelectorCombinatorEnum.none;
	}

	/**
	 * Matches a selector against an element.
	 *
	 * @param scope Scope.
	 * @param element HTML element.
	 * @param [ignoreErrors] Ignores errors.
	 * @returns Result.
	 */
	public match(
		scope: Element | DocumentFragment | null,
		element: Element | ShadowRoot,
		ignoreErrors?: boolean
	): ISelectorMatch | null {
		let priorityWeight = 0;

		if (this.isPseudoElement) {
			return null;
		}

		element = <Element>(
			(element[PropertySymbol.nodeType] === NodeTypeEnum.documentFragmentNode
				? (<ShadowRoot>element).host!
				: element)
		);

		if (!element) {
			return null;
		}

		// Tag name match
		if (this.tagName) {
			if (this.tagName !== '*' && this.tagName !== element[PropertySymbol.tagName]!.toUpperCase()) {
				return null;
			}
			priorityWeight += 1;
		}

		// ID Match
		if (this.id) {
			if (this.id !== element.id) {
				return null;
			}
			priorityWeight += 100;
		}

		// Class match
		if (this.classNames) {
			const result = this.matchClass(element);
			if (!result) {
				return null;
			}
			priorityWeight += result.priorityWeight;
		}

		// Attribute match
		if (this.attributes) {
			const result = this.matchAttributes(element);
			if (!result) {
				return null;
			}
			priorityWeight += result.priorityWeight;
		}

		// Pseudo match
		if (this.pseudos) {
			const result = this.matchPseudo(scope, element, ignoreErrors);
			if (!result) {
				return null;
			}
			priorityWeight += result.priorityWeight;
		}

		return { priorityWeight };
	}

	/**
	 * Matches a pseudo selector.
	 *
	 * @param scope Scope.
	 * @param element Element.
	 * @param [ignoreErrors] Ignores errors.
	 * @returns Result.
	 */
	private matchPseudo(
		scope: Element | DocumentFragment | null,
		element: Element,
		ignoreErrors?: boolean
	): ISelectorMatch | null {
		const parent = <Element>element[PropertySymbol.parentNode];
		const parentChildren = element[PropertySymbol.parentNode]
			? (<Element>element[PropertySymbol.parentNode])[PropertySymbol.elementArray]
			: [];

		if (!this.pseudos) {
			return { priorityWeight: 0 };
		}

		let priorityWeight = 0;

		for (const pseudo of this.pseudos) {
			// Validation
			switch (pseudo.name) {
				case 'not':
				case 'nth-child':
				case 'nth-of-type':
				case 'nth-last-child':
				case 'nth-last-of-type':
				case 'is':
				case 'where':
				case 'host-context':
					if (!pseudo.arguments) {
						if (ignoreErrors) {
							return null;
						}
						throw new element[PropertySymbol.window].DOMException(
							`Failed to execute 'matches' on '${
								element.constructor.name
							}': '${this.getSelectorString()}' is not a valid selector.`
						);
					}
					break;
				case 'lang':
					if (!pseudo.arguments || !this.parseLangRanges(pseudo.arguments)) {
						if (ignoreErrors) {
							return null;
						}
						throw new element[PropertySymbol.window].DOMException(
							`Failed to execute 'matches' on '${
								element.constructor.name
							}': '${this.getSelectorString()}' is not a valid selector.`
						);
					}
					break;
			}

			// Check if parent exists
			if (!parent) {
				switch (pseudo.name) {
					case 'first-child':
					case 'last-child':
					case 'only-child':
					case 'first-of-type':
					case 'last-of-type':
					case 'only-of-type':
					case 'nth-child':
					case 'nth-of-type':
					case 'nth-last-child':
					case 'nth-last-of-type':
						return null;
				}
			}

			const selectorMatch = this.matchPseudoItem(
				scope,
				element,
				parentChildren,
				pseudo,
				ignoreErrors
			);

			if (!selectorMatch) {
				return null;
			}

			priorityWeight += selectorMatch.priorityWeight;
		}

		return { priorityWeight };
	}

	/**
	 * Matches a pseudo selector.
	 *
	 * @param scope Scope.
	 * @param element Element.
	 * @param parentChildren Parent children.
	 * @param pseudo Pseudo.
	 * @param [ignoreErrors] Ignores errors.
	 */
	private matchPseudoItem(
		scope: Element | DocumentFragment | null,
		element: Element,
		parentChildren: Element[],
		pseudo: ISelectorPseudo,
		ignoreErrors?: boolean
	): ISelectorMatch | null {
		const root = this.getRootElement(scope);
		switch (pseudo.name) {
			case 'first-child':
				return parentChildren[0] === element ? { priorityWeight: 10 } : null;
			case 'last-child':
				return parentChildren.length && parentChildren[parentChildren.length - 1] === element
					? { priorityWeight: 10 }
					: null;
			case 'only-child':
				return parentChildren.length === 1 && parentChildren[0] === element
					? { priorityWeight: 10 }
					: null;
			case 'first-of-type':
				for (const child of parentChildren) {
					if (child[PropertySymbol.tagName] === element[PropertySymbol.tagName]) {
						return child === element ? { priorityWeight: 10 } : null;
					}
				}
				return null;
			case 'last-of-type':
				for (let i = parentChildren.length - 1; i >= 0; i--) {
					const child = parentChildren[i];
					if (child[PropertySymbol.tagName] === element[PropertySymbol.tagName]) {
						return child === element ? { priorityWeight: 10 } : null;
					}
				}
				return null;
			case 'only-of-type':
				let isFound = false;
				for (const child of parentChildren) {
					if (child[PropertySymbol.tagName] === element[PropertySymbol.tagName]) {
						if (isFound || child !== element) {
							return null;
						}
						isFound = true;
					}
				}
				return isFound ? { priorityWeight: 10 } : null;
			case 'checked':
				return element[PropertySymbol.tagName] === 'INPUT' && (<HTMLInputElement>element).checked
					? { priorityWeight: 10 }
					: null;
			case 'disabled':
				return this.isDisabledElement(element) ? { priorityWeight: 10 } : null;
			case 'enabled':
				return this.isCanBeDisabled(element) && !this.isDisabledElement(element)
					? { priorityWeight: 10 }
					: null;
			case 'lang':
				const langRanges = pseudo.arguments ? this.parseLangRanges(pseudo.arguments) : null;
				if (!langRanges) {
					return null;
				}
				const elementLang = this.getElementLanguage(element);
				if (!elementLang) {
					return null;
				}
				for (const range of langRanges) {
					if (this.matchesLanguageRange(elementLang, range)) {
						return { priorityWeight: 10 };
					}
				}
				return null;
			case 'empty':
				return !(<Element>element)[PropertySymbol.elementArray].length
					? { priorityWeight: 10 }
					: null;
			case 'root':
				return root && element === root ? { priorityWeight: 10 } : null;
			case 'host':
				if (pseudo.arguments) {
					return element.shadowRoot &&
						this.globalMatchFunction(element, pseudo.arguments, { ignoreErrors: ignoreErrors })
						? { priorityWeight: 10 }
						: null;
				}
				return element.shadowRoot ? { priorityWeight: 10 } : null;
			case 'host-context':
				return element.shadowRoot &&
					this.globalMatchFunction(element, pseudo.arguments!, { ignoreErrors: ignoreErrors })
					? { priorityWeight: 10 }
					: null;
			case 'not':
				for (const selectorItem of pseudo.selectorItems!) {
					if (selectorItem.match(scope, element)) {
						return null;
					}
				}
				return { priorityWeight: 10 };
			case 'nth-child':
				let nthChildIndex = -1;
				if (pseudo.selectorItems?.[0] && !pseudo.selectorItems[0].match(scope, element)) {
					return null;
				}
				for (let i = 0, max = parentChildren.length; i < max; i++) {
					if (
						!pseudo.selectorItems?.[0] ||
						pseudo.selectorItems![0].match(scope, parentChildren[i])
					) {
						nthChildIndex++;
					}
					if (parentChildren[i] === element) {
						return nthChildIndex !== -1 && pseudo.nthFunction!(nthChildIndex + 1)
							? { priorityWeight: 10 }
							: null;
					}
				}
				return null;
			case 'nth-of-type':
				let nthOfTypeIndex = -1;
				for (let i = 0, max = parentChildren.length; i < max; i++) {
					if (parentChildren[i][PropertySymbol.tagName] === element[PropertySymbol.tagName]) {
						nthOfTypeIndex++;
					}
					if (parentChildren[i] === element) {
						return nthOfTypeIndex !== -1 && pseudo.nthFunction!(nthOfTypeIndex + 1)
							? { priorityWeight: 10 }
							: null;
					}
				}
				return null;
			case 'nth-last-child':
				let nthLastChildIndex = -1;
				if (pseudo.selectorItems?.[0] && !pseudo.selectorItems[0].match(scope, element)) {
					return null;
				}
				for (let i = parentChildren.length - 1; i >= 0; i--) {
					if (
						!pseudo.selectorItems?.[0] ||
						pseudo.selectorItems![0].match(scope, parentChildren[i])
					) {
						nthLastChildIndex++;
					}
					if (parentChildren[i] === element) {
						return nthLastChildIndex !== -1 && pseudo.nthFunction!(nthLastChildIndex + 1)
							? { priorityWeight: 10 }
							: null;
					}
				}
				return null;
			case 'nth-last-of-type':
				let nthLastOfTypeIndex = -1;
				for (let i = parentChildren.length - 1; i >= 0; i--) {
					if (parentChildren[i][PropertySymbol.tagName] === element[PropertySymbol.tagName]) {
						nthLastOfTypeIndex++;
					}
					if (parentChildren[i] === element) {
						return nthLastOfTypeIndex !== -1 && pseudo.nthFunction!(nthLastOfTypeIndex + 1)
							? { priorityWeight: 10 }
							: null;
					}
				}
				return null;
			case 'target':
				const hash = element[PropertySymbol.ownerDocument].location.hash;
				if (!hash) {
					return null;
				}
				return element.isConnected && element.id === hash.slice(1) ? { priorityWeight: 10 } : null;
			case 'is':
				let priorityWeightForIs = 0;
				if (!pseudo.selectorItems) {
					return null;
				}
				for (const selectorItem of pseudo.selectorItems) {
					const match = selectorItem.match(scope, element);
					if (match && priorityWeightForIs < match.priorityWeight) {
						priorityWeightForIs = match.priorityWeight;
					}
				}
				return priorityWeightForIs ? { priorityWeight: priorityWeightForIs } : null;
			case 'where':
				if (!pseudo.selectorItems) {
					return null;
				}
				for (const selectorItem of pseudo.selectorItems) {
					if (selectorItem.match(scope, element)) {
						return { priorityWeight: 0 };
					}
				}
				return null;
			case 'has':
				let priorityWeightForHas = 0;
				if (pseudo.arguments && pseudo.selectorItems) {
					if (pseudo.arguments[0] === '+') {
						const nextSibling = element.nextElementSibling;
						if (!nextSibling) {
							return null;
						}
						for (const selectorItem of pseudo.selectorItems) {
							const match = selectorItem.match(scope, nextSibling);
							if (match && priorityWeightForHas < match.priorityWeight) {
								priorityWeightForHas = match.priorityWeight;
							}
						}
					} else if (pseudo.arguments[0] === '>') {
						for (const selectorItem of pseudo.selectorItems) {
							for (const child of element[PropertySymbol.elementArray]) {
								const match = selectorItem.match(scope, child);
								if (match && priorityWeightForHas < match.priorityWeight) {
									priorityWeightForHas = match.priorityWeight;
									break;
								}
							}
						}
					} else {
						for (const selectorItem of pseudo.selectorItems) {
							const match = this.matchChildOfElement(scope, selectorItem, element, ignoreErrors);
							if (match && priorityWeightForHas < match.priorityWeight) {
								priorityWeightForHas = match.priorityWeight;
							}
						}
					}
				}
				return priorityWeightForHas ? { priorityWeight: priorityWeightForHas } : null;
			case 'focus':
			case 'focus-visible':
				return element[PropertySymbol.ownerDocument].activeElement === element
					? { priorityWeight: 10 }
					: null;
			case 'scope':
				return scope && scope === element ? { priorityWeight: 10 } : null;
			default:
				return null;
		}
	}

	/**
	 * Matches attribute.
	 *
	 * @param element Element.
	 * @returns Result.
	 */
	private matchAttributes(element: Element): ISelectorMatch | null {
		if (!this.attributes) {
			return null;
		}

		let priorityWeight = 0;

		for (const attribute of this.attributes) {
			const elementAttribute = (<Element>element)[PropertySymbol.attributes].getNamedItem(
				attribute.name
			);

			if (!elementAttribute) {
				return null;
			}

			priorityWeight += 10;

			if (
				attribute.value !== null &&
				(elementAttribute[PropertySymbol.value] === null ||
					(attribute.regExp && !attribute.regExp.test(elementAttribute[PropertySymbol.value])) ||
					(!attribute.regExp && attribute.value !== elementAttribute[PropertySymbol.value]))
			) {
				return null;
			}
		}

		return { priorityWeight };
	}

	/**
	 * Matches class.
	 *
	 * @param element Element.
	 * @returns Result.
	 */
	private matchClass(element: Element): ISelectorMatch | null {
		if (!this.classNames) {
			return null;
		}

		let priorityWeight = 0;

		for (const className of this.classNames) {
			if (!element.classList.contains(className)) {
				return null;
			}
			priorityWeight += 10;
		}

		return { priorityWeight };
	}

	/**
	 * Matches a selector item against children of an element.
	 *
	 * @param scope Scope.
	 * @param selectorItem Selector item.
	 * @param element Element.
	 * @param [ignoreErrors] Ignores errors.
	 * @returns Result.
	 */
	private matchChildOfElement(
		scope: Element | DocumentFragment | null,
		selectorItem: SelectorItem,
		element: Element,
		ignoreErrors?: boolean
	): { priorityWeight: number } | null {
		for (const child of element[PropertySymbol.elementArray]) {
			const match = selectorItem.match(scope, child, ignoreErrors);
			if (match) {
				return match;
			}
			const childMatch = this.matchChildOfElement(scope, selectorItem, child, ignoreErrors);
			if (childMatch) {
				return childMatch;
			}
		}
		return null;
	}

	/**
	 * Returns the selector string.
	 *
	 * @returns Selector string.
	 */
	private getSelectorString(): string {
		return `${this.tagName ? this.tagName.toLowerCase() : ''}${this.id ? `#${this.id}` : ''}${
			this.classNames ? `.${this.classNames.join('.')}` : ''
		}${
			this.attributes
				? this.attributes
						.map(
							(attribute) =>
								`[${attribute.name}${
									attribute.value ? `${attribute.operator || ''}="${attribute.value}"` : ''
								}]`
						)
						.join('')
				: ''
		}${
			this.pseudos
				? this.pseudos
						.map((pseudo) => `:${pseudo.name}${pseudo.arguments ? `(${pseudo.arguments})` : ''}`)
						.join('')
				: ''
		}`;
	}

	/**
	 * Returns the root element.
	 *
	 * @param scope Scope.
	 * @returns Root element.
	 */
	private getRootElement(
		scope: Element | DocumentFragment | null
	): Element | DocumentFragment | null {
		return (
			scope?.[PropertySymbol.ownerDocument]?.documentElement ||
			scope?.[PropertySymbol.window].document?.documentElement ||
			null
		);
	}

	/**
	 * Returns true if the element supports the disabled state per WHATWG HTML.
	 *
	 * @param element Element.
	 * @returns True if the element can be disabled.
	 */
	private isCanBeDisabled(element: Element): boolean {
		return (
			element[PropertySymbol.namespaceURI] === NamespaceURI.html &&
			!!element[PropertySymbol.tagName] &&
			DISABLED_ELEMENT_TAG_NAMES.has(element[PropertySymbol.tagName])
		);
	}

	/**
	 * Returns true if the element is actually disabled per WHATWG HTML.
	 *
	 * @param element Element.
	 * @returns True if the element is disabled.
	 */
	private isDisabledElement(element: Element): boolean {
		if (!this.isCanBeDisabled(element)) {
			return false;
		}
		if (element.hasAttribute('disabled')) {
			return true;
		}

		const tagName = element[PropertySymbol.tagName]!;

		if (tagName === 'OPTION') {
			const parent = <Element | null>element[PropertySymbol.parentNode];
			return !!(
				parent &&
				parent[PropertySymbol.nodeType] === NodeTypeEnum.elementNode &&
				parent[PropertySymbol.namespaceURI] === NamespaceURI.html &&
				parent[PropertySymbol.tagName] === 'OPTGROUP' &&
				parent.hasAttribute('disabled')
			);
		}

		if (!FIELDSET_INHERITING_TAG_NAMES.has(tagName)) {
			return false;
		}

		let child: Node = element;
		let ancestor: Node | null = element[PropertySymbol.parentNode];
		while (ancestor && ancestor[PropertySymbol.nodeType] === NodeTypeEnum.elementNode) {
			const ancestorElement = <Element>ancestor;
			if (
				ancestorElement[PropertySymbol.namespaceURI] === NamespaceURI.html &&
				ancestorElement[PropertySymbol.tagName] === 'FIELDSET' &&
				ancestorElement.hasAttribute('disabled')
			) {
				let firstLegend: Element | null = null;
				for (const fsChild of ancestorElement[PropertySymbol.elementArray]) {
					if (
						fsChild[PropertySymbol.namespaceURI] === NamespaceURI.html &&
						fsChild[PropertySymbol.tagName] === 'LEGEND'
					) {
						firstLegend = fsChild;
						break;
					}
				}
				if (!firstLegend || child !== firstLegend) {
					return true;
				}
			}
			child = ancestor;
			ancestor = ancestor[PropertySymbol.parentNode];
		}

		return false;
	}

	/**
	 * Returns the inherited BCP 47 language tag for an element per WHATWG HTML.
	 *
	 * @param element Element.
	 * @returns Language tag or empty string if unknown.
	 */
	private getElementLanguage(element: Element): string {
		let current: Node | null = element;
		while (current && current[PropertySymbol.nodeType] === NodeTypeEnum.elementNode) {
			const currentElement = <Element>current;
			const xmlLang = currentElement.getAttributeNS(NamespaceURI.xml, 'lang');
			if (xmlLang !== null) {
				return xmlLang;
			}
			if (currentElement[PropertySymbol.namespaceURI] === NamespaceURI.html) {
				const htmlLang = currentElement.getAttribute('lang');
				if (htmlLang !== null) {
					return htmlLang;
				}
			}
			current = current[PropertySymbol.parentNode];
		}

		const doc = element[PropertySymbol.ownerDocument];
		const metaParents = doc?.head
			? doc.head[PropertySymbol.elementArray]
			: doc?.documentElement?.[PropertySymbol.elementArray];
		if (metaParents) {
			let pragmaLang = '';
			for (const child of metaParents) {
				if (
					child[PropertySymbol.tagName] === 'META' &&
					child.getAttribute('http-equiv')?.toLowerCase() === 'content-language'
				) {
					const content = child.getAttribute('content');
					if (content !== null) {
						const candidate = content.split(',', 1)[0].trim();
						if (candidate && !/\s/.test(candidate)) {
							pragmaLang = candidate;
						}
					}
				}
			}
			if (pragmaLang) {
				return pragmaLang;
			}
		}

		return '';
	}

	/**
	 * Parses a comma-separated `:lang(...)` argument list into extended language ranges.
	 *
	 * @param rawArgs Raw argument string inside `:lang(...)`.
	 * @returns Parsed ranges or null if syntactically invalid.
	 */
	private parseLangRanges(rawArgs: string): string[] | null {
		const segments: string[] = [];
		let current = '';
		let inSingle = false;
		let inDouble = false;
		let escaped = false;

		for (let i = 0; i < rawArgs.length; i++) {
			const ch = rawArgs[i];
			if (escaped) {
				current += ch;
				escaped = false;
				continue;
			}
			if (ch === '\\') {
				current += ch;
				escaped = true;
				continue;
			}
			if (ch === "'" && !inDouble) {
				inSingle = !inSingle;
				current += ch;
				continue;
			}
			if (ch === '"' && !inSingle) {
				inDouble = !inDouble;
				current += ch;
				continue;
			}
			if (ch === ',' && !inSingle && !inDouble) {
				segments.push(current);
				current = '';
				continue;
			}
			current += ch;
		}
		if (escaped || inSingle || inDouble) {
			return null;
		}
		segments.push(current);

		const ranges: string[] = [];
		for (const rawSegment of segments) {
			const trimmed = rawSegment.trim();
			if (!trimmed) {
				return null;
			}
			const first = trimmed[0];
			const last = trimmed[trimmed.length - 1];
			if ((first === '"' || first === "'") && last === first && trimmed.length >= 2) {
				ranges.push(this.unescapeCssValue(trimmed.slice(1, -1)));
				continue;
			}
			if (/[\s"'();]/.test(trimmed) || /^\d/.test(trimmed)) {
				return null;
			}
			const unescaped = this.unescapeCssValue(trimmed);
			if (!LANG_RANGE_REGEXP.test(unescaped)) {
				return null;
			}
			ranges.push(unescaped);
		}

		return ranges;
	}

	/**
	 * Unescapes CSS escape sequences in a selector range token or string.
	 *
	 * @param value Raw token value.
	 * @returns Unescaped value.
	 */
	private unescapeCssValue(value: string): string {
		return value.replace(CSS_UNESCAPE_REGEXP, (_match, hex: string | undefined, char: string) => {
			if (hex) {
				return String.fromCodePoint(parseInt(hex, 16));
			}
			return char;
		});
	}

	/**
	 * Matches an element language tag against an extended language range (RFC 4647 §3.3.2).
	 *
	 * @param elementLang Element language tag.
	 * @param range Extended language range.
	 * @returns True if matched.
	 */
	private matchesLanguageRange(elementLang: string, range: string): boolean {
		if (!elementLang || !range) {
			return false;
		}
		const rangeSubtags = range.toLowerCase().split('-');
		const langSubtags = elementLang.toLowerCase().split('-');
		if (rangeSubtags.some((subtag) => !subtag) || langSubtags.some((subtag) => !subtag)) {
			return false;
		}

		if (rangeSubtags[0] !== '*' && rangeSubtags[0] !== langSubtags[0]) {
			return false;
		}

		let rangeIndex = 1;
		let langIndex = 1;
		while (rangeIndex < rangeSubtags.length) {
			const subtag = rangeSubtags[rangeIndex];
			if (subtag === '*') {
				rangeIndex++;
				continue;
			}
			if (langIndex >= langSubtags.length) {
				return false;
			}
			if (langSubtags[langIndex] === subtag) {
				rangeIndex++;
				langIndex++;
				continue;
			}
			if (langSubtags[langIndex].length === 1) {
				return false;
			}
			langIndex++;
		}

		return true;
	}
}
