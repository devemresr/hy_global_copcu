import {
	useLayoutEffect,
	useState,
	type ReactNode,
	type Dispatch,
	type SetStateAction,
} from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { Menu, X } from 'lucide-react';
import WhatsappIcon from '../assets/icons/icons8-whatsapp.svg?react';
import { PAGE_PATHS as paths } from '../constants/pagePaths.constant';
import { whatsappUrl } from '../constants/url.constant';
import type { Theme } from '../hooks/useTheme';
import { ThemeToggle } from './ThemeToggle';
import { RouteErrorBoundary } from './RouteErrorBoundary';
import '../styles/customer.css';

const links = [
	[paths.HOME, 'Ürünler'],
	[paths.MOTHERBOARDS, 'Anakartlar'],
	[paths.PRICING, 'Fiyatlandırma'],
	[paths.INFO, 'Kaynaklar'],
	[paths.ABOUT, 'Hakkımızda'],
];

export function CustomerLayout({
	children,
	setTheme,
}: {
	children: ReactNode;
	setTheme: Dispatch<SetStateAction<Theme>>;
}) {
	const [open, setOpen] = useState(false);
	const { pathname } = useLocation();
	useLayoutEffect(() => {
		window.scrollTo(0, 0);
	}, [pathname]);
	return (
		<div className='customer' lang='tr'>
			<header
				className='gc-header'
				onKeyDown={(e) => {
					if (e.key === 'Escape') setOpen(false);
				}}
			>
				<div className='gc-wrap'>
					<Link to='/' className='gc-logo' onClick={() => setOpen(false)}>
						<svg viewBox='0 0 40 40' fill='none' aria-hidden='true'>
							<path
								d='M34 12 20 4 6 12v16l14 8 14-8v-9H21'
								stroke='var(--accent)'
								strokeWidth='6'
								strokeLinejoin='round'
							/>
							<path
								d='m13 17 7-4 6 3M13 21v4l7 4 7-4'
								stroke='#38bc8e'
								strokeWidth='3'
							/>
						</svg>
						Global Çöpçü
					</Link>
					<nav
						id='gc-links'
						aria-label='Site sayfaları'
						className={open ? 'open' : ''}
					>
						{links.map(([url, label]) => (
							<NavLink key={url} end to={url} onClick={() => setOpen(false)}>
								{label}
							</NavLink>
						))}
					</nav>
					<div className='gc-tools'>
						<ThemeToggle setTheme={setTheme} />
						<a
							href={whatsappUrl}
							className='gc-action'
							data-umami-event='whatsapp-click'
							data-umami-event-location='header'
							aria-label='WhatsApp üzerinden iletişime geçin'
						>
							<WhatsappIcon className='size-6 shrink-0' aria-hidden />
							<span>WhatsApp</span>
						</a>
						<button
							className='gc-menu'
							aria-controls='gc-links'
							aria-label='Menü'
							aria-expanded={open}
							onClick={() => setOpen(!open)}
						>
							{open ? <X /> : <Menu />}
						</button>
					</div>
				</div>
			</header>
			<main onClick={() => open && setOpen(false)}>
				<RouteErrorBoundary>{children}</RouteErrorBoundary>
			</main>
			<footer className='gc-wrap gc-footer'>
				<span>© 2026 Global Çöpçü</span>
				<Link to={paths.PRICING}>Fiyatlandırma</Link>
				<Link to={paths.INFO}>Kaynaklar</Link>
				<Link to={paths.ABOUT}>Hakkımızda</Link>
				<Link to={paths.TERMS}>Kullanım koşulları</Link>
				<Link to={paths.PAYMENT_CALCULATION}>Ödeme hesaplama</Link>
				<a
					href={whatsappUrl}
					data-umami-event='whatsapp-click'
					data-umami-event-location='footer'
				>
					WhatsApp
				</a>
			</footer>
		</div>
	);
}
