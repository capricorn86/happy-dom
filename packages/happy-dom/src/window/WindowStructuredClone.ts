import type BrowserWindow from './BrowserWindow.js';
import DOMExceptionNameEnum from '../exception/DOMExceptionNameEnum.js';
import Blob from '../file/Blob.js';
import File from '../file/File.js';
import * as PropertySymbol from '../PropertySymbol.js';
import { Buffer } from 'buffer';
import { types } from 'util';

const ERROR_NAMES = [
	'Error',
	'EvalError',
	'RangeError',
	'ReferenceError',
	'SyntaxError',
	'TypeError',
	'URIError'
];

const TYPED_ARRAY_PROTOTYPE = Object.getPrototypeOf(Uint8Array.prototype);
const getTypedArrayName = <(this: unknown) => string | undefined>(
	Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTOTYPE, Symbol.toStringTag)!.get
);
const getTypedArrayBuffer = <(this: unknown) => ArrayBufferLike>(
	Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTOTYPE, 'buffer')!.get
);
const getTypedArrayByteOffset = <(this: unknown) => number>(
	Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTOTYPE, 'byteOffset')!.get
);
const getTypedArrayByteLength = <(this: unknown) => number>(
	Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTOTYPE, 'byteLength')!.get
);
const getDataViewBuffer = <(this: unknown) => ArrayBufferLike>(
	Object.getOwnPropertyDescriptor(DataView.prototype, 'buffer')!.get
);
const getDataViewByteOffset = <(this: unknown) => number>(
	Object.getOwnPropertyDescriptor(DataView.prototype, 'byteOffset')!.get
);
const getDataViewByteLength = <(this: unknown) => number>(
	Object.getOwnPropertyDescriptor(DataView.prototype, 'byteLength')!.get
);
const getRegExpSource = <(this: unknown) => string>(
	Object.getOwnPropertyDescriptor(RegExp.prototype, 'source')!.get
);
const getRegExpFlags = <(this: unknown) => string>(
	Object.getOwnPropertyDescriptor(RegExp.prototype, 'flags')!.get
);
const getArrayBufferByteLength = <(this: unknown) => number>(
	Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'byteLength')!.get
);

/**
 * Structured clone into the realm of a window.
 *
 * Values are copied into the realm of the target window, so that the target can't get hold of objects (and thereby the Function constructor and global object) of the realm of the source window.
 *
 * The constructors of the target realm are read from the target window when cloning. They may have been replaced by scripts in the target window, but they are only given primitives and values that have already been cloned, so no objects of the source realm are leaked to them.
 *
 * @see https://html.spec.whatwg.org/multipage/structured-data.html#safe-passing-of-structured-data
 */
export default class WindowStructuredClone {
	#sourceWindow: BrowserWindow;
	#targetWindow: BrowserWindow;
	#method: string;

	/**
	 * Constructor.
	 *
	 * @param options Options.
	 * @param options.sourceWindow Window the value is cloned from. Errors are thrown in the realm of this window.
	 * @param options.targetWindow Window to clone values into.
	 * @param options.method Name of the method that clones the value (e.g. "postMessage"). Used in error messages.
	 */
	constructor(options: {
		sourceWindow: BrowserWindow;
		targetWindow: BrowserWindow;
		method: string;
	}) {
		this.#sourceWindow = options.sourceWindow;
		this.#targetWindow = options.targetWindow;
		this.#method = options.method;
	}

	/**
	 * Clones a value into the realm of the target window.
	 *
	 * @see https://html.spec.whatwg.org/multipage/structured-data.html#structuredserializeinternal
	 * @see https://html.spec.whatwg.org/multipage/structured-data.html#structureddeserialize
	 * @param value Value to clone.
	 * @returns Cloned value.
	 */
	public clone(value: unknown): unknown {
		return this.#clone(value, new Map());
	}

	/**
	 * Clones a value.
	 *
	 * @param value Value.
	 * @param memory Already cloned objects, used for preserving references and cycles.
	 * @returns Cloned value.
	 */
	#clone(value: unknown, memory: Map<object, unknown>): unknown {
		if (typeof value === 'symbol') {
			return this.#throwDataCloneError(`${String(value)} could not be cloned.`);
		}

