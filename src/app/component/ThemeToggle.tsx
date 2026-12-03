import {
	useCallback,
	useEffect,
	useRef,
	useState,
	type Dispatch,
	type SetStateAction,
} from 'react';
import { Lottie, type LottieHandle } from 'lottie-react';
import toggleThemeAnimation from '../assets/icons/DarkLightInteractiveToggle.json';
import { useTheme, type Theme } from '../hooks/useTheme';
import logger from '../util/logger';

const TARGET_DURATION_THEME_ANIMATION = 0.9;
const FRAME_RATE = 60;
export function ThemeToggle({
	setTheme,
}: {
	setTheme: Dispatch<SetStateAction<Theme>>;
}) {
	const { theme } = useTheme();
	const [initialTheme] = useState(theme);
	const lottieThemeRef = useRef<LottieHandle>(null);
	const isAnimatingRef = useRef(false);
	const onCompleteRef = useRef<(() => void) | null>(null);

	const handleTheme = useCallback(() => {
		logger.debug(
			{ isAnimating: isAnimatingRef.current },
			'[handleTheme] called',
		);

		if (isAnimatingRef.current) {
			logger.debug('[handleTheme] bailing early animation already in progress');
			return;
		}

		const anim = lottieThemeRef.current?.animationItem;
		if (!anim) {
			logger.debug('[handleTheme] no animationItem found on lottieThemeRef');

			return;
		}

		isAnimatingRef.current = true;

		const segmentLength = 90;
		const speed = segmentLength / FRAME_RATE / TARGET_DURATION_THEME_ANIMATION;
		anim.setSpeed(speed);
		logger.debug(
			{ speed, FRAME_RATE, TARGET_DURATION_THEME_ANIMATION },
			'[handleTheme] setting speed',
		);

		const onComplete = () => {
			logger.debug(
				'[handleTheme] animation complete, resetting isAnimatingRef',
			);
			isAnimatingRef.current = false;
			onCompleteRef.current?.();
		};
		// Keep cleanup bound to the animation that owns the listener. Lottie
		// replaces its imperative handle when the animation finishes loading.
		onCompleteRef.current = () => {
			anim.removeEventListener('complete', onComplete);
			onCompleteRef.current = null;
		};
		anim.addEventListener('complete', onComplete);

		if (theme === 'dark') {
			anim.playSegments([91, 180], true);
		} else {
			anim.playSegments([0, 90], true);
		}

		setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
	}, [theme, setTheme]);

	// Cleanup on unmount
	useEffect(() => {
		logger.debug('[cleanup effect] mounted');
		return () => {
			onCompleteRef.current?.();
			isAnimatingRef.current = false;
		};
	}, []);

	useEffect(() => {
		logger.debug({ theme: initialTheme }, '[setup effect] running');

		let cancelled = false;
		let rafId: number | undefined;
		let removeLoadedListener: (() => void) | undefined;

		const trySetup = () => {
			if (cancelled) return;

			const anim = lottieThemeRef.current?.animationItem;

			if (!anim) {
				logger.debug('[setup effect] no animationItem yet, retrying');

				rafId = requestAnimationFrame(trySetup);
				return;
			}
			logger.debug(
				{ totalFrames: anim.totalFrames },
				'[setup effect] animationItem found',
			);

			const doSetup = () => {
				if (cancelled) return;
				removeLoadedListener?.();
				const frame = initialTheme === 'dark' ? 90 : 0;
				logger.debug({ frame }, '[setup effect] goToAndStop');
				anim.goToAndStop(frame, true);
			};

			if (anim.totalFrames > 0) {
				doSetup();
			} else {
				logger.debug('[setup effect] totalFrames is 0, waiting for DOMLoaded');
				removeLoadedListener = () =>
					anim.removeEventListener('DOMLoaded', doSetup);
				anim.addEventListener('DOMLoaded', doSetup);
			}
		};

		trySetup();

		return () => {
			logger.debug('[setup effect] cleanup, cancelling rAF loop');
			cancelled = true;
			if (rafId !== undefined) cancelAnimationFrame(rafId);
			removeLoadedListener?.();
		};
	}, [initialTheme]);

	return (
		<button
			type='button'
			onClick={handleTheme}
			className='flex h-11 w-14 shrink-0 items-center justify-center sm:w-16'
			aria-label='Temayı değiştir'
		>
			<Lottie
				src={toggleThemeAnimation}
				loop={false}
				autoplay={false}
				lottieRef={lottieThemeRef}
				className='w-full h-full'
			/>
		</button>
	);
}
