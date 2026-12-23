type LargeFile = "loading" | "slow" | "ready" | "failed";
export declare function useLargeFile(url: string | undefined, wanted: boolean): LargeFile;
export {};
