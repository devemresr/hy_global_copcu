import CancelIcon from '../assets/icons/icons8-cancel.svg?react';
import '../App.css';
import { PAGE_PATHS } from '../constants/pagePaths.constant';
import type { ReactNode } from 'react';

export type sideBarDisplayMode = 'push' | 'overlay';
interface SidebarProps {
	isOpen: boolean;
	mode: sideBarDisplayMode;
	onClose: () => void;
	mobileAdminActions?: ReactNode;
}

export function Sidebar({
	isOpen,
	mode,
	onClose,
	mobileAdminActions,
}: SidebarProps) {
	if (mode === 'push') {
		// Sticky at viewport height so it covers the screen at any scroll
		// position, instead of ending after the first screenful. Contents keep
		// a fixed w-64 so nothing reflows while the width animates to 0.
		return (
			<aside
				inert={!isOpen}
				className={`bg-sidebar-bg sticky top-0 h-screen self-start shrink-0 overflow-hidden transition-all duration-600 ease-in-out flex flex-col
          ${isOpen ? 'w-64' : 'w-0'}`}
			>
				<div className='flex w-64 justify-between p-4 items-center'>
					<a
						className='text-heading-text font-bold block whitespace-nowrap'
						href={PAGE_PATHS.HOME}
					>
						GLOBAL ÇÖPÇÜ
					</a>
					<button className='text-text h-8 w-8 ' onClick={onClose}>
						<CancelIcon className='w-full h-full' />
					</button>
				</div>

				<nav className='flex flex-col px-4 py-2 gap-4 text-text w-64'>
					<a href={PAGE_PATHS.PRICING}>Fiyatlandırma</a>
					<a href={PAGE_PATHS.INFO}>Kaynaklar</a>
					<a href={PAGE_PATHS.ABOUT}>Hakkımızda</a>
				</nav>
			</aside>
		);
	}

	return (
		<>
			<div
				onClick={onClose}
				className={`fixed inset-0 bg-black/50 z-40 transition-opacity duration-600
          ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
			/>
			<aside
				inert={!isOpen}
				className={`fixed top-0 left-0 h-dvh w-64 overflow-y-auto bg-sidebar-bg z-50 shadow-xl
          transform transition-transform duration-600 ease-in-out flex flex-col
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
			>
				<div className='flex justify-between p-4 items-center'>
					<a
						className='text-heading-text font-bold block whitespace-nowrap'
						href={PAGE_PATHS.HOME}
					>
						GLOBAL ÇÖPÇÜ
					</a>
					<button className='text-text h-8 w-8' onClick={onClose}>
						<CancelIcon className='w-full h-full' />
					</button>
				</div>

				<nav className='flex flex-col px-4 py-2 gap-4 text-text'>
					<a href={PAGE_PATHS.PRICING}>Fiyatlandırma</a>
					<a href={PAGE_PATHS.INFO}>Kaynaklar</a>
					<a href={PAGE_PATHS.ABOUT}>Hakkımızda</a>
				</nav>
				{mobileAdminActions && (
					<div className='mt-auto flex shrink-0 items-center justify-between gap-3 border-t border-border p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:hidden'>
						{mobileAdminActions}
					</div>
				)}
			</aside>
		</>
	);
}
