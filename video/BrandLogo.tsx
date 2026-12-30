import React from 'react';
import { Img, staticFile } from 'remotion';

interface BrandLogoProps {
  src: string;
  alt: string;
  size?: number;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ src, alt, size = 44, className }) => {
  const cleanSrc = src.startsWith('/') ? src.slice(1) : src;
  return (
    <Img
      src={staticFile(cleanSrc)}
      alt={alt}
      style={{
        width: size,
        height: size,
        objectFit: 'contain',
        display: 'block',
      }}
      className={className}
    />
  );
};
