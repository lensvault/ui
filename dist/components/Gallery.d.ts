import { type ReactNode } from "react";
export interface GalleryPicture {
    readonly src: string;
    readonly srcSet?: string;
    readonly sizes?: string;
    readonly alt: string;
    readonly caption?: ReactNode;
    readonly width?: number;
    readonly height?: number;
}
export interface GalleryProps {
    readonly pictures: readonly GalleryPicture[];
    readonly label: string;
    readonly aspectRatio?: string | number;
    readonly className?: string;
}
export declare function Gallery({ pictures, label, aspectRatio, className }: GalleryProps): import("react").JSX.Element | null;
