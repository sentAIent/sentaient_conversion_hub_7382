// lucide:target
import type { SVGProps } from "react";

export function Target({ size, ...props }: SVGProps<SVGSVGElement> & { size?: number | string }) {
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
<circle cx="12" cy="12" r="10" />
<circle cx="12" cy="12" r="6" />
<circle cx="12" cy="12" r="2" />
</svg>
  );
}
