// lucide:x
import type { SVGProps } from "react";

export function X({ size, ...props }: SVGProps<SVGSVGElement> & { size?: number | string }) {
  return (
    <svg
width={size ?? 24}
height={size ?? 24}
{...props}
xmlns="http://www.w3.org/2000/svg"
viewBox="0 0 24 24"
fill="none"
stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
>
<path d="M18 6 6 18" />
<path d="m6 6 12 12" />
</svg>
  );
}
