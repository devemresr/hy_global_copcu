import type { ReactNode } from 'react';
import chip from '../assets/memory-chip.svg';
export function CustomerHero({
	label,
	title,
	description,
	children,
}: {
	label: string;
	title: string;
	description: string;
	children?: ReactNode;
}) {
	return (
		<section lang='tr' className='gc-hero'>
			<img src={chip} alt='' />
			<div className='gc-eyebrow'>{label}</div>
			<h1>{title}</h1>
			<p>{description}</p>
			{children}
		</section>
	);
}
