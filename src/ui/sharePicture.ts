import { sharePhoto } from "../share/sharePhoto";

/** The picture as a file. Made when the picture opens: on an iPhone the share menu opens only right after a tap. */
export async function pictureFile(src: string): Promise<File> {
  const answer = await fetch(src);
  if (!answer.ok)
    throw new Error(`The picture could not be loaded: ${answer.status}`);
  const blob = await answer.blob();
  const type = blob.type.startsWith("image/") ? blob.type : "image/jpeg";
  return new File(
    [blob],
    `trempel-picture.${type === "image/png" ? "png" : "jpg"}`,
    { type },
  );
}

/** The phone's share menu, or a download where there is none. */
export const sharePicture = (file: File): Promise<unknown> => sharePhoto(file);
