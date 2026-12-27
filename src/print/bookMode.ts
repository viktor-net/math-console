// Отдельный вход Vite для сборки PDF. В обычном приложении, включая Ctrl+P,
// пользователь видит только выбранные вкладки и свои параметры.
export const bookMode = import.meta.env.MODE === 'print'
