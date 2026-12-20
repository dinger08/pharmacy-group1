import clsx from 'clsx';
import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';

export const fieldClass =
  'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-ink placeholder:text-slate-400 focus:border-upsa-blue-700 aria-[invalid=true]:border-rx-red disabled:bg-slate-100';

interface FieldWrapProps {
  label: ReactNode;
  id: string;
  hint?: ReactNode;
  error?: ReactNode;
  warning?: ReactNode;
  required?: boolean;
  className?: string;
  children: ReactNode;
}

export function FieldWrap({ label, id, hint, error, warning, required, className, children }: FieldWrapProps) {
  return (
    <div className={clsx('space-y-1', className)}>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
        {required && <span className="text-rx-red" aria-hidden> *</span>}
      </label>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="text-xs text-muted">{hint}</p>}
      {warning && !error && <p id={`${id}-warn`} className="text-xs font-medium text-warn-amber">{warning}</p>}
      {error && <p id={`${id}-error`} className="text-xs font-medium text-rx-red" role="alert">{error}</p>}
    </div>
  );
}

function describedBy(id: string, hint?: ReactNode, error?: ReactNode, warning?: ReactNode) {
  return [error ? `${id}-error` : hint ? `${id}-hint` : null, warning && !error ? `${id}-warn` : null].filter(Boolean).join(' ') || undefined;
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; hint?: ReactNode; error?: ReactNode; warning?: ReactNode; wrapClassName?: string };

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ label, hint, error, warning, id, wrapClassName, className, required, ...rest }, ref) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldWrap label={label} id={fid} hint={hint} error={error} warning={warning} required={required} className={wrapClassName}>
      <input ref={ref} id={fid} required={required} aria-invalid={!!error} aria-describedby={describedBy(fid, hint, error, warning)} className={clsx(fieldClass, className)} {...rest} />
    </FieldWrap>
  );
});

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & { label: ReactNode; hint?: ReactNode; error?: ReactNode; wrapClassName?: string };

export function Select({ label, hint, error, id, wrapClassName, className, required, children, ...rest }: SelectProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldWrap label={label} id={fid} hint={hint} error={error} required={required} className={wrapClassName}>
      <select id={fid} required={required} aria-invalid={!!error} aria-describedby={describedBy(fid, hint, error)} className={clsx(fieldClass, className)} {...rest}>
        {children}
      </select>
    </FieldWrap>
  );
}

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & { label: ReactNode; hint?: ReactNode; error?: ReactNode; wrapClassName?: string };

export function Textarea({ label, hint, error, id, wrapClassName, className, required, ...rest }: TextareaProps) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldWrap label={label} id={fid} hint={hint} error={error} required={required} className={wrapClassName}>
      <textarea id={fid} required={required} aria-invalid={!!error} aria-describedby={describedBy(fid, hint, error)} className={clsx(fieldClass, 'min-h-20', className)} {...rest} />
    </FieldWrap>
  );
}
