import { maxPercent } from "@/lib/settings";

type Props = {
  label: string;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
};

export function PercentSlider({ label, value, onChange, disabled }: Props) {
  return (
    <label className="block text-sm font-semibold has-disabled:opacity-40">
      <span className="flex justify-between">
        {label}
        <span className="font-normal text-muted-foreground">{value}%</span>
      </span>
      <input
        type="range"
        min={0}
        max={maxPercent}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 block w-full accent-primary"
      />
    </label>
  );
}
