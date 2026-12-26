import { Button } from '../Button/Button';
import { Icon } from '../Icon';
import { Chevron } from './Chevron';
import s from './TreeToolbar.module.css';

type TreeToolbarProps = {
  onLocate?: () => void;
  canCollapse: boolean;
  canExpand: boolean;
  onToggleAll: (open: boolean) => void;
};

export function TreeToolbar({ onLocate, canCollapse, canExpand, onToggleAll }: TreeToolbarProps) {
  return <div className={s.actions}>
    <Button type="button" title="Показать в дереве" aria-label="Показать в дереве" disabled={!onLocate} onClick={onLocate}>
      <Icon name="arrowLeftRight" />
    </Button>
    <Button type="button" title="Свернуть всё" aria-label="Свернуть всё"
      disabled={!canCollapse} onClick={() => onToggleAll(false)}>
      <Chevron double direction="up" />
    </Button>
    <Button type="button" title="Развернуть всё" aria-label="Развернуть всё"
      disabled={!canExpand} onClick={() => onToggleAll(true)}>
      <Chevron double direction="down" />
    </Button>
  </div>;
}
