import { CustomerHero } from './component/CustomerHero';
import { useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router';
import { useLogin } from './hooks/api/endpoints/useAuth';
import { loginSchema } from './schemas/auth.schema';
import { PAGE_PATHS } from './constants/pagePaths.constant';

export function LoginPage() {
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [formError, setFormError] = useState<string | null>(null);
	const navigate = useNavigate();
	const { mutate, isPending, error } = useLogin();

	function handleSubmit(e: ChangeEvent) {
		e.preventDefault();
		const result = loginSchema.safeParse({ email, password });
		if (!result.success) {
			setFormError(result.error.issues[0].message);
			return;
		}
		setFormError(null);
		mutate(result.data, { onSuccess: () => navigate(PAGE_PATHS.ADMIN) });
	}

	return (
		<div className='gc-wrap gc-page'>
			<CustomerHero
				label='Global Çöpçü'
				title='Yönetici girişi'
				description='Devam etmek için e-posta adresinizi ve şifrenizi girin.'
			/>
			<form onSubmit={handleSubmit} className='gc-paper gc-login'>
				<label className='flex flex-col gap-1 text-sm'>
					E-posta
					<input
						type='email'
						required
						autoComplete='username'
						value={email}
						onChange={(e) => setEmail(e.target.value)}
						className='rounded-xl border-2 border-border bg-transparent px-3 py-2 outline-none focus:bg-button-focus-bg'
					/>
				</label>

				<label className='flex flex-col gap-1 text-sm'>
					Şifre
					<input
						type='password'
						required
						autoComplete='current-password'
						value={password}
						onChange={(e) => setPassword(e.target.value)}
						className='rounded-xl border-2 border-border bg-transparent px-3 py-2 outline-none focus:bg-button-focus-bg'
					/>
				</label>

				{(formError || error) && (
					<p className='text-sm text-red-500'>{formError ?? error?.message}</p>
				)}

				<button
					type='submit'
					disabled={isPending}
					className='gc-action disabled:opacity-50'
				>
					{isPending ? 'Giriş yapılıyor...' : 'Giriş yap'}
				</button>
			</form>
		</div>
	);
}
