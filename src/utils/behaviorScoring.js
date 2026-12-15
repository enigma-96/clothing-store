// Behavioral Scoring Utility
// Analyzes user actions and calculates suspicion scores

/**
 * Scoring weights for different suspicious behaviors
 */
export const SUSPICION_WEIGHTS = {
    HONEYPOT_FIRST: 10,
    HONEYPOT_SECOND: 30,
    HONEYPOT_THIRD: 60,
    HONEYPOT_ACTION: 25,
    HONEYPOT_CRITICAL: 100, // Immediate ban
    SQL_INJECTION: 45,
    XSS_ATTEMPT: 40,
    RAPID_REQUESTS: 20,
    SUSPICIOUS_AGENT: 15,
    FAILED_CAPTCHA: 15,
    FORM_SPAM: 15,
    SCANNING_ATTEMPT: 15,
};

/**
 * Threshold for triggering actions
 */
export const SUSPICION_THRESHOLDS = {
    WARNING: 40,      // Show warning toast
    CAPTCHA: 70,      // Require captcha verification
    BAN: 95,          // Apply temporary ban
    PERMANENT: 130,   // Apply permanent ban
};

/**
 * Detects SQL injection patterns in user input
 * @param {string} input - User input to analyze
 * @returns {boolean} - True if SQL injection pattern detected
 */
export function detectSQLInjection(input) {
    if (!input || typeof input !== 'string') return false;

    const sqlPatterns = [
        /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION)\b)/gi,
        /(;|\-\-|\/\*|\*\/)/g,
        /(\bOR\b.*=.*|1\s*=\s*1|'.*=.*')/gi,
        /(\bAND\b.*=.*)/gi,
    ];

    return sqlPatterns.some(pattern => pattern.test(input));
}

/**
 * Detects XSS attack patterns in user input
 * @param {string} input - User input to analyze
 * @returns {boolean} - True if XSS pattern detected
 */
export function detectXSS(input) {
    if (!input || typeof input !== 'string') return false;

    const xssPatterns = [
        /<script[^>]*>.*?<\/script>/gi,
        /javascript:/gi,
        /on\w+\s*=\s*["'][^"']*["']/gi, // onload=, onclick=, etc.
        /<iframe/gi,
        /eval\s*\(/gi,
    ];

    return xssPatterns.some(pattern => pattern.test(input));
}

/**
 * Analyzes user-agent string for suspicious patterns
 * @param {string} userAgent - Browser user-agent string
 * @returns {boolean} - True if suspicious
 */
export function isSuspiciousUserAgent(userAgent) {
    if (!userAgent) return true; // No user-agent is suspicious

    const suspiciousPatterns = [
        /bot/i,
        /crawler/i,
        /spider/i,
        /scraper/i,
        /curl/i,
        /wget/i,
        /python/i,
        /java/i,
    ];

    return suspiciousPatterns.some(pattern => pattern.test(userAgent));
}

/**
 * Calculates current suspicion score based on behavior data
 * @param {Object} behaviorData - Behavior tracking data from database
 * @returns {number} - Calculated suspicion score
 */
export function calculateSuspicionScore(behaviorData) {
    let score = behaviorData.suspicion_score || 0;

    // Add score based on honeypot access count
    if (behaviorData.honeypot_access_count === 1) {
        score += SUSPICION_WEIGHTS.HONEYPOT_FIRST;
    } else if (behaviorData.honeypot_access_count === 2) {
        score += SUSPICION_WEIGHTS.HONEYPOT_SECOND;
    } else if (behaviorData.honeypot_access_count >= 3) {
        score += SUSPICION_WEIGHTS.HONEYPOT_THIRD;
    }

    // Add score for rapid requests
    if (behaviorData.rapid_request_count > 10) {
        score += SUSPICION_WEIGHTS.RAPID_REQUESTS;
    }

    // Add score for injection attempts
    if (behaviorData.injection_attempt_count > 0) {
        score += behaviorData.injection_attempt_count * SUSPICION_WEIGHTS.SQL_INJECTION;
    }

    return Math.min(score, 100); // Cap at 100
}

/**
 * Determines what action to take based on suspicion score
 * @param {number} score - Current suspicion score
 * @returns {string} - Action to take: 'allow', 'warn', 'captcha', 'ban'
 */
export function getActionFromScore(score) {
    if (score >= SUSPICION_THRESHOLDS.BAN) return 'ban';
    if (score >= SUSPICION_THRESHOLDS.CAPTCHA) return 'captcha';
    if (score >= SUSPICION_THRESHOLDS.WARNING) return 'warn';
    return 'allow';
}

/**
 * Tracks rate limiting - checks if requests are too rapid
 * Stores request timestamps in sessionStorage
 * @returns {boolean} - True if rate limit exceeded
 */
export function checkRateLimit() {
    const WINDOW_MS = 10000; // 10 seconds
    const MAX_REQUESTS = 15;  // Max 15 requests per 10 seconds

    const now = Date.now();
    const storageKey = 'request_timestamps';

    // Get existing timestamps
    let timestamps = [];
    try {
        const stored = sessionStorage.getItem(storageKey);
        timestamps = stored ? JSON.parse(stored) : [];
    } catch (e) {
        timestamps = [];
    }

    // Filter out old timestamps
    timestamps = timestamps.filter(ts => now - ts < WINDOW_MS);

    // Add current timestamp
    timestamps.push(now);

    // Store updated timestamps
    sessionStorage.setItem(storageKey, JSON.stringify(timestamps));

    // Check if limit exceeded
    return timestamps.length > MAX_REQUESTS;
}

/**
 * Gets a human-readable message for the user based on action
 * @param {string} action - Action type: 'warn', 'captcha', 'ban'
 * @param {number} strikeCount - Current strike count
 * @returns {Object} - Message object with title and description
 */
export function getSecurityMessage(action, strikeCount = 0) {
    const messages = {
        warn: {
            title: '⚠️ Unusual Activity Detected',
            description: `Security concern detected. Please continue using the site normally.`,
            type: 'error'
        },
        captcha: {
            title: '🔐 Verification Required',
            description: 'To ensure site safety, please complete this quick check.',
            type: 'info'
        },
        ban: {
            title: '🚫 Access Temporarily Restricted',
            description: 'Your access is temporarily limited due to repeated suspicious activity.',
            type: 'error'
        }
    };

    return messages[action] || messages.warn;
}
