export interface PictureFile {
  readonly url: string;
  // As `srcSet` lists it, so a browser shows any of a picture's files at the same size.
  readonly srcSet?: string | undefined;
  readonly widthPx?: number | undefined;
}

interface Listed {
  readonly url: string;
  readonly size: number;
  readonly unit: "w" | "x";
}

function listed(srcSet: string): Listed[] {
  return [
    ...srcSet.matchAll(/(\S*[^,\s])(?:\s+\d+h)?(?:\s+([\d.]+)([wx]))?(?:\s+\d+h)?\s*(?:,|$)/g),
  ].map(([, url = "", size = "1", unit]) => ({
    url,
    size: Number(size),
    unit: unit === "w" ? "w" : "x",
  }));
}

export function pictureFiles({
  src,
  srcSet,
}: {
  readonly src: string;
  readonly srcSet?: string | undefined;
}): readonly PictureFile[] {
  const files = listed(srcSet ?? "").sort((a, b) => a.size - b.size);
  if (files.length === 0) return [{ url: src }];
  return files.map(({ url, size, unit }) => ({
    url,
    srcSet: `${url} ${String(size)}${unit}`,
    widthPx: unit === "w" ? size : undefined,
  }));
}
