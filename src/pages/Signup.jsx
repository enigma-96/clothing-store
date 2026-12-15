import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useSecurity } from '../context/SecurityContext';
import { ArrowLeft, Eye, EyeOff, CheckCircle, XCircle } from 'lucide-react';

// ── Validators ────────────────────────────────────────────────────────────────
const validateEmail = (email) => {
    if (!email) return 'Email is required.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return 'Enter a valid email address.';
    return '';
};

const PASSWORD_RULES = [
    { id: 'length',    label: 'At least 8 characters',           test: (p) => p.length >= 8 },
    { id: 'upper',     label: 'At least one uppercase letter',    test: (p) => /[A-Z]/.test(p) },
    { id: 'lower',     label: 'At least one lowercase letter',    test: (p) => /[a-z]/.test(p) },
    { id: 'number',    label: 'At least one number',              test: (p) => /[0-9]/.test(p) },
    { id: 'special',   label: 'At least one special character',   test: (p) => /[^A-Za-z0-9]/.test(p) },
];

const validatePassword = (password) => {
    if (!password) return 'Password is required.';
    for (const rule of PASSWORD_RULES) {
        if (!rule.test(password)) return rule.label + ' is required.';
    }
    return '';
};

const getStrength = (password) => {
    const passed = PASSWORD_RULES.filter(r => r.test(password)).length;
    if (passed <= 1) return { label: 'Very Weak', color: '#ef4444', width: '20%' };
    if (passed === 2) return { label: 'Weak',      color: '#f97316', width: '40%' };
    if (passed === 3) return { label: 'Fair',      color: '#eab308', width: '60%' };
    if (passed === 4) return { label: 'Strong',    color: '#22c55e', width: '80%' };
    return { label: 'Very Strong', color: '#10b981', width: '100%' };
};

