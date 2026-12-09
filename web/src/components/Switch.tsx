type Props = {
  label: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
};

export function Switch({ label, checked, disabled, onChange }: Props) {
  return (
    <label className="flex items-center justify-between gap-4 text-sm font-semibold has-disabled:opacity-40">
      {label}
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="group flex h-5 w-9 shrink-0 items-center rounded-full border border-muted-foreground bg-secondary px-0.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-checked:border-primary aria-checked:bg-primary"
      >
        <span className="size-3.5 rounded-full bg-muted-foreground transition-transform group-aria-checked:translate-x-4 group-aria-checked:bg-primary-foreground" />
      </button>
    </label>
  );
}
