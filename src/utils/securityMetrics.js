/**
 * Security Metrics Utility
 * Calculates advanced security KPIs like MTTB and Deception Ratio.
 * Inspired by arXiv:2512.05321v1
 */

/**
 * Calculates Mean Time to Block (MTTB)
 * @param {Array} logs - Array of security logs
 * @returns {number} - Average seconds to block
 */
export function calculateMTTB(logs) {
    if (!logs || logs.length === 0) return 0;

    // Group logs by IP/Browser session
    const sessions = {};
    logs.forEach(log => {
        const id = log.ip_hash || 'anon';
        if (!sessions[id]) sessions[id] = [];
        sessions[id].push(log);
    });

    const blockTimes = [];

    Object.values(sessions).forEach(sessionLogs => {
        // Sort by time ascending
        const sorted = [...sessionLogs].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

        // Find first interaction
        const firstEntry = sorted[0];

        // Find first 'ban' event
        const banEntry = sorted.find(l => l.event_type === 'user_banned' || l.event_type === 'user_banned_progressive');

        if (banEntry && firstEntry) {
            const diffMs = new Date(banEntry.created_at) - new Date(firstEntry.created_at);
            if (diffMs > 0) {
                blockTimes.push(diffMs / 1000); // Store in seconds
            }
        }
    });

    if (blockTimes.length === 0) return 0;
    return blockTimes.reduce((a, b) => a + b, 0) / blockTimes.length;
}

/**
 * Calculates the Deception Ratio
 * (Honeypot/Security Events vs Total tracked interactions)
 * @param {Array} logs - Security logs
 * @param {number} totalUsers - Total profiles tracked
 * @returns {number} - 0-100 percentage
 */
export function calculateDeceptionRatio(logs, totalProfilesCount) {
    if (!logs || logs.length === 0 || totalProfilesCount === 0) return 0;

    const uniqueThreatActors = new Set(logs.map(l => l.ip_hash)).size;
    return Math.min((uniqueThreatActors / totalProfilesCount) * 100, 100);
}

/**
 * Identifies the most "attractive" honeypot trap
 * @param {Array} logs 
 * @returns {string} - Tactic name or path
 */
export function getTopBait(logs) {
    if (!logs || logs.length === 0) return 'None';

    const counts = {};
    logs.filter(l => l.event_type === 'honeypot_access').forEach(l => {
        const path = l.details?.path || 'unknown';
        counts[path] = (counts[path] || 0) + 1;
    });

    let top = 'None';
    let max = 0;

    for (const [path, count] of Object.entries(counts)) {
        if (count > max) {
            max = count;
            top = path;
        }
    }

    return top;
}
