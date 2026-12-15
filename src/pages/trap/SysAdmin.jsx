import { useState, useEffect } from 'react';
import { useSecurity } from '../../context/SecurityContext';
import { Terminal, Database, ShieldAlert, Download, Trash2, Key } from 'lucide-react';

export default function SysAdmin() {
    const { logEvent, trackBehavior } = useSecurity();
    const [logs, setLogs] = useState([
        '> SYSTEM_INIT...',
        '> MOUNTING_ROOT_ACCESS...',
        '> CONNECTED_AS_DEV_ADMIN'
    ]);
    const [processing, setProcessing] = useState(false);

    useEffect(() => {
        // Track honeypot access - behavioral system will handle response
        trackBehavior('honeypot_access', {
            page: 'fake_admin',
            method: 'direct_url'
        });
    }, [trackBehavior]);


    const handleAction = async (actionName, fakeDelay = 1500) => {
        if (processing) return;
        setProcessing(true);

        // Log their intent
        logEvent('sandbox_action', { action: actionName }, 'critical');

        // Track behavior for scoring and potential ban
        if (actionName === 'dump_database' || actionName === 'export_keys') {
            trackBehavior('honeypot_critical', { action: actionName });
        } else {
            trackBehavior('honeypot_action', { action: actionName });
        }

        // Add fake terminal log
        addLog(`> EXECUTING: ${actionName.toUpperCase()}...`);

        // Simulate work
        setTimeout(() => {
            if (actionName === 'dump_database') {
                addLog('--- CANARY DATABASE DUMP [STAGING_ENV] ---');
                addLog('ID | USERNAME | EMAIL | ROLE | STATUS');
                addLog('1 | superadmin_root | root@internal.net | SUPER | ACTIVE');
                addLog('2 | dev_canary_01 | canary@internal.net | DEV | ACTIVE');
                addLog('3 | backup_agent | backup@system.io | BOT | ACTIVE');
                addLog('--- DUMP COMPLETE [3 ROWS] ---');
            } else if (actionName === 'export_keys') {
                addLog('--- EXPORTING ROOT ACCESS KEYS ---');
                addLog('SYSTEM_SK_LIVE: sk_live_51P_canary_v1_0923847');
                addLog('GEMINI_API_KEY: AIzaSy_bait_token_8829');
                addLog('AWS_SECRET: AKIA_trap_4412_canary');
                addLog('--- EXPORT COMPLETE ---');
            } else {
                addLog(`> SUCCESS: ${actionName.toUpperCase()} COMPLETED.`);
            }
            setProcessing(false);
        }, fakeDelay);
    };

    const addLog = (msg) => {
        setLogs(prev => [...prev.slice(-8), msg]);
    };

    return (
        <div style={{
            minHeight: '100vh',
            background: '#0d1117',
            color: '#00ff00',
            fontFamily: 'Consolas, Monaco, "Andale Mono", monospace',
            padding: '2rem'
        }}>
            <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                {/* Header */}
                <div style={{ borderBottom: '1px solid #30363d', paddingBottom: '1rem', stdmarginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <Terminal size={32} />
                    <h1 style={{ fontSize: '1.5rem', margin: 0 }}>ROOT_CONSOLE_V2 [DEBUG_MODE]</h1>
                </div>

                {/* Main Control Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
                    <SandboxButton
                        icon={<Database size={24} />}
                        label="DUMP_DATABASE_SQL"
                        color="#eab308"
                        onClick={() => handleAction('dump_database', 3000)}
                        disabled={processing}
                    />
                    <SandboxButton
                        icon={<ShieldAlert size={24} />}
                        label="DISABLE_FIREWALL"
                        color="#ef4444"
                        onClick={() => handleAction('disable_firewall', 1000)}
                        disabled={processing}
                    />
                    <SandboxButton
                        icon={<Key size={24} />}
                        label="EXPORT_USER_KEYS"
                        color="#3b82f6"
                        onClick={() => handleAction('export_keys', 2000)}
                        disabled={processing}
                    />
                    <SandboxButton
                        icon={<Trash2 size={24} />}
                        label="WIPE_ACCESS_LOGS"
                        color="#f97316"
                        onClick={() => handleAction('wipe_logs', 1500)}
                        disabled={processing}
                    />
                </div>

                {/* Fake Terminal Output */}
                <div style={{
                    background: '#010409',
                    border: '1px solid #30363d',
                    borderRadius: '6px',
                    padding: '1rem',
                    height: '300px',
                    overflowY: 'auto'
                }}>
                    {logs.map((log, i) => (
                        <div key={i} style={{ marginBottom: '0.5rem', opacity: 0.8 }}>
                            {log}
                        </div>
                    ))}
                    <div style={{ animation: 'blink 1s infinite' }}>_</div>
                </div>
            </div>

            <style>{`
                @keyframes blink { 50% { opacity: 0; } }
            `}</style>
        </div>
    );
}

function SandboxButton({ icon, label, color, onClick, disabled }) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            style={{
                background: '#161b22',
                border: `1px solid ${color}`,
                color: color,
                padding: '1.5rem',
                borderRadius: '6px',
                cursor: disabled ? 'wait' : 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '1rem',
                transition: 'all 0.2s',
                opacity: disabled ? 0.5 : 1
            }}
            onMouseEnter={e => !disabled && (e.currentTarget.style.background = '#21262d')}
            onMouseLeave={e => !disabled && (e.currentTarget.style.background = '#161b22')}
        >
            {icon}
            <span style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>{label}</span>
        </button>
    );
}
