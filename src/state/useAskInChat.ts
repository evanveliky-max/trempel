import { useNavigate } from 'react-router';

/** What the chat page finds in the address state when it was opened with a question. */
export interface ChatEntry {
  ask: string;
}

/** Opens the chat with this question. Without a question it only opens the chat. */
export function useAskInChat(): (text: string) => void {
  const navigate = useNavigate();
  return (text) => {
    const ask = text.trim();
    void navigate('/chat', ask ? { state: { ask } satisfies ChatEntry } : undefined);
  };
}
