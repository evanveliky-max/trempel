import { useLocation, useNavigate } from 'react-router';

/** Goes to the previous page, or to `otherwise` when this is the first page of the visit. */
export function useBack(otherwise: string): () => void {
  const navigate = useNavigate();
  const { key } = useLocation();
  return () => void (key === 'default' ? navigate(otherwise, { replace: true }) : navigate(-1));
}
