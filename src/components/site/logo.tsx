import Link from "next/link";

export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--primary)" />
      <path d="M8 11h9M8 21h16" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path d="m20 10 2.5 2.5L27 7" fill="none" stroke="var(--highlight)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: "/" | "/dashboard" }) {
  return (
    <Link href={href} className="flex items-center gap-2 rounded-md font-heading text-lg font-semibold tracking-tight whitespace-nowrap">
      <LogoMark />
      Survey Builder
    </Link>
  );
}
