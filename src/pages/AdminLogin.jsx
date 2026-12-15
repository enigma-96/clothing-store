import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, ShieldCheck } from 'lucide-react';


export default function AdminLogin() {
    const navigate = useNavigate();
    const { login } = useAuth();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (loading) return;
        setError('');
        setLoading(true);

        try {
            const res = await login(email, password);

            if (res.success) {
                // Check for admin role directly from the response or by refetching user? 
                // The login function in AuthContext returns { success: true, data }
                // where data.user contains user_metadata.

                const userRole = res.data?.user?.user_metadata?.role;

                if (userRole === 'admin') {
                    navigate('/gateway/sysadmin-dashboard');
                } else {
                    console.warn('[AdminLogin] Not an admin user, role:', userRole);
                    setError('Access Denied: You do not have administrator privileges.');
                    // Optionally logout instantly
                }
            } else {
                console.error('[AdminLogin] Login failed:', res.error);
                setError(res.error);
            }
        } catch (err) {
            console.error('[AdminLogin] Exception during login:', err);
            setError('An unexpected error occurred');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-container centered" style={{ background: '#050505' }}>
            <button className="btn-back" onClick={() => navigate('/')} style={{ position: 'absolute', top: '100px', left: '2rem' }}>
                <ArrowLeft size={20} /> Back
            </button>
            <div className="login-card" style={{ border: '1px solid #33ff33', boxShadow: '0 0 15px rgba(51, 255, 51, 0.2)' }}>
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem', color: '#33ff33' }}>
                    <ShieldCheck size={48} />
                </div>
                <h1 style={{ marginBottom: '2rem', color: '#33ff33' }}>Admin Login</h1>
                {error && <p style={{ color: 'red', marginBottom: '1rem', textAlign: 'center' }}>{error}</p>}
                <form onSubmit={handleSubmit}>
                    <input
                        type="email"
                        placeholder="Admin Email"
                        className="input-field"
                        style={{ borderColor: '#333' }}
                        autoFocus
                        autoComplete="email"
                        required
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        disabled={loading}
                    />
                    <input
                        type="password"
                        placeholder="Password"
                        className="input-field"
                        style={{ borderColor: '#333' }}
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        disabled={loading}
                    />
                    <button
                        type="submit"
                        className="btn-primary"
                        style={{ width: '100%', background: '#33ff33', color: 'black', borderColor: '#33ff33' }}
                        disabled={loading}
                    >
                        {loading ? 'Authenticating...' : 'Access Control'}
                    </button>
                </form>
            </div>
        </div>
    );
}
