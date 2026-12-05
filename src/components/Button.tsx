import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'success' | 'danger' | 'warning'
  | 'outline-primary' | 'outline-secondary' | 'outline-danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: Variant;
  size?: 'sm' | 'lg';
}

export const Button = ({ children, variant = 'primary', size, type = 'button', className = '', ...props }: ButtonProps) => {
  const sizeClass = size ? `btn-${size}` : '';
  return (
    <button type={type} className={`btn btn-${variant} ${sizeClass} ${className}`} {...props}>
      {children}
    </button>
  );
};
