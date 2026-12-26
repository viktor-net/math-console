interface PasswordVisibilityButtonProps {
  visible: boolean;
  onClick: () => void;
  className?: string;
  disabled?: boolean;
}

export function PasswordVisibilityButton({ visible, onClick, className, disabled }: PasswordVisibilityButtonProps) {
  return (
    <button type="button" className={className} disabled={disabled} onClick={onClick}
      aria-label={visible ? 'Скрыть пароль' : 'Раскрыть пароль'} aria-pressed={visible}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="5" y="10" width="14" height="11" rx="3" />
        <path d={visible ? 'M8 10V7a4 4 0 0 1 7.5-2M12 15v2' : 'M8 10V7a4 4 0 0 1 8 0v3m-4 5v2'} />
      </svg>
    </button>
  );
}
