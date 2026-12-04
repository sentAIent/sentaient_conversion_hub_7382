// lucide:grid-2x2
import type { SVGProps } from "react";

export function Grid2x2({ size, ...props }: SVGProps<SVGSVGElement> & { size?: number | string }) {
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
<path d="M12 3v18" />
<path d="M3 12h18" />
<rect x="3" y="3" width="18" height="18" rx="2" />
</svg>
  );
}
