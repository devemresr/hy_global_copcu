import { Link } from 'react-router';
import { PAGE_PATHS } from '../../constants/pagePaths.constant';

export function ScheduleAnalysisLink({ analysisUrl }: { analysisUrl: string }) {
	const search = new URLSearchParams({ scheduleAnalysisUrl: analysisUrl });
	return (
		<p className='text-sm text-text/75'>
			Seçilen filtrelere göre düzenli rapor almak için{' '}
			<Link
				className='font-medium underline underline-offset-2'
				to={`${PAGE_PATHS.ADMIN}?${search}#report-schedules`}
			>
				buraya tıklayın
			</Link>
			.
		</p>
	);
}
