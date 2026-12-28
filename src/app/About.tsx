import { CustomerHero } from './component/CustomerHero';
import { Phone } from 'lucide-react';
import { displayPhoneNumber, whatsappUrl } from './constants/url.constant';
import { CustomerBenefits } from './component/CustomerBenefits';
import { MixedText, type TextSegment } from './Terms';

type AboutSection = {
	title: string;
	body: TextSegment[];
};

const aboutContent: AboutSection[] = [
	{
		title: 'Biz Kimiz?',
		body: [
			{ text: 'Global Çöpçü', bold: true },
			{
				text: ', hurda telefon anakartlarını ve elektronik parçaları ',
				bold: false,
			},
			{ text: 'değerlerine göre değerlendirip satın alan', bold: true },
			{
				text: ' bir alım platformudur.',
				bold: false,
			},
		],
	},
	{
		title: 'Ne Yapıyoruz?',
		body: [
			{
				text: 'İşimizin özü basit: gönderdiğiniz ürünleri ',
				bold: false,
			},
			{
				text: 'dürüst bir şekilde ayrıştırıp doğru fiyat üzerinden değerlendiriyor',
				bold: true,
			},
			{
				text: ' ve ',
				bold: false,
			},
			{ text: 'aynı gün ödemesini çıkarıyoruz', bold: true, italic: true },
			{
				text: '. Güncel alım fiyatlarımızı ve değerlendirme kriterlerimizi ',
				bold: false,
			},
			{ text: 'fiyatlandırma sayfamızdan', bold: false, italic: true },
			{ text: ' inceleyebilirsiniz.', bold: false },
		],
	},
	{
		title: 'Değerlerimiz',
		body: [
			{ text: 'Şeffaflık, güvenilirlik ve dürüst ayrıştırma', bold: true },
			{
				text: ' işimizin merkezinde yer alır. Her ürünü kendi değeri üzerinden, gizli kesinti yapmadan değerlendiririz.',
				bold: false,
			},
		],
	},
	{
		title: 'Neden Biz?',
		body: [
			{
				text: 'Ürünlerinizi ',
				bold: false,
			},
			{ text: 'kendi değerine göre, doğru ve güncel fiyatlarla', bold: true },
			{
				text: ' değerlendiriyor, ',
				bold: false,
			},
			{
				text: 'Türkiye genelinde kargo ile teslim alıyor ve aynı gün ödeme yapıyoruz',
				bold: true,
				italic: true,
			},
			{
				text: ' - bir gün değil, her gün.',
				bold: false,
			},
		],
	},
	{
		title: 'İletişim',
		body: [
			{
				text: 'Sorularınız veya geri bildirimleriniz için ',
				bold: false,
			},
			{
				text: 'WhatsApp üzerinden bize ulaşabilirsiniz',
				bold: true,
				italic: true,
			},
			{
				text: ', size en kısa sürede dönüş yapmaktan memnuniyet duyarız.',
				bold: false,
			},
		],
	},
];

export function AboutPage() {
	return (
		<div className='gc-wrap gc-page'>
			<CustomerHero
				label='Hakkımızda'
				title='Global Çöpçü'
				description='Hurda telefon anakartlarını ve elektronik parçaları İstanbul Ümraniye’de değerlendirip satın alıyoruz.'
			/>
			<CustomerBenefits />
			<section className='gc-paper gc-contact'>
				<h2>Bizimle iletişime geçin</h2>
				<a className='gc-link' href={whatsappUrl}>
					<Phone size={19} />
					{displayPhoneNumber}
				</a>
			</section>
			<article className='gc-paper gc-reading'>
				{aboutContent.map((section) => (
					<details key={section.title}>
						<summary>{section.title}</summary>
						<MixedText parts={section.body} />
					</details>
				))}
			</article>
		</div>
	);
}
