import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ArrowLeft, ShieldAlert } from 'lucide-react';

export default function AdminSignup() {
    const navigate = useNavigate();
    const { adminSignup } = useAuth();
    const { addToast } = useToast();
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [secretKey, setSecretKey] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (loading) return;
        setError('');
        setLoading(true);

        try {
            const res = await adminSignup(name, email, password, secretKey);
            if (res.success) {
                if (res.data?.user && !res.data.session) {
                    addToast('Admin account created! Please check email for verification.', 'success');
                } else {
                    addToast('Admin Account Created! Welcome, commander.', 'success');
                }
                navigate('/gateway/sysadmin-dashboard'); // Redirect to secure dashboard
            } else {
                setError(res.error);
            }
        } catch (err) {
            setError('An unexpected error occurred');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-container centered" style={{ background: '#0a0a0a' }}>
            <button className="btn-back" onClick={() => navigate('/')} style={{ position: 'absolute', top: '100px', left: '2rem' }}>
                <ArrowLeft size={20} /> Back
            </button>
            <div className="login-card" style={{ border: '1px solid #ff3333', boxShadow: '0 0 20px rgba(255, 0, 0, 0.2)' }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem', color: '#ff3333' }}>
                    <ShieldAlert size={48} />
                </div>
                <h1 style={{ marginBottom: '2rem', color: '#ff3333' }}>Admin Access</h1>
                {error && <p style={{ color: 'red', marginBottom: '1rem', textAlign: 'center' }}>{error}</p>}
                <form onSubmit={handleSubmit}>
                    <input
                        type="text"
                        placeholder="Admin Name"
                        className="input-field"
                        style={{ borderColor: '#333' }}
                        autoFocus
                        required
                        value={name}
                        onChange={e => setName(e.target.value)}
                        disabled={loading}
                    />
                    <input
                        type="email"
                        placeholder="Admin Email"
                        className="input-field"
                        style={{ borderColor: '#333' }}
                        required
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        disabled={loading}
                    />
                    <input
                        type="password"
                        placeholder="Secure Password"
                        className="input-field"
                        style={{ borderColor: '#333' }}
                        required
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        disabled={loading}
                    />
                    <div style={{ position: 'relative', margin: '1rem 0' }}>
                        <div style={{ height: '1px', background: '#333' }}></div>
                        <span style={{ position: 'absolute', top: '-10px', left: '50%', transform: 'translateX(-50%)', background: '#111', padding: '0 10px', color: '#666', fontSize: '12px' }}>
                            SECURITY CLEARANCE
                        </span>
                    </div>
                    <input
                        type="password"
                        placeholder="Secret Key"
                        className="input-field"
                        style={{ borderColor: '#ff3333', color: '#ff3333' }}
                        required
                        value={secretKey}
                        onChange={e => setSecretKey(e.target.value)}
                        disabled={loading}
                    />

                    <button
                        type="submit"
                        className="btn-primary"
                        style={{ width: '100%', background: '#ff3333', borderColor: '#ff3333' }}
                        disabled={loading}
                    >
                        {loading ? 'Authenticating...' : 'Initialize Admin Protocol'}
                    </button>
                </form>
            </div>
        </div>
    );
}
