export interface PictureFile {
    readonly url: string;
    readonly srcSet?: string | undefined;
    readonly widthPx?: number | undefined;
}
export declare function pictureFiles({ src, srcSet, }: {
    readonly src: string;
    readonly srcSet?: string | undefined;
}): readonly PictureFile[];
