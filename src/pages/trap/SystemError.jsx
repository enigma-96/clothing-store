import { useEffect, useState } from 'react';
import { useSecurity } from '../../context/SecurityContext';

export default function SystemError() {
    const { isBanned, trackBehavior } = useSecurity();
    const [banType, setBanType] = useState('permanent');
    const [timeRemaining, setTimeRemaining] = useState('');

    useEffect(() => {
        // Track honeypot access
        trackBehavior('honeypot_access', { path: window.location.pathname });

        // Check if there's a temporary ban expiration in localStorage
        const banExpiry = localStorage.getItem('ban_expires_at');
        if (banExpiry) {
            const expiryDate = new Date(banExpiry);
            if (expiryDate > new Date()) {
                setBanType('temporary');

                // Update countdown every second
                const interval = setInterval(() => {
                    const now = new Date();
                    const diff = expiryDate - now;

                    if (diff <= 0) {
                        setTimeRemaining('Ban expired - please refresh the page');
                        clearInterval(interval);
                    } else {
                        const hours = Math.floor(diff / (1000 * 60 * 60));
                        const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                        const seconds = Math.floor((diff % (1000 * 60)) / 1000);
                        setTimeRemaining(`${hours}h ${minutes}m ${seconds}s`);
                    }
                }, 1000);

                return () => clearInterval(interval);
            }
        }
    }, []);

    return (
        <div style={{
            height: '100vh',
            background: '#fff',
            color: '#000',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'Arial, sans-serif'
        }}>
            <h1 style={{ fontSize: '2rem', marginBottom: '1rem' }}>
                {banType === 'temporary' ? '🚫 Access Temporarily Restricted' : '500 Internal Server Error'}
            </h1>
            <p style={{ maxWidth: '500px', textAlign: 'center', lineHeight: '1.6' }}>
                {banType === 'temporary'
                    ? 'Access has been temporarily restricted due to suspicious activity.'
                    : 'The server encountered an unexpected condition that prevented it from fulfilling the request.'}
            </p>

            {banType === 'temporary' && timeRemaining && (
                <div style={{
                    marginTop: '2rem',
                    padding: '1.5rem 2rem',
                    background: '#f8d7da',
                    borderRadius: '8px',
                    border: '1px solid #f5c6cb'
                }}>
                    <p style={{ margin: 0, fontSize: '1.1rem', fontWeight: 'bold', color: '#721c24' }}>
                        Time remaining: {timeRemaining}
                    </p>
                </div>
            )}

            {banType === 'permanent' && (
                <div style={{ marginTop: '2rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '20px', height: '20px', border: '3px solid #ccc', borderTop: '3px solid #000', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                    <span style={{ color: '#666', fontSize: '0.9rem' }}>Attempting to recover session...</span>
                </div>
            )}

            <style>{`
                @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
            `}</style>
        </div>
    );
}
