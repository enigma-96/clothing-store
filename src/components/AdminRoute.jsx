import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AdminRoute({ children }) {
    const { user, isAdmin, loading } = useAuth();

    if (loading) {
        return <div style={{ color: 'white', padding: '2rem', textAlign: 'center' }}>Loading access control...</div>;
    }

    if (!user || !isAdmin) {
        // Redirect to honeypot trap instead of exposing the real login page
        return <Navigate to="/system-error" replace />;
    }

    return children;
}
