import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

function BaseIcon({ children, className = 'h-4 w-4', ...rest }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      {...rest}
    >
      {children}
    </svg>
  );
}

export function CheckCircle2(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <circle cx="12" cy="12" r="9.5" />
      <polyline points="8.5 12.5 11 15 16 9.5" />
    </BaseIcon>
  );
}

export function ExternalLink(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <polyline points="14 4 20 4 20 10" />
      <line x1="11" y1="13" x2="20" y2="4" />
      <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </BaseIcon>
  );
}

export function FileText(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8Z" />
      <polyline points="14 3 14 8 19 8" />
      <line x1="8" y1="12" x2="16" y2="12" />
      <line x1="8" y1="16" x2="14" y2="16" />
    </BaseIcon>
  );
}

export function Loader2(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M12 3a9 9 0 1 1-9 9" />
    </BaseIcon>
  );
}

export function RefreshCw(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5" />
      <polyline points="20 4 20 8.5 15.5 8.5" />
      <path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5" />
      <polyline points="4 20 4 15.5 8.5 15.5" />
    </BaseIcon>
  );
}

export function RotateCcw(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4 9.5" />
      <polyline points="4 4.5 4 9.5 9 9.5" />
    </BaseIcon>
  );
}

export function Send(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <polygon points="3 11 21 3 13 21 10.5 13.5 3 11" />
      <line x1="21" y1="3" x2="10.5" y2="13.5" />
    </BaseIcon>
  );
}

export function Sparkles(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M12 3 L14.2 9.8 L21 12 L14.2 14.2 L12 21 L9.8 14.2 L3 12 L9.8 9.8 Z" />
    </BaseIcon>
  );
}

export function Upload(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
      <polyline points="7 9 12 4 17 9" />
      <line x1="12" y1="4" x2="12" y2="15" />
    </BaseIcon>
  );
}
