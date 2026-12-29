import { useLocation, useNavigate } from 'react-router';

/** Goes to the previous page, or to `otherwise` when this is the first page of the visit. */
export function useBack(otherwise: string): () => void {
  const navigate = useNavigate();
  const { key } = useLocation();
  return () => {
    // The router counts the pages of the visit here. The key alone is not enough: a redirect changes it.
    const place = (window.history.state as { idx?: number } | null)?.idx;
    const first = key === 'default' || place === 0;
    void (first ? navigate(otherwise, { replace: true }) : navigate(-1));
  };
}
