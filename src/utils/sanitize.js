/**
 * Sanitization Utilities
 * Provides functions to sanitize user input and prevent XSS attacks
 */

/**
 * Escapes HTML special characters to prevent XSS
 * @param {string} text - Text to sanitize
 * @returns {string} - Sanitized text
 */
export const escapeHtml = (text) => {
    if (!text || typeof text !== 'string') return '';

    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#x27;',
        '/': '&#x2F;',
    };

    return text.replace(/[&<>"'/]/g, (char) => map[char]);
};

/**
 * Removes script tags and dangerous content
 * @param {string} text - Text to clean
 * @returns {string} - Cleaned text
 */
export const removeScriptTags = (text) => {
    if (!text || typeof text !== 'string') return '';

    // Remove script tags and their content
    let cleaned = text.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');

    // Remove event handlers
    cleaned = cleaned.replace(/on\w+\s*=\s*["'][^"']*["']/gi, '');

    // Remove javascript: protocol
    cleaned = cleaned.replace(/javascript:/gi, '');

    return cleaned;
};

/**
 * Sanitizes text for safe display
 * Combines HTML escaping and script removal
 * @param {string} text - Text to sanitize
 * @returns {string} - Safe text
 */
export const sanitizeText = (text) => {
    if (!text || typeof text !== 'string') return '';

    // First remove dangerous content
    let safe = removeScriptTags(text);

    // Then escape HTML
    safe = escapeHtml(safe);

    // Trim and limit length
    return safe.trim().slice(0, 10000);
};

/**
 * Sanitizes user-generated review text
 * @param {string} review - Review text
 * @returns {string} - Sanitized review
 */
export const sanitizeReview = (review) => {
    if (!review || typeof review !== 'string') return '';

    const maxLength = 500;
    const cleaned = sanitizeText(review);

    return cleaned.slice(0, maxLength);
};

/**
 * Sanitizes product data before database insertion
 * @param {object} product - Product object
 * @returns {object} - Sanitized product
 */
export const sanitizeProductData = (product) => {
    if (!product || typeof product !== 'object') return null;

    return {
        id: Number(product.id) || 0,
        name: sanitizeText(product.name || '').slice(0, 200),
        price: Number(product.price) || 0,
        image: String(product.image || '').slice(0, 500),
    };
};

/**
 * Validates and sanitizes URL
 * @param {string} url - URL to validate
 * @returns {string|null} - Sanitized URL or null if invalid
 */
export const sanitizeUrl = (url) => {
    if (!url || typeof url !== 'string') return null;

    try {
        const parsed = new URL(url);
        // Only allow http and https protocols
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
            return null;
        }
        return parsed.href;
    } catch {
        return null;
    }
};
