import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { restoreSession } from '../store/auth-slice';
import { LoginScreen } from '../components/login-screen';
import { Dashboard } from '../components/dashboard';
import { LoadingSpinner } from '../components/loading-spinner';

export function App() {
  const dispatch = useAppDispatch();
  const authStatus = useAppSelector((s) => s.auth.status);

  // On mount, check if the server still has a valid session
  useEffect(() => {
    dispatch(restoreSession());
  }, [dispatch]);

  if (authStatus === 'restoring') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-slate-100 flex items-center justify-center">
        <LoadingSpinner label="Checking session..." />
      </div>
    );
  }

  return authStatus === 'authenticated' ? <Dashboard /> : <LoginScreen />;
}

export default App;
