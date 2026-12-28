import { CustomerHero } from './component/CustomerHero';
import { Link } from 'react-router';
import { useState, useEffect } from 'react';
import { ArrowRight, ZoomIn } from 'lucide-react';
import { SAMPLE_PHOTOS } from './assets/photos/photos';
import { pageContent } from './constants/explanationContent.constant';
import { ImageLightbox } from './component/ImageLightbox';
import { PAGE_PATHS } from './constants/pagePaths.constant';

export function Explanation({ photos = SAMPLE_PHOTOS }) {
	const [index, setIndex] = useState<number | null>(null);
	const current = index === null ? null : photos[index];
	const { hero, infoSection, steps, whyImportant, closing } = pageContent;
	useEffect(() => {
		if (index === null) return;
		function handleKey(e: KeyboardEvent) {
			if (e.key === 'ArrowLeft')
				setIndex((i) =>
					i === null ? null : (i + photos.length - 1) % photos.length,
				);
			if (e.key === 'ArrowRight')
				setIndex((i) => (i === null ? null : (i + 1) % photos.length));
		}
		window.addEventListener('keydown', handleKey);
		return () => window.removeEventListener('keydown', handleKey);
	}, [index, photos.length]);
	return (
		<div className='gc-wrap gc-page'>
			<CustomerHero
				label='Kaynaklar'
				title='Model kodunu bulun'
				description='Anakartın üzerindeki siyah bellek çipini bulun. Aradığınız kod, harf ve rakamlardan oluşur.'
			/>
			<div className='gc-cards gc-gallery'>
				{photos.map((photo, i) => (
					<section className='gc-paper' key={photo.url}>
						<button
							type='button'
							aria-label={photo.label + ' görselini büyüt'}
							onClick={() => setIndex(i)}
						>
							<img
								src={photo.url}
								loading={i < 3 ? 'eager' : 'lazy'}
								alt={photo.label}
								draggable={false}
								onContextMenu={(e) => e.preventDefault()}
							/>
							<ZoomIn size={19} />
						</button>
						<div>
							<h3>{photo.label}</h3>
							<Link className='gc-link' to={PAGE_PATHS.HOME}>
								Kodu sorgula <ArrowRight size={18} />
							</Link>
						</div>
					</section>
				))}
			</div>
			<article className='gc-paper gc-reading'>
				<h2>{hero.heading}</h2>
				<p>{hero.body}</p>
				<h2>{infoSection.heading}</h2>
				<p>{infoSection.body}</p>
				<p>
					<strong>{infoSection.note.label}</strong> · {infoSection.note.text}
				</p>
				<h2>{steps.heading}</h2>
				<ol>
					{steps.items.map((item) => (
						<li key={item.title}>
							<h3>{item.title}</h3>
							<p>
								{item.text}{' '}
								{item.link && (
									<Link className='underline' to={PAGE_PATHS.PRICING}>
										{item.link}
									</Link>
								)}
							</p>
						</li>
					))}
				</ol>
				<h2>{whyImportant.heading}</h2>
				<p>{whyImportant.body}</p>
				<p>{closing.body}</p>
			</article>
			{current && index !== null && (
				<ImageLightbox
					key={current.url}
					src={current.url}
					alt={current.label}
					onClose={() => setIndex(null)}
					onPrev={
						photos.length > 1
							? () => setIndex((index + photos.length - 1) % photos.length)
							: undefined
					}
					onNext={
						photos.length > 1
							? () => setIndex((index + 1) % photos.length)
							: undefined
					}
				/>
			)}
		</div>
	);
}
