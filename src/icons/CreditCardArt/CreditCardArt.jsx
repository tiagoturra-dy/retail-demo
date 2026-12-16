export const CreditCardArt = ({ width = 64, last4 = '1234' }) => (
  <svg width={width} height={(width / 1218) * 768} viewBox="0 0 1218 768" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={`Credit or debit card ending in ${last4}`}>
    <defs>
      <clipPath id="credit-card-art-clip"><rect width="1218" height="768" rx="50" /></clipPath>
    </defs>
    <g clipPath="url(#credit-card-art-clip)">
      <rect width="1218" height="768" fill="#85807B" />
      <circle cx="620" cy="760" r="640" fill="#8C8782" />
      <circle cx="1282" cy="445" r="580" stroke="#A9A49F" strokeWidth="8" />
      <circle cx="999" cy="122" r="80" fill="#EB001B" />
      <circle cx="1097" cy="122" r="80" fill="#F79E1B" />
      <path d="M1048 52.5a80 80 0 0 1 0 139 80 80 0 0 1 0-139Z" fill="#FF5F00" />
      <text x="80" y="153" fill="#fff" fontSize="52" fontWeight="600" fontFamily="sans-serif">credit | debit</text>
      <text x="80" y="680" fill="#fff" fontSize="64" fontFamily="sans-serif">•••• {last4}</text>
    </g>
  </svg>
);
