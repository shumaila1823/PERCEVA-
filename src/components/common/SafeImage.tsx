import React, { useState } from 'react';
import { Eye } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel = 'PERCEVA visual preview',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-[#0B1914] via-[#10251D] to-[#164B38] text-[#A7F3C5] p-6 text-center ${className}`}
      >
        <Eye className="h-10 w-10 opacity-70" aria-hidden="true" />
        <p className="text-sm text-[#A6B1AB]">{fallbackLabel}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
