import { LogOut } from 'lucide-react';
import { useLogout } from '../../hooks/api/endpoints/useAuth';

export function AdminLogoutButton() {
	const logout = useLogout();
	return (
		<button
			type='button'
			onClick={() => logout.mutate()}
			disabled={logout.isPending}
			aria-label={logout.isPending ? 'Çıkış yapılıyor...' : 'Çıkış yap'}
			title='Çıkış yap'
			className='flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border text-text hover:bg-button-hover-bg disabled:opacity-50'
		>
			<LogOut size={18} aria-hidden />
		</button>
	);
}
