import { BUTTON_BASE_CLASS, BUTTON_VARIANT_CLASS } from './consts';
import type { ButtonProps } from './types';

export const Button = ({ variant = 'primary', className = '', type = 'button', ...props }: ButtonProps) => (
  <button type={type} className={`${BUTTON_BASE_CLASS} ${BUTTON_VARIANT_CLASS[variant]} ${className}`} {...props} />
);
