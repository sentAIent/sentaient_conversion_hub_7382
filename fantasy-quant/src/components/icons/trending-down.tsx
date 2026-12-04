// lucide:trending-down
import type { SVGProps } from "react";

export function TrendingDown({ size, ...props }: SVGProps<SVGSVGElement> & { size?: number | string }) {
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
<path d="M16 17h6v-6" />
<path d="m22 17-8.5-8.5-5 5L2 7" />
</svg>
  );
}
