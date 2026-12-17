import React from 'react';

interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  description?: React.ReactNode;
  disabled?: boolean;
  ariaLabel?: string;
}

/**
 * Accessible on/off slide toggle (role="switch").
 * Renders a track + thumb; optional right-aligned label/description.
 */
const Switch: React.FC<SwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  ariaLabel,
}) => (
  <label
    className={`flex w-full items-center gap-3 ${
      disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
    }`}
  >
    <span className="relative inline-flex h-6 w-11 shrink-0 items-center">
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        disabled={disabled}
        aria-checked={checked}
        aria-label={ariaLabel}
        onChange={(e) => onChange(e.target.checked)}
        className="peer absolute inset-0 z-10 h-full w-full cursor-pointer appearance-none rounded-full bg-slate-300 outline-none transition-colors duration-200 checked:bg-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none relative ml-1 inline-block h-4 w-4 rounded-full bg-white shadow transition-transform duration-200 peer-checked:translate-x-5"
      />
    </span>
    {(label || description) && (
      <span className="min-w-0 flex-1">
        {label && <span className="block text-sm font-medium text-slate-800">{label}</span>}
        {description && (
          <span className="mt-0.5 block text-[11px] leading-snug text-slate-500">{description}</span>
        )}
      </span>
    )}
  </label>
);

export default Switch;
