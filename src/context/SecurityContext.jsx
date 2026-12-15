import { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { getDeviceFingerprint } from '../utils/fingerprint';
import {
    calculateSuspicionScore,
    getActionFromScore,
    getSecurityMessage,
    checkRateLimit,
    detectSQLInjection,
    detectXSS,
    SUSPICION_WEIGHTS,
} from '../utils/behaviorScoring';
import { useToast } from './ToastContext';
import { BehaviorTracker } from '../ml/behaviorTracker';
import { AnomalyModel } from '../ml/anomalyModel';
import { getMitreMetadata } from '../utils/mitreMapping';

// SYSTEM_VERIFIED_FIX_TIMESTAMP: 2026-02-07
const SecurityContext = createContext();

// Move utility out of component for HMR stability
const getBanDuration = (strikes) => {
    switch (strikes) {
        case 1: return 0.25; // 15 Minutes
        case 2: return 2;    // 2 Hours
        case 3: return 24;   // 24 Hours
        default: return 720; // 30 Days (Practical permanent)
    }
};

export function SecurityProvider({ children }) {
    const navigate = useNavigate();
    const location = useLocation();
    const { addToast } = useToast();
    const [isBanned, setIsBanned] = useState(false);
    const [behaviorData, setBehaviorData] = useState(null);
    const [mlScore, setMlScore] = useState(0);
    const [mlProb, setMlProb] = useState(0); // 0-1 probability

    // ML Instances
    const [tracker] = useState(() => new BehaviorTracker());
    const [mlModel] = useState(() => new AnomalyModel());

    // Shadow Mode State
    const [shadowLevel, setShadowLevel] = useState(0); // 0=None, 1=Throttle, 2=Empty

    // Kinetic Bridge State (Hidden Route Activation)
    const [bridgeActive, setBridgeActive] = useState(() => {
        return sessionStorage.getItem('security_bridge_active') === 'true';
    });

    // Load ban status from local storage on mount
    useEffect(() => {
        const banned = localStorage.getItem('site_security_ban');
        const isGateway = window.location.pathname.startsWith('/gateway/');

        if (banned && !isGateway) {
            setIsBanned(true);
            navigate('/system-error', { replace: true });
        }

        // Initialize ML
        const initML = async () => {
            await mlModel.load();
            tracker.start();
        };
        initML();

        // Periodic ML Check (every 2 seconds)
        // Note: moved actual logic to separate effect to handle dependencies

        return () => {
            tracker.stop();
        };

    }, []);

    // Fetch public IP
    const getIpAddress = useCallback(async () => {
        try {
            const res = await fetch('https://api.ipify.org?format=json');
            const data = await res.json();
            return data.ip;
        } catch (error) {
            console.error('Failed to get IP:', error);
            return null;
        }
    }, []);

    // Check for IP or Device-based ban on mount
    useEffect(() => {
        const checkBanStatus = async () => {
            // 1. Check LocalStorage (Fastest)
            if (localStorage.getItem('site_security_ban')) {
                setIsBanned(true);
                return;
            }

            // 2. Check Database for IP and Device
            const ip = await getIpAddress();
            const deviceHash = await getDeviceFingerprint();

            if (ip || deviceHash) {
                // Fetch behavior data for strikes and shadow levels
                const { data: behaviorData } = await supabase
                    .from('behavioral_tracking')
                    .select('strike_count')
                    .eq('device_hash', deviceHash)
                    .eq('ip_address', ip)
                    .single();

                if (behaviorData?.strike_count >= 3) {
                    setShadowLevel(behaviorData.strike_count === 3 ? 1 : 2);
                }

                // Check device bans first
                const { data: deviceData } = await supabase
                    .from('banned_devices')
                    .select('*')
                    .eq('device_hash', deviceHash)
                    .single();

                if (deviceData) {
                    // Check if ban has expired
                    if (deviceData.ban_expires_at) {
                        const expiresAt = new Date(deviceData.ban_expires_at);
                        if (expiresAt > new Date()) {
                            // Still banned
                            console.warn('Device banned until:', expiresAt);
                            setIsBanned(true);
                            localStorage.setItem('site_security_ban', 'true');
                            return;
                        } else {
                            // Ban expired, delete it
                            await supabase
                                .from('banned_devices')
                                .delete()
                                .eq('device_hash', deviceHash);
                            console.log('Temporary ban expired, access restored');
                        }
                    } else {
                        // Permanent ban
                        console.warn('Device permanently banned');
                        setIsBanned(true);
                        localStorage.setItem('site_security_ban', 'true');
                        return;
                    }
                }

                // Check IP bans
                if (ip) {
                    const { data: ipData } = await supabase
                        .from('banned_clients')
                        .select('*')
                        .eq('ip_address', ip)
                        .single();

                    if (ipData) {
                        if (ipData.ban_expires_at) {
                            const expiresAt = new Date(ipData.ban_expires_at);
                            if (expiresAt > new Date()) {
                                console.warn('IP banned until:', expiresAt);
                                setIsBanned(true);
                                localStorage.setItem('site_security_ban', 'true');
                                return;
                            } else {
                                // Ban expired
                                await supabase
                                    .from('banned_clients')
                                    .delete()
                                    .eq('ip_address', ip);
                            }
                        } else {
                            // Permanent ban
                            setIsBanned(true);
                            localStorage.setItem('site_security_ban', 'true');
                            return;
                        }
                    }
                }
            }
        };

        checkBanStatus();
    }, [getIpAddress]);

    // Initialize or fetch behavioral tracking data
    const getBehaviorData = useCallback(async () => {
        const ip = await getIpAddress();
        const deviceHash = await getDeviceFingerprint();

        if (!ip && !deviceHash) return null;

        // Try to fetch existing behavior data
        const { data, error } = await supabase
            .from('behavioral_tracking')
            .select('*')
            .eq('device_hash', deviceHash)
            .eq('ip_address', ip)
            .single();

        if (data) {
            return data;
        }

        // Create new tracking entry
        const newData = {
            device_hash: deviceHash,
            ip_address: ip,
            suspicion_score: 0,
            strike_count: 0,
            honeypot_access_count: 0,
            rapid_request_count: 0,
            injection_attempt_count: 0,
        };

        const { data: created } = await supabase
            .from('behavioral_tracking')
            .insert([newData])
            .select()
            .single();

        return created || newData;
    }, [getIpAddress]);

    // Internal Encoding for security events to prevent easy detection
    const _e = (s) => btoa(s); // Simple Base64 encoding for identifiers

    const logEvent = useCallback(async (eventType, details = {}, severity = 'low') => {
        try {
            const ip = await getIpAddress();
            const browserInfo = {
                userAgent: navigator.userAgent,
                language: navigator.language,
                platform: navigator.platform,
                screen: `${window.screen.width}x${window.screen.height}`,
                path: window.location.pathname,
                ip: ip || 'unknown',
                ...details
            };

            const mitre = getMitreMetadata(eventType);

            await supabase.from('security_logs').insert([{
                event_type: eventType,
                details: browserInfo,
                severity,
                ip_hash: ip || 'anonymous-client',
                mitre_tactic: mitre.tactic,
                mitre_technique: mitre.technique
            }]);

            // Obfuscated console output for production-like hardening
            const _t = _e(eventType);
            const EV_MAP = {
                'ML_BOT_DETECTED': 'κ-01',
                'scanning_attempt': 'ψ-05',
                'injection_attempt': 'ζ-09',
                'failed_admin_challenge': 'δ-02',
                'honeypot_access': 'θ-04'
            };
            const displayType = EV_MAP[eventType] || _t.substring(0, 8);
            
            console.log(`%c[SYS_INFRA] Protocol update: ${displayType}`, 'color: #8b5cf6; font-weight: bold;');
            if (severity === 'critical' || severity === 'high') {
                console.warn(`%c⚠️ System Anomaly [${displayType}]`, 'background: #ef4444; color: white; padding: 2px 5px; border-radius: 3px;');
            }
        } catch (error) {
            console.error('Failed to log security event', error);
        }
    }, [getIpAddress]);

    const resetUserSecurity = useCallback(async (ipOrHash) => {
        try {
            console.log(`🛡️ Admin Action: Resetting security state for ${ipOrHash}`);
            
            // 1. Clear Database Restrictions
            await Promise.all([
                supabase.from('banned_clients').delete().eq('ip_address', ipOrHash),
                supabase.from('banned_devices').delete().eq('device_hash', ipOrHash),
                supabase.from('behavioral_tracking').update({ 
                    suspicion_score: 0, 
                    strike_count: 0, 
                    rapid_request_count: 0,
                    updated_at: new Date().toISOString()
                }).or(`ip_address.eq.${ipOrHash},device_hash.eq.${ipOrHash}`)
            ]);

            // 2. Clear Local State if the target is the current user/device
            const currentIp = await getIpAddress();
            const currentHash = await getDeviceFingerprint();

            if (ipOrHash === currentIp || ipOrHash === currentHash) {
                setIsBanned(false);
                setShadowLevel(0);
                localStorage.removeItem('site_security_ban');
                localStorage.removeItem('ban_expires_at');
                localStorage.removeItem('security_shadow_level');
            }

            return { success: true };
        } catch (err) {
            console.error('Manual security reset failed:', err);
            return { success: false, error: err.message };
        }
    }, [getIpAddress]);

    const applyTemporaryBan = useCallback(async (behaviorInput) => {
        const behavior = typeof behaviorInput === 'object' ? behaviorInput : (behaviorData || await getBehaviorData());
        const strikes = (behavior?.strike_count || 0) + 1;
        const hours = getBanDuration(strikes);

        const expiresAt = new Date();
        expiresAt.setMinutes(expiresAt.getMinutes() + (hours * 60));

        // Levels 1-2: Transparent Ban
        if (strikes <= 2) {
            setIsBanned(true);
            localStorage.setItem('site_security_ban', 'true');
            localStorage.setItem('ban_expires_at', expiresAt.toISOString());
            navigate('/system-error', { replace: true });
        } else {
            // Level 3: Shadow Ban (Levels starting at Strike 3)
            setShadowLevel(strikes === 3 ? 1 : 2);
            localStorage.setItem('security_shadow_level', strikes === 3 ? '1' : '2');
            // We don't set setIsBanned(true) so the site "looks" accessible but is throttled
        }

        const ip = await getIpAddress();
        const deviceHash = await getDeviceFingerprint();

        const banData = {
            reason: strikes > 2 ? `Shadow Ban Level ${strikes - 2}` : 'Progressive Ban',
            ban_expires_at: expiresAt.toISOString(),
            strike_count: strikes,
            suspicion_score: behavior?.suspicion_score || 0,
            is_permanent: strikes >= 5,
        };

        if (ip) {
            await supabase.from('banned_clients').upsert([{ ...banData, ip_address: ip }], { onConflict: 'ip_address' });
        }
        if (deviceHash) {
            await supabase.from('banned_devices').upsert([{ ...banData, device_hash: deviceHash, last_ip: ip }], { onConflict: 'device_hash' });
        }

        // Update behavior record strike count
        await supabase
            .from('behavioral_tracking')
            .update({ strike_count: strikes })
            .eq('device_hash', deviceHash)
            .eq('ip_address', ip);

        logEvent('user_banned_progressive', { duration_hours: hours, strikes, shadow: strikes > 2 }, 'critical');
    }, [behaviorData, getBehaviorData, logEvent, navigate, getIpAddress]);

    // Track behavior and update suspicion score
    const trackBehavior = useCallback(async (behaviorType, metadata = {}) => {
        const isGateway = window.location.pathname.startsWith('/gateway/');

        // ── FIX 1: Admin paths are fully exempt from scoring ──────────────────
        // Admin pages make many API calls that look like rapid requests, and the
        // admin gateway URL itself previously triggered honeypot counters.
        // Returning early here means no DB writes, no score increases for admins.
        if (isGateway) return;
        // ─────────────────────────────────────────────────────────────────────

        // Level 3 Shadow Throttle (Strike 3) - never fires for admins (kept for non-admins)
        if (shadowLevel === 1) {
            console.log('⏳ Shadow latency active...');
            await new Promise(resolve => setTimeout(resolve, 5000));
        }

        try {
            // Prevent behavioral score increases while on verification page (except for captcha failures)
            if (location.pathname === '/verify-human' && behaviorType !== 'injection_attempt') {
                return;
            }

            const behavior = await getBehaviorData();
            if (!behavior) return;

            let updates = { ...behavior };
            let scoreIncrease = 0;

            switch (behaviorType) {
                case 'honeypot_access':
                    updates.honeypot_access_count = (behavior.honeypot_access_count || 0) + 1;
                    updates.last_honeypot_access = new Date().toISOString();
                    updates.strike_count = (behavior.strike_count || 0) + 1;

                    if (updates.honeypot_access_count === 1) scoreIncrease = SUSPICION_WEIGHTS.HONEYPOT_FIRST;
                    else if (updates.honeypot_access_count === 2) scoreIncrease = SUSPICION_WEIGHTS.HONEYPOT_SECOND;
                    else scoreIncrease = SUSPICION_WEIGHTS.HONEYPOT_THIRD;
                    break;

                case 'honeypot_action':
                    scoreIncrease = SUSPICION_WEIGHTS.HONEYPOT_ACTION;
                    break;

                case 'honeypot_critical':
                    scoreIncrease = SUSPICION_WEIGHTS.HONEYPOT_CRITICAL;
                    break;

                case 'rapid_requests':
                    updates.rapid_request_count = (behavior.rapid_request_count || 0) + 1;
                    scoreIncrease = SUSPICION_WEIGHTS.RAPID_REQUESTS;
                    break;

                case 'injection_attempt':
                case 'xss_attempt':
                    updates.injection_attempt_count = (behavior.injection_attempt_count || 0) + 1;
                    scoreIncrease = behaviorType === 'xss_attempt' ? SUSPICION_WEIGHTS.XSS_ATTEMPT : SUSPICION_WEIGHTS.SQL_INJECTION;
                    break;

                case 'ml_anomaly':
                    if (metadata.score) scoreIncrease = Math.round(10 * (metadata.prob || 0.5));
                    break;

                case 'scanning_attempt':
                    scoreIncrease = SUSPICION_WEIGHTS.SCANNING_ATTEMPT;
                    break;

                default:
                    scoreIncrease = 10;
            }

            updates.suspicion_score = (behavior.suspicion_score || 0) + scoreIncrease;
            updates.updated_at = new Date().toISOString();

            await supabase
                .from('behavioral_tracking')
                .upsert(updates, { onConflict: 'device_hash,ip_address' });

            setBehaviorData(updates);
            await logEvent(behaviorType, metadata, 'medium');

            const action = getActionFromScore(updates.suspicion_score);
            console.log(`Suspicion score: ${updates.suspicion_score}/100 | Action: ${action}`);

            if (action === 'ban') {
                await applyTemporaryBan(updates);
            } else if (action === 'captcha') {
                navigate('/verify-human');
            }
            // 'warn' action is silently tracked only

        } catch (error) {
            console.error('Track behavior error:', error);
        }
    }, [getBehaviorData, logEvent, applyTemporaryBan, navigate, addToast]);

    // Monitor URL for injection patterns (SQLi, XSS)
    useEffect(() => {
        const checkUrlForInjections = () => {
            try {
                // Decode URL for analysis (handles %20, %27, etc)
                const combinedUrl = decodeURIComponent(window.location.pathname + window.location.search);

                if (detectSQLInjection(combinedUrl)) {
                    trackBehavior('injection_attempt', { url: combinedUrl, type: 'sql' });
                }

                if (detectXSS(combinedUrl)) {
                    trackBehavior('xss_attempt', { url: combinedUrl, type: 'xss' });
                }
            } catch (e) {
                // Fallback for malformed URI sequences
                const rawUrl = window.location.pathname + window.location.search;
                if (detectSQLInjection(rawUrl)) {
                    trackBehavior('injection_attempt', { url: rawUrl, type: 'sql', decode_failed: true });
                }
            }
        };

        checkUrlForInjections();
    }, [location.pathname, location.search, trackBehavior]);

    // Separate effect for ML tracking to avoid circular dependency issues in initialization
    const lastEventCountRef = useRef(0);

    useEffect(() => {
        // Stop tracking if banned or on verification page
        if (isBanned || location.pathname === '/verify-human') {
            return;
        }

        const mlInterval = setInterval(async () => {
            const currentEvents = tracker.events.length;
            
            // SECURITY HARDENING: Only run ML analysis if there is RECENT activity.
            // Bots often have zero movement or perfectly static states which can 
            // trigger false positives in Autoencoders trained on dynamic human movement.
            if (currentEvents > lastEventCountRef.current && currentEvents > 10) {
                const features = tracker.getFeatures();
                if (features) {
                    const result = await mlModel.predict(features);
                    if (result) {
                        setMlScore(result.score);
                        // Adjusting probability calculation to be more resilient to idle noise
                        const prob = Math.min(result.score / (result.threshold * 2.0), 1.0);
                        setMlProb(prob);

                        // Only trigger if high confidence (> 85%) and anomalous
                        if (result.isAnomaly && prob > 0.85) {
                            trackBehavior('ml_anomaly', { score: result.score, prob });
                            logEvent('ML_BOT_DETECTED', { score: result.score, features });
                        }
                    }
                }
            }
            lastEventCountRef.current = currentEvents;
        }, 3000); // Slightly slower interval for stability

        return () => clearInterval(mlInterval);
    }, [trackBehavior, logEvent, location.pathname, isBanned]);

    // Score Decay Effect: Reduces suspicion score by 5 every 45s of active normal usage
    useEffect(() => {
        const decayInterval = setInterval(async () => {
            const behavior = await getBehaviorData();
            if (behavior && behavior.suspicion_score > 0) {
                // Industry-grade "Sticky" Reputation: 
                // Score decays, but never below a floor defined by the user's strike history.
                // Floor = Strike Count * 20 (e.g., 2 strikes = minimum 40 / Warning status)
                const floor = (behavior.strike_count || 0) * 20;

                if (behavior.suspicion_score > floor) {
                    const newScore = Math.max(floor, behavior.suspicion_score - 5);
                    await supabase
                        .from('behavioral_tracking')
                        .update({ suspicion_score: newScore })
                        .eq('device_hash', behavior.device_hash)
                        .eq('ip_address', behavior.ip_address);

                    setBehaviorData(prev => prev ? { ...prev, suspicion_score: newScore } : prev);
                    console.log(`📉 Security score decay applied: ${newScore} (Floor: ${floor})`);
                } else {
                    console.log(`🛡️ Score at floor for reputation (Strikes: ${behavior.strike_count}): ${behavior.suspicion_score}`);
                }
            }
        }, 45000);

        return () => clearInterval(decayInterval);
    }, [getBehaviorData]);

    // Kinetic Bridge Listener: Ctrl + Shift + Alt + 7 (Neural Handshake)
    useEffect(() => {
        const handleKeyDown = (e) => {
            // Secret Sequence: Ctrl + Shift + Alt + 7
            // Using e.code for layout independence (Digit7 or Numpad7)
            const isSeven = e.key === '7' || e.code === 'Digit7' || e.code === 'Numpad7';
            
            if (e.ctrlKey && e.shiftKey && e.altKey && isSeven) {
                e.preventDefault(); // Prevent browser shortcut conflicts
                console.log('🔓 Kinetic Bridge Activation Sequence Detected.');
                setBridgeActive(true);
                sessionStorage.setItem('security_bridge_active', 'true');
                
                // CRITICAL: Clear any existing bans upon successful neural handshake
                setIsBanned(false);
                localStorage.removeItem('site_security_ban');
                localStorage.removeItem('ban_expires_at');
                
                addToast('System bridge established. Clearance verified.', 'info');
                
                // Track this as a legitimate admin action
                logEvent('kinetic_bridge_activated', { timestamp: new Date().toISOString() }, 'info');
            }
            
            // Killswitch: Ctrl + Shift + Alt + 0
            const isZero = e.key === '0' || e.code === 'Digit0' || e.code === 'Numpad0';
            if (e.ctrlKey && e.shiftKey && e.altKey && isZero) {
                e.preventDefault();
                console.log('🔒 Kinetic Bridge Destroyed.');
                setBridgeActive(false);
                sessionStorage.removeItem('security_bridge_active');
                addToast('System bridge collapsed.', 'warning');
                navigate('/', { replace: true });
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [addToast, logEvent, navigate]);

    const banUser = useCallback(async (reason) => {
        setIsBanned(true);
        localStorage.setItem('site_security_ban', 'true');
        logEvent('user_banned', { reason }, 'critical');

        const ip = await getIpAddress();
        const deviceHash = await getDeviceFingerprint();

        if (ip) {
            await supabase.from('banned_clients').upsert([{ ip_address: ip, reason, is_permanent: true }], { onConflict: 'ip_address' });
        }
        if (deviceHash) {
            await supabase.from('banned_devices').upsert([{ device_hash: deviceHash, last_ip: ip, reason, is_permanent: true }], { onConflict: 'device_hash' });
        }

        navigate('/system-error', { replace: true });
    }, [logEvent, navigate, getIpAddress]);

    const verifyCaptcha = useCallback(async (passed) => {
        const ip = await getIpAddress();
        const deviceHash = await getDeviceFingerprint();

        await supabase.from('captcha_challenges').insert([{
            device_hash: deviceHash,
            ip_address: ip,
            challenge_type: 'math',
            challenge_passed: passed,
            passed_at: passed ? new Date().toISOString() : null,
        }]);

        if (!passed) {
            trackBehavior('injection_attempt', { captcha_failed: true });
        } else {
            const behavior = await getBehaviorData();
            if (behavior) {
                await supabase
                    .from('behavioral_tracking')
                    .update({ suspicion_score: Math.max(0, (behavior.suspicion_score || 0) - 20) })
                    .eq('device_hash', deviceHash)
                    .eq('ip_address', ip);
            }
        }
    }, [trackBehavior, getBehaviorData, getIpAddress]);

    // Monitor for banned user trying to navigate elsewhere
    useEffect(() => {
        const isGateway = location.pathname.startsWith('/gateway/');
        if (isBanned && location.pathname !== '/system-error' && !isGateway) {
            navigate('/system-error', { replace: true });
        }
    }, [location, isBanned, navigate]);

    // Token Integrity Monitor: Detects manual tampering or XSS-based token extraction
    useEffect(() => {
        const checkTokenIntegrity = () => {
            const raw = localStorage.getItem('supabase.auth.token');
            if (raw) {
                try {
                    // Our SecureStorage uses btoa for simulation.
                    // If the token in localStorage is NOT base64/btoa encoded, 
                    // or doesn't parse, it indicates an external script touched it.
                    JSON.parse(atob(raw));
                } catch (e) {
                    console.error('🚩 [SECURITY] Token Integrity Violation Detected!');
                    trackBehavior('session_takeover_attempt', { action: 'Manual token manipulation' });
                    // Force logout and clear session as a fail-safe
                    supabase.auth.signOut().then(() => {
                        localStorage.removeItem('supabase.auth.token');
                        setIsBanned(true);
                        navigate('/system-error', { replace: true });
                    });
                }
            }
        };

        const interval = setInterval(checkTokenIntegrity, 10000); // Check every 10s
        window.addEventListener('storage', checkTokenIntegrity); // Check on external changes

        return () => {
            clearInterval(interval);
            window.removeEventListener('storage', checkTokenIntegrity);
        };
    }, [trackBehavior, navigate]);

    // DDoS & Rate Limiting Circuit Breaker
    useEffect(() => {
        const monitorRequestVelocity = async () => {
            const behavior = await getBehaviorData();
            if (!behavior) return;

            // Simple DDoS Heuristic: 
            // If rapid_request_count is high relative to session time (simulated)
            // or strike count is escalating rapidly.
            if (behavior.strike_count >= 4 || behavior.rapid_request_count > 50) {
                console.warn('⚡ [DDoS] Circuit breaker triggered! Escalating to Shadow Level 2.');
                setShadowLevel(2); 
                localStorage.setItem('security_shadow_level', '2');
                
                // Persist the escalation to DB so it survives session wipes
                await supabase
                    .from('behavioral_tracking')
                    .update({ strike_count: Math.max(behavior.strike_count, 5) })
                    .eq('device_hash', behavior.device_hash)
                    .eq('ip_address', behavior.ip_address);
            }
        };

        const interval = setInterval(monitorRequestVelocity, 15000); // Check every 15s
        return () => clearInterval(interval);
    }, [getBehaviorData]);

    const value = useMemo(() => ({
        logEvent,
        banUser,
        applyTemporaryBan,
        trackBehavior,
        verifyCaptcha,
        resetUserSecurity,
        isBanned,
        shadowLevel,
        bridgeActive,
        behaviorData,
        mlScore,
        mlProb
    }), [
        logEvent,
        banUser,
        applyTemporaryBan,
        trackBehavior,
        verifyCaptcha,
        resetUserSecurity,
        isBanned,
        shadowLevel,
        bridgeActive,
        behaviorData,
        mlScore,
        mlProb
    ]);

    return (
        <SecurityContext.Provider value={value}>
            {children}
        </SecurityContext.Provider>
    );
}

// Final exports
export function useSecurity() {
    return useContext(SecurityContext);
}
