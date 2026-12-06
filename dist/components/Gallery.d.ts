import { type ReactNode } from "react";
export interface GalleryPicture {
    readonly src: string;
    readonly srcSet?: string | undefined;
    readonly sizes?: string | undefined;
    readonly alt: string;
    readonly caption?: ReactNode | undefined;
    readonly width?: number | undefined;
    readonly height?: number | undefined;
}
export interface GalleryProps {
    readonly pictures: readonly GalleryPicture[];
    readonly label: string;
    readonly aspectRatio?: string | number | undefined;
    readonly className?: string | undefined;
}
export declare function Gallery({ pictures, label, aspectRatio, className }: GalleryProps): import("react").JSX.Element | null;
