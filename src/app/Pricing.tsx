import { CustomerHero } from './component/CustomerHero';
import { MapPin, Search, Truck } from 'lucide-react';
import { Link } from 'react-router';
import { CustomerBenefits } from './component/CustomerBenefits';
import { PAGE_PATHS } from './constants/pagePaths.constant';
import WhatsappIcon from './assets/icons/icons8-whatsapp.svg?react';
import { displayPhoneNumber, whatsappUrl } from './constants/url.constant';
import { pricing } from './assets/photos/photos';

// Text equivalent of the December pricing poster. Update together with pricing.jpeg.
// Inventory prices are supplied separately by the catalog.
const groups = [
	{
		label: 'eMMC',
		rows: [
			['32 GB', 150],
			['64 GB', 280],
			['128 GB', 450],
			['256 GB', 770],
			['512 GB', 900],
		],
	},
	{
		label: 'eMCP',
		rows: [
			['32 GB', 220],
			['64 GB', 650],
			['128 GB', 850],
			['256 GB', 1000],
			['512 GB', 1200],
		],
	},
	{
		label: 'Diğer ürünler',
		rows: [
			['16 GB', 70],
			['Kamera', 3000, 'kg'],
			['iPhone 11 üzeri pil', 50],
			['Tuşlu kabuklu telefon', 850, 'kg'],
			['Tuşlu anakart 4–8 GB', 2400, 'kg'],
		],
	},
] satisfies { label: string; rows: [string, number, string?][] }[];

export function Pricing() {
	return (
		<div className='gc-wrap gc-page'>
			<CustomerHero
				label='Fiyatlandırma'
				title='Anakart alım fiyatları'
				description='31 Aralık’a kadar geçerli fiyatları bellek tipine ve kapasiteye göre karşılaştırın.'
			/>
			<div className='gc-cards gc-prices'>
				{groups.map((group) => (
					<section key={group.label} className='gc-paper'>
						<h2>{group.label}</h2>
						<dl>
							{group.rows.map(([name, price, unit]) => (
								<div key={name}>
									<dt>{name}</dt>
									<dd>
										{price.toLocaleString('tr-TR')} ₺{' '}
										<small>/ {unit ?? 'adet'}</small>
									</dd>
								</div>
							))}
						</dl>
					</section>
				))}
			</div>
			<Link to={PAGE_PATHS.HOME} className='gc-link'>
				<Search size={19} />
				Model koduyla sorgula
			</Link>
			<CustomerBenefits />
			<section className='gc-paper gc-contact'>
				<div>
					<h3>Önemli notlar</h3>
					<p>
						PA, PG kodlu çipler 100 TL olarak değerlendirilir. Samsung Note 3 ve
						Note 4 anakartları 16 GB olarak değerlendirilir.
					</p>
					<p>
						<MapPin size={16} className='inline' /> İstanbul Ümraniye’de elden
						teslim alıyoruz.
					</p>
					<p>
						<Truck size={16} className='inline' aria-hidden /> Türkiye’nin her
						yerinden kargoyla gönderilen ürünleri kabul ediyoruz.
					</p>
					<p>
						Yurtiçi Kargo anlaşma kodumuz{' '}
						<strong className='select-all tabular-nums text-heading-text'>
							995193528
						</strong>
					</p>
				</div>
				<a
					href={whatsappUrl}
					className='gc-action'
					data-umami-event='whatsapp-click'
					data-umami-event-location='pricing'
				>
					<WhatsappIcon className='size-5' />
					{displayPhoneNumber}
				</a>
			</section>
			<details className='gc-paper gc-poster'>
				<summary>Alım afişi ve kargo bilgileri</summary>
				<img loading='lazy' src={pricing.url} alt={pricing.alt} />
			</details>
		</div>
	);
}
