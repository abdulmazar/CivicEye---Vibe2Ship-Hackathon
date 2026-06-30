import React from "react";

interface LogoProps {
  className?: string;
  size?: number;
}

export const Logo: React.FC<LogoProps> = ({ className = "", size = 40 }) => {
  return (
    <svg
      id="civiceye-logo"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 200 200"
      width={size}
      height={size}
      className={`select-none ${className}`}
    >
      <defs>
        <linearGradient id="shield-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF9933" />
          <stop offset="36%" stopColor="#FF9933" />
          <stop offset="36%" stopColor="#FFFFFF" />
          <stop offset="64%" stopColor="#FFFFFF" />
          <stop offset="64%" stopColor="#138808" />
          <stop offset="100%" stopColor="#138808" />
        </linearGradient>
        <linearGradient id="ring-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FF9933" />
          <stop offset="50%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#138808" />
        </linearGradient>
        <filter id="logo-shadow" x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" floodOpacity="0.15" />
        </filter>
      </defs>
      
      {/* Outer ring */}
      <circle cx="100" cy="100" r="92" fill="#ffffff" stroke="url(#ring-grad)" strokeWidth="6" filter="url(#logo-shadow)" />
      
      {/* Shield with Indian flag gradient */}
      <path d="M 55,60 Q 100,45 145,60 L 145,110 Q 145,152 100,168 Q 55,152 55,110 Z" fill="url(#shield-grad)" filter="url(#logo-shadow)" />
      
      {/* Sclera (White eye background) */}
      <path d="M 62,105 Q 100,72 138,105 Q 100,138 62,105 Z" fill="#ffffff" stroke="#1A3F7A" strokeWidth="5" strokeLinejoin="round" />
      
      {/* Pupil / Iris (Ashoka Chakra) */}
      <circle cx="100" cy="105" r="23" fill="#ffffff" stroke="#1A3F7A" strokeWidth="3" />
      
      {/* 24 Spokes of Ashoka Chakra */}
      <g stroke="#1A3F7A" strokeWidth="1.2">
        <line x1="100" y1="82" x2="100" y2="128" />
        <line x1="100" y1="82" x2="100" y2="128" transform="rotate(15 100 105)" />
        <line x1="100" y1="82" x2="100" y2="128" transform="rotate(30 100 105)" />
        <line x1="100" y1="82" x2="100" y2="128" transform="rotate(45 100 105)" />
        <line x1="100" y1="82" x2="100" y2="128" transform="rotate(60 100 105)" />
        <line x1="100" y1="82" x2="100" y2="128" transform="rotate(75 100 105)" />
        <line x1="100" y1="82" x2="100" y2="128" transform="rotate(90 100 105)" />
        <line x1="100" y1="82" x2="100" y2="128" transform="rotate(105 100 105)" />
        <line x1="100" y1="82" x2="100" y2="128" transform="rotate(120 100 105)" />
        <line x1="100" y1="82" x2="100" y2="128" transform="rotate(135 100 105)" />
        <line x1="100" y1="82" x2="100" y2="128" transform="rotate(150 100 105)" />
        <line x1="100" y1="82" x2="100" y2="128" transform="rotate(165 100 105)" />
      </g>
      
      {/* Center circle of the Chakra */}
      <circle cx="100" cy="105" r="4.5" fill="#1A3F7A" />
    </svg>
  );
};
