import { useLayoutEffect, useRef } from 'react';

export function DialogLabel({ text, className }: { text: string; className: string }) {
  const labelRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const label = labelRef.current;
    if (!label) return;

    const updateOverflow = () => {
      label.toggleAttribute('data-overflow', label.scrollWidth > label.clientWidth);
    };

    const observer = new ResizeObserver(updateOverflow);
    observer.observe(label);
    if (label.firstElementChild) observer.observe(label.firstElementChild);
    updateOverflow();
    return () => observer.disconnect();
  }, []);

  return <span ref={labelRef} className={className}><span>{text}</span></span>;
}
