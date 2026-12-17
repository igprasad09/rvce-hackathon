import { useAtom, useSetAtom } from 'jotai';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { signOut } from 'firebase/auth';
import { countAtom, userAtom } from '@/atoms/app.atom';
import { auth } from '@/config/firebase';
import { Button } from '@/components/ui/button';

export default function Home() {
  const [count, setCount] = useAtom(countAtom);
  const [user, setUser] = useAtom(userAtom);
  const navigate = useNavigate();

  const handleSignOut = async () => {
    try {
      if (auth) await signOut(auth);
      setUser(null);
      toast.success('Signed out.');
      navigate('/login');
    } catch {
      toast.error('Sign-out failed.');
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-zinc-50 p-6">
      <div className="w-full max-w-md rounded-xl border border-border bg-white p-6 shadow-sm space-y-5">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight">Dashboard</h1>
            <p className="text-sm text-muted-foreground">
              {user?.email ?? user?.displayName ?? 'Signed in'}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={handleSignOut}>
            Sign out
          </Button>
        </div>

        <div className="rounded-lg bg-zinc-50 border border-border p-4 space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">Jotai Count Atom</span>
            <span className="font-mono font-medium">{count}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground">UID</span>
            <span className="font-mono text-xs truncate max-w-[180px]">
              {user?.uid ?? '—'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setCount((c) => c + 1)}>Increment Atom</Button>
          <Button variant="outline" onClick={() => toast.success('Toast works!')}>
            Show Toast
          </Button>
        </div>
      </div>
    </main>
  );
}
