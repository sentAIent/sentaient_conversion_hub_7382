// lucide:layout-template
import type { SVGProps } from "react";

export function LayoutTemplate({ size, ...props }: SVGProps<SVGSVGElement> & { size?: number | string }) {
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
<rect width="18" height="7" x="3" y="3" rx="1" />
<rect width="9" height="7" x="3" y="14" rx="1" />
<rect width="5" height="7" x="16" y="14" rx="1" />
</svg>
  );
}
