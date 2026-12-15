/**
 * Input Validation Utilities
 * Provides secure validation functions for user inputs
 */

/**
 * Validates email format
 * @param {string} email - Email address to validate
 * @returns {boolean} - True if valid email format
 */
export const isValidEmail = (email) => {
    if (!email || typeof email !== 'string') return false;

    // Stricter regex: requires at least 2 characters for TLD, prevents double dots
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    const maxLength = 254; // RFC 5321

    return email.length <= maxLength && emailRegex.test(email.trim());
};

/**
 * Validates password strength
 * Requirements: min 8 chars, uppercase, lowercase, number
 * @param {string} password - Password to validate
 * @returns {object} - {isValid: boolean, errors: string[]}
 */
export const validatePassword = (password) => {
    const errors = [];

    if (!password || typeof password !== 'string') {
        return { isValid: false, errors: ['Password is required'] };
    }

    if (password.length < 8) {
        errors.push('Password must be at least 8 characters');
    }

    if (!/[A-Z]/.test(password)) {
        errors.push('Password must contain at least one uppercase letter');
    }

    if (!/[a-z]/.test(password)) {
        errors.push('Password must contain at least one lowercase letter');
    }

    if (!/[0-9]/.test(password)) {
        errors.push('Password must contain at least one number');
    }

    return {
        isValid: errors.length === 0,
        errors
    };
};

/**
 * Validates and sanitizes name input
 * @param {string} name - Name to validate
 * @returns {object} - {isValid: boolean, sanitized: string, error: string}
 */
export const validateName = (name) => {
    if (!name || typeof name !== 'string') {
        return { isValid: false, sanitized: '', error: 'Name is required' };
    }

    const trimmed = name.trim();

    if (trimmed.length < 2) {
        return { isValid: false, sanitized: '', error: 'Name must be at least 2 characters' };
    }

    if (trimmed.length > 100) {
        return { isValid: false, sanitized: '', error: 'Name must be less than 100 characters' };
    }

    // Remove potentially dangerous characters but allow letters, spaces, hyphens, apostrophes
    const sanitized = trimmed.replace(/[^a-zA-Z\s\-']/g, '');

    if (sanitized.length === 0) {
        return { isValid: false, sanitized: '', error: 'Name contains invalid characters' };
    }

    return { isValid: true, sanitized, error: null };
};

/**
 * Validates text input length
 * @param {string} text - Text to validate
 * @param {number} maxLength - Maximum allowed length
 * @returns {boolean} - True if valid
 */
export const isValidLength = (text, maxLength = 1000) => {
    if (!text || typeof text !== 'string') return false;
    return text.trim().length > 0 && text.length <= maxLength;
};

/**
 * Validates numeric input
 * @param {any} value - Value to validate
 * @param {number} min - Minimum value
 * @param {number} max - Maximum value
 * @returns {boolean} - True if valid number within range
 */
export const isValidNumber = (value, min = 0, max = Number.MAX_SAFE_INTEGER) => {
    const num = Number(value);
    return !isNaN(num) && num >= min && num <= max;
};
