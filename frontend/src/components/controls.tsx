import { useId } from 'react';
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
} from 'react';

type Variant = 'primary' | 'secondary' | 'quiet';
type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  busy?: boolean;
};

export function Button({
  variant = 'primary',
  busy,
  disabled,
  type = 'button',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={'ui-button ui-button--' + variant + ' ' + className}
    >
      {busy && <span className="ui-spinner" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function IconButton({
  label,
  children,
  className = '',
  variant = 'quiet',
  ...rest
}: ButtonProps & { label: string }) {
  return (
    <Button
      {...rest}
      variant={variant}
      aria-label={label}
      title={label}
      className={'ui-icon-button ' + className}
    >
      {children}
    </Button>
  );
}

type FieldText = { label: string; hint?: ReactNode; error?: string };

function Field({
  id,
  label,
  hint,
  error,
  children,
}: FieldText & { id: string; children: ReactNode }) {
  return (
    <div className="ui-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && <p id={id + '-hint'}>{hint}</p>}
      {error && (
        <p id={id + '-error'} className="ui-field-error">
          {error}
        </p>
      )}
    </div>
  );
}

function describedBy(
  id: string,
  hint?: ReactNode,
  error?: string,
  external?: string,
) {
  return (
    [external, hint && id + '-hint', error && id + '-error']
      .filter(Boolean)
      .join(' ') || undefined
  );
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & FieldText;

export function InputField({
  label,
  hint,
  error,
  id,
  'aria-describedby': description,
  ...rest
}: InputProps) {
  const generated = useId();
  const control = id ?? generated;
  return (
    <Field id={control} label={label} hint={hint} error={error}>
      <input
        {...rest}
        id={control}
        aria-invalid={error ? true : rest['aria-invalid']}
        aria-describedby={describedBy(control, hint, error, description)}
      />
    </Field>
  );
}

export function NumericInput({
  unit,
  ...rest
}: Omit<InputProps, 'type'> & { unit: string }) {
  return (
    <InputField
      {...rest}
      type="number"
      inputMode="decimal"
      dir="ltr"
      hint={
        <>
          <bdi dir="ltr">{unit}</bdi>
          {rest.hint && <> · {rest.hint}</>}
        </>
      }
    />
  );
}

export function SelectField({
  label,
  hint,
  error,
  id,
  children,
  'aria-describedby': description,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & FieldText) {
  const generated = useId();
  const control = id ?? generated;
  return (
    <Field id={control} label={label} hint={hint} error={error}>
      <select
        {...rest}
        id={control}
        aria-invalid={error ? true : rest['aria-invalid']}
        aria-describedby={describedBy(control, hint, error, description)}
      >
        {children}
      </select>
    </Field>
  );
}
