import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

/**
 * Botón de Me lo llevo (componente "Button" 60:23 de Figma): un solo Primario
 * (rojo) por pantalla, Secundario para acciones de tarjeta, Terciario para baja
 * prioridad y Sobre oscuro para fondos negros.
 */
export type ButtonVariant = "primary" | "secondary" | "tertiary" | "onDark";

const base =
  "inline-flex items-center justify-center gap-2 rounded-lg text-label-m whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50 disabled:pointer-events-none";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-action-primary px-7 py-4 text-surface-light hover:bg-action-primary-hover focus-visible:outline-action-primary",
  secondary:
    "border-[1.5px] border-text-primary px-5 py-3 text-text-primary hover:bg-text-primary hover:text-surface-light focus-visible:outline-text-primary",
  tertiary:
    "border-[1.5px] border-text-secondary px-5 py-3 text-text-secondary hover:bg-surface-light-2 focus-visible:outline-text-secondary",
  onDark:
    "border-[1.5px] border-text-on-dark px-5 py-3 text-text-on-dark hover:bg-text-on-dark hover:text-bg-dark focus-visible:outline-text-on-dark",
};

export const buttonClass = (variant: ButtonVariant = "secondary", extra = "") =>
  `${base} ${variants[variant]} ${extra}`;

type CommonProps = { variant?: ButtonVariant; icon?: ReactNode; className?: string; children: ReactNode };

export const Button = ({
  variant,
  icon,
  className,
  children,
  type = "button",
  ...rest
}: CommonProps & ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button type={type} className={buttonClass(variant, className)} {...rest}>
    {children}
    {icon}
  </button>
);

export const ButtonLink = ({
  variant,
  icon,
  className,
  children,
  ...rest
}: CommonProps & AnchorHTMLAttributes<HTMLAnchorElement>) => (
  <a className={buttonClass(variant, className)} {...rest}>
    {children}
    {icon}
  </a>
);
