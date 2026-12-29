import { useNavigate } from 'react-router';
import { useStylist } from './useStylist';

/** Starts a new conversation with this question. Without a question it only opens the chat. */
export function useAskInChat(): (text: string) => void {
  const navigate = useNavigate();
  const { askAnew } = useStylist();
  return (text) => {
    askAnew(text);
    void navigate(text.trim() ? '/chat/current' : '/chat');
  };
}
