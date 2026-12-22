import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';

export default function Home() {
  const { isAdmin, isVendor, ready } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!ready) return;
    if (isAdmin) navigate('/admin', { replace: true });
    if (isVendor) navigate('/vendor', { replace: true });
  }, [isAdmin, isVendor, ready, navigate]);

  if (!ready) return null;
  return null;
}
