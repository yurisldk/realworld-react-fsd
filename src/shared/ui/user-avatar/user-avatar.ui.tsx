import type { SyntheticEvent } from 'react';

export const DEFAULT_AVATAR_URL = '/default-avatar.svg';

export function resolveAvatarUrl(image?: string | null) {
  const trimmed = image?.trim();
  return trimmed ? trimmed : DEFAULT_AVATAR_URL;
}

type UserAvatarProps = {
  image?: string | null;
  alt: string;
  className?: string;
};

export function UserAvatar({ image, alt, className }: UserAvatarProps) {
  const handleError = (event: SyntheticEvent<HTMLImageElement>) => {
    const img = event.currentTarget;
    if (!img.src.endsWith(DEFAULT_AVATAR_URL)) {
      img.src = DEFAULT_AVATAR_URL;
    }
  };

  return <img src={resolveAvatarUrl(image)} alt={alt} className={className} onError={handleError} />;
}
