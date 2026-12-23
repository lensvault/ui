export interface PictureFile {
  readonly url: string;
  // As `srcSet` lists it, so a browser shows any of a picture's files at the same size.
  readonly srcSet?: string | undefined;
  readonly widthPx?: number | undefined;
}

interface Listed extends PictureFile {
  readonly size: number;
}

function listed(srcSet: string): Listed[] {
  const entries = srcSet.matchAll(
    /(\S*[^,\s])(?:\s+\d+h)?(?:\s+([\d.]+)([wx]))?(?:\s+\d+h)?\s*(?:,|$)/g,
  );
  return [...entries].map(([, url = "", size = "1", unit = "x"]) => ({
    url,
    srcSet: `${url} ${size}${unit}`,
    widthPx: unit === "w" ? Number(size) : undefined,
    size: Number(size),
  }));
}

export function pictureFiles({
  src,
  srcSet,
}: {
  readonly src: string;
  readonly srcSet?: string | undefined;
}): readonly PictureFile[] {
  const files = listed(srcSet ?? "");
  // As a browser does: `src` is the 1x file unless the list has one or goes by width.
  if (!files.some(({ widthPx, size }) => widthPx !== undefined || size === 1)) {
    files.push({ url: src, size: 1 });
  }
  return files
    .sort((a, b) => a.size - b.size)
    .map(({ url, srcSet: entry, widthPx }) => ({ url, srcSet: entry, widthPx }));
}
