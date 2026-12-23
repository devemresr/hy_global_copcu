import { NavLink, useLocation } from 'react-router';
import { CircuitBoard } from 'lucide-react';
import { Lottie, type LottieHandle } from 'lottie-react';
import type { Dispatch, RefObject, SetStateAction } from 'react';
import { AdminHeaderBalance } from './admin/AdminHeaderBalance';
import { AdminLogoutButton } from './admin/AdminLogoutButton';
import { ThemeToggle } from './ThemeToggle';
import type { Theme } from '../hooks/useTheme';
import { useWindowSize } from '../hooks/useWindowSize';
import { whatsappUrl } from '../constants/url.constant';
import { PAGE_PATHS } from '../constants/pagePaths.constant';
import { LOGO } from '../assets/photos/photos';
import WhatsappIcon from '../assets/icons/icons8-whatsapp.svg?react';
import '../App.css';

interface HeaderProps {
	isOpen: boolean;
	onToggle: () => void;
	setTheme: Dispatch<SetStateAction<Theme>>;
	sidebarAnimationRef: RefObject<LottieHandle | null>;
	sidebarAnimationSrc: object;
}

const HEADER_LINK_TEXT =
	'whitespace-nowrap text-sm text-text sm:text-base lg:text-lg';
const NAV_LINKS = [
	{ href: '/', label: 'Ürünler' },
	{ href: '/fiyatlandirma', label: 'Fiyatlandırma' },
	{ href: '/bilgi', label: 'Kaynaklar' },
	{ href: '/hakkimizda', label: 'Hakkımızda' },
];
const ADMIN_LINKS = [
	{ href: PAGE_PATHS.ADMIN, label: 'Yönetim' },
	{ href: PAGE_PATHS.PURCHASES, label: 'Alış' },
	{ href: PAGE_PATHS.SALES, label: 'Satış' },
	{ href: PAGE_PATHS.STOCK, label: 'Stok' },
	{ href: PAGE_PATHS.BALANCE, label: 'Bakiye' },
	{ href: PAGE_PATHS.ANALYSIS, label: 'Analiz' },
];

export function Header({
	isOpen,
	onToggle,
	setTheme,
	sidebarAnimationRef,
	sidebarAnimationSrc,
}: HeaderProps) {
	const { pathname } = useLocation();
	const { width } = useWindowSize();
	const isAdminPage =
		pathname === PAGE_PATHS.ADMIN ||
		pathname.startsWith(PAGE_PATHS.ADMIN + '/');
	return (
		<header className='w-full min-w-0'>
			<div
				className={`${isAdminPage ? 'min-h-15 flex-wrap py-2 sm:flex-nowrap lg:min-h-20' : 'h-15 lg:h-20'} flex w-full items-center justify-between gap-2 border-b-2 border-border bg-header-bg px-4 sm:px-6 lg:px-8`}
			>
				<div
					className={`flex min-w-0 items-center gap-2 sm:gap-3 lg:gap-4 ${isAdminPage ? 'w-full sm:w-auto sm:flex-1' : ''}`}
				>
					<button
						onClick={onToggle}
						className='h-5 w-5 shrink-0 sm:h-7 sm:w-7 lg:h-10 lg:w-10'
						aria-label='Toggle menu'
					>
						<Lottie
							src={sidebarAnimationSrc}
							loop={false}
							autoplay={false}
							lottieRef={sidebarAnimationRef}
							className={`h-full w-full bg-header-bg ${isOpen ? 'rotate-0' : 'rotate-180'}`}
						/>
					</button>
					<a
						href={PAGE_PATHS.HOME}
						className={`${isAdminPage ? 'hidden xl:flex' : 'hidden sm:flex'} items-center gap-2 whitespace-nowrap font-bold text-heading-text lg:text-lg ${isOpen ? 'lg:hidden' : ''}`}
					>
						<img
							src={LOGO.url}
							alt='GLOBAL ÇÖPÇÜ'
							className='h-7 w-7 lg:h-9 lg:w-9'
						/>
						<span className='lg:hidden xl:inline'>GLOBAL ÇÖPÇÜ</span>
					</a>
					{!isAdminPage && (
						<a
							href={PAGE_PATHS.MOTHERBOARDS}
							aria-current={
								pathname === PAGE_PATHS.MOTHERBOARDS ? 'page' : undefined
							}
							className={`${HEADER_LINK_TEXT} board-header-link inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border px-2 py-2 font-medium hover:bg-button-hover-bg sm:px-3 ${pathname === PAGE_PATHS.MOTHERBOARDS ? 'bg-button-bg' : 'opacity-80'}`}
						>
							<CircuitBoard size={18} aria-hidden />
							<span className='relative'>
								Anakartlar
								<span aria-hidden='true' className='board-shimmer'>
									Anakartlar
								</span>
							</span>
						</a>
					)}
					<nav
						aria-label={isAdminPage ? 'Yönetim sayfaları' : 'Site sayfaları'}
						className={
							isAdminPage
								? 'flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto sm:gap-1'
								: `hidden items-center gap-1 ${isOpen ? '' : 'lg:flex'}`
						}
					>
						{isAdminPage
							? ADMIN_LINKS.map((link) => (
									<NavLink
										key={link.href}
										to={link.href}
										end
										className={({ isActive }) =>
											`shrink-0 whitespace-nowrap rounded-lg px-1.5 py-2 text-xs font-medium text-text sm:px-2 sm:text-sm ${isActive ? 'bg-text text-bg!' : 'hover:bg-button-hover-bg'}`
										}
									>
										{link.label}
									</NavLink>
								))
							: NAV_LINKS.map((link) => (
									<a
										key={link.href}
										href={link.href}
										aria-current={pathname === link.href ? 'page' : undefined}
										className={`${HEADER_LINK_TEXT} rounded-xl px-3 py-1.5 transition-colors hover:bg-button-hover-bg dark:hover:bg-button-bg ${pathname === link.href ? 'bg-button-bg font-medium' : 'opacity-80'}`}
									>
										{link.label}
									</a>
								))}
					</nav>
				</div>
				<div
					className={`flex min-w-0 items-center gap-1 md:gap-2 ${isAdminPage ? 'w-full justify-start sm:w-auto sm:justify-end' : ''}`}
				>
					{isAdminPage && <AdminHeaderBalance />}
					{(!isAdminPage || width >= 640) && (
						<div
							className={
								isAdminPage
									? 'hidden shrink-0 items-center gap-1 sm:flex md:gap-2'
									: 'flex shrink-0 items-center gap-1 md:gap-2'
							}
						>
							<ThemeToggle setTheme={setTheme} />
							{isAdminPage ? (
								<AdminLogoutButton />
							) : (
								<a
									className='flex items-center gap-1 hover:animate-hoverFloatUp md:gap-2'
									href={whatsappUrl}
									aria-label='WhatsApp üzerinden iletişime geçin'
									data-umami-event='whatsapp-click'
									data-umami-event-location='header'
								>
									<span
										className={`${HEADER_LINK_TEXT} hidden md:inline lg:hidden 2xl:inline`}
									>
										Bizimle İletişime geçin!
									</span>
									<div className='h-7 w-7 lg:h-12 lg:w-12'>
										<WhatsappIcon className='h-full w-full shrink-0' />
									</div>
								</a>
							)}
						</div>
					)}
				</div>
			</div>
		</header>
	);
}
