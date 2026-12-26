import { useId, type ComponentPropsWithRef } from 'react';

type SuggestionInputProps = Omit<ComponentPropsWithRef<'input'>, 'list'> & {
  suggestions: readonly string[];
};

export function SuggestionInput({ suggestions, ...props }: SuggestionInputProps) {
  const listId = useId();

  return (
    <>
      <input {...props} list={listId} />
      <datalist id={listId}>
        {suggestions.map(suggestion => <option key={suggestion} value={suggestion} />)}
      </datalist>
    </>
  );
}
