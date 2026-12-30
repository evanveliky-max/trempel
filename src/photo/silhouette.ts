/** The muted colour of the app at 40% on the grey behind photos. A drawing cannot read the tokens. */
const GREY = '#aaafab';

/** A drawn person becomes a plain shape in one colour. Only they are SVG: a photo stays as it is. */
export async function silhouette(photo: Blob): Promise<Blob> {
  if (photo.type !== 'image/svg+xml') return photo;
  const svg = (await photo.text()).replace(/(fill|stroke)="#[0-9a-f]{3,8}"/gi, `$1="${GREY}"`);
  return new Blob([svg], { type: photo.type });
}
