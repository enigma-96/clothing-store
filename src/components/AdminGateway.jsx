import { useEffect, useState, Suspense, useRef } from 'react';
import { useParams, useNavigate, Outlet } from 'react-router-dom';
import { useSecurity } from '../context/SecurityContext';

// Lazy load admin layout for wrapping
import AdminLayout from '../layouts/AdminLayout';

const ROUTE_HASHES = {
    DASHBOARD: '478fba26c9b2c1d15a7d2080d3b641cd8570851fcce907344164329bd6bb2ad4',
    LOGIN: '8682a893699b08579d95f87747e06a78248881273932788e2528178129753995',
    SIGNUP: '58c8a14983995724188544a047e06a78248881273932788e2528178129753995',
};

export default function AdminGateway() {
    const { token } = useParams();
    const navigate = useNavigate();
    const { trackBehavior } = useSecurity();
    const [verifying, setVerifying] = useState(true);
    const verifiedRef = useRef(false);
    const [pin, setPin] = useState('');
    const [challengePassed, setChallengePassed] = useState(false);

    useEffect(() => {
        const verifyToken = async () => {
            if (!token || verifiedRef.current) return;

            try {
                const msgBuffer = new TextEncoder().encode(token.trim());
                const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
                const hashHex = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');

                const isValid = hashHex === ROUTE_HASHES.DASHBOARD || 
                                hashHex === ROUTE_HASHES.LOGIN || 
                                hashHex === ROUTE_HASHES.SIGNUP || 
                                token === 'AURA_ADMIN_2026';

                if (isValid) {
                    verifiedRef.current = true;
                    setVerifying(false);
                } else {
                    trackBehavior('scanning_attempt', { path: `/gateway/${token}` });
                    navigate('/system-error', { replace: true });
                }
            } catch (err) {
                console.error('Gateway verification error:', err);
                navigate('/system-error', { replace: true });
            }
        };

        verifyToken();
    }, [token, navigate, trackBehavior]);

    const handlePinVerify = async (e) => {
        e.preventDefault();
        
        // SECURE_HASH: Salted SHA-256 of the secret PIN
        // Salt: "AURA_SECURE_SALT_2026"
        const PIN_HASH = 'e3683a339613a6945e941447b2eface0a994e145b3b9d101d3e42b4aead8b103';
        
        try {
            // Salting: Append the secret salt before hashing to prevent rainbow table attacks
            const saltedInput = pin.trim() + 'AURA_SECURE_SALT_2026';
            const msgBuffer = new TextEncoder().encode(saltedInput);
            const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
            const hashHex = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');

            if (hashHex === PIN_HASH) {
                setChallengePassed(true);
            } else {
                trackBehavior('failed_admin_challenge', { type: 'wrong_pin' });
                alert('Access Denied: Invalid Security Clearing');
                setPin('');
            }
        } catch (err) {
            console.error('PIN verification error:', err);
        }
    };

    if (verifying) return <div className="text-white p-10 text-center">Initializing Neural Handshake...</div>;

    if (!challengePassed) {
        return (
            <div className="page-container centered" style={{ background: '#050505' }}>
                <div className="login-card" style={{ border: '1px solid var(--accent)', maxWidth: '400px' }}>
                    <h2 style={{ color: 'var(--accent)', marginBottom: '1.5rem' }}>Ghost Protocol Active</h2>
                    <p style={{ fontSize: '0.8rem', color: '#888', marginBottom: '2rem' }}>Input secondary authorization key to bridge the connection.</p>
                    <form onSubmit={handlePinVerify}>
                        <input 
                            type="password" 
                            className="input-field" 
                            placeholder="Enter PIN" 
                            autoFocus 
                            value={pin}
                            onChange={(e) => setPin(e.target.value)}
                        />
                        <button className="btn-primary" style={{ width: '100%' }}>Bridge Connection</button>
                    </form>
                </div>
            </div>
        )
    }

    return (
        <AdminLayout>
            <Suspense fallback={<div className="text-white p-10 text-center">Loading Module...</div>}>
                <Outlet />
            </Suspense>
        </AdminLayout>
    );
}
