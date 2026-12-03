import { useEffect, type RefObject } from 'react';
import { useLocation } from 'react-router';

export function useHashPanelFocus(
	id: string,
	ref: RefObject<HTMLDetailsElement | null>,
	onOpen?: (open: boolean) => void,
) {
	const location = useLocation();
	useEffect(() => {
		if (location.hash !== '#' + id || !ref.current) return;
		ref.current.open = true;
		onOpen?.(true);
		const frame = requestAnimationFrame(() => {
			ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
			ref.current?.focus({ preventScroll: true });
		});
		return () => cancelAnimationFrame(frame);
	}, [id, location.hash, location.key, ref, onOpen]);
}