export default function Signup() {
    const navigate   = useNavigate();
    const { signup } = useAuth();
    const { addToast } = useToast();
    const { banUser }  = useSecurity();

    const [name,            setName]            = useState('');
    const [email,           setEmail]           = useState('');
    const [password,        setPassword]        = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPw,          setShowPw]          = useState(false);
    const [showConfirm,     setShowConfirm]     = useState(false);
    const [honeypot,        setHoneypot]        = useState('');
    const [captcha,         setCaptcha]         = useState({
        num1: Math.floor(Math.random() * 10) + 1,
        num2: Math.floor(Math.random() * 10) + 1,
        answer: ''
    });
    const [touched,      setTouched]      = useState({});
    const [serverError,  setServerError]  = useState('');
    const [loading,      setLoading]      = useState(false);

    // ── Computed validation ───────────────────────────────────────────────────
    const emailError    = useMemo(() => validateEmail(email),       [email]);
    const passwordError = useMemo(() => validatePassword(password), [password]);
    const confirmError  = useMemo(() => {
        if (!confirmPassword) return 'Please confirm your password.';
        if (confirmPassword !== password) return 'Passwords do not match.';
        return '';
    }, [confirmPassword, password]);
    const nameError     = useMemo(() => name.trim().length < 2 ? 'Full name must be at least 2 characters.' : '', [name]);
    const strength      = useMemo(() => password ? getStrength(password) : null, [password]);

    const isFormValid = !nameError && !emailError && !passwordError && !confirmError;

    const blur = (field) => setTouched(p => ({ ...p, [field]: true }));
    const show = (err, field) => touched[field] && err;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setTouched({ name: true, email: true, password: true, confirm: true });
        if (!isFormValid || loading) return;

        setServerError('');

        // Honeypot
        if (honeypot) { banUser('Honeypot form field filled'); return; }

        // CAPTCHA
        if (parseInt(captcha.answer) !== captcha.num1 + captcha.num2) {
            setServerError('Security check failed. Please solve the equation correctly.');
            setCaptcha({ num1: Math.floor(Math.random() * 10) + 1, num2: Math.floor(Math.random() * 10) + 1, answer: '' });
            return;
        }

        await new Promise(resolve => setTimeout(resolve, 800));
        setLoading(true);

        try {
            const res = await signup(name, email, password);
            if (res.success) {
                if (res.data?.user && !res.data.session) {
                    addToast('Account created! Check your email to confirm before logging in.', 'success');
                    navigate('/login');
                } else {
                    navigate('/');
                }
            } else {
                setServerError(res.error);
            }
        } catch {
            setServerError('An unexpected error occurred.');
        } finally {
            setLoading(false);
        }
    };

    const inputStyle = (err, field) => ({
        margin: 0,
        borderColor: show(err, field) ? '#ef4444' : touched[field] && !err ? '#22c55e' : undefined
    });

    return (
        <div className="page-container centered">
            <button className="btn-back" onClick={() => navigate('/')} style={{ position: 'absolute', top: '100px', left: '2rem' }}>
                <ArrowLeft size={20} /> Back
            </button>

            <div className="login-card">
                <h1 style={{ marginBottom: '2rem' }}>Join the Future</h1>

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

                    {/* Full Name */}
                    <div style={{ marginBottom: '1.25rem' }}>
                        <input
                            id="signup-name"
                            type="text"
                            placeholder="Full Name"
                            className="input-field"
                            autoFocus
                            autoComplete="name"
                            maxLength={100}
                            value={name}
                            onChange={e => setName(e.target.value)}
                            onBlur={() => blur('name')}
                            disabled={loading}
                            style={inputStyle(nameError, 'name')}
                        />
                        {show(nameError, 'name') && (
                            <p style={{ color: '#f87171', fontSize: '0.78rem', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <XCircle size={13} /> {nameError}
                            </p>
                        )}
                    </div>

                    {/* Email */}
                    <div style={{ marginBottom: '1.25rem' }}>
                        <input
                            id="signup-email"
                            type="email"
                            placeholder="Email Address"
                            className="input-field"
                            autoComplete="email"
                            maxLength={254}
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            onBlur={() => blur('email')}
                            disabled={loading}
                            style={inputStyle(emailError, 'email')}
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
                    <div style={{ marginBottom: '1rem' }}>
                        <div style={{ position: 'relative' }}>
                            <input
                                id="signup-password"
                                type={showPw ? 'text' : 'password'}
                                placeholder="Create Password"
                                className="input-field"
                                autoComplete="new-password"
                                maxLength={128}
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                                onBlur={() => blur('password')}
                                disabled={loading}
                                style={{ ...inputStyle(passwordError, 'password'), paddingRight: '2.75rem' }}
                            />
                            <button type="button" onClick={() => setShowPw(p => !p)} tabIndex={-1}
                                style={{ position: 'absolute', right: '0.85rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: 0 }}>
                                {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>

                        {/* Strength bar */}
                        {password && strength && (
                            <div style={{ marginTop: '0.5rem' }}>
                                <div style={{ height: '4px', background: 'rgba(255,255,255,0.1)', borderRadius: '99px', overflow: 'hidden' }}>
                                    <div style={{ height: '100%', width: strength.width, background: strength.color, transition: 'width 0.3s, background 0.3s', borderRadius: '99px' }} />
                                </div>
                                <p style={{ fontSize: '0.75rem', color: strength.color, marginTop: '0.3rem' }}>{strength.label}</p>
                            </div>
                        )}

                        {/* Rule checklist */}
                        {touched.password && password && (
                            <ul style={{ listStyle: 'none', padding: 0, margin: '0.5rem 0 0', display: 'flex', flexDirection: 'column', gap: '3px' }}>
                                {PASSWORD_RULES.map(rule => {
                                    const ok = rule.test(password);
                                    return (
                                        <li key={rule.id} style={{ fontSize: '0.75rem', color: ok ? '#22c55e' : '#f87171', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                            {ok ? <CheckCircle size={12} /> : <XCircle size={12} />} {rule.label}
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                        {show(passwordError, 'password') && !password && (
                            <p style={{ color: '#f87171', fontSize: '0.78rem', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <XCircle size={13} /> {passwordError}
                            </p>
                        )}
                    </div>

                    {/* Confirm Password */}
                    <div style={{ marginBottom: '1.25rem' }}>
                        <div style={{ position: 'relative' }}>
                            <input
                                id="signup-confirm-password"
                                type={showConfirm ? 'text' : 'password'}
                                placeholder="Confirm Password"
                                className="input-field"
                                autoComplete="new-password"
                                maxLength={128}
                                value={confirmPassword}
                                onChange={e => setConfirmPassword(e.target.value)}
                                onBlur={() => blur('confirm')}
                                disabled={loading}
                                style={{ ...inputStyle(confirmError, 'confirm'), paddingRight: '2.75rem' }}
                            />
                            <button type="button" onClick={() => setShowConfirm(p => !p)} tabIndex={-1}
                                style={{ position: 'absolute', right: '0.85rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: 0 }}>
                                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                        {show(confirmError, 'confirm') && (
                            <p style={{ color: '#f87171', fontSize: '0.78rem', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <XCircle size={13} /> {confirmError}
                            </p>
                        )}
                        {touched.confirm && !confirmError && confirmPassword && (
                            <p style={{ color: '#22c55e', fontSize: '0.78rem', marginTop: '0.35rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                <CheckCircle size={13} /> Passwords match
                            </p>
                        )}
                    </div>

                    {/* Honeypot (hidden) */}
                    <div style={{ display: 'none' }} aria-hidden="true">
                        <input type="text" name="website" tabIndex="-1" autoComplete="off" value={honeypot} onChange={e => setHoneypot(e.target.value)} />
                    </div>

                    {/* Math CAPTCHA */}
                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.25rem' }}>
                        <div style={{ background: 'rgba(255,255,255,0.1)', padding: '0.75rem', borderRadius: '8px', display: 'flex', alignItems: 'center', fontWeight: 'bold', color: '#b829e3', flex: 1 }}>
                            {captcha.num1} + {captcha.num2} = ?
                        </div>
                        <input
                            id="signup-captcha"
                            type="number"
                            placeholder="Answer"
                            className="input-field"
                            style={{ margin: 0, flex: 1 }}
                            required
                            value={captcha.answer}
                            onChange={e => setCaptcha({ ...captcha, answer: e.target.value })}
                            disabled={loading}
                        />
                    </div>

                    <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={loading}>
                        {loading ? 'Creating Account…' : 'Sign Up'}
                    </button>
                </form>

                <p style={{ marginTop: '1.5rem', color: '#888' }}>
                    Already a member?{' '}
                    <span style={{ color: '#b829e3', cursor: 'pointer', fontWeight: 'bold' }} onClick={() => navigate('/login')}>Sign In</span>
                </p>
            </div>
        </div>
    );
}
