import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi, afterEach } from 'vitest';
import { InfoTooltip } from '../app/component/InfoTooltip';
import { CustomerQuoteCard } from '../app/component/CustomerQuoteCard';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const container = document.createElement('div');
document.body.append(container);
let root: ReturnType<typeof createRoot>;
afterEach(() => {
	act(() => root.unmount());
	vi.useRealTimers();
	vi.restoreAllMocks();
	sessionStorage.clear();
});
it('keeps a short hint next to its trigger', () => {
	root = createRoot(container);
	act(() => root.render(<InfoTooltip label='Bilgi'>Kısa</InfoTooltip>));
	const trigger = container.querySelector('button')!;
	vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({
		left: window.innerWidth - 75,
		top: window.innerHeight - 80,
		bottom: window.innerHeight - 60,
	} as DOMRect);
	act(() => trigger.click());
	const box = document.querySelector<HTMLElement>('[role=dialog]')!;
	expect(box.classList.contains('w-max')).toBe(true);
	expect(box.style.left).toBe(window.innerWidth - 75 + 'px');
	expect(box.style.top).toBe(window.innerHeight - 52 + 'px');
	act(() => {
		document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
	});
	expect(document.querySelector('[role=dialog]')).toBeNull();
	expect(document.activeElement).toBe(trigger);
});
it('shows a short reminder every three minutes while closed and opens the card on click', () => {
	vi.useFakeTimers();
	root = createRoot(container);
	act(() =>
		root.render(
			<CustomerQuoteCard
				items={[
					{
						model: 'Sample',
						bellekTipi: 'EMCP',
						depolama: 128,
						depolamaBirimi: 'GB',
						fiyat: 55,
						paraBirimi: 'TRY',
					},
				]}
			/>,
		),
	);
	const hint = () =>
		document.querySelector<HTMLElement>(
			'[role=status][aria-label="Fiyat teklifi"]',
		);
	const advance = (ms: number) =>
		act(() => {
			vi.advanceTimersByTime(ms);
		});
	const trigger = container.querySelector('button')!;
	advance(179999);
	expect(hint()).toBeNull();
	advance(1);
	expect(hint()?.textContent).toContain('Siparişinizi');
	advance(8000);
	expect(hint()).toBeNull();
	advance(172000);
	act(() => hint()!.querySelector('button')!.click());
	expect(trigger.getAttribute('aria-expanded')).toBe('true');
	expect(hint()).toBeNull();
	advance(180000);
	expect(hint()).toBeNull();
	act(() => trigger.click());
	advance(180000);
	expect(hint()).not.toBeNull();
	act(() => trigger.click());
	expect(hint()).toBeNull();
});
