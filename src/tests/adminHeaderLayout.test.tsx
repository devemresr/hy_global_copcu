import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Layout } from '../app/component/Layout';
import { PAGE_PATHS } from '../app/constants/pagePaths.constant';

const viewport = vi.hoisted(() => ({ width: 768 }));
vi.mock('../app/hooks/useWindowSize', () => ({
	useWindowSize: () => ({ width: viewport.width, height: 800 }),
}));
vi.mock('lottie-react', () => ({ Lottie: () => null }));
vi.mock('../app/component/ThemeToggle', () => ({
	ThemeToggle: () => <button aria-label='Temayı değiştir'>Tema</button>,
}));
vi.mock('../app/component/admin/AdminLogoutButton', () => ({
	AdminLogoutButton: () => <button aria-label='Çıkış yap'>Çıkış</button>,
}));
vi.mock('../app/component/admin/AdminHeaderBalance', () => ({
	AdminHeaderBalance: () => <div data-balance>Bakiye</div>,
}));
vi.mock('../app/component/Footer', () => ({ default: () => null }));
vi.mock('../app/component/RouteErrorBoundary', () => ({
	RouteErrorBoundary: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock('../app/assets/photos/photos', () => ({ LOGO: { url: 'logo.svg' } }));
vi.mock('../app/assets/icons/icons8-whatsapp.svg?react', () => ({
	default: () => null,
}));
vi.mock('../app/assets/icons/icons8-cancel.svg?react', () => ({
	default: () => null,
}));
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
let root: Root;
let container: HTMLDivElement;
afterEach(() => {
	act(() => root.unmount());
	container.remove();
});
function mount(width: number) {
	viewport.width = width;
	container = document.createElement('div');
	document.body.append(container);
	root = createRoot(container);
	act(() =>
		root.render(
			<MemoryRouter initialEntries={[PAGE_PATHS.ADMIN]}>
				<Layout>
					<p>Admin</p>
				</Layout>
			</MemoryRouter>,
		),
	);
}
describe('admin header controls', () => {
	it.each([640, 768, 1024])(
		'keeps balance, theme and logout together at %ipx',
		(width) => {
			mount(width);
			const header = container.querySelector('header')!;
			const balance = header.querySelector('[data-balance]')!;
			expect(
				balance.parentElement?.querySelector('[aria-label="Temayı değiştir"]'),
			).not.toBeNull();
			expect(
				balance.parentElement?.querySelector('[aria-label="Çıkış yap"]'),
			).not.toBeNull();
			expect(
				container.querySelector('aside [aria-label="Çıkış yap"]'),
			).toBeNull();
			const nav = header.querySelector('nav')!;
			expect(nav.querySelectorAll('a')).toHaveLength(6);
			expect(
				nav.parentElement?.querySelector('[aria-label="Toggle menu"]'),
			).not.toBeNull();
		},
	);
	it.each([375, 639])(
		'moves theme and logout to the sidebar bottom at %ipx',
		(width) => {
			mount(width);
			const header = container.querySelector('header')!;
			expect(header.querySelector('[data-balance]')).not.toBeNull();
			expect(header.querySelector('[aria-label="Temayı değiştir"]')).toBeNull();
			expect(header.querySelector('[aria-label="Çıkış yap"]')).toBeNull();
			act(() =>
				header
					.querySelector<HTMLButtonElement>('[aria-label="Toggle menu"]')!
					.click(),
			);
			const footer = container.querySelector('aside')!.lastElementChild!;
			expect(
				footer.querySelector('[aria-label="Temayı değiştir"]'),
			).not.toBeNull();
			expect(footer.querySelector('[aria-label="Çıkış yap"]')).not.toBeNull();
		},
	);
});
