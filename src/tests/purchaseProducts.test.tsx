import { afterEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import {
	PurchaseProductSelect,
	type PurchaseProductChoice,
} from '../app/component/admin/PurchaseProductSelect';
import { NumberInputWithSteppers } from '../app/component/NumberInputWithSteppers';
import { purchaseLineSchema } from '../app/schemas/purchase.schema';
import {
	formatPurchaseProduct,
	formatPurchaseUnitTotals,
	sumPurchaseUnits,
} from '../app/helpers/purchaseProduct.helper';

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let root: Root | undefined;
let container: HTMLDivElement;
afterEach(() => {
	act(() => root?.unmount());
	container?.remove();
});
describe('order products and units', () => {
	it('orders memory products by numeric size with eMMC first at each size', () => {
		container = document.createElement('div');
		document.body.append(container);
		root = createRoot(container);
		act(() =>
			root!.render(
				<PurchaseProductSelect
					value={{ type: 'EMCP', memoryGb: 8, requiresMemorySize: true }}
					onChange={() => {}}
					disabled={false}
					rowNumber={1}
					memorySizes={[128, 8, 32]}
				/>,
			),
		);
		act(() => container.querySelector('input')!.focus());
		expect(
			[...container.querySelectorAll('[role=option]')].map(
				(item) => item.textContent,
			),
		).toEqual([
			'eMMC – 8 GB',
			'eMCP – 8 GB',
			'eMMC – 32 GB',
			'eMCP – 32 GB',
			'eMMC – 128 GB',
			'eMCP – 128 GB',
			'iPhone',
			'Tablet',
		]);
	});
	it.each([false, true])(
		'respects disableWheel=%s while retaining stepper controls',
		(disableWheel) => {
			function Controlled() {
				const [value, setValue] = useState<number | ''>(10);
				return (
					<NumberInputWithSteppers
						value={value}
						onChange={setValue}
						disableWheel={disableWheel}
						steppers={[
							{ amount: 1, label: '+1' },
							{ amount: 5, label: '+5' },
						]}
					/>
				);
			}
			container = document.createElement('div');
			document.body.append(container);
			root = createRoot(container);
			act(() => root!.render(<Controlled />));
			const input = container.querySelector('input')!;
			const wheel = new WheelEvent('wheel', {
				deltaY: -100,
				bubbles: true,
				cancelable: true,
			});
			act(() => input.dispatchEvent(wheel));
			expect(input.value).toBe(disableWheel ? '10' : '20');
			expect(wheel.defaultPrevented).toBe(!disableWheel);
			act(() => container.querySelector('button')!.click());
			expect(input.value).toBe(disableWheel ? '11' : '21');
		},
	);
	it('combines capacity and type, and offers iPhone and tablet without capacity', () => {
		function Controlled() {
			const [value, setValue] = useState<PurchaseProductChoice>({
				type: 'EMCP',
				memoryGb: 8,
				requiresMemorySize: true,
			});
			return (
				<PurchaseProductSelect
					rowNumber={1}
					value={value}
					onChange={setValue}
					disabled={false}
				/>
			);
		}
		container = document.createElement('div');
		document.body.append(container);
		root = createRoot(container);
		act(() => root!.render(<Controlled />));
		const input = container.querySelector('input')!;
		act(() => input.focus());
		const choices = [
			...container.querySelectorAll<HTMLElement>('[role=option]'),
		];
		expect(choices.map((item) => item.textContent)).toContain('eMCP – 8 GB');
		expect(choices.map((item) => item.textContent)).toContain('eMMC – 1 TB');
		const iphone = choices.filter((item) => item.textContent === 'iPhone');
		expect(iphone).toHaveLength(1);
		act(() => iphone[0].click());
		expect(input.value).toBe('iPhone');
		const count = document.createElement('input');
		count.id = 'count-0';
		container.append(count);
		act(() => input.focus());
		act(() => {
			Object.getOwnPropertyDescriptor(
				HTMLInputElement.prototype,
				'value',
			)!.set!.call(input, 'p12');
			input.dispatchEvent(new Event('input', { bubbles: true }));
		});
		expect(container.querySelector('[role=option]')?.textContent).toBe(
			'eMCP – 128 GB',
		);
		act(() =>
			input.dispatchEvent(
				new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }),
			),
		);
		expect(document.activeElement).toBe(count);
		expect(input.value).toBe('eMCP – 128 GB');
	});
	it('requires memory only for memory products, and permits fractions only for weight', () => {
		const base = {
			type: 'IPHONE',
			quantity: 1.25,
			memoryGb: null,
			unitPriceOverride: 20,
		};
		expect(
			purchaseLineSchema.safeParse({ ...base, quantityUnit: 'kg' }).success,
		).toBe(true);
		expect(
			purchaseLineSchema.safeParse({ ...base, quantityUnit: 'piece' }).success,
		).toBe(false);
		expect(
			purchaseLineSchema.safeParse({
				...base,
				type: 'EMMC',
				quantityUnit: 'kg',
			}).success,
		).toBe(false);
		expect(
			purchaseLineSchema.safeParse({
				...base,
				memoryGb: 64,
				quantityUnit: 'kg',
			}).success,
		).toBe(false);
		expect(
			purchaseLineSchema.safeParse({
				...base,
				quantity: 0.0001,
				quantityUnit: 'g',
			}).success,
		).toBe(false);
	});
	it('accepts comma decimals and preserves a decimal separator while typing', () => {
		function Controlled() {
			const [value, setValue] = useState<number | ''>(1);
			return (
				<NumberInputWithSteppers
					value={value}
					onChange={setValue}
					decimalPlaces={3}
					steppers={[
						{ amount: 0.1, label: '+0,1' },
						{ amount: 1, label: '+1' },
					]}
				/>
			);
		}
		container = document.createElement('div');
		document.body.append(container);
		root = createRoot(container);
		act(() => root!.render(<Controlled />));
		const input = container.querySelector('input')!;
		for (const value of ['1,', '1,2', '1,25'])
			act(() => {
				Object.getOwnPropertyDescriptor(
					HTMLInputElement.prototype,
					'value',
				)!.set!.call(input, value);
				input.dispatchEvent(new Event('input', { bubbles: true }));
			});
		expect(input.value).toBe('1,25');
		act(() => container.querySelector('button')!.click());
		expect(input.value).toBe('1,35');
	});
	it('keeps piece, kg, and gram totals separate and hides legacy phone memory', () => {
		const unitTotals = sumPurchaseUnits([
			{ quantity: 2 },
			{ quantity: 1.25, quantityUnit: 'kg' },
			{ quantity: 250.5, quantityUnit: 'g' },
		]);
		expect(unitTotals).toEqual({ piece: 2, kg: 1.25, g: 250.5 });
		expect(formatPurchaseUnitTotals({ quantity: 2, unitTotals })).toBe(
			'2 adet · 1,25 kg · 250,5 g',
		);
		expect(formatPurchaseProduct({ type: 'IPHONE', memoryGb: 64 })).toBe(
			'iPhone',
		);
	});
});
