import React, { useId } from 'react';
import { LudoPieceTheme } from '../types';

interface LudoPieceSpriteProps {
  pieceTheme: LudoPieceTheme;
  fill: string;
  highlight: string;
  edge: string;
  isMovable?: boolean;
  className?: string;
}

export const LudoPieceSprite: React.FC<LudoPieceSpriteProps> = ({
  pieceTheme,
  fill,
  highlight,
  edge,
  isMovable = false,
  className = 'w-full h-full',
}) => {
  const uid = useId().replace(/:/g, '');
  const bodyGradId = `body_${uid}`;
  const plinthGradId = `plinth_${uid}`;
  const glassGradId = `glass_${uid}`;
  const outline = isMovable ? '#FEF08A' : '#14110F';
  const strokeW = isMovable ? 2.8 : 2.3;

  if (pieceTheme === 'suv') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={bodyGradId} x1="12%" y1="10%" x2="88%" y2="92%">
            <stop offset="0%" stopColor={highlight} />
            <stop offset="46%" stopColor={fill} />
            <stop offset="100%" stopColor={edge} />
          </linearGradient>
          <linearGradient id={glassGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="50%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
        </defs>

        {/* Subtle oval base disc so SUV reads cleanly as a board piece */}
        <ellipse cx="32" cy="52" rx="22" ry="8.5" fill={edge} stroke={outline} strokeWidth="2" />
        <ellipse cx="31.5" cy="50.5" rx="19" ry="6.5" fill="#1F2937" opacity="0.4" />

        {/* Rear & Front Tires (left-side visible perspective) */}
        <ellipse cx="19" cy="46.5" rx="5.5" ry="6.2" fill="#18181B" stroke="#09090B" strokeWidth="1.8" />
        <ellipse cx="19" cy="46.5" rx="2.4" ry="2.8" fill="#D4D4D8" />
        <ellipse cx="38" cy="51.5" rx="5.8" ry="6.4" fill="#18181B" stroke="#09090B" strokeWidth="1.8" />
        <ellipse cx="38" cy="51.5" rx="2.5" ry="2.9" fill="#E4E4E7" />

        {/* Lower armored bumper & side skirt */}
        <path
          d="M11 38 L37 48 L54 40 L54 32 L37 39 L11 30 Z"
          fill={edge}
          stroke={outline}
          strokeWidth={strokeW}
          strokeLinejoin="round"
        />

        {/* Main 2.5D Isometric SUV Chassis & Cabin */}
        <path
          d="M10 32 L12 24 L21 15 L40 13 L49 24 L55 29 L54 38 L37 46 L11 36 Z"
          fill={`url(#${bodyGradId})`}
          stroke={outline}
          strokeWidth={strokeW}
          strokeLinejoin="round"
        />

        {/* Top-left sunlit roof plane */}
        <path
          d="M21 16 L39 14 L46 23 L29 26 Z"
          fill={highlight}
          opacity="0.9"
        />

        {/* Roof rack / spoiler */}
        <path d="M23 16.5 L38 14.5" stroke="#18181B" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M22.5 16 L37.5 14" stroke="#F8FAFC" strokeWidth="0.9" strokeLinecap="round" opacity="0.85" />

        {/* Front Windshield (facing isometric camera) */}
        <path
          d="M30 26 L46.5 23.5 L51.5 29 L36.5 33 Z"
          fill={`url(#${glassGradId})`}
          stroke="#0F172A"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        {/* Windshield top-left glare */}
        <path d="M33 26.8 L39 25.8 L36 30.8 L33 30.5 Z" fill="#FFFFFF" opacity="0.55" />

        {/* Side Windows */}
        <path
          d="M14.5 25 L20.5 18 L27.5 25 L13.5 30 Z"
          fill={`url(#${glassGradId})`}
          stroke="#0F172A"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* Headlights + Front Grille */}
        <polygon points="39,37 51,32 51,36 39,41" fill="#18181B" />
        <circle cx="40.5" cy="37.5" r="2" fill="#FEF08A" stroke="#CA8A04" strokeWidth="0.7" />
        <circle cx="51" cy="33" r="1.9" fill="#FEF08A" stroke="#CA8A04" strokeWidth="0.7" />

        {/* Top-left rim highlight edge */}
        <path
          d="M11.5 31 L13 24.5 L21.2 15.8 L39 14"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.7"
        />
      </svg>
    );
  }

  if (pieceTheme === 'bike') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={bodyGradId} x1="15%" y1="10%" x2="88%" y2="88%">
            <stop offset="0%" stopColor={highlight} />
            <stop offset="48%" stopColor={fill} />
            <stop offset="100%" stopColor={edge} />
          </linearGradient>
          <linearGradient id={glassGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
        </defs>

        {/* Ground display disc */}
        <ellipse cx="32" cy="52.5" rx="20" ry="7.8" fill={edge} stroke={outline} strokeWidth="2" />

        {/* Rear Sport Tire */}
        <circle cx="19" cy="43" r="8.5" fill="#18181B" stroke={outline} strokeWidth="2" />
        <circle cx="19" cy="43" r="4.3" fill={highlight} stroke="#09090B" strokeWidth="1.3" />
        <circle cx="19" cy="43" r="1.8" fill="#E4E4E7" />

        {/* Front Sport Tire */}
        <circle cx="45" cy="46" r="8.2" fill="#18181B" stroke={outline} strokeWidth="2" />
        <circle cx="45" cy="46" r="4.1" fill={highlight} stroke="#09090B" strokeWidth="1.3" />
        <circle cx="45" cy="46" r="1.7" fill="#E4E4E7" />

        {/* Exhaust & Engine Block */}
        <path
          d="M17 42 L29 43 L38 39 L33 33 L21 35 Z"
          fill="#27272A"
          stroke="#09090B"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <path d="M12 40 L26 42" stroke="#D4D4D8" strokeWidth="2.6" strokeLinecap="round" />

        {/* Front Fork */}
        <path d="M39 23 L45 46" stroke="#D4D4D8" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M39 23 L45 46" stroke="#18181B" strokeWidth="1" strokeLinecap="round" />

        {/* Aerodynamic Tank, Tail Cowl & Front Fairing */}
        <path
          d="M12 27 L23 28 L31 22 L43 21 L50 28 L46 37 L35 37 L27 32 L15 32 Z"
          fill={`url(#${bodyGradId})`}
          stroke={outline}
          strokeWidth={strokeW}
          strokeLinejoin="round"
        />

        {/* Saddle Seat */}
        <path d="M19 28.5 Q25 30 30 27 L26 31.5 L17 30.5 Z" fill="#18181B" />

        {/* Windscreen Visor */}
        <path
          d="M35 21 L42 15 L46 22 L38 24 Z"
          fill={`url(#${glassGradId})`}
          stroke={outline}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Headlight & Handlebar */}
        <ellipse cx="48.5" cy="29.5" rx="2.3" ry="1.8" fill="#FEF08A" stroke="#CA8A04" strokeWidth="0.7" />
        <path d="M34 19 L40 18.5" stroke="#E4E4E7" strokeWidth="2.2" strokeLinecap="round" />

        {/* Top-left rim highlight along tank & fairing */}
        <path
          d="M14 27.5 L23 28.2 L31.5 22.8 L42 21.8"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.78"
        />
      </svg>
    );
  }

  // Default: Stylized 2.5D Chess Knight / Horse Bust
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={bodyGradId} x1="12%" y1="8%" x2="88%" y2="90%">
          <stop offset="0%" stopColor={highlight} />
          <stop offset="48%" stopColor={fill} />
          <stop offset="100%" stopColor={edge} />
        </linearGradient>
        <linearGradient id={plinthGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={highlight} />
          <stop offset="45%" stopColor={fill} />
          <stop offset="100%" stopColor={edge} />
        </linearGradient>
      </defs>

      {/* Tiered 2.5D Beveled Pedestal Base */}
      <ellipse cx="32" cy="53" rx="20" ry="7.8" fill={edge} stroke={outline} strokeWidth={strokeW} />
      <ellipse cx="32" cy="49.5" rx="18" ry="6.6" fill={`url(#${plinthGradId})`} stroke={outline} strokeWidth="1.8" />
      <ellipse cx="31" cy="48.2" rx="14" ry="4.5" fill={highlight} opacity="0.45" />

      {/* Sculpted Stallion Horse Bust (facing isometric right-forward) */}
      <path
        d="M21 48
           C19 39, 17.5 31, 20 22
           C21.5 16.5, 24.5 11.5, 29.5 8.5
           L33 6
           L35.5 10.5
           L40 8.5
           L39.5 14
           C44 16.5, 48.5 21, 50.5 25
           C51.5 27.2, 49.5 30, 46.5 30.2
           C43 30.5, 39.5 28.5, 36.5 27.8
           C35.2 31.5, 39 36.5, 43.5 41.5
           L45.5 48
           Z"
        fill={`url(#${bodyGradId})`}
        stroke={outline}
        strokeWidth={strokeW}
        strokeLinejoin="round"
      />

      {/* Armored Mane Ridges (top-left ridge highlight) */}
      <path
        d="M22.5 44 C20.5 36, 19.5 28, 22 21 C23.5 16.5, 26.5 12.5, 30.5 9.8"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.72"
      />
      <path
        d="M20.5 25 L25 26.2 M21.5 19.5 L26 21 M24.5 14.5 L28.5 16.5"
        stroke={edge}
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.65"
      />

      {/* Sculpted Chest & Cheek Shading (bottom-right shadow face) */}
      <path
        d="M35.5 28 C34 32, 37.5 37.5, 42.5 42.5 L44 47.5 L34 47.5 C31.5 40.5, 30.5 33, 35.5 28 Z"
        fill={edge}
        opacity="0.45"
      />

      {/* Bridle Collar Band + Gold Crest Stud */}
      <path
        d="M22 43.5 Q33 46.5 44 43.5"
        fill="none"
        stroke="#FDE68A"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Alert Eye + Nostril */}
      <ellipse cx="38.5" cy="17.5" rx="2.1" ry="1.5" fill="#FEF9C3" stroke="#14110F" strokeWidth="1" />
      <circle cx="38.8" cy="17.5" r="0.8" fill="#14110F" />
      <circle cx="47.5" cy="26.5" r="1.2" fill={edge} />
    </svg>
  );
};
