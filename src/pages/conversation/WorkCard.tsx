import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Outfit } from '../../domain/types';
import type { StepState } from '../../state/appData';
import type { WorkMessage } from '../../state/thread';
import { Icon } from '../../ui/Icon';
import { ProductThumb } from '../../ui/ProductThumb';

const HEAD = { running: 'working', done: 'ready', failed: 'failed' } as const;

/** What the stylist is doing. outfit: the finished one, for its small pictures. */
export function WorkCard({ work, outfit }: { work: WorkMessage; outfit: Outfit | null }) {
  const { t } = useTranslation('chat');
  const [open, setOpen] = useState(true);
  return (
    <section className="relative flex flex-col gap-2.5 rounded-[4px_20px_20px_20px] border border-line bg-sheet px-4 pt-1.5 pb-4">
      {/* Announced from here: inside the button it would take the button's name away. */}
      <span role="status" className="sr-only">
        {t(HEAD[work.status])}
      </span>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex min-h-13 items-center justify-between gap-3 text-left text-[19px]/[25px] font-semibold"
      >
        {t(HEAD[work.status])}
        <Icon name="chevronDown" size={20} className={`shrink-0 text-muted transition-transform duration-200 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <ol className="flex flex-col gap-4">
          {work.steps.map((s) => (
            <li
              key={s.step}
              aria-current={s.status === 'active' ? 'step' : undefined}
              className={`grid grid-cols-[28px_minmax(0,1fr)] gap-3 transition-opacity duration-250 motion-reduce:transition-none ${s.status === 'waiting' ? 'opacity-78' : ''}`}
            >
              <div className="grid size-7 place-items-center">
                <StepMark status={s.status} />
              </div>
              <div className="flex flex-col gap-0.5">
                <div className="text-[17px]/7 font-medium">{t(`step.${s.step}`)}</div>
                {/* Keeps its line before the text is there, so the card does not grow at every step. */}
                <div className="min-h-[21px] text-[15px]/[21px] text-muted">{s.detail}</div>
                {s.swatches.length > 0 && (
                  <div className="mt-1.5 flex gap-[7px]">
                    {s.swatches.map((color) => (
                      <span key={color} className="box-border size-[26px] rounded-full border border-[#63636c]" style={{ background: color }} />
                    ))}
                  </div>
                )}
                {s.step === 4 && s.status === 'done' && outfit && (
                  <div className="mt-2 flex flex-wrap gap-[7px]">
                    {outfit.products.map((p) => (
                      <span key={p.id} className="grid h-[58px] w-[46px] place-items-center rounded-[9px] bg-photo">
                        <ProductThumb product={p} size={{ w: 36, h: 50 }} />
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function StepMark({ status }: { status: StepState['status'] }) {
  if (status === 'done')
    return (
      <span className="grid size-7 place-items-center rounded-full bg-[#3e3e46] text-white">
        <Icon name="check" size={17} stroke={2.6} />
      </span>
    );
  if (status === 'active') return <Icon name="spinner" stroke={2.4} className="motion-safe:animate-spin" />;
  return <span className="box-border size-6 rounded-full border-2 border-[#63636c]" />;
}
