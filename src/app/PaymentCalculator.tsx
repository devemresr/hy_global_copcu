import { CustomerHero } from './component/CustomerHero';
import {
	defaultRates,
	TERM_DEPENDENT_RATES,
} from './constants/paymentRates.constant';
import { useState } from 'react';
import { collabButtons } from './component/paymentCalculator/collabButtons.tsx';
import BankSelect from './component/paymentCalculator/BankSelect.tsx';
import InstallmentTable from './component/paymentCalculator/InstallmentTable.tsx';
import { NumberInputWithSteppers } from './component/NumberInputWithSteppers.tsx';
import '../app/App.css';
import { InterestRateInput } from './component/RateInput.tsx';
export interface Bank {
	name: string;
	lateInstallmentRates: Rates | RatesByTerm;
	shoppingRates: Rates | RatesByTerm;
	lateInstallmentTerms: number[];
	shoppingTerms: number[];
	taxIncluded: boolean;
}
export type RatesByTerm = Record<number, Rates>;

export interface Rates {
	interestRateBelow30k: number;
	interestRate30to180k: number;
	interestRateAbove180k: number;
}

export type LoanType = (typeof collabButtons)[number]['key'];
const BANK_NAMES = [
	'Garanti',
	'Kuveyt Türk',
	'İş Bankası',
	'Yapı Kredi',
	'Akbank',
	'Vakıf Bank',
	'QNB',
	'HSBC',
	'Ziraat',
];

const OVERRIDES: Partial<Record<string, Partial<Rates>>> = {};
const DEFAULT_TERMS = [2, 3, 4, 5, 6, 9, 10, 11, 12];
const TERM_OVERRIDES: Partial<
	Record<string, { lateInstallmentTerms?: number[]; shoppingTerms?: number[] }>
> = {
	Garanti: { lateInstallmentTerms: [2, 3, 4, 5, 6, 9, 11] },
	'İş Bankası': { lateInstallmentTerms: [...DEFAULT_TERMS, 18] },
	Akbank: { lateInstallmentTerms: [...DEFAULT_TERMS, 18] },
	HalkBank: { lateInstallmentTerms: [3, 6, 9, 12] },
	HSBC: { lateInstallmentTerms: [2, 3, 4, 5, 6, 9, 12] },
	QNB: { lateInstallmentTerms: [3, 6, 9, 12] },
	'Yapı Kredi': { lateInstallmentTerms: [2, 3] },
};

const TAX_OVERWRITE: Partial<Record<string, boolean>> = {
	'Yapı Kredi': true,
};

export function PaymentCalculator() {
	const shoppingCreditCalcKey = collabButtons[0].key;
	const [loanType, setLoanType] = useState<LoanType>(shoppingCreditCalcKey);
	const [loanAmount, setLoanAmount] = useState<number | ''>(10000);
	const [interestRate, setInterestRate] = useState<number | ''>(3.5);
	const isPostPurchaseInstallmentCalc =
		loanType === 'postPurchaseInstallmentCalc';

	const BANKS: Bank[] = BANK_NAMES.map((name) => ({
		name,
		lateInstallmentRates: isPostPurchaseInstallmentCalc
			? (TERM_DEPENDENT_RATES[name] ?? {
					...defaultRates,
					...OVERRIDES[name],
				})
			: {
					...defaultRates,
					...OVERRIDES[name],
				},
		shoppingRates: {
			...defaultRates,
			...OVERRIDES[name],
		},
		lateInstallmentTerms:
			TERM_OVERRIDES[name]?.lateInstallmentTerms ?? DEFAULT_TERMS,
		shoppingTerms: TERM_OVERRIDES[name]?.shoppingTerms ?? DEFAULT_TERMS,
		taxIncluded: TAX_OVERWRITE[name] ?? false,
	}));
	const [selected, setSelected] = useState(BANKS[0].name);

	return (
		<div className='gc-wrap gc-page'>
			<CustomerHero
				label='Ödeme'
				title='Taksit hesaplama'
				description='Ürün tutarını girin ve aylık ödemeleri karşılaştırın.'
			/>
			<div className='gc-paper gc-calculator'>
				<div className='gc-modes'>
					{collabButtons.map((btn) => {
						const isSelected = loanType === btn.key;
						return (
							<button
								key={btn.key}
								aria-pressed={isSelected}
								onClick={() => {
									setLoanType(btn.key as LoanType);
								}}
							>
								{btn.label}
							</button>
						);
					})}
				</div>
				<div className='gc-inputs'>
					{loanType === 'merchantPayout' && (
						<div className='gc-field'>
							<label
								htmlFor='rateInput'
								className='w-max select-none text-text'
							>
								Faiz oranı
							</label>
							<InterestRateInput
								value={interestRate}
								onChange={setInterestRate}
							></InterestRateInput>
						</div>
					)}
					{loanType !== 'merchantPayout' && (
						<div className='gc-field'>
							<span>Banka</span>
							<BankSelect
								selectedBank={selected}
								onChange={setSelected}
								banks={BANKS}
							></BankSelect>
						</div>
					)}
					<div className='gc-field'>
						<label htmlFor='numInput' className='w-max select-none text-text'>
							Ürün fiyatı (₺)
						</label>
						<NumberInputWithSteppers
							value={loanAmount}
							onChange={setLoanAmount}
						></NumberInputWithSteppers>
					</div>
				</div>

				<InstallmentTable
					bank={BANKS.find((bank) => bank.name === selected) as Bank}
					loanAmount={loanAmount}
					loanType={loanType}
					interestRate={interestRate}
				></InstallmentTable>
			</div>
		</div>
	);
}
