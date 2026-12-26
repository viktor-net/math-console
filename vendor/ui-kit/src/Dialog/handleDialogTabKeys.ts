import type { KeyboardEvent } from 'react';

export function handleDialogTabKeys<Id extends string>(
  event: KeyboardEvent<HTMLElement>,
  index: number,
  tabs: readonly { id: Id }[],
  id: string,
  activeTabId: Id | undefined,
  busy: boolean | undefined,
  onTabChange: (id: Id) => void,
) {
  const count = tabs.length;
  let nextIndex: number;
  switch (event.key) {
    case 'ArrowLeft': nextIndex = (index + count - 1) % count; break;
    case 'ArrowRight': nextIndex = (index + 1) % count; break;
    case 'Home': nextIndex = 0; break;
    case 'End': nextIndex = count - 1; break;
    default: return;
  }
  event.preventDefault();
  if (busy) return;
  const nextTab = tabs[nextIndex];
  document.getElementById(`${id}-tab-${nextTab.id}`)?.focus();
  if (nextTab.id !== activeTabId) onTabChange(nextTab.id);
}
