"use client";

import Link from "next/link";
import { useMemo } from "react";

function resolveHrefKind(href) {
  if (!href) return "button";
  if (href.startsWith("/")) return "link";
  if (href.startsWith("mailto:") || href.startsWith("tel:")) return "anchor";
  return "anchor";
}

const VARIANT_CLASS = {
  primary:
    "border-[#F65F06] bg-[#F65F06] text-white hover:border-[#E83E01] hover:bg-[#E83E01] hover:text-white",
  white:
    "border-[#F65F06] bg-white text-[#111111] hover:bg-[#E83E01] hover:border-[#E83E01] hover:text-white",
  /* Opaque brand fill (matches orange panels) so offset never shows through */
  outline:
    "border-white bg-[#F65F06] text-white hover:bg-white hover:text-[#F65F06] hover:border-white",
  hero: "border-[#F65F06] bg-[#F65F06] text-white hover:border-[#E83E01] hover:bg-[#E83E01] hover:text-white",
};

export default function PremiumButton({
  href,
  type = "button",
  variant = "primary",
  icon: Icon,
  children,
  className = "",
  wrapperClassName = "",
  offsetClassName = "bg-[#9A9A9A]",
  ariaLabel,
  onClick,
  target,
  rel,
  disabled = false,
  noOffset = false,
}) {
  const kind = useMemo(() => resolveHrefKind(href), [href]);

  const base =
    "relative z-10 inline-flex items-center justify-center gap-[10px] rounded-none border-2 transition-colors duration-300 ease-in-out";

  const variantClass = VARIANT_CLASS[variant] ?? VARIANT_CLASS.primary;
  const classes = `${base} ${variantClass} ${className}`;

  const content = (
    <>
      {Icon ? (
        <Icon
          className="h-[18px] w-[18px] shrink-0 text-current"
          strokeWidth={2.25}
          aria-hidden
        />
      ) : null}
      {children}
    </>
  );

  /* Inner shell hugs the button only — offset cannot stretch wider than CTA.
     Use self-start so flex parents don't stretch this wider than the button. */
  const shell = (control) => (
    <span
      className={`relative inline-flex w-fit max-w-full shrink-0 self-start ${wrapperClassName}`.trim()}
    >
      <span className="relative inline-flex w-fit max-w-full">
        {!noOffset && (
          <span
            aria-hidden
            className={`pointer-events-none absolute inset-0 translate-y-2 ltr:translate-x-2 rtl:-translate-x-2 ${offsetClassName}`}
          />
        )}
        {control}
      </span>
    </span>
  );

  if (kind === "link") {
    return shell(
      <Link href={href} aria-label={ariaLabel} className={classes} onClick={onClick}>
        {content}
      </Link>,
    );
  }

  if (kind === "anchor") {
    return shell(
      <a
        href={href}
        aria-label={ariaLabel}
        className={classes}
        onClick={onClick}
        target={target}
        rel={rel}
      >
        {content}
      </a>,
    );
  }

  return shell(
    <button
      type={type}
      aria-label={ariaLabel}
      className={`${classes}${disabled ? " opacity-70" : ""}`}
      onClick={onClick}
      disabled={disabled}
    >
      {content}
    </button>,
  );
}
