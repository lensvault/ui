export interface SegmentedControlOption<Value extends string> {
    value: Value;
    label: string;
}
export interface SegmentedControlProps<Value extends string> {
    label: string;
    options: readonly SegmentedControlOption<Value>[];
    value: Value;
    onChange: (value: Value) => void;
    name?: string;
    className?: string;
}
export declare function SegmentedControl<Value extends string>({ label, options, value, onChange, name, className, }: SegmentedControlProps<Value>): import("react").JSX.Element;
