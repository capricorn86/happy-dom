import Window from '../../src/window/Window.js';
import WindowBrowserContext from '../../src/window/WindowBrowserContext.js';
import V8 from 'v8';
import VM from 'vm';
import { describe, it, expect } from 'vitest';

V8.setFlagsFromString('--expose_gc');
const gc = <() => void>VM.runInNewContext('gc');

async function isCollected(ref: WeakRef<object>): Promise<boolean> {
	for (let i = 0; i < 5; i++) {
		gc();
		await new Promise((resolve) => setTimeout(resolve, 0));
	}
	return ref.deref() === undefined;
}

describe('WindowBrowserContext', () => {
	describe('getBrowserFrame()', () => {
		it('Returns the browser frame of the window.', () => {
			const window = new Window();
			const browserFrame = new WindowBrowserContext(window).getBrowserFrame();
			expect(browserFrame?.window).toBe(window);
		});

		it('Returns null after the window has been closed.', async () => {
			const window = new Window();
			await window.happyDOM.close();
			expect(new WindowBrowserContext(window).getBrowserFrame()).toBe(null);
		});
	});

	describe('setWindowBrowserFrameRelation()', () => {
		it("Doesn't prevent a window that isn't closed from being garbage collected.", async () => {
			let window: Window | null = new Window();
			window.document.addEventListener('click', () => {});
			const ref = new WeakRef(window);
			window = null;
			expect(await isCollected(ref)).toBe(true);
		});

		it("Doesn't prevent a window closed with window.close() from being garbage collected.", async () => {
			let window: Window | null = new Window();
			await window.happyDOM.abort();
			window.close();
			const ref = new WeakRef(window);
			window = null;
			expect(await isCollected(ref)).toBe(true);
		});
	});
});