		if (typeof value === 'function') {
			return this.#throwDataCloneError(
				`${Function.prototype.toString.call(value)} could not be cloned.`
			);
		}

		if (value === null || typeof value !== 'object') {
			return value;
		}

		const target = this.#targetWindow;

		if (memory.has(value)) {
			return memory.get(value);
		}

		const remember = <T>(clone: T): T => {
			memory.set(value, clone);
			return clone;
		};
		const cloneChild = (child: unknown): unknown => this.#clone(child, memory);
		const throwDataCloneError = (): never =>
			this.#throwDataCloneError('The object could not be cloned.');

		// Exotic objects with internal slots that can't be cloned.
		// Type checks are done with internal slots, as the value may come from another realm and may have overridden methods.
		if (
			types.isProxy(value) ||
			types.isSymbolObject(value) ||
			types.isWeakMap(value) ||
			types.isWeakSet(value) ||
			types.isPromise(value) ||
			types.isGeneratorObject(value) ||
			types.isMapIterator(value) ||
			types.isSetIterator(value) ||
			types.isModuleNamespaceObject(value) ||
			types.isSharedArrayBuffer(value) ||
			types.isExternal(value)
		) {
			return throwDataCloneError();
		}

		if (types.isBooleanObject(value)) {
			return remember(target.Object(Boolean.prototype.valueOf.call(value)));
		}

		if (types.isNumberObject(value)) {
			return remember(target.Object(Number.prototype.valueOf.call(value)));
		}

		if (types.isStringObject(value)) {
			return remember(target.Object(String.prototype.valueOf.call(value)));
		}

		if (types.isBigIntObject(value)) {
			return remember(target.Object(BigInt.prototype.valueOf.call(value)));
		}

		if (types.isDate(value)) {
			return remember(new target.Date(Date.prototype.getTime.call(value)));
		}

		if (types.isRegExp(value)) {
			return remember(new target.RegExp(getRegExpSource.call(value), getRegExpFlags.call(value)));
		}

		if (types.isArrayBuffer(value)) {
			return remember(this.#cloneArrayBuffer(value, 0, getArrayBufferByteLength.call(value)));
		}

		if (types.isTypedArray(value)) {
			const name = getTypedArrayName.call(value);
			const TypedArray = name ? (<{ [name: string]: unknown }>(<unknown>target))[name] : undefined;
			if (typeof TypedArray !== 'function') {
				return throwDataCloneError();
			}
			const buffer = getTypedArrayBuffer.call(value);
			if (types.isSharedArrayBuffer(buffer)) {
				return throwDataCloneError();
			}
			// The byte length is read from the value and not calculated from the constructor of the target realm, as the constructor may have been replaced to read outside of the view.
			return remember(
				new (<new (buffer: ArrayBuffer) => object>TypedArray)(
					this.#cloneArrayBuffer(
						buffer,
						getTypedArrayByteOffset.call(value),
						getTypedArrayByteLength.call(value)
					)
				)
			);
		}

		if (types.isDataView(value)) {
			const buffer = getDataViewBuffer.call(value);
			if (types.isSharedArrayBuffer(buffer)) {
				return throwDataCloneError();
			}
			return remember(
				new target.DataView(
					this.#cloneArrayBuffer(
						buffer,
						getDataViewByteOffset.call(value),
						getDataViewByteLength.call(value)
					)
				)
			);
		}

		if (types.isMap(value)) {
			const clone = remember(new target.Map());
			// Entries are copied before they are cloned, as cloning may run getters that modify the map.
			const entries = Array.from(Map.prototype.entries.call(value));
			for (const [key, entryValue] of entries) {
				clone.set(cloneChild(key), cloneChild(entryValue));
			}
			return clone;
		}

		if (types.isSet(value)) {
			const clone = remember(new target.Set());
			const values = Array.from(Set.prototype.values.call(value));
			for (const setValue of values) {
				clone.add(cloneChild(setValue));
			}
			return clone;
		}

		if (types.isNativeError(value)) {
			const name = String((<Error>value).name);
			const ErrorClass = (<{ [name: string]: ErrorConstructor }>(<unknown>target))[
				ERROR_NAMES.includes(name) ? name : 'Error'
			];
			const messageDescriptor = Object.getOwnPropertyDescriptor(value, 'message');
			const clone =
				messageDescriptor && 'value' in messageDescriptor
					? new ErrorClass(String(messageDescriptor.value))
					: new ErrorClass();
			return remember(clone);
		}

		if (value instanceof File) {
			return remember(
				new File([this.#getBlobBuffer(value, throwDataCloneError)], String(value.name), {
					type: String(value.type),
					lastModified: Number(value.lastModified)
				})
			);
		}

		if (value instanceof Blob) {
			return remember(
				new Blob([this.#getBlobBuffer(value, throwDataCloneError)], { type: String(value.type) })
			);
		}

		const isArray = Array.isArray(value);

		// Objects of the realm Happy DOM is running in, which are not plain objects or arrays, are platform objects (e.g. nodes or windows).
		// Platform objects that are not serializable can't be cloned.
		if (!isArray && value instanceof Object && Object.getPrototypeOf(value) !== Object.prototype) {
			return throwDataCloneError();
		}

		const clone = remember(
			isArray ? new target.Array((<unknown[]>value).length) : new target.Object()
		);

		// Keys are read before properties are cloned, as cloning may run getters that modify the object.
		const keys = Object.keys(value);
		for (const key of keys) {
			if (Object.prototype.hasOwnProperty.call(value, key)) {
				const childValue = cloneChild((<{ [key: string]: unknown }>value)[key]);
				Object.defineProperty(clone, key, {
					value: childValue,
					writable: true,
					enumerable: true,
					configurable: true
				});
			}
		}

		return clone;
	}

	/**
	 * Throws a DataCloneError in the realm of the source window.
	 *
	 * @param message Message.
	 */
	#throwDataCloneError(message: string): never {
		throw new this.#sourceWindow.DOMException(
			`Failed to execute '${this.#method}' on 'Window': ${message}`,
			DOMExceptionNameEnum.dataCloneError
		);
	}

	/**
	 * Copies a range of an array buffer into a new array buffer of the target realm.
	 *
	 * @param buffer Array buffer.
	 * @param byteOffset Byte offset.
	 * @param byteLength Byte length.
	 * @returns Array buffer.
	 */
	#cloneArrayBuffer(buffer: ArrayBufferLike, byteOffset: number, byteLength: number): ArrayBuffer {
		const clone = new this.#targetWindow.ArrayBuffer(byteLength);
		new Uint8Array(clone).set(new Uint8Array(buffer, byteOffset, byteLength));
		return clone;
	}

	/**
	 * Returns the buffer of a blob.
	 *
	 * @param blob Blob.
	 * @param throwDataCloneError Throws a DataCloneError.
	 * @returns Buffer.
	 */
	#getBlobBuffer(blob: Blob, throwDataCloneError: () => never): Buffer {
		const buffer = blob[PropertySymbol.buffer];
		return Buffer.isBuffer(buffer) ? Buffer.from(buffer) : throwDataCloneError();
	}
}
