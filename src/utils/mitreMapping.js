/**
 * MITRE ATT&CK Mapping Utility
 * Maps internal security events to industry-standard tactics and techniques.
 * Inspired by arXiv:2512.05321v1
 */

export const MITRE_MAPPING = {
    // Reconnaissance (TA0043)
    'honeypot_access': {
        tactic: 'Reconnaissance',
        tactic_id: 'TA0043',
        technique: 'Active Scanning',
        technique_id: 'T1595'
    },
    'scanning_attempt': {
        tactic: 'Reconnaissance',
        tactic_id: 'TA0043',
        technique: 'Search Open Technical Databases',
        technique_id: 'T1593'
    },

    // Initial Access (TA0001)
    'injection_attempt': {
        tactic: 'Initial Access',
        tactic_id: 'TA0001',
        technique: 'Exploit Public-Facing Application',
        technique_id: 'T1190'
    },
    'xss_attempt': {
        tactic: 'Initial Access',
        tactic_id: 'TA0001',
        technique: 'Exploit Public-Facing Application',
        technique_id: 'T1190'
    },
    'session_takeover_attempt': {
        tactic: 'Initial Access',
        tactic_id: 'TA0001',
        technique: 'Valid Accounts: Session Cookies',
        technique_id: 'T1078.001'
    },

    // Credential Access (TA0006)
    'brute_force_attempt': {
        tactic: 'Credential Access',
        tactic_id: 'TA0006',
        technique: 'Brute Force',
        technique_id: 'T1110'
    },
    'failed_admin_challenge': {
        tactic: 'Credential Access',
        tactic_id: 'TA0006',
        technique: 'Brute Force: Password Guessing',
        technique_id: 'T1110.001'
    },

    // Discovery (TA0007)
    'ml_anomaly': {
        tactic: 'Discovery',
        tactic_id: 'TA0007',
        technique: 'System Information Discovery',
        technique_id: 'T1082'
    },
    'ML_BOT_DETECTED': {
        tactic: 'Discovery',
        tactic_id: 'TA0007',
        technique: 'System Information Discovery',
        technique_id: 'T1082'
    },

    // Impact (TA0040)
    'rapid_requests': {
        tactic: 'Impact',
        tactic_id: 'TA0040',
        technique: 'Endpoint Denial of Service',
        technique_id: 'T1499'
    },
    'carding_attempt': {
        tactic: 'Impact',
        tactic_id: 'TA0040',
        technique: 'Financial Theft / Defacement',
        technique_id: 'T1498'
    },

    // Defense Evasion (TA0005)
    'business_logic_bypass': {
        tactic: 'Defense Evasion',
        tactic_id: 'TA0005',
        technique: 'Modify Parameter',
        technique_id: 'T1562'
    },
    'kinetic_bridge_activated': {
        tactic: 'Defense Evasion',
        tactic_id: 'TA0005',
        technique: 'Abuse Elevation Control Mechanism',
        technique_id: 'T1548'
    },
    'user_banned_progressive': {
        tactic: 'Defense Evasion',
        tactic_id: 'TA0005',
        technique: 'Indicator Removal on Host',
        technique_id: 'T1070'
    },

    // Generic Fallback
    'default': {
        tactic: 'Reconnaissance',
        tactic_id: 'TA0043',
        technique: 'Active Scanning',
        technique_id: 'T1595'
    }
};

/**
 * Gets MITRE ATT&CK metadata for a given event type
 * @param {string} eventType 
 * @returns {object} { tactic, tactic_id, technique, technique_id }
 */
export function getMitreMetadata(eventType) {
    return MITRE_MAPPING[eventType] || MITRE_MAPPING['default'];
}
