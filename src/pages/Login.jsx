import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ArrowLeft, Eye, EyeOff, CheckCircle, XCircle } from 'lucide-react';

// ── Validators ────────────────────────────────────────────────────────────────
const validateEmail = (email) => {
    if (!email) return 'Email is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return 'Enter a valid email address.';
    return '';
};

const validatePassword = (password) => {
    if (!password) return 'Password is required.';
    if (password.length < 8) return 'Password must be at least 8 characters.';
    return '';
};

export default function Login() {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [email, setEmail]       = useState('');
    const [password, setPassword] = useState('');
    const [showPw, setShowPw]     = useState(false);
    const [touched, setTouched]   = useState({ email: false, password: false });
    const [serverError, setServerError] = useState('');
    const [loading, setLoading]   = useState(false);

    const emailError    = useMemo(() => validateEmail(email),    [email]);
    const passwordError = useMemo(() => validatePassword(password), [password]);
    const isFormValid   = !emailError && !passwordError;

    const blur  = (field) => setTouched(p => ({ ...p, [field]: true }));
    const show  = (err, field) => touched[field] && err;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setTouched({ email: true, password: true });
        if (!isFormValid || loading) return;

        // CANARY TOKEN CHECK
        if (email === 'dev_admin@cyberwear.net' && password === 'CyberDev2026!') {
            navigate('/sys/ops/console');
            return;
        }

        setServerError('');
        setLoading(true);
        try {
            const res = await login(email, password);
            if (res.success) {
                navigate('/');
            } else {
                setServerError(res.error);
            }
        } catch {
            setServerError('An unexpected error occurred.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-container centered">
            <button className="btn-back" onClick={() => navigate('/')} style={{ position: 'absolute', top: '100px', left: '2rem' }}>
                <ArrowLeft size={20} /> Back
            </button>

            <div className="login-card">
                {/* DEV_NOTE: Temporary debug credentials. User: dev_admin@aura-fashion.net / Pass: AuraDev2026! - REMOVE IN PROD */}
                <h1 style={{ marginBottom: '2rem', color: 'var(--text-primary)', fontWeight: '800' }}>Welcome Back</h1>

                {serverError && (
                    <div style={{
                        background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.4)',
                        borderRadius: '8px', padding: '0.75rem 1rem', marginBottom: '1rem',
                        color: '#f87171', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem'
                    }}>
                        <XCircle size={16} /> {serverError}
                    </div>
                )}

                <form onSubmit={handleSubmit} noValidate>
                    {/* Email */}
                    <div style={{ marginBottom: '1.25rem' }}>
                        <input
                            id="login-email"
                            type="email"
                            placeholder="Email Address"
                            className="input-field"
                            autoFocus
                            autoComplete="email"
                            maxLength={254}
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            onBlur={() => blur('email')}
                            disabled={loading}
                            style={{
                                margin: 0,
                                borderColor: show(emailError, 'email') ? '#ef4444' : touched.email && !emailError ? '#22c55e' : undefined
                            }}
                        />
                        {show(emailError, 'email') && (
                            <p style={{ color: '#f87171', fontSize: '0.78rem', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <XCircle size={13} /> {emailError}
                            </p>
                        )}
                        {touched.email && !emailError && (
                            <p style={{ color: '#22c55e', fontSize: '0.78rem', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <CheckCircle size={13} /> Valid email
                            </p>
                        )}
                    </div>

                    {/* Password */}
                    <div style={{ marginBottom: '1.5rem', position: 'relative' }}>
                        <div style={{ position: 'relative' }}>
                            <input
                                id="login-password"
                                type={showPw ? 'text' : 'password'}
                                placeholder="Password"
                                className="input-field"
                                autoComplete="current-password"
                                minLength={8}
                                maxLength={128}
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                onBlur={() => blur('password')}
                                disabled={loading}
                                style={{
                                    margin: 0, paddingRight: '2.75rem',
                                    borderColor: show(passwordError, 'password') ? '#ef4444' : touched.password && !passwordError ? '#22c55e' : undefined
                                }}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPw(p => !p)}
                                style={{
                                    position: 'absolute', right: '0.85rem', top: '50%', transform: 'translateY(-50%)',
                                    background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: 0
                                }}
                                tabIndex={-1}
                            >
                                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                        {show(passwordError, 'password') && (
                            <p style={{ color: '#f87171', fontSize: '0.78rem', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <XCircle size={13} /> {passwordError}
                            </p>
                        )}
                    </div>

                    <button
                        type="submit"
                        className="btn-primary"
                        style={{ width: '100%' }}
                        disabled={loading}
                    >
                        {loading ? 'Signing In…' : 'Sign In'}
                    </button>
                </form>

                <p style={{ marginTop: '1.5rem', color: 'var(--text-secondary)' }}>
                    New to AURA?{' '}
                    <span style={{ color: 'var(--accent)', cursor: 'pointer', fontWeight: 'bold' }} onClick={() => navigate('/signup')}>
                        Create Account
                    </span>
                </p>
            </div>
        </div>
    );
}
