import { useEffect, useState } from "react";

const quietMs = 200;

async function load(url: string): Promise<void> {
  const image = new Image();
  image.src = url;
  await image.decode();
}

type LargeFile = "loading" | "slow" | "ready" | "failed";

// Loads apart from the picture on the page, which then changes files without going blank. "slow"
// only after a moment, so a file the browser already has never flashes a spinner.
export function useLargeFile(url: string | undefined, wanted: boolean): LargeFile {
  const [ready, setReady] = useState<ReadonlySet<string>>(() => new Set());
  const [unready, setUnready] = useState<{ url: string; state: "slow" | "failed" }>();
  const isReady = url !== undefined && ready.has(url);

  useEffect(() => {
    if (url === undefined || !wanted || isReady) return;
    let current = true;
    const timer = setTimeout(() => {
      setUnready({ url, state: "slow" });
    }, quietMs);
    load(url)
      .then(
        () => {
          setReady((urls) => new Set(urls).add(url));
        },
        () => {
          if (current) setUnready({ url, state: "failed" });
        },
      )
      .finally(() => {
        clearTimeout(timer);
      });
    return () => {
      current = false;
      clearTimeout(timer);
      setUnready(undefined);
    };
  }, [url, wanted, isReady]);

  if (isReady) return "ready";
  return unready?.url === url && unready !== undefined ? unready.state : "loading";
}
