/** An Android phone frame drawn in SVG with a real app screenshot inside (screens are 1080x2340). */
export function PhoneShot({ src, alt, id, className = "" }: { src: string; alt: string; id: string; className?: string }) {
  const cid = `clip-${id}`;
  return (
    <svg className={`pshot ${className}`} viewBox="145 34 211 427" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={alt}>
      <defs><clipPath id={cid}><rect x="156" y="42" width="189" height="409.5" rx="26" /></clipPath></defs>
      <g fill="#c9cacd" stroke="#6f7176" strokeWidth=".8">
        <rect x="147.6" y="150" width="5" height="26" rx="1.5" /><rect x="348.4" y="150" width="5" height="26" rx="1.5" />
        <rect x="348.4" y="184" width="5" height="26" rx="1.5" /><rect x="348.4" y="226" width="5" height="40" rx="1.5" />
      </g>
      <rect x="150" y="36" width="201" height="421.5" rx="33" fill="#d6d7da" stroke="#6f7176" strokeWidth=".9" />
      <rect x="152" y="38" width="197" height="417.5" rx="31" fill="#0b0b0c" />
      <g clipPath={`url(#${cid})`}>
        <image href={src} x="156" y="42" width="189" height="409.5" preserveAspectRatio="xMidYMin slice" />
        <rect x="156" y="42" width="189" height="24" fill="#f9f8fe" />
        <text x="172" y="58" fontSize="9" fontWeight="600" fill="#1b1b1f" fontFamily="Arial,sans-serif">9:41</text>
        <g fill="#1b1b1f"><path d="M296 56.5a8 8 0 0 1 11 0l-5.5 6z" /><path d="M310 62.5h8.5v-9.5z" /><rect x="322" y="53.5" width="9" height="9" rx="2.2" /></g>
      </g>
      <circle cx="250.5" cy="53" r="4.8" fill="#0b0b0c" /><circle cx="250.5" cy="53" r="1.8" fill="#1c2433" />
    </svg>
  );
}
