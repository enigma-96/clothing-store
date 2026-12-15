import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSecurity } from '../context/SecurityContext';
import { AlertTriangle } from 'lucide-react';

export default function NotFound() {
    const location = useLocation();
    const { logEvent, trackBehavior } = useSecurity();

    useEffect(() => {
        // Log this as a warning - high volume of these from one IP implies scanning
        logEvent('route_not_found', { path: location.pathname }, 'warning');

        // Track as scanning attempt behavior
        // The context will handle rate limiting/scoring
        if (trackBehavior) {
            trackBehavior('scanning_attempt', { path: location.pathname });
        }
    }, [location.pathname, logEvent, trackBehavior]);

    return (
        <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '60vh',
            textAlign: 'center',
            color: '#fff',
            padding: '2rem'
        }}>
            <div style={{
                background: 'rgba(234, 179, 8, 0.1)',
                padding: '2rem',
                borderRadius: '50%',
                marginBottom: '2rem',
                border: '1px solid rgba(234, 179, 8, 0.3)'
            }}>
                <AlertTriangle size={64} color="#eab308" />
            </div>
            <h1 style={{ fontSize: '3rem', margin: '0 0 1rem 0' }}>404</h1>
            <h2 style={{ fontSize: '1.5rem', margin: '0 0 2rem 0', color: '#888' }}>Page Not Found</h2>
            <p style={{ maxWidth: '400px', color: '#666', marginBottom: '2rem' }}>
                The page you are looking for does not exist or has been moved.
                This event has been logged for security verification.
            </p>
            <Link to="/" className="btn-primary">
                Return to Base
            </Link>
        </div>
    );
}
