import { useState } from 'react';
import { Building2 } from 'lucide-react';

interface VenueImageProps {
  src: string;
  alt: string;
  title?: string;
  className?: string;
}

export function VenueImage({ src, alt, title, className = '' }: VenueImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F8F5EF] via-[#F2E9D8] to-[#F8F5EF] text-[#14243A]/70 p-4 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Building2 className="w-8 h-8 text-[#8C6A2B] mb-2" />
        <span className="text-xs font-medium text-[#14243A]/80 line-clamp-2">
          {title || alt}
        </span>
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
}
