import React from 'react';

interface BrandMarkProps {
  className?: string;
  size?: number;
  animated?: boolean;
  tone?: 'gold' | 'white';
}

/**
 * Geometric "Light Seam" KA rhombus mark (vector source).
 * Single diamond crystal outline + K/A shared diagonal & horizontal seam + center memory point.
 */
export const BrandMark: React.FC<BrandMarkProps> = ({
  className = '',
  size = 36,
  animated = false,
  tone = 'gold',
}) => {
  const strokeColor = tone === 'gold' ? '#C8A96A' : '#F7F2E8';
  const pointColor = tone === 'gold' ? '#F1DCA8' : '#FFFFFF';
  const height = Math.round(size * 1.4);

  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 100 140"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Crystal diamond outer bevel */}
      <polygon
        points="50,4 96,70 50,136 4,70"
        stroke="rgba(232, 237, 242, 0.28)"
        strokeWidth="1.5"
        className={animated ? 'animate-intro-draw' : undefined}
      />
      {/* K vertical stem */}
      <line
        x1="27"
        y1="44"
        x2="27"
        y2="96"
        stroke={strokeColor}
        strokeWidth="4.5"
        strokeLinecap="square"
        className={animated ? 'animate-intro-draw' : undefined}
      />
      {/* Shared Light Seam diagonal (K upper / A left) */}
      <line
        x1="27"
        y1="70"
        x2="52"
        y2="45"
        stroke={strokeColor}
        strokeWidth="4.5"
        strokeLinecap="square"
        className={animated ? 'animate-intro-draw' : undefined}
      />
      {/* K lower leg */}
      <line
        x1="27"
        y1="70"
        x2="50"
        y2="95"
        stroke={strokeColor}
        strokeWidth="4.5"
        strokeLinecap="square"
        className={animated ? 'animate-intro-draw' : undefined}
      />
      {/* A right diagonal & stem */}
      <polyline
        points="52,45 75,70 75,96"
        stroke={strokeColor}
        strokeWidth="4.5"
        strokeLinecap="square"
        strokeLinejoin="miter"
        className={animated ? 'animate-intro-draw' : undefined}
      />
      {/* Horizontal crossbar */}
      <line
        x1="27"
        y1="70"
        x2="75"
        y2="70"
        stroke={strokeColor}
        strokeWidth="4.5"
        strokeLinecap="square"
        className={animated ? 'animate-intro-draw' : undefined}
      />
      {/* Memory Point of Light */}
      <circle
        cx="50"
        cy="70"
        r="7.5"
        fill={pointColor}
        fillOpacity="0.16"
        className={animated ? 'animate-intro-point' : undefined}
      />
      <circle
        cx="50"
        cy="70"
        r="3.2"
        fill={pointColor}
        className={animated ? 'animate-intro-point' : undefined}
      />
    </svg>
  );
};
