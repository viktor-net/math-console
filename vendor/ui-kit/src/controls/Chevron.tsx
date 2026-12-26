import { Icon } from '../Icon';
import s from './Chevron.module.css';

type ChevronProps = {
  size?: number;
  className?: string;
  double?: boolean;
} & (
  | { panel: true; direction?: never; expanded?: never }
  | { panel?: false; direction?: 'right' | 'down'; expanded?: boolean }
  | { panel?: false; direction: 'left' | 'up'; expanded?: never }
);

export function Chevron({ direction = 'right', expanded, panel, double, size, className }: ChevronProps) {
  const facing = expanded ? (direction === 'right' ? 'down' : 'up') : direction;
  const horizontal = facing === 'right' || facing === 'left';
  const reversed = facing === 'left' || facing === 'up';
  const name = horizontal
    ? double ? 'chevronsRight' : 'chevronRight'
    : double ? 'chevronsDown' : 'chevronDown';
  return <Icon name={name} size={size}
    className={[s.chevron, reversed && s.reversed, panel && s.panel, className].filter(Boolean).join(' ')} />;
}
