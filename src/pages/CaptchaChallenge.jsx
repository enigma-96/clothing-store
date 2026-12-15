import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, CheckCircle, XCircle } from 'lucide-react';
import { generateCaptcha, validateCaptcha } from '../utils/captchaGenerator';
import { useSecurity } from '../context/SecurityContext';
import { useToast } from '../context/ToastContext';
import '../styles/CaptchaChallenge.css';

export default function CaptchaChallenge() {
    const navigate = useNavigate();
    const { verifyCaptcha, applyTemporaryBan } = useSecurity();
    const { addToast } = useToast();

    const [challenge, setChallenge] = useState(null);
    const [userAnswer, setUserAnswer] = useState('');
    const [selectedOptions, setSelectedOptions] = useState([]);
    const [attempts, setAttempts] = useState(0);
    const [status, setStatus] = useState('active'); // 'active', 'success', 'failed'
    const MAX_ATTEMPTS = 3;

    // Generate initial challenge
    useEffect(() => {
        setChallenge(generateCaptcha('math')); // Using math for simplicity
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!challenge) return;

        const answer = challenge.type === 'pattern' ? selectedOptions : userAnswer;
        const isCorrect = validateCaptcha(challenge, answer);

        if (isCorrect) {
            setStatus('success');

            // Notify SecurityContext that captcha was passed
            await verifyCaptcha(true);


            // Redirect to home after brief delay
            setTimeout(() => {
                navigate('/', { replace: true });
            }, 1500);
        } else {
            const newAttempts = attempts + 1;
            setAttempts(newAttempts);

            if (newAttempts >= MAX_ATTEMPTS) {
                setStatus('failed');

                // Notify SecurityContext of failed captcha
                await verifyCaptcha(false);

                // Apply temporary ban
                await applyTemporaryBan(24); // 24 hours


                // Redirect to ban page
                setTimeout(() => {
                    navigate('/system-error', { replace: true });
                }, 1500);
            } else {
                // Generate new challenge
                setChallenge(generateCaptcha('math'));
                setUserAnswer('');
                setSelectedOptions([]);
            }
        }
    };

    const handlePatternToggle = (option) => {
        setSelectedOptions(prev =>
            prev.includes(option)
                ? prev.filter(o => o !== option)
                : [...prev, option]
        );
    };

    if (!challenge) {
        return (
            <div className="captcha-container">
                <div className="captcha-loading">
                    <div className="spinner"></div>
                    <p>Loading verification...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="captcha-container">
            <div className="captcha-card">
                {/* Header */}
                <div className="captcha-header">
                    <ShieldAlert size={48} className="captcha-icon" />
                    <h1>Security Verification</h1>
                    <p>Please verify you're human to continue</p>
                </div>

                {/* Status Messages */}
                {status === 'success' && (
                    <div className="captcha-status success">
                        <CheckCircle size={24} />
                        <span>Verification successful!</span>
                    </div>
                )}

                {status === 'failed' && (
                    <div className="captcha-status failed">
                        <XCircle size={24} />
                        <span>Verification failed. Access denied.</span>
                    </div>
                )}

                {/* Challenge Form */}
                {status === 'active' && (
                    <form onSubmit={handleSubmit} className="captcha-form">
                        <div className="challenge-section">
                            <label className="challenge-question">{challenge.question}</label>

                            {challenge.type === 'math' && (
                                <input
                                    type="number"
                                    value={userAnswer}
                                    onChange={(e) => setUserAnswer(e.target.value)}
                                    className="captcha-input"
                                    placeholder="Your answer"
                                    required
                                    autoFocus
                                />
                            )}

                            {challenge.type === 'word' && (
                                <>
                                    <div className="word-display">{challenge.displayWord}</div>
                                    <input
                                        type="text"
                                        value={userAnswer}
                                        onChange={(e) => setUserAnswer(e.target.value)}
                                        className="captcha-input"
                                        placeholder="Type the word"
                                        required
                                        autoFocus
                                    />
                                </>
                            )}

                            {challenge.type === 'pattern' && (
                                <div className="pattern-options">
                                    {challenge.options.map((option, idx) => (
                                        <button
                                            key={idx}
                                            type="button"
                                            className={`pattern-option ${selectedOptions.includes(option) ? 'selected' : ''}`}
                                            onClick={() => handlePatternToggle(option)}
                                        >
                                            {option}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        <button type="submit" className="captcha-submit">
                            Verify
                        </button>

                        <div className="captcha-attempts">
                            Attempts: {attempts} / {MAX_ATTEMPTS}
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
