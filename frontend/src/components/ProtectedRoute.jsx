import { useAtomValue } from 'jotai';
import { Navigate } from 'react-router-dom';
import { userAtom } from '@/atoms/app.atom';

/**
 * Wraps any route that requires authentication.
 * Redirects to /login if the user is not signed in.
 */
export default function ProtectedRoute({ children }) {
  const user = useAtomValue(userAtom);
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
