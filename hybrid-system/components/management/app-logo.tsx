import type { SVGProps } from 'react';

export function AppLogo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M14.5 10.5c-1.12 1.12-2.88 1.12-4 0" />
      <path d="M12 14.5V19" />
      <path d="M17 10.5a5.5 5.5 0 1 0-11 0" />
      <path d="M12 2v2" />
      <path d="m4.93 4.93 1.41 1.41" />
      <path d="m17.66 6.34 1.41-1.41" />
    </svg>
  );
}
