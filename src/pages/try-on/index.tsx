import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useNavigationType } from 'react-router';
import { useApi } from '../../api/client';
import { displayName } from '../../app/displayName';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';
import { useLoad } from '../../app/useLoad';
import { YOU_ID } from '../../domain/people';
import { sameIds } from '../../domain/picks';
import type { Product } from '../../domain/types';
import { PhotoBlock } from '../../photo/PhotoBlock';
import { usePhotoFile } from '../../photo/usePhotoFile';
import { useApp } from '../../state/store';
import { currentOutfit } from '../../state/thread';
import { useTryOn } from '../../state/useTryOn';
import { putPhoto } from '../../storage/db';
import { Button, LinkButton } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { LoadState } from '../../ui/LoadState';
import { ClothesList } from './ClothesList';
import { Generating } from './Generating';
import { WhoPicker } from './WhoPicker';

/** Length of the reveal in the design. */
const REVEAL_MS = 560;

export function TryOnPage() {
  const { t } = useTranslation(['tryOn', 'common']);
  const { t: common } = useTranslation();
  const navigate = useNavigate();
  const { people, activePersonId, setActivePerson, updatePerson, picks, togglePick } = useApp();
  const person = people.find((p) => p.id === activePersonId)!;
  const other = useOtherPhoto(activePersonId);
  const clothes = useProducts(picks);
  const tryOn = useTryOn(() => void navigate('/try-on/result'), REVEAL_MS);
  /** People who got a photo here. Their photo block stays, so that the photo can be changed. */
  const [added, setAdded] = useState<string[]>([]);

  const photoId = other.chosen ? other.photoId : person.photoId;
  const products = clothes.data;
  const isYou = person.id === YOU_ID;

  const generate = () => {
    if (!photoId || !products?.length) return;
    const productIds = products.map((p) => p.id);
    const inChat = currentOutfit(useApp.getState().thread)?.products.map((p) => p.id) ?? [];
    tryOn.run({ photoId, productIds, personId: other.chosen ? null : person.id, fromChat: sameIds(productIds, inChat) });
  };

  return (
    <Shell
      nav={false}
      header={<PageHeader title={t('common:title.tryOn')} back="/" />}
      bar={
        <>
          {tryOn.state === 'error' && (
            <div role="alert" className="grid grid-cols-[24px_minmax(0,1fr)] gap-3 rounded-[14px] border border-[#8a4650] bg-[#2c181b] px-3.5 py-3 text-base/[22px] text-[#ffdfe2]">
              <Icon name="warning" size={22} className="mt-px" />
              {t('failed')}
            </div>
          )}
          {products?.length === 0 ? (
            <LinkButton look="primary" to="/catalog">
              {t('pickClothes')}
            </LinkButton>
          ) : photoId ? (
            <Button look="primary" onClick={generate} disabled={!products}>
              <Icon name="wand" size={20} />
              {t(tryOn.state === 'error' ? 'common:tryAgain' : 'generate')}
            </Button>
          ) : (
            <Button look="primary" disabled>
              {t(isYou ? 'addYourPhoto' : 'addPhoto')}
            </Button>
          )}
          <p className="text-center text-sm/[19px] text-muted">{t('preview')}</p>
        </>
      }
    >
      <WhoPicker
        people={people}
        chosenId={other.chosen ? null : person.id}
        otherPhotoId={other.photoId}
        onPerson={(id) => {
          tryOn.cancel();
          other.leave();
          setActivePerson(id);
        }}
        onOther={() => {
          tryOn.cancel();
          other.choose();
        }}
      />
      {other.field}
      {!other.chosen && (!person.photoId || added.includes(person.id)) && (
        <PhotoBlock
          key={person.id}
          photoId={person.photoId}
          title={isYou ? t('yourPhoto') : t('photoOf', { name: displayName(person, common) })}
          onChange={(id) => {
            updatePerson(person.id, { photoId: id });
            setAdded([...added, person.id]);
          }}
        />
      )}
      {products ? (
        <ClothesList
          products={products}
          onRemove={(id) => {
            tryOn.cancel();
            togglePick(id);
          }}
        />
      ) : (
        <LoadState state={clothes.state === 'error' ? 'error' : 'loading'} onRetry={clothes.retry} />
      )}
      {photoId && products && (tryOn.state === 'generating' || tryOn.state === 'reveal') && (
        <Generating photoId={photoId} products={products} imageId={tryOn.imageId} onCancel={tryOn.cancel} />
      )}
    </Shell>
  );
}

/** A photo for one time. It belongs to nobody, so it is deleted with this page unless the result shows it. */
function useOtherPhoto(activePersonId: string) {
  const cameBack = useNavigationType() === 'POP';
  const [photoId, setPhotoId] = useState(() => {
    const { result } = useApp.getState();
    return cameBack && result && result.personId === null ? result.beforeId : null;
  });
  // Choosing a person in the menu above also ends it, so it holds for one active person only.
  const [chosenOver, setChosenOver] = useState(photoId && activePersonId);
  const chosen = photoId !== null && chosenOver === activePersonId;
  useEffect(
    () => () => {
      if (photoId) useApp.getState().dropPhoto(photoId);
    },
    [photoId],
  );
  const { field, choose } = usePhotoFile((photo) => {
    void putPhoto(photo).then((id) => {
      setPhotoId(id);
      setChosenOver(activePersonId);
    });
  });
  return {
    photoId,
    chosen,
    field,
    leave: () => setChosenOver(null),
    /** The first tap asks for a photo, a tap on the chosen one asks for another. */
    choose: () => (photoId && !chosen ? setChosenOver(activePersonId) : choose()),
  };
}

/** The products with these ids, in this order. Asks the backend only for ids it has not asked for yet. */
function useProducts(ids: string[]): { state: 'loading' | 'error' | 'ready'; data: Product[] | null; retry(): void } {
  const api = useApi();
  const locale = useTranslation().i18n.language;
  const [asked, setAsked] = useState(ids);
  const added = ids.filter((id) => !asked.includes(id));
  if (added.length > 0) setAsked([...asked, ...added]);
  const { state, data, retry } = useLoad(`${locale} ${asked.join()}`, (signal) =>
    asked.length > 0 ? api.getByIds({ locale, productIds: asked, outfitIds: [] }, signal).then((r) => r.products) : Promise.resolve([]),
  );
  return { state, data: data && ids.flatMap((id) => data.find((p) => p.id === id) ?? []), retry };
}
