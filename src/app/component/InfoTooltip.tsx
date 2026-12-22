import {
	useEffect,
	useId,
	useLayoutEffect,
	useRef,
	useState,
	type ReactNode,
	type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { Info } from 'lucide-react';

export function HintBox({
	anchor,
	label,
	id,
	children,
	onDismiss,
	reminder = false,
}: {
	anchor: RefObject<HTMLButtonElement | null>;
	label: string;
	id?: string;
	children: ReactNode;
	onDismiss: () => void;
	reminder?: boolean;
}) {
	const popup = useRef<HTMLDivElement>(null);
	useLayoutEffect(() => {
		const box = popup.current;
		const button = anchor.current;
		if (!box || !button) return;
		function place() {
			if (!box || !button) return;
			const rect = button.getBoundingClientRect();
			const { width, height } = box.getBoundingClientRect();
			const gap = 8;
			const above = rect.top - height - gap;
			const below = rect.bottom + gap;
			const useAbove =
				above >= gap && (reminder || below + height > window.innerHeight - gap);
			const left = Math.max(
				gap,
				Math.min(
					reminder ? rect.right - width : rect.left,
					window.innerWidth - width - gap,
				),
			);
			box.style.left = left + 'px';
			if (reminder) {
				const center = rect.left + rect.width / 2 - left;
				box.style.setProperty(
					'--tip-x',
					Math.max(12, Math.min(center, width - 12)) + 'px',
				);
				box.style.setProperty('--tip-y', useAbove ? '100%' : '0%');
				box.style.setProperty('--tip-angle', useAbove ? '45deg' : '225deg');
			}
			box.style.top =
				Math.max(
					gap,
					Math.min(useAbove ? above : below, window.innerHeight - height - gap),
				) + 'px';
		}
		place();
		if (typeof ResizeObserver === 'undefined') return;
		const observer = new ResizeObserver(place);
		observer.observe(box);
		return () => observer.disconnect();
	}, [anchor, reminder]);
	useEffect(() => {
		function closeOutside(event: PointerEvent) {
			if (
				!popup.current?.contains(event.target as Node) &&
				!anchor.current?.contains(event.target as Node)
			)
				onDismiss();
		}
		function closeOnEscape(event: KeyboardEvent) {
			if (event.key === 'Escape') {
				onDismiss();
				if (!reminder) anchor.current?.focus();
			}
		}
		function closeOnScroll(event: Event) {
			if (!popup.current?.contains(event.target as Node)) onDismiss();
		}
		document.addEventListener('pointerdown', closeOutside);
		document.addEventListener('keydown', closeOnEscape);
		window.addEventListener('scroll', closeOnScroll, true);
		window.addEventListener('resize', onDismiss);
		return () => {
			document.removeEventListener('pointerdown', closeOutside);
			document.removeEventListener('keydown', closeOnEscape);
			window.removeEventListener('scroll', closeOnScroll, true);
			window.removeEventListener('resize', onDismiss);
		};
	}, [anchor, onDismiss, reminder]);
	return createPortal(
		<div
			ref={popup}
			id={id}
			role={reminder ? 'status' : 'dialog'}
			aria-label={label}
			onClick={(event) => {
				if ((event.target as HTMLElement).closest('a')) onDismiss();
			}}
			className='fixed left-0 top-0 z-[9999] w-max max-w-[min(18rem,calc(100vw_-_1rem))] rounded-lg border border-border bg-modal-bg text-xs font-normal leading-relaxed text-text shadow-lg [overflow-wrap:anywhere]'
		>
			<div className='max-h-[calc(100dvh_-_1rem)] overflow-auto px-2.5 py-2'>
				{children}
			</div>
			{reminder && (
				<span
					aria-hidden
					className='pointer-events-none absolute size-2.5 border-b border-r border-border bg-modal-bg'
					style={{
						left: 'var(--tip-x)',
						top: 'var(--tip-y)',
						transform: 'translate(-50%, -50%) rotate(var(--tip-angle))',
					}}
				/>
			)}
		</div>,
		document.body,
	);
}

export function InfoTooltip({
	label,
	popupLabel = label,
	children,
}: {
	label: string;
	popupLabel?: string;
	children: ReactNode;
}) {
	const id = useId();
	const trigger = useRef<HTMLButtonElement>(null);
	const [open, setOpen] = useState(false);
	return (
		<>
			<button
				ref={trigger}
				type='button'
				aria-label={label}
				aria-expanded={open}
				aria-controls={open ? id : undefined}
				className='inline-flex shrink-0 rounded p-0.5 text-current hover:bg-text/10 focus-visible:outline-2'
				onClick={() => setOpen(!open)}
			>
				<Info size={15} aria-hidden />
			</button>
			{open && (
				<HintBox
					id={id}
					label={popupLabel}
					anchor={trigger}
					onDismiss={() => setOpen(false)}
				>
					{children}
				</HintBox>
			)}
		</>
	);
}
