import type { PointerEvent as ReactPointerEvent } from 'react'

// Как в useDialogDrag консоли REON. В учебной консоли у окна одна панель.
const threshold = 8
const margin = 8
let frontDialog: HTMLDialogElement | undefined

function place(dialog: HTMLDialogElement, position?: { left: number; top: number }) {
  const rect = dialog.getBoundingClientRect()
  const { left, top } = position ?? rect
  const viewport = document.documentElement
  // При scrollbar-gutter: stable полоса прокрутки входит в clientWidth.
  dialog.style.left = Math.max(margin, Math.min(left, viewport.offsetWidth - rect.width - margin)) + 'px'
  dialog.style.top = Math.max(margin, Math.min(top, viewport.clientHeight - rect.height - margin)) + 'px'
}

function floatDialog(dialog: HTMLDialogElement) {
  dialog.close()
  dialog.setAttribute('data-positioned', '')
  dialog.show()
  const constrain = () => place(dialog)
  const observer = new ResizeObserver(constrain)
  observer.observe(dialog)
  window.addEventListener('resize', constrain)
  dialog.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return
    if (dialog.popover && dialog.querySelector(':popover-open')) return
    event.preventDefault()
    if (dialog.requestClose) dialog.requestClose()
    else dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
  })
  dialog.addEventListener('close', () => {
    // При переходе из модального режима close приходит уже после show.
    if (dialog.open) return
    if (frontDialog === dialog) frontDialog = undefined
    observer.disconnect()
    window.removeEventListener('resize', constrain)
  })
}

function raise(dialog: HTMLDialogElement) {
  if (frontDialog === dialog) return
  const focus = document.activeElement
  if (dialog.matches(':modal')) floatDialog(dialog)
  if (dialog.showPopover) {
    if (dialog.matches(':popover-open')) dialog.hidePopover()
    dialog.popover = 'manual'
    dialog.showPopover()
  }
  frontDialog = dialog
  if (focus instanceof HTMLElement && dialog.contains(focus)) focus.focus({ preventScroll: true })
}

// События из порталов React приходят в main. Выдвижное меню не относится к окнам UI Kit.
export function handleDialogPointerDown(event: ReactPointerEvent<HTMLElement>) {
  const { target, pointerId, clientX, clientY } = event
  if (!event.isPrimary || event.button !== 0 || event.defaultPrevented || !(target instanceof Element))
    return
  const dialog = target.closest<HTMLDialogElement>('dialog[data-dialog-surface]')
  if (!dialog?.open) return
  if (dialog.hasAttribute('data-positioned')) raise(dialog)
  // При уменьшении высоты под ручкой может оказаться ссылка. Её перетаскивание
  // прерывает жест, который уже обрабатывает DialogResizeHandle.
  if (target instanceof HTMLElement && target.hasAttribute('data-dialog-resize-handle')) {
    event.preventDefault()
    target.focus({ preventScroll: true })
    return
  }
  const header = target.closest('dialog[data-dialog-surface] > header')
  if (!header || target.closest('header > button, [data-dialog-drag-ignore]')) return
  const tabs = target.closest('[role="tablist"]')
  if (event.pointerType !== 'mouse' && tabs && tabs.scrollHeight > tabs.clientHeight) return

  const { left, top } = dialog.getBoundingClientRect()
  const controller = new AbortController()
  const options = { capture: true, signal: controller.signal }
  let moved = false

  const finish = () => {
    controller.abort()
    dialog.removeAttribute('data-dragging')
    if (header.hasPointerCapture(pointerId)) header.releasePointerCapture(pointerId)
  }

  function release(e: PointerEvent) {
    if (e.pointerId === pointerId) finish()
  }

  const move = (e: PointerEvent) => {
    if (e.pointerId !== pointerId) return
    if (!(e.buttons & 1) || !dialog.open) return finish()
    const dx = e.clientX - clientX
    const dy = e.clientY - clientY
    if (!moved && Math.hypot(dx, dy) < threshold) return
    e.preventDefault()
    if (!moved) {
      moved = true
      raise(dialog)
      dialog.setAttribute('data-dragging', '')
      // После перетаскивания клик получает шапка, а не кнопка под указателем.
      header.setPointerCapture(pointerId)
    }
    place(dialog, { left: left + dx, top: top + dy })
  }

  window.addEventListener('dragstart', (e) => e.preventDefault(), options)
  window.addEventListener('pointermove', move, options)
  window.addEventListener('pointerup', release, options)
  window.addEventListener('pointercancel', release, options)
  window.addEventListener('blur', finish, { signal: controller.signal })
}
