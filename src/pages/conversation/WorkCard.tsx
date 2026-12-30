import { useTranslation } from 'react-i18next';
import type { WorkMessage } from '../../state/thread';
import { Icon } from '../../ui/Icon';

/** What the stylist is doing now, in one short row. */
export function WorkCard({ work }: { work: WorkMessage }) {
  const { t } = useTranslation('chat');
  if (work.status === 'failed') return <p className="rounded-[22px] bg-surface px-4 py-3 text-base font-medium">{t('failed')}</p>;
  const now = work.steps.findLast((s) => s.status !== 'waiting') ?? work.steps[0]!;
  return (
    <div className="flex items-center gap-3 rounded-[22px] bg-surface px-4 py-3">
      <Icon name="spinner" stroke={2.4} className="shrink-0 motion-safe:animate-spin" />
      <div className="min-w-0 flex-1">
        <div className="text-base/6 font-medium">{t(`step.${now.step}`)}</div>
        {/* Keeps its line before the text is there, so the row does not grow. */}
        <div className="min-h-5 text-sm/5 text-muted">{now.detail}</div>
      </div>
      <div className="flex shrink-0 gap-1">
        {now.swatches.map((color) => (
          <span key={color} className="box-border size-5 rounded-full border border-muted" style={{ background: color }} />
        ))}
      </div>
    </div>
  );
}
