import clsx from 'clsx';
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'danger' | 'ghost' | 'success';
export type ButtonSize = 'sm' | 'md' | 'lg';

const base =
  'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 select-none';
const variants: Record<ButtonVariant, string> = {
  primary: 'bg-upsa-blue-700 text-white hover:bg-upsa-blue-900',
  secondary: 'bg-white text-upsa-blue-700 border border-upsa-blue-700 hover:bg-upsa-blue-100',
  accent: 'bg-upsa-gold-500 text-upsa-blue-900 hover:brightness-95',
  danger: 'bg-rx-red text-white hover:brightness-90',
  success: 'bg-otc-green text-white hover:brightness-90',
  ghost: 'bg-transparent text-upsa-blue-700 hover:bg-upsa-blue-100',
};
const sizes: Record<ButtonSize, string> = {
  sm: 'text-sm px-3 py-1.5 min-h-9',
  md: 'text-sm px-4 py-2 min-h-10',
  lg: 'text-base px-5 py-3 min-h-12',
};

export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string) {
  return clsx(base, variants[variant], sizes[size], className);
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', className, type = 'button', ...rest },
  ref,
) {
  return <button ref={ref} type={type} className={buttonClass(variant, size, className)} {...rest} />;
});

export function ButtonLink({ variant = 'primary', size = 'md', className, ...rest }: LinkProps & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <Link className={buttonClass(variant, size, className)} {...rest} />;
}
