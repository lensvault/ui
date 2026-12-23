export interface PictureFile {
  readonly url: string;
  // As `srcSet` lists it, so a browser shows any of a picture's files at the same size.
  readonly srcSet?: string | undefined;
  readonly widthPx?: number | undefined;
}

interface Listed extends PictureFile {
  readonly size: number;
}

const largestInteger = 2 ** 31 - 1;
const widthDescriptor = /^(?!.*h.*h)(?:\d+h\s+)?(\d+)w(?:\s+\d+h)?$/s;
const densityDescriptor = /^(-?\d*\.?\d+(?:[eE][+-]?\d+)?)x$/;

function listedFile(url: string, descriptors: string): Listed | undefined {
  const width = widthDescriptor.exec(descriptors)?.[1];
  if (width !== undefined) {
    const lengths = (descriptors.match(/\d+/g) ?? []).map(Number);
    if (lengths.some((length) => length === 0 || length > largestInteger)) return undefined;
    return { url, srcSet: `${url} ${width}w`, widthPx: Number(width), size: Number(width) };
  }
  const density = densityDescriptor.exec(descriptors || "1x")?.[1];
  const size = Number(density);
  if (density === undefined || size < 0 || !Number.isFinite(size)) return undefined;
  return { url, srcSet: `${url} ${density}x`, size };
}

// As a browser does, an entry whose descriptors aren't valid is passed over.
function listed(srcSet: string): Listed[] {
  const entries = srcSet.matchAll(/[\s,]*(\S*[^\s,])((?:\([^)]*\)?|[^,(])*)/g);
  return [...entries]
    .map(([, url = "", descriptors = ""]) => listedFile(url, descriptors.trim()))
    .filter((file) => file !== undefined);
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
  // Of two entries of one size a browser only ever uses the first.
  return files
    .sort((a, b) => a.size - b.size)
    .filter(({ size }, at, sorted) => size !== sorted[at - 1]?.size)
    .map(({ url, srcSet: entry, widthPx }) => ({ url, srcSet: entry, widthPx }));
}
