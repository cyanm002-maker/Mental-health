'use client';

/**
 * Serene editorial SVG & layered gradient artwork for the pillar cards,
 * circular student collage, and sage guided-stillness preview.
 * Works completely offline with zero external image dependencies.
 */

export type PillarArtVariant = 'warm' | 'botanical' | 'ceramic' | 'stillness';

export function PillarArtwork({ variant }: { variant: PillarArtVariant }) {
  if (variant === 'warm') {
    return (
      <svg viewBox="0 0 320 420" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="warmBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f3e6d6" />
            <stop offset="52%" stopColor="#dfc2a3" />
            <stop offset="100%" stopColor="#b08b6f" />
          </linearGradient>
          <radialGradient id="sunGlow" cx="68%" cy="32%" r="55%">
            <stop offset="0%" stopColor="#fff8ee" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#fff8ee" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="420" fill="url(#warmBg)" />
        <rect width="320" height="420" fill="url(#sunGlow)" />
        {/* Soft architectural window light shafts */}
        <path d="M-20 40 L210 0 L340 240 L110 420 Z" fill="rgba(255,250,242,0.18)" />
        {/* Serene organic wheat / botanical curves */}
        <g stroke="rgba(255,248,236,0.72)" fill="none" strokeWidth="1.6">
          <path d="M58 430 Q74 280 132 150 T165 30" />
          <path d="M98 430 Q108 300 175 180 T240 60" />
          <path d="M30 430 Q62 320 90 210 T108 75" />
        </g>
        <g fill="rgba(255,249,240,0.62)">
          <ellipse cx="128" cy="155" rx="18" ry="6" transform="rotate(-38 128 155)" />
          <ellipse cx="152" cy="128" rx="16" ry="5" transform="rotate(-24 152 128)" />
          <ellipse cx="108" cy="198" rx="20" ry="6" transform="rotate(-48 108 198)" />
          <ellipse cx="182" cy="178" rx="19" ry="6" transform="rotate(-26 182 178)" />
          <ellipse cx="204" cy="142" rx="17" ry="5" transform="rotate(-18 204 142)" />
          <ellipse cx="90" cy="240" rx="18" ry="5" transform="rotate(-55 90 240)" />
        </g>
        <circle cx="220" cy="112" r="56" fill="rgba(255,244,230,0.3)" />
      </svg>
    );
  }

  if (variant === 'botanical') {
    return (
      <svg viewBox="0 0 320 420" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="botBg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#eff4ec" />
            <stop offset="55%" stopColor="#dbe6d6" />
            <stop offset="100%" stopColor="#8fa883" />
          </linearGradient>
          <radialGradient id="botLight" cx="25%" cy="22%" r="60%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="420" fill="url(#botBg)" />
        <rect width="320" height="420" fill="url(#botLight)" />
        {/* Soft eucalyptus shadows */}
        <g opacity="0.22" fill="#445c3c">
          <ellipse cx="110" cy="165" rx="46" ry="24" transform="rotate(-35 110 165)" />
          <ellipse cx="185" cy="215" rx="52" ry="25" transform="rotate(24 185 215)" />
          <ellipse cx="132" cy="260" rx="44" ry="22" transform="rotate(-22 132 260)" />
        </g>
        {/* Crisp calm stem & botanical leaves */}
        <path d="M164 430 Q152 290 168 175 T152 40" stroke="#4d6844" strokeWidth="3.5" fill="none" />
        <path d="M160 280 Q218 220 264 162" stroke="#5b7750" strokeWidth="2.4" fill="none" />
        <path d="M162 240 Q112 190 66 138" stroke="#5b7750" strokeWidth="2.4" fill="none" />
        <g fill="#5f7e52">
          <ellipse cx="122" cy="108" rx="34" ry="18" transform="rotate(-32 122 108)" opacity="0.9" />
          <ellipse cx="204" cy="116" rx="36" ry="19" transform="rotate(28 204 116)" opacity="0.86" />
          <ellipse cx="114" cy="184" rx="42" ry="21" transform="rotate(-26 114 184)" opacity="0.95" />
          <ellipse cx="218" cy="194" rx="40" ry="20" transform="rotate(24 218 194)" opacity="0.88" />
          <ellipse cx="128" cy="262" rx="38" ry="19" transform="rotate(-18 128 262)" opacity="0.9" />
          <ellipse cx="206" cy="272" rx="36" ry="18" transform="rotate(22 206 272)" opacity="0.82" />
          <ellipse cx="152" cy="56" rx="22" ry="30" opacity="0.88" />
        </g>
        <circle cx="92" cy="72" r="46" fill="rgba(255,255,255,0.34)" />
      </svg>
    );
  }

  if (variant === 'ceramic') {
    return (
      <svg viewBox="0 0 320 420" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="cerBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f5f0ea" />
            <stop offset="50%" stopColor="#e6ddd2" />
            <stop offset="100%" stopColor="#b8a596" />
          </linearGradient>
          <radialGradient id="cerLight" cx="50%" cy="28%" r="55%">
            <stop offset="0%" stopColor="#fffdf9" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#fffdf9" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="320" height="420" fill="url(#cerBg)" />
        <rect width="320" height="420" fill="url(#cerLight)" />
        {/* Stacked calm ceramic stones / bowls motif */}
        <ellipse cx="160" cy="298" rx="92" ry="22" fill="rgba(86,68,54,0.16)" />
        <ellipse cx="160" cy="242" rx="78" ry="62" fill="#f7f4ef" />
        <ellipse cx="160" cy="206" rx="78" ry="22" fill="#dcd1c4" />
        <ellipse cx="160" cy="206" rx="68" ry="17" fill="#c7a98d" />
        {/* Subtle rising steam ribbons */}
        <g stroke="rgba(255,255,255,0.72)" strokeWidth="2.2" fill="none" strokeLinecap="round">
          <path d="M132 172 Q122 142 138 112 T128 62" />
          <path d="M162 164 Q174 134 156 104 T168 52" />
          <path d="M192 174 Q182 146 196 118 T188 74" />
        </g>
        {/* Minimal ceramic ring behind */}
        <circle cx="160" cy="148" r="76" stroke="rgba(255,255,255,0.52)" strokeWidth="1.4" fill="none" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 320 420" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="stillBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e6f0fb" />
          <stop offset="48%" stopColor="#b8d0ef" />
          <stop offset="100%" stopColor="#4f74b4" />
        </linearGradient>
        <radialGradient id="stillOrb" cx="50%" cy="38%" r="48%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
          <stop offset="45%" stopColor="#d7e8fc" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#4f74b4" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="320" height="420" fill="url(#stillBg)" />
      <rect width="320" height="420" fill="url(#stillOrb)" />
      {/* Concentric breathing ripples */}
      <circle cx="160" cy="176" r="118" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" />
      <circle cx="160" cy="176" r="88" fill="none" stroke="rgba(255,255,255,0.62)" strokeWidth="1.5" />
      <circle cx="160" cy="176" r="58" fill="rgba(255,255,255,0.28)" stroke="rgba(255,255,255,0.85)" strokeWidth="1.6" />
      {/* Minimalist seated horizon arc */}
      <path d="M56 300 Q160 226 264 300" fill="rgba(24,52,102,0.26)" />
      <circle cx="160" cy="176" r="26" fill="rgba(255,255,255,0.86)" />
      {/* Calm sun arch */}
      <path d="M98 330 L222 330" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
    </svg>
  );
}
