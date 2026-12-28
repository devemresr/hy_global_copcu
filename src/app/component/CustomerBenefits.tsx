import { ScanLine, Truck, Wallet } from 'lucide-react';
const benefits = [
	{
		Icon: ScanLine,
		title: 'Dürüst ayrıştırma',
		text: 'Her parçayı kendi türüne ve kapasitesine göre değerlendiriyoruz.',
	},
	{
		Icon: Truck,
		title: 'Türkiye geneli kargo',
		text: 'Ürünlerinizi kargoyla gönderin veya Ümraniye’de elden teslim edin.',
	},
	{
		Icon: Wallet,
		title: 'Aynı gün ödeme',
		text: 'Değerlendirme tamamlandığında ödemenizi aynı gün yapıyoruz.',
	},
];
export function CustomerBenefits() {
	return (
		<div className='gc-cards'>
			{benefits.map(({ Icon, title, text }) => (
				<section className='gc-paper' key={title}>
					<Icon aria-hidden size={19} />
					<h3>{title}</h3>
					<p>{text}</p>
				</section>
			))}
		</div>
	);
}
