import type CSSPropertyManager from '../../css/declaration/property-manager/CSSPropertyManager.js';
import type ICachedMatchesResult from './ICachedMatchesResult.js';
import type ICachedResult from './ICachedResult.js';

export default interface ICachedComputedStyleResult extends ICachedResult {
	result: WeakRef<CSSPropertyManager> | null;
	// Matches of ":has()" selectors that the style depends on. The style is stale when one of them is invalidated.
	hasMatches: Set<ICachedMatchesResult>;
}
