import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { displayName } from '../../app/displayName';
import { PageHeader } from '../../app/PageHeader';
import { PersonMenu } from '../../app/PersonMenu';
import { PhotoStage } from '../../app/PhotoStage';
import { ShareButtons } from '../../app/ShareButtons';
import { Shell } from '../../app/Shell';
import { useOptions, type Options } from '../../app/useOptions';
import { usePhotoUrl } from '../../app/usePhotoUrl';
import { useProducts } from '../../app/useProducts';
import { YOU_ID } from '../../domain/people';
import { sameIds, totalCents } from '../../domain/picks';
import type { Product } from '../../domain/types';
import { formatPrice } from '../../i18n/format';
import type { TryOnResult } from '../../state/appData';
import { useApp } from '../../state/store';
import { startThreadFromProducts, withProduct, type OutfitMessage } from '../../state/thread';
import { useTryOn } from '../../state/useTryOn';
import { Button } from '../../ui/Button';
import { LoadState } from '../../ui/LoadState';
import { OutfitItemsSheet } from '../../ui/OutfitItemsSheet';
import { ProductThumb } from '../../ui/ProductThumb';
import { showToast } from '../../ui/Toast';
import { Sweep } from '../try-on/Sweep';

export function ResultPage() {
  const result = useApp((s) => s.result);
  return result ? <Result result={result} /> : null;
}

/** The outfit of the chat, if these clothes are still that outfit. */
function outfitInChat({ fromChat, productIds }: TryOnResult): OutfitMessage | null {
  const last = useApp.getState().thread?.messages.findLast((m): m is OutfitMessage => m.kind === 'outfit');
  return fromChat && last && sameIds(last.outfit.products.map((p) => p.id), productIds) ? last : null;
}

function Result({ result }: { result: TryOnResult }) {
  const { t, i18n } = useTranslation(['tryOn', 'common']);
  const { t: common } = useTranslation();
  const navigate = useNavigate();
  const person = useApp((s) => s.people.find((p) => p.id === result.personId));
  const [showAfter, setShowAfter] = useState(true);
  const [listOpen, setListOpen] = useState(false);
  /** The options that were asked for: their products need not be loaded again. */
  const [known, setKnown] = useState<Product[]>([]);
  /** The product that is being put on. */
  const [next, setNext] = useState<Product | null>(null);
  const tryOn = useTryOn();
  const loaded = useProducts(result.productIds, known);
  const products = loaded.data;
  // The photo before stays the same when an item changes, so it stands for this try-on.
  const found = useOptions(result.beforeId, products);
  const busy = tryOn.state === 'generating';
  const afterUrl = usePhotoUrl(result.imageId);

  const change = async (old: Product, product: Product) => {
    setShowAfter(true);
    tryOn.cancel();
    setNext(null);
    if (product.id === old.id) return;
    setNext(product);
    setKnown((k) => [...k, product]);
    const inChat = outfitInChat(result);
    const { beforeId: photoId, personId, fromChat } = result;
    const end = await tryOn.run({ photoId, personId, fromChat, productIds: result.productIds.map((id) => (id === old.id ? product.id : id)) });
    if (end === 'cancelled') return;
    setNext(null);
    if (end === 'failed') return showToast(t('changeFailed'));
    // It is one outfit, so it changes everywhere.
    const { thread, setThread, swapPick } = useApp.getState();
    swapPick(old.id, product.id);
    if (thread && inChat) setThread(withProduct(thread, inChat.id, old.id, product));
  };

  const isYou = person?.id === YOU_ID;
  const name = person ? displayName(person, common) : '';
  const title = isYou ? t('common:title.result') : person ? t('common:title.resultOn', { name }) : t('common:title.resultOther');
  const alt = showAfter
    ? isYou
      ? t('youDressed')
      : person
        ? t('personDressed', { name })
        : t('photoAfter')
    : isYou
      ? t('yourPhoto')
      : person
        ? t('photoOf', { name })
        : t('photoBefore');

  return (
    <Shell
      nav={false}
      header={
        <PageHeader
          title={title}
          back="/try-on"
          right={
            <>
              {products && (
                <div data-testid="total" className="text-lg/6 font-semibold">
                  {formatPrice(totalCents(products), i18n.language)}
                </div>
              )}
              <PersonMenu />
            </>
          }
        />
      }
      bar={
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              disabled={!products}
              onClick={() => {
                startThreadFromProducts(products!);
                void navigate('/chat/current');
              }}
            >
              {t('changeInChat')}
            </Button>
            <Button look="primary" disabled={!products} onClick={() => (outfitInChat(result) ? void navigate('/catalog/outfit') : setListOpen(true))}>
              {t('viewItems')}
            </Button>
          </div>
          <p className="text-center text-sm/[19px] text-muted">{t('preview')}</p>
        </>
      }
    >
      <PhotoStage
        photoId={showAfter ? result.imageId : result.beforeId}
        alt={alt}
        title={title}
        className="h-[clamp(320px,calc(100svh-230px),500px)] shrink-0"
        over={
          <>
            {busy && <Sweep atOnce />}
            <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 rounded-full bg-surface">
              {[false, true].map((after) => (
                <button
                  key={String(after)}
                  type="button"
                  aria-pressed={showAfter === after}
                  onClick={() => setShowAfter(after)}
                  className={`pill-36 rounded-full px-4 text-[15px] font-semibold whitespace-nowrap ${showAfter === after ? 'bg-primary text-on-primary' : ''}`}
                >
                  {t(after ? 'after' : 'before')}
                </button>
              ))}
            </div>
          </>
        }
      />
      {products && <ShareButtons title={t('common:share.myOutfit')} products={products} photoUrl={afterUrl} />}
      <span role="status" className="sr-only">
        {busy && t('puttingOn')}
      </span>
      {(loaded.state === 'error' || found.state === 'error') && <LoadState state="error" onRetry={loaded.state === 'error' ? loaded.retry : found.retry} />}
      {products && found.data && (
        <OtherOptions {...found.data} chosenId={(next ?? products[found.data.place]!).id} onChoose={(p) => void change(products[found.data!.place]!, p)} />
      )}
      {products && listOpen && (
        <OutfitItemsSheet outfit={{ id: 'result', title, note: null, audience: null, products }} highlightId={null} onClose={() => setListOpen(false)} />
      )}
    </Shell>
  );
}

function OtherOptions({ options, chosenId, onChoose }: Options & { chosenId: string; onChoose(product: Product): void }) {
  const { t, i18n } = useTranslation('tryOn');
  return (
    <section role="group" aria-labelledby="other" className="flex flex-col gap-2.5">
      <h2 id="other" className="text-[17px]/[23px] font-semibold">
        {t(`other.${options[0]!.category}`)}
      </h2>
      <div className="grid grid-cols-3 gap-2.5">
        {options.map((p) => (
          <button
            key={p.id}
            type="button"
            aria-pressed={p.id === chosenId}
            onClick={() => onChoose(p)}
            className={`flex h-21 items-center justify-center gap-2.5 rounded-[20px] bg-surface px-2.5 text-[15px] font-medium ${
              p.id === chosenId ? 'inset-ring-3 inset-ring-primary' : ''
            }`}
          >
            <ProductThumb product={p} size={{ w: 44, h: 70 }} />
            <span className="sr-only">{p.name}</span>
            {formatPrice(p.priceCents, i18n.language)}
          </button>
        ))}
      </div>
    </section>
  );
}
