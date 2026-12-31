import React, { useState } from 'react';
import type { PatronEscudo } from '../models';
import { textoContraste } from './uiHelpers';

interface ClubCrestProps {
  sigla: string;
  colorPrimario: string;
  colorSecundario: string;
  patron?: PatronEscudo;
  escudoUrl?: string;
  size?: number;
  className?: string;
}

export const ClubCrest: React.FC<ClubCrestProps> = ({
  sigla,
  colorPrimario,
  colorSecundario,
  patron = 'BASTONES',
  escudoUrl,
  size = 56,
  className = '',
}) => {
  const clipId = React.useId();
  const [imgError, setImgError] = useState(false);
  const textoBanner = textoContraste(colorSecundario);

  if (escudoUrl && !imgError) {
    return (
      <img
        src={escudoUrl}
        alt={`Escudo ${sigla}`}
        width={size}
        height={size}
        onError={() => setImgError(true)}
        style={{ width: size, height: size }}
        className={`shrink-0 object-contain drop-shadow-[2px_2px_0px_#0b1528] ${className}`}
      />
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 112"
      className={`shrink-0 drop-shadow-[2px_2px_0px_#18181b] ${className}`}
      aria-label={`Escudo ${sigla}`}
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M12 10 H88 V58 C88 83 68 98 50 106 C32 98 12 83 12 58 Z" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="100" height="112" fill={colorPrimario} />

        {patron === 'BASTONES' && (
          <>
            <rect x="22" y="0" width="14" height="112" fill={colorSecundario} />
            <rect x="48" y="0" width="14" height="112" fill={colorSecundario} />
            <rect x="74" y="0" width="14" height="112" fill={colorSecundario} />
          </>
        )}

        {patron === 'FRANJA' && (
          <rect x="0" y="38" width="100" height="28" fill={colorSecundario} />
        )}

        {patron === 'BANDA' && (
          <polygon points="0,12 22,0 100,82 78,104" fill={colorSecundario} />
        )}

        {patron === 'MITADES' && (
          <rect x="50" y="0" width="50" height="112" fill={colorSecundario} />
        )}

        {patron === 'CRUZ' && (
          <polygon points="10,16 50,58 90,16 90,34 50,76 10,34" fill={colorSecundario} />
        )}

        <polygon points="12,10 52,10 12,56" fill="#ffffff" fillOpacity="0.16" />
        <rect x="12" y="42" width="76" height="24" fill={colorSecundario} stroke="#18181b" strokeWidth="3.5" />
      </g>

      <path
        d="M12 10 H88 V58 C88 83 68 98 50 106 C32 98 12 83 12 58 Z"
        fill="none"
        stroke="#18181b"
        strokeWidth="6"
        strokeLinejoin="round"
      />

      <text
        x="50"
        y="60"
        textAnchor="middle"
        fill={textoBanner}
        fontFamily="'Chakra Petch', sans-serif"
        fontWeight="700"
        fontSize="20"
        letterSpacing="1"
      >
        {sigla}
      </text>
    </svg>
  );
};
