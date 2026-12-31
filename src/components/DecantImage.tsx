import { useState } from 'react';
import { getFallbackPalette, type Cologne } from '../data/catalog';

interface DecantImageProps {
  cologne: Cologne;
  className?: string;
}

export function DecantImage({ cologne, className = '' }: DecantImageProps) {
  const [failed, setFailed] = useState(false);

  if (!failed && cologne.imageUrl) {
    return (
      <img
        src={cologne.imageUrl}
        alt={`${cologne.house} ${cologne.name} 5 ml decant atomizer`}
        referrerPolicy="no-referrer"
        loading={cologne.featured ? 'eager' : 'lazy'}
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }

  const { bg, bottle, cap, accent, text } = getFallbackPalette(cologne.id);

  return (
    <div
      role="img"
      aria-label={`${cologne.house} ${cologne.name} 5 ml decant atomizer`}
      className={`flex flex-col items-center justify-center relative overflow-hidden select-none ${className}`}
      style={{ backgroundColor: bg }}
    >
      <svg viewBox="0 0 240 200" className="w-4/5 h-4/5 max-w-[260px]" aria-hidden="true">
        <ellipse cx="122" cy="176" rx="64" ry="8" fill={bottle} opacity="0.14" />
        <rect x="64" y="64" width="66" height="106" rx="8" fill={bottle} />
        <rect x="70" y="70" width="12" height="94" rx="4" fill="#FFFFFF" opacity="0.16" />
        <rect x="85" y="42" width="24" height="22" rx="2" fill={cap} />
        <rect x="80" y="26" width="34" height="18" rx="3" fill={cap} />
        <rect x="73" y="96" width="48" height="44" rx="2" fill="#FDF9F3" opacity="0.95" />
        <line x1="80" y1="112" x2="114" y2="112" stroke={accent} strokeWidth="1.5" />
        <text
          x="97"
          y="108"
          textAnchor="middle"
          fontSize="6.5"
          fontFamily="Lato, sans-serif"
          fontWeight="700"
          letterSpacing="0.8"
          fill={text}
        >
          {cologne.house.slice(0, 11).toUpperCase()}
        </text>
        <text
          x="97"
          y="126"
          textAnchor="middle"
          fontSize="7"
          fontFamily="Cormorant Garamond, Georgia, serif"
          fontWeight="600"
          fill={text}
        >
          {cologne.name.slice(0, 14)}
        </text>
        <rect
          x="150"
          y="102"
          width="24"
          height="68"
          rx="5"
          fill="#FFFFFF"
          opacity="0.82"
          stroke={bottle}
          strokeWidth="1.5"
        />
        <rect x="152" y="122" width="20" height="46" rx="3" fill={accent} opacity="0.58" />
        <rect x="156" y="88" width="12" height="14" rx="1.5" fill={cap} />
        <rect x="154" y="79" width="16" height="9" rx="2" fill="#2B2A26" />
        <rect x="153" y="132" width="18" height="22" rx="1" fill="#FDF9F3" />
        <text
          x="162"
          y="146"
          textAnchor="middle"
          fontSize="6"
          fontFamily="Source Code Pro, monospace"
          fontWeight="600"
          fill="#1C1C18"
        >
          5 ml
        </text>
      </svg>
    </div>
  );
}
