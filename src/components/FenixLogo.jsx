import { useId } from 'react';
import styled, { useTheme } from 'styled-components';

const WING =
  'M32 18 C33.8 18 35 19.5 35 21.5 L36.5 26 C43 23 51 19.5 61 16 C57 24 50 30 42 33 ' +
  'C46 33.5 50 33 54 31.5 C50 38 44 41.5 38.5 42.5 C40 47 41 52 39 58 ' +
  'C37.5 55 35.5 53.5 34 53 C34.5 57 33.5 60 32 63 Z';

/**
 * Marca gráfica SVG oficial do ecossistema Fênix (Fênix Cam / Fenix3D).
 */
export function FenixLogoMark({ size = 40, title = 'Fênix Calc - 3D' }) {
  const uid = useId().replace(/:/g, '');
  const theme = useTheme();
  const isDark = theme?.mode !== 'light';
  const hotendColor = isDark ? '#3B82F6' : '#1E3A8A';
  const gradId = `fc-flame-${uid}`;
  const maskId = `fc-layers-${uid}`;
  const patternId = `fc-stripes-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
      style={{ flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF8A2B" />
          <stop offset="35%" stopColor="#FF6A1A" />
          <stop offset="65%" stopColor="#D7263D" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <pattern id={patternId} width="64" height="3" patternUnits="userSpaceOnUse">
          <rect width="64" height="2.15" fill="#fff" />
        </pattern>
        <mask id={maskId}>
          <rect width="64" height="64" fill={`url(#${patternId})`} />
        </mask>
      </defs>

      <g fill={hotendColor}>
        <rect x="26" y="1" width="12" height="1.8" rx="0.6" />
        <rect x="26" y="3.6" width="12" height="1.8" rx="0.6" />
        <rect x="26" y="6.2" width="12" height="1.8" rx="0.6" />
        <rect x="31" y="8" width="2" height="2" />
      </g>
      <rect x="27.5" y="10" width="9" height="4" rx="0.8" fill="#D7263D" />
      <path d="M29.5 14 H34.5 L33 16.4 H31 Z" fill={hotendColor} />
      <circle cx="32" cy="17" r="0.9" fill="#FF6A1A" />

      <g mask={`url(#${maskId})`} fill={`url(#${gradId})`}>
        <path d={WING} />
        <path d={WING} transform="translate(64 0) scale(-1 1)" />
      </g>
    </svg>
  );
}

const Wrap = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 12px;
`;

const BrandTitle = styled.h1`
  font-family: ${({ theme }) => theme.fonts.display};
  font-weight: 800;
  font-size: ${({ $size }) => Math.round($size * 0.58)}px;
  letter-spacing: -0.03em;
  line-height: 1.1;
  color: ${({ theme }) => theme.colors.text};

  em {
    font-style: normal;
    color: ${({ theme }) => theme.colors.ember};
  }

  @media (max-width: 600px) {
    font-size: 1.2rem;
  }
`;

/**
 * Logo completa com o emblema do Fênix Cam e o título Fênix Calc - 3D.
 */
export function FenixLogo({ size = 40 }) {
  return (
    <Wrap>
      <FenixLogoMark size={size} title="Fênix Calc - 3D" />
      <BrandTitle $size={size}>
        Fênix <em>Calc - 3D</em>
      </BrandTitle>
    </Wrap>
  );
}

export default FenixLogo;
