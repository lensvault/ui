import { type ReactNode } from "react";
export interface ToggleProps {
    checked: boolean;
    onChange: (checked: boolean) => void;
    disabled?: boolean;
    disabledReason?: string;
    children: ReactNode;
    id?: string;
    "aria-describedby"?: string;
}
export declare function Toggle({ checked, onChange, disabled, disabledReason, children, id, "aria-describedby": describedBy, }: ToggleProps): import("react").JSX.Element;
