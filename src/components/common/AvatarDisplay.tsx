import React, { useState, useEffect } from 'react';

interface AvatarDisplayProps {
  avatar?: string | null;
  alt?: string;
  className?: string;
  imgClassName?: string;
}

function isSafeHttpsUrl(value?: string | null): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed.startsWith('https://')) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

export default function AvatarDisplay({
  avatar,
  alt = 'Student avatar',
  className = '',
  imgClassName = 'w-full h-full object-cover rounded-inherit'
}: AvatarDisplayProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [avatar]);

  if (isSafeHttpsUrl(avatar) && !imgError) {
    return (
      <img
        src={avatar!.trim()}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={imgClassName}
      />
    );
  }

  // Never display raw broken URL text in the UI
  const safeLabel = avatar && !/^https?:\/\//i.test(avatar.trim()) ? avatar.trim() : '🎓';

  return <span className={className}>{safeLabel}</span>;
}
