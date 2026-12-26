import { avatarFingerprints } from './avatar-fingerprints';
import styles from './Avatar.module.css';

export { identifyAvatar } from './identify-avatar';

export const defaultAvatarFile = 'default.png';
const palettes = new Map([defaultAvatarFile, ...Object.keys(avatarFingerprints)]
  .map((file, index) => [file, index % 4]));

export type AvatarSource = { src: string; preset?: string };

export function Avatar({ src, preset, size, lazy, onError }: AvatarSource & {
  size?: number;
  lazy?: boolean;
  onError?: () => void;
}) {
  const tone = preset ? palettes.get(preset) : undefined;
  return (
    <span className={styles.avatar} data-tone={tone} style={size ? { width: size } : undefined}>
      <img src={src} alt="" loading={lazy ? 'lazy' : undefined} onError={onError} />
    </span>
  );
}
