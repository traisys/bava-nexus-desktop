import { useId, type ReactElement } from 'react';
import { useTheme } from '@mui/material/styles';

interface BrandLogoProps {
  size?: number;
}

export function BrandLogo({ size = 28 }: BrandLogoProps): ReactElement {
  const theme = useTheme();
  const gradientId = useId();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="BavaNexus"
    >
      <defs>
        <linearGradient id={gradientId} x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={theme.palette.primary.main} />
          <stop offset="100%" stopColor={theme.palette.secondary.main} />
        </linearGradient>
      </defs>
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="14"
        fill={theme.palette.surface.elevated}
        stroke={theme.palette.border.strong}
        strokeWidth="2"
      />
      <path
        d="M15 17H27C31.5 17 34.5 19.5 34.5 23.5C34.5 26.2 32.8 28.4 30.2 29.2C33.4 30 35.5 32.5 35.5 36C35.5 40.6 32 43.5 26.8 43.5H15V17ZM21 22V27.2H26.2C28 27.2 29 26.2 29 24.6C29 23 28 22 26.2 22H21ZM21 32.2V38.5H26.8C28.8 38.5 30 37.3 30 35.4C30 33.4 28.8 32.2 26.8 32.2H21Z"
        fill={`url(#${gradientId})`}
      />
      <path
        d="M39 43.5V17H44.6L52.8 32.4V17H58.2V43.5H52.8L44.4 27.8V43.5H39Z"
        fill={`url(#${gradientId})`}
      />
    </svg>
  );
}
