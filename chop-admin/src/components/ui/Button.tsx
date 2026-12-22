import * as React from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
type Size = 'default' | 'small' | 'sm';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

function variantClass(v: Variant): string {
  switch (v) {
    case 'primary': return 'bg-brand-600 text-white hover:bg-brand-700 focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2';
    case 'secondary': return 'bg-neutral-200 text-neutral-900 hover:bg-neutral-300 focus-visible:ring-2 focus-visible:ring-neutral-500 focus-visible:ring-offset-2';
    case 'ghost': return 'bg-transparent text-neutral-700 hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-neutral-500 focus-visible:ring-offset-2';
    case 'danger': return 'bg-red-600 text-white hover:bg-red-700 focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2';
    case 'outline': return 'border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-neutral-500 focus-visible:ring-offset-2';
    default: return 'bg-brand-600 text-white hover:bg-brand-700';
  }
}

function sizeClass(s: Size): string {
  return s === 'small' ? 'h-8 px-3 text-xs' : s === 'sm' ? 'h-8 px-3 text-xs' : 'h-10 px-4 py-2';
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'default', ...props }, ref) => (
    <button
      ref={ref}
      className={`inline-flex items-center justify-center rounded-xl text-sm font-medium transition-colors focus-visible:outline-none disabled:opacity-60 disabled:pointer-events-none ${variantClass(variant)} ${sizeClass(size)} ${className}`}
      {...props}
    />
  ),
);
Button.displayName = 'Button';

export { Button };
