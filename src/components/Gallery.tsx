import { type MouseEvent, type ReactNode, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { cx } from "./cx.js";
import s from "./Gallery.module.css";
import { type PictureFile, pictureFiles } from "./picture-files.js";
import { Spinner } from "./Spinner.js";
import { useLargeFile } from "./use-large-file.js";

export interface GalleryPicture {
  readonly src: string;
  readonly srcSet?: string | undefined;
  readonly sizes?: string | undefined;
  readonly alt: string;
  readonly caption?: ReactNode;
  readonly width?: number | undefined;
  readonly height?: number | undefined;
}

export interface GalleryProps {
  readonly pictures: readonly GalleryPicture[];
  readonly label: string;
  readonly aspectRatio?: string | number | undefined;
  readonly className?: string | undefined;
}

type Widths = Pick<HTMLImageElement, "naturalWidth" | "clientWidth">;
type Keyframes = Keyframe[] | PropertyIndexedKeyframes;

const zoomMs = 280;
const morphMs = 260;
const longestCloseMs = 600;
const easing = "cubic-bezier(.2,.7,.2,1)";
const edgeShare = 0.08;

const chevron = (path: string) => (
  <svg viewBox="0 0 14 14" aria-hidden="true">
    <path d={path} fill="none" stroke="currentColor" strokeWidth="1.8" />
  </svg>
);
const chevronLeft = chevron("M9 1.5 3.5 7 9 12.5");
const chevronRight = chevron("M5 1.5 10.5 7 5 12.5");

// Animation is decoration: a browser that can't run one (no `animate`, or a pseudo-element it
// can't animate) must still open and close the view, so the failure means no animation.
function tryAnimate(element: Element, keyframes: Keyframes, timing: KeyframeAnimationOptions) {
  try {
    return [element.animate(keyframes, timing)];
  } catch {
    return [];
  }
}

function prefersReducedMotion(): boolean {
  return (
    !Reflect.has(window, "matchMedia") ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function moveOnto(target: DOMRect, from: DOMRect): string {
  const dx = target.left + target.width / 2 - (from.left + from.width / 2);
  const dy = target.top + target.height / 2 - (from.top + from.height / 2);
  return `translate(${String(dx)}px, ${String(dy)}px) scale(${String(target.width / from.width)})`;
}

async function finish(animations: readonly Animation[]): Promise<void> {
  if (animations.length === 0) return;
  let timer: ReturnType<typeof setTimeout> | undefined;
  await Promise.race([
    Promise.allSettled(animations.map((animation) => animation.finished)),
    // A tab that isn't showing never finishes an animation.
    new Promise<void>((resolve) => {
      timer = setTimeout(resolve, longestCloseMs);
    }),
  ]);
  clearTimeout(timer);
}

function showDialog(dialog: HTMLDialogElement) {
  if (Reflect.has(dialog, "showModal")) dialog.showModal();
  else dialog.setAttribute("open", "");
}

function hideDialog(dialog: HTMLDialogElement) {
  if (Reflect.has(dialog, "close")) dialog.close();
  else dialog.removeAttribute("open");
}

function commitNow(update: () => void) {
  // eslint-disable-next-line @eslint-react/dom-no-flush-sync -- the picture is measured before and after the change, so it must reach the page in between
  flushSync(update);
}

// A link resolves an address as an image does, and unlike `URL` doesn't throw on a malformed one.
function resolved(url: string): string {
  const link = document.createElement("a");
  link.href = url;
  return link.href;
}

function fileIn(img: HTMLImageElement, files: readonly PictureFile[]): PictureFile | undefined {
  return files.find(({ url }) => resolved(url) === img.currentSrc);
}

// One pixel of the file to one of the screen's: any larger shows no more of it.
function sharpWidthPx(file: PictureFile | undefined): number | undefined {
  return file?.widthPx === undefined ? undefined : file.widthPx / window.devicePixelRatio;
}

function lookAt(clientX: number, clientY: number, box: HTMLElement) {
  const rect = box.getBoundingClientRect();
  const share = (at: number, start: number, size: number) =>
    Math.min(Math.max((at - start - size * edgeShare) / (size * (1 - 2 * edgeShare)), 0), 1);
  box.scrollLeft = share(clientX, rect.left, rect.width) * (box.scrollWidth - box.clientWidth);
  box.scrollTop = share(clientY, rect.top, rect.height) * (box.scrollHeight - box.clientHeight);
}

export function Gallery({ pictures, label, aspectRatio = "4 / 3", className }: GalleryProps) {
  const [shownSrc, setShownSrc] = useState<string>();
  // A picture's file in the frame once it has settled: undefined when it failed or isn't listed.
  const [settled, setSettled] = useState<ReadonlyMap<string, PictureFile | undefined>>(
    () => new Map(),
  );
  const [opened, setOpened] = useState(false);
  // The file whose width it zoomed to is kept, so the size stays if that file then fails.
  const [full, setFull] = useState<{ src: string; file: PictureFile | undefined }>();
  const atFull = full !== undefined;
  const [fitted, setFitted] = useState<Widths>({ naturalWidth: 0, clientWidth: Infinity });
  const stageRef = useRef<HTMLDivElement>(null);
  const enlargeRef = useRef<HTMLButtonElement>(null);
  const smallRef = useRef<HTMLImageElement>(null);
  const viewerRef = useRef<HTMLDialogElement>(null);
  const bigRef = useRef<HTMLImageElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);
  const pointerTypeRef = useRef("mouse");
  const animationsRef = useRef<Animation[]>([]);

  const lastIndex = pictures.length - 1;
  const index = Math.max(
    pictures.findIndex((each) => each.src === shownSrc),
    0,
  );
  const picture = pictures[index];
  const files = picture ? pictureFiles(picture) : [];
  const largest = files[files.length - 1];
  const settledFile = picture && settled.get(picture.src);
  const loadedFile = files.find(({ url }) => url === settledFile?.url) ?? settledFile;
  const isLargest = largest !== undefined && loadedFile?.url === largest.url;
  const large = useLargeFile(largest?.url, opened && !isLargest);
  if (opened && !picture) setOpened(false);
  if (atFull && full.src !== picture?.src) setFull(undefined);
  if (!picture) return null;

  // Only once open: a server has no screen to ask.
  const sharpestFile = large === "failed" ? loadedFile : largest;
  const fullWidthPx = opened ? sharpWidthPx(full ? full.file : sharpestFile) : undefined;
  const fallbackFile =
    large === "failed" && settled.has(picture.src) ? { url: picture.src } : undefined;
  const enlargedFile: PictureFile | undefined =
    large === "ready" ? largest : (loadedFile ?? fallbackFile);
  const settle = (img: HTMLImageElement) => {
    const file = img.naturalWidth > 0 ? fileIn(img, files) : undefined;
    setSettled((all) =>
      all.has(picture.src) && all.get(picture.src)?.url === file?.url
        ? all
        : new Map(all).set(picture.src, file),
    );
  };
  const arrowAt = (at: number) => {
    if (at === 0) return "prev";
    if (at === lastIndex) return "next";
    return undefined;
  };
  const step = (by: number) => {
    if (closingRef.current) return;
    const to = Math.min(Math.max(index + by, 0), lastIndex);
    const focused = document.activeElement;
    const disablesFocused =
      focused instanceof HTMLElement &&
      focused.dataset.arrow !== undefined &&
      focused.dataset.arrow === arrowAt(to);
    commitNow(() => {
      setFull(undefined);
      setShownSrc(pictures[to]?.src);
    });
    if (disablesFocused) {
      const other = focused.dataset.arrow === "prev" ? "next" : "prev";
      focused.parentElement?.querySelector<HTMLElement>(`[data-arrow="${other}"]`)?.focus();
    }
  };

  const fitsSmaller = ({ naturalWidth, clientWidth }: Widths) =>
    Math.max(naturalWidth, fullWidthPx ?? 0) > clientWidth + 1;

  const measureFitted = () => {
    const img = bigRef.current;
    if (atFull || !img) return;
    const { naturalWidth, clientWidth } = img;
    setFitted((last) =>
      last.naturalWidth === naturalWidth && last.clientWidth === clientWidth
        ? last
        : { naturalWidth, clientWidth },
    );
  };

  const zoom = (closing: boolean, fullRect?: DOMRect): Animation[] => {
    const dialog = viewerRef.current;
    const img = bigRef.current;
    const from = smallRef.current?.getBoundingClientRect();
    const to = img?.getBoundingClientRect();
    if (!dialog || !img || !from?.width || !to?.width || prefersReducedMotion()) return [];
    const timing: KeyframeAnimationOptions = {
      duration: zoomMs,
      easing,
      // Closing holds its last frame until the dialog closes, so nothing jumps back.
      fill: closing ? "forwards" : "none",
    };
    const ends = <T,>(gallery: T, enlarged: T) =>
      closing ? [enlarged, gallery] : [gallery, enlarged];
    const cover = getComputedStyle(dialog).backgroundColor;
    const controls = { opacity: fullRect ? [0, 0] : ends(0, 1) };
    return [
      ...tryAnimate(
        img,
        { transform: ends(moveOnto(from, to), fullRect ? moveOnto(fullRect, to) : "none") },
        timing,
      ),
      ...tryAnimate(dialog, { backgroundColor: ends("transparent", cover) }, timing),
      ...[...dialog.querySelectorAll("button:not(:disabled), [data-fades]")].flatMap((control) =>
        tryAnimate(control, controls, timing),
      ),
    ];
  };

  const open = () => {
    const dialog = viewerRef.current;
    if (!dialog) return;
    commitNow(() => {
      setOpened(true);
    });
    showDialog(dialog);
    animationsRef.current = zoom(false);
  };

  const close = async () => {
    const dialog = viewerRef.current;
    if (closingRef.current || !dialog?.hasAttribute("open")) return;
    closingRef.current = true;
    for (const animation of animationsRef.current) animation.cancel();
    animationsRef.current = [];
    let moves: Animation[] = [];
    try {
      const fullRect = atFull ? bigRef.current?.getBoundingClientRect() : undefined;
      commitNow(() => {
        setFull(undefined);
      });
      moves = zoom(true, fullRect);
      await finish(moves);
    } finally {
      hideDialog(dialog);
      setOpened(false);
      for (const move of moves) move.cancel();
      closingRef.current = false;
      enlargeRef.current?.focus();
    }
    if (moves.length > 0) {
      for (const arrow of stageRef.current?.querySelectorAll(
        ":scope > [data-arrow]:not(:disabled)",
      ) ?? []) {
        tryAnimate(arrow, { opacity: [0, 1] }, { duration: 200 });
      }
    }
  };

  const morph = (change: () => void) => {
    const img = bigRef.current;
    const before = img?.getBoundingClientRect();
    change();
    const after = img?.getBoundingClientRect();
    if (!img || !before?.width || !after?.width || prefersReducedMotion()) return;
    const timing = { duration: morphMs, easing };
    animationsRef.current.push(
      ...tryAnimate(img, [{ transform: moveOnto(before, after) }, { transform: "none" }], timing),
    );
    if (!atFull && areaRef.current) {
      const cover = getComputedStyle(areaRef.current).backgroundColor;
      animationsRef.current.push(
        ...tryAnimate(areaRef.current, { backgroundColor: ["transparent", cover] }, timing),
      );
    }
  };

  const toggleFull = (event: MouseEvent<HTMLDivElement>) => {
    if (closingRef.current) return;
    const box = event.currentTarget;
    const img = bigRef.current;
    if (atFull) {
      morph(() => {
        commitNow(() => {
          setFull(undefined);
        });
      });
      return;
    }
    if (event.target !== img) {
      void close();
      return;
    }
    if (!fitsSmaller(img)) return;
    const rect = img.getBoundingClientRect();
    const shareX = (event.clientX - rect.left) / rect.width;
    const shareY = (event.clientY - rect.top) / rect.height;
    const { clientX, clientY } = event;
    morph(() => {
      commitNow(() => {
        setFull({ src: picture.src, file: sharpestFile });
      });
      if (pointerTypeRef.current === "mouse") {
        lookAt(clientX, clientY, box);
        return;
      }
      const boxRect = box.getBoundingClientRect();
      box.scrollLeft = shareX * box.scrollWidth - (clientX - boxRect.left);
      box.scrollTop = shareY * box.scrollHeight - (clientY - boxRect.top);
    });
  };

  const spinner = (
    <span className={s.loading}>
      <Spinner label="Loading picture" />
    </span>
  );

  const arrows = pictures.length > 1 && (
    <>
      <button
        type="button"
        className={cx(s.arrow, s.prev)}
        data-arrow="prev"
        aria-label="Previous picture"
        disabled={index === 0}
        onClick={() => {
          step(-1);
        }}
      >
        {chevronLeft}
      </button>
      <button
        type="button"
        className={cx(s.arrow, s.next)}
        data-arrow="next"
        aria-label="Next picture"
        disabled={index === lastIndex}
        onClick={() => {
          step(1);
        }}
      >
        {chevronRight}
      </button>
    </>
  );

  const hasCaptions = pictures.some((each) => each.caption !== undefined);

  return (
    <figure className={cx(s.gallery, className)} aria-label={label}>
      <div ref={stageRef} className={s.stage} style={{ aspectRatio }}>
        <button
          ref={enlargeRef}
          type="button"
          className={s.enlarge}
          aria-label={`Enlarge: ${picture.alt}`}
          onClick={open}
        >
          {!settled.has(picture.src) && spinner}
          <img
            key={picture.src}
            ref={(img) => {
              smallRef.current = img;
              if (img?.complete && !settled.has(picture.src)) settle(img);
            }}
            src={picture.src}
            srcSet={picture.srcSet}
            sizes={picture.sizes}
            width={picture.width}
            height={picture.height}
            alt={picture.alt}
            draggable={false}
            onLoad={(event) => {
              settle(event.currentTarget);
            }}
            onError={(event) => {
              settle(event.currentTarget);
            }}
          />
        </button>
        {arrows}
      </div>
      {(hasCaptions || pictures.length > 1) && (
        <figcaption className={s.captions}>
          {hasCaptions &&
            pictures.map((each, eachIndex) => (
              <span
                key={each.src}
                className={s.caption}
                aria-hidden={eachIndex !== index}
                data-shown={eachIndex === index}
              >
                {each.caption}
              </span>
            ))}
          {pictures.length > 1 && (
            <span className={s.count}>{`${String(index + 1)} / ${String(pictures.length)}`}</span>
          )}
        </figcaption>
      )}
      {/* Escape is handled on keydown so it shrinks back before closing; cancel covers the rest. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- a click on the cover outside the picture closes, as Escape and × do from the keyboard */}
      <dialog
        ref={viewerRef}
        tabIndex={-1}
        className={s.viewer}
        aria-label={picture.alt}
        onCancel={(event) => {
          event.preventDefault();
          void close();
        }}
        onClose={() => {
          setFull(undefined);
          setOpened(false);
        }}
        onKeyDown={(event) => {
          if (closingRef.current) return;
          if (event.key === "ArrowLeft") step(-1);
          if (event.key === "ArrowRight") step(1);
          if (event.key === "Escape") {
            event.preventDefault();
            void close();
          }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) void close();
        }}
      >
        <button
          type="button"
          className={s.close}
          aria-label="Close"
          onClick={() => {
            void close();
          }}
        >
          ×
        </button>
        {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- a click beside the picture closes, as Escape and × do from the keyboard */}
        <div
          className={s.viewerStage}
          onClick={(event) => {
            if (event.target === event.currentTarget) void close();
          }}
        >
          {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- 100% is for looking round with a pointer; the keyboard has the fitted picture */}
          <div
            ref={areaRef}
            className={s.viewerPicture}
            data-full={atFull}
            data-can-full={fitsSmaller(fitted)}
            onClick={toggleFull}
            onPointerDown={(event) => {
              pointerTypeRef.current = event.pointerType;
            }}
            onPointerEnter={() => {
              measureFitted();
            }}
            onPointerMove={(event) => {
              if (atFull && event.pointerType === "mouse") {
                lookAt(event.clientX, event.clientY, event.currentTarget);
              }
              measureFitted();
            }}
          >
            {enlargedFile === undefined && spinner}
            <img
              key={picture.src}
              ref={bigRef}
              src={enlargedFile?.srcSet === undefined ? enlargedFile?.url : undefined}
              srcSet={enlargedFile?.srcSet}
              sizes={enlargedFile?.widthPx === undefined ? undefined : "100vw"}
              style={
                atFull && fullWidthPx !== undefined
                  ? { width: `max(100vw, ${String(fullWidthPx)}px)` }
                  : undefined
              }
              alt={picture.alt}
              decoding="sync"
              draggable={false}
              onLoad={() => {
                measureFitted();
              }}
            />
          </div>
          <span className={s.loadingLarger} data-fades>
            {enlargedFile !== undefined && large === "slow" && (
              <Spinner label="Loading a larger picture" />
            )}
          </span>
          {arrows}
        </div>
      </dialog>
    </figure>
  );
}
