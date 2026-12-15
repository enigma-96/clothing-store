import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';
import { ThemeProvider } from '../../context/ThemeContext'
import { SecurityProvider } from '../../context/SecurityContext'
import { useCoupon } from '../../context/CouponContext';
import { ShieldAlert, Filter, Search, X, Ban, Trash2, Copy, Download, ChevronLeft, ChevronRight, Zap, Target, Clock, Activity, Server, Shield, FileSpreadsheet, FileText, FileDown, Tag, Plus } from 'lucide-react';
import { calculateMTTB, calculateDeceptionRatio, getTopBait } from '../../utils/securityMetrics';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import NetworkVisualization from '../../components/NetworkVisualization';
import '../../styles/SecurityDashboard.css';

export default function Security() {
    const { addToast } = useToast();
    const [logs, setLogs] = useState([]);
    const [bannedClients, setBannedClients] = useState([]);
    const [bannedDevices, setBannedDevices] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filters
    const [severityFilter, setSeverityFilter] = useState('all');
    const [eventTypeFilter, setEventTypeFilter] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [dateFilter, setDateFilter] = useState('all');

    // Pagination
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(50);

    // Active Tab
    const [activeTab, setActiveTab] = useState('logs'); // 'logs' | 'bans' | 'ml'

    // Deception Metrics
    const [behavioralProfiles, setBehavioralProfiles] = useState([]);
    const [mlStats, setMlStats] = useState({
        totalDetections: 0,
        avgConfidence: 0,
        topDetections: []
    });
    const [deceptionStats, setDeceptionStats] = useState({
        mttb: 0,
        ratio: 0,
        topBait: 'None'
    });

    // Coupons
    const { coupons, createCoupon, deactivateCoupon } = useCoupon();
    const [showCouponModal, setShowCouponModal] = useState(false);
    const [newCoupon, setNewCoupon] = useState({
        code: '',
        discount_percent: 20,
        valid_until: '',
        usage_limit: ''
    });

    // Ban Modal
    const [showBanModal, setShowBanModal] = useState(false);
    const [banInput, setBanInput] = useState('');
    const [banReason, setBanReason] = useState('');

    // Full data refresh — logs, profiles, bans, ML stats
    const fetchData = async (showLoading = false) => {
        if (showLoading) setLoading(true);
        try {
            const [logsRes, mlCountRes, behaviorRes, clientsRes, devicesRes] = await Promise.all([
                supabase.from('security_logs').select('*').order('created_at', { ascending: false }).limit(500),
                supabase.from('security_logs').select('*', { count: 'exact', head: true }).eq('event_type', 'ML_BOT_DETECTED'),
                supabase.from('behavioral_tracking').select('*').order('updated_at', { ascending: false }),
                supabase.from('banned_clients').select('*').order('banned_at', { ascending: false }),
                supabase.from('banned_devices').select('*').order('banned_at', { ascending: false }),
            ]);

            const logsData = logsRes.data || [];
            const behaviorData = behaviorRes.data || [];

            setLogs(logsData);
            setBehavioralProfiles(behaviorData);
            setBannedClients(clientsRes.data || []);
            setBannedDevices(devicesRes.data || []);

            const mlLogs = logsData.filter(l => l.event_type === 'ML_BOT_DETECTED');
            const sumConf = mlLogs.reduce((acc, log) => acc + (log.details?.prob || 0.8), 0);
            setMlStats({
                totalDetections: mlCountRes.count || mlLogs.length,
                avgConfidence: mlLogs.length > 0 ? (sumConf / mlLogs.length) * 100 : 0,
                topDetections: mlLogs.slice(0, 10),
            });
            setDeceptionStats({
                mttb: calculateMTTB(logsData),
                ratio: calculateDeceptionRatio(logsData, behaviorData.length),
                topBait: getTopBait(logsData),
            });
        } catch (err) {
            console.error('Error fetching security data:', err);
        } finally {
            if (showLoading) setLoading(false);
        }
    };

    // Lightweight refresh — incident log only (Refresh Logs button)
    const fetchLogs = async (showLoading = false) => {
        if (showLoading) setLoading(true);
        try {
            const { data: logsData } = await supabase
                .from('security_logs')
                .select('*')
                .order('created_at', { ascending: false })
                .limit(500);
            setLogs(logsData || []);
        } catch (err) {
            console.error('Error fetching logs:', err);
        } finally {
            if (showLoading) setLoading(false);
        }
    };

    useEffect(() => {
        // Clear stale rate-limit timestamps so they don't inflate rapid_request_count on login
        sessionStorage.removeItem('request_timestamps');

        fetchData(true);

        let fetchTimer;
        const throttledFetch = () => {
            if (fetchTimer) clearTimeout(fetchTimer);
            fetchTimer = setTimeout(() => fetchData(false), 1000);
        };

        const subscription = supabase
            .channel('security_updates')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'security_logs' }, () => throttledFetch())
            .on('postgres_changes', { event: '*', schema: 'public', table: 'behavioral_tracking' }, () => throttledFetch())
            .on('postgres_changes', { event: '*', schema: 'public', table: 'banned_clients' }, () => throttledFetch())
            .on('postgres_changes', { event: '*', schema: 'public', table: 'banned_devices' }, () => throttledFetch())
            .subscribe();

        return () => {
            subscription.unsubscribe();
            if (fetchTimer) clearTimeout(fetchTimer);
        };
    }, []);

    const filteredLogs = logs.filter(log => {
        if (severityFilter !== 'all' && log.severity !== severityFilter) return false;
        if (eventTypeFilter !== 'all' && log.event_type !== eventTypeFilter) return false;
        if (searchQuery) {
            const search = searchQuery.toLowerCase();
            const matchesPath = log.details?.path?.toLowerCase().includes(search);
            const matchesAgent = log.details?.userAgent?.toLowerCase().includes(search);
            const matchesEvent = log.event_type?.toLowerCase().includes(search);
            const matchesIp = (log.ip_address || log.details?.ip || '').toLowerCase().includes(search);
            if (!matchesPath && !matchesAgent && !matchesEvent && !matchesIp) return false;
        }
        if (dateFilter !== 'all') {
            const logDate = new Date(log.created_at);
            const now = new Date();
            const hoursDiff = (now - logDate) / (1000 * 60 * 60);
            if (dateFilter === '1h' && hoursDiff > 1) return false;
            if (dateFilter === '24h' && hoursDiff > 24) return false;
            if (dateFilter === '7d' && hoursDiff > 24 * 7) return false;
        }
        return true;
    });

    const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
    const paginatedLogs = filteredLogs.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );

    const eventTypes = [...new Set(logs.map(l => l.event_type))];

    const handleBanUser = async () => {
        if (!banInput.trim()) {
            addToast('Please enter an IP or device hash', 'error');
            return;
        }

        try {
            const isIP = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(banInput);
            if (isIP) {
                const { error } = await supabase.from('banned_clients').insert([
                    { ip_address: banInput, reason: banReason || 'SOC Administrator Ban' }
                ]);
                if (error) throw error;
            } else {
                const { error } = await supabase.from('banned_devices').insert([
                    { device_hash: banInput, reason: banReason || 'SOC Administrator Ban' }
                ]);
                if (error) throw error;
            }

            addToast('Target neutralized successfully', 'success');
            setBanInput('');
            setBanReason('');
            setShowBanModal(false);
            fetchData();
        } catch (error) {
            console.error('Ban error:', error);
            addToast('Failed to enforce ban policy', 'error');
        }
    };

    const handleUnbanClient = async (ip) => {
        try {
            const { error } = await supabase.from('banned_clients').delete().eq('ip_address', ip);
            if (error) throw error;
            addToast('IP successfully unbanned', 'success');
            fetchData();
        } catch (error) {
            addToast('Failed to lift IP ban', 'error');
        }
    };

    const handleClearLogs = async () => {
        if (!window.confirm('WARNING: You are about to purge all incident logs. Proceed?')) {
            return;
        }
        try {
            setLoading(true);
            const { error } = await supabase.from('security_logs').delete().neq('id', '00000000-0000-0000-0000-000000000000');
            if (error) throw error;
            addToast('Incident stream purged', 'success');
            fetchData();
        } catch (error) {
            addToast('Purge failed', 'error');
        } finally {
            setLoading(false);
        }
    };

    const getSeverityBadgeClass = (severity) => {
        switch (severity) {
            case 'critical': return 'soc-badge soc-badge-critical';
            case 'error': return 'soc-badge soc-badge-error';
            case 'warning': return 'soc-badge soc-badge-warning';
            default: return 'soc-badge soc-badge-info';
        }
    };

    const exportRows = filteredLogs.map(log => ({
        Timestamp: new Date(log.created_at).toLocaleString(),
        Severity: log.severity,
        EventType: log.event_type,
        MitreTactic: log.mitre_tactic || '',
        MitreTechnique: log.mitre_technique || '',
        IP: log.details?.ip || log.ip_address || log.ip_hash || '',
        Path: log.details?.path || '',
        UserAgent: log.details?.userAgent || ''
    }));

    const escapeCsvValue = (value) => {
        const text = String(value ?? '');
        return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
    };

    const escapeHtmlValue = (value) => String(value ?? '')
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;')
        .replaceAll("'", '&#039;');

    const downloadTextFile = (content, filename, type) => {
        const blob = new Blob([content], { type });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    };

    const handleExportExcel = () => {
        const columns = Object.keys(exportRows[0] || {
            Timestamp: '', Severity: '', EventType: '', MitreTactic: '',
            MitreTechnique: '', IP: '', Path: '', UserAgent: ''
        });
        const header = `<tr>${columns.map(column => `<th>${escapeHtmlValue(column)}</th>`).join('')}</tr>`;
        const body = exportRows.map(row =>
            `<tr>${columns.map(column => `<td>${escapeHtmlValue(row[column])}</td>`).join('')}</tr>`
        ).join('');
        const html = `<html><head><meta charset="utf-8"></head><body><table>${header}${body}</table></body></html>`;
        downloadTextFile(html, `AURA_SOC_Incidents_${new Date().toISOString().split('T')[0]}.xls`, 'application/vnd.ms-excel;charset=utf-8');
        addToast('Exported as Excel-compatible spreadsheet', 'success');
    };

    const handleExportCSV = () => {
        const columns = exportRows[0] ? Object.keys(exportRows[0]) : [
            'Timestamp', 'Severity', 'EventType', 'MitreTactic',
            'MitreTechnique', 'IP', 'Path', 'UserAgent'
        ];
        const csv = [
            columns.map(escapeCsvValue).join(','),
            ...exportRows.map(row => columns.map(column => escapeCsvValue(row[column])).join(','))
        ].join('\r\n');
        downloadTextFile('\uFEFF' + csv, `AURA_SOC_Incidents_${new Date().toISOString().split('T')[0]}.csv`, 'text/csv;charset=utf-8');
        addToast('Exported as CSV', 'success');
    };

    const handleExportPDF = () => {
        const doc = new jsPDF({ orientation: 'landscape' });
        doc.setFontSize(14);
        doc.text('AURA Security Incident Log', 14, 14);
        doc.setFontSize(9);
        doc.setTextColor(100);
        doc.text(`Generated: ${new Date().toLocaleString()} — ${filteredLogs.length} incidents`, 14, 20);
        autoTable(doc, {
            startY: 26,
            head: [['Timestamp', 'Severity', 'Event Type', 'MITRE Tactic', 'IP', 'Path']],
            body: filteredLogs.map(log => [
                new Date(log.created_at).toLocaleString(),
                (log.severity || '').toUpperCase(),
                log.event_type || '',
                log.mitre_tactic || '',
                log.details?.ip || log.ip_address || '',
                log.details?.path || ''
            ]),
            styles: { fontSize: 7.5, cellPadding: 2.5 },
            headStyles: { fillColor: [99, 102, 241], textColor: 255, fontStyle: 'bold' },
            alternateRowStyles: { fillColor: [248, 250, 252] },
            columnStyles: { 0: { cellWidth: 38 }, 5: { cellWidth: 50 } }
        });
        doc.save(`AURA_SOC_Incidents_${new Date().toISOString().split('T')[0]}.pdf`);
        addToast('Exported as PDF', 'success');
    };

    const handleCreateCoupon = async () => {
        if (!newCoupon.code || !newCoupon.valid_until) {
            addToast('Please fill all required fields', 'error');
            return;
        }

        const success = await createCoupon({
            ...newCoupon,
            usage_limit: newCoupon.usage_limit ? parseInt(newCoupon.usage_limit) : null
        });

        if (success) {
            setShowCouponModal(false);
            setNewCoupon({ code: '', discount_percent: 20, valid_until: '', usage_limit: '' });
        }
    };

    return (
        <div className="soc-dashboard-container">
            {/* Header */}
            <header className="soc-header">
                <div className="soc-header-title">
                    <ShieldAlert size={32} color="var(--soc-accent-indigo)" />
                    <h1>Security Operations Center</h1>
                    <div className="soc-header-badge">
                        <div className="soc-pulse-dot"></div>
                        Monitoring Active
                    </div>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button className="soc-btn soc-btn-secondary" onClick={() => fetchLogs(true)}>
                        <Activity size={16} /> Refresh Logs
                    </button>
                    <button className="soc-btn soc-btn-secondary" onClick={() => setShowCouponModal(true)}>
                        <Plus size={16} /> New Coupon
                    </button>
                    <button className="soc-btn soc-btn-secondary" onClick={handleClearLogs}>
                        <Trash2 size={16} /> Purge Stream
                    </button>
                    <button className="soc-btn soc-btn-danger" onClick={() => setShowBanModal(true)}>
                        <Ban size={16} /> Block Target
                    </button>
                </div>
            </header>

            {/* Metrics */}
            <div className="soc-metrics-wrapper">
                <StatCard label="Critical Incidents" count={logs.filter(l => l.severity === 'critical').length} color="var(--soc-accent-red)" icon={<ShieldAlert size={20} />} />
                <StatCard label="Active Blocks" count={bannedClients.length + bannedDevices.length} color="var(--soc-accent-purple)" icon={<Ban size={20} />} />
                <StatCard label="ML Detections" count={mlStats.totalDetections} color="var(--soc-accent-blue)" icon={<Activity size={20} />} />
                <StatCard label="Active Coupons" count={coupons.filter(c => c.is_active).length} color="var(--soc-accent-emerald)" icon={<Tag size={20} />} />
            </div>

            {/* Tabs */}
            <div className="soc-tabs">
                <TabButton label="Incident Stream" active={activeTab === 'logs'} onClick={() => setActiveTab('logs')} icon={<Activity size={16} />} />
                <TabButton label="Threat Intelligence" active={activeTab === 'ml'} onClick={() => setActiveTab('ml')} icon={<Target size={16} />} />
                <TabButton label="Coupon Control" active={activeTab === 'coupons'} onClick={() => setActiveTab('coupons')} icon={<Tag size={16} />} />
                <TabButton label="Blocked Entities" active={activeTab === 'bans'} onClick={() => setActiveTab('bans')} icon={<Shield size={16} />} />
            </div>


            {/* Content Areas */}
            {activeTab === 'logs' && (
                <div className="soc-panel">
                    <div className="soc-filters">
                        <div className="soc-filter-group">
                            <label>Threat Search</label>
                            <input
                                type="text" className="soc-input" placeholder="IP, Event, Path..."
                                value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <div className="soc-filter-group">
                            <label>Severity Level</label>
                            <select className="soc-select" value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)}>
                                <option value="all">All Levels</option>
                                <option value="critical">Critical</option>
                                <option value="error">Error</option>
                                <option value="warning">Warning</option>
                                <option value="info">Info</option>
                            </select>
                        </div>
                        <div className="soc-filter-group">
                            <label>Event Classification</label>
                            <select className="soc-select" value={eventTypeFilter} onChange={(e) => setEventTypeFilter(e.target.value)}>
                                <option value="all">All Events</option>
                                {eventTypes.map(type => <option key={type} value={type}>{type}</option>)}
                            </select>
                        </div>
                        <div className="soc-filter-group">
                            <label>Time Window</label>
                            <select className="soc-select" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)}>
                                <option value="all">Real-time Stream</option>
                                <option value="1h">Last 60 Minutes</option>
                                <option value="24h">Last 24 Hours</option>
                                <option value="7d">Last 7 Days</option>
                            </select>
                        </div>
                    </div>

                    {/* Export Toolbar */}
                    <div className="soc-export-bar">
                        <span className="soc-export-label">Export {filteredLogs.length} records:</span>
                        <button className="soc-btn soc-btn-export" onClick={handleExportExcel}>
                            <FileSpreadsheet size={15} /> Excel
                        </button>
                        <button className="soc-btn soc-btn-export" onClick={handleExportPDF}>
                            <FileText size={15} /> PDF
                        </button>
                        <button className="soc-btn soc-btn-export" onClick={handleExportCSV}>
                            <FileDown size={15} /> CSV
                        </button>
                    </div>

                    <div className="soc-table-wrapper">
                        <table className="soc-table">
                            <thead>
                                <tr>
                                    <th>Level</th>
                                    <th>Event Source</th>
                                    <th>MITRE ATT&CK</th>
                                    <th>Telemetry Details</th>
                                    <th>Timestamp</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {paginatedLogs.map(log => {
                                    const ipAddress = log.details?.ip || log.ip_address || log.ip_hash;
                                    return (
                                        <tr key={log.id}>
                                            <td>
                                                <span className={getSeverityBadgeClass(log.severity)}>
                                                    {log.severity}
                                                </span>
                                            </td>
                                            <td style={{ fontWeight: 600, color: 'var(--soc-text-main)' }}>{log.event_type}</td>
                                            <td>
                                                {log.mitre_tactic && <div className="soc-mitre-tactic">{log.mitre_tactic}</div>}
                                                {log.mitre_technique && <div className="soc-mitre-technique">{log.mitre_technique}</div>}
                                            </td>
                                            <td>
                                                {ipAddress && <div style={{marginBottom:'0.4rem'}}><span className="soc-mono-text">IP: {ipAddress}</span></div>}
                                                {log.details?.path && <div><span className="soc-mono-text">{log.details.path}</span></div>}
                                            </td>
                                            <td style={{ fontSize: '0.8rem', color: 'var(--soc-text-muted)' }}>
                                                {new Date(log.created_at).toLocaleString()}
                                            </td>
                                            <td>
                                                {(log.severity === 'critical' || log.severity === 'warning') && ipAddress && (
                                                    <button 
                                                        className="soc-btn soc-btn-danger" style={{ padding: '0.4rem 0.8rem', fontSize: '0.75rem' }}
                                                        onClick={() => { setBanInput(ipAddress); setBanReason(`Auto-fill from incident: ${log.event_type}`); setShowBanModal(true); }}
                                                    >
                                                        Isolate
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                                {paginatedLogs.length === 0 && (
                                    <tr><td colSpan="6" style={{ textAlign: 'center', padding: '3rem', color: 'var(--soc-text-muted)' }}>No incidents found in current view.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === 'ml' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    {/* Network Topology Visualization */}
                    <div className="soc-panel">
                        <div className="soc-panel-header"><div className="soc-panel-title"><Activity size={18} color="var(--soc-accent-indigo)" /> Network Telemetry Topology</div></div>
                        <div style={{ height: 450, padding: 0 }}>
                            <NetworkVisualization data={behavioralProfiles} />
                        </div>
                    </div>

                    <div className="soc-deception-grid">
                        <div className="soc-panel">
                            <div className="soc-panel-header"><div className="soc-panel-title">Deception Efficacy</div></div>
                            <div style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                                <div>
                                    <div className="soc-metric-label" style={{ color: 'var(--soc-accent-blue)' }}>Mean Time to Block (MTTB)</div>
                                    <div className="soc-metric-value">{deceptionStats.mttb.toFixed(1)}s</div>
                                </div>
                                <div>
                                    <div className="soc-metric-label" style={{ color: 'var(--soc-accent-purple)' }}>Deception Engagement Ratio</div>
                                    <div className="soc-metric-value">{deceptionStats.ratio.toFixed(1)}%</div>
                                </div>
                                <div>
                                    <div className="soc-metric-label" style={{ color: 'var(--soc-accent-emerald)' }}>Highest Interest Lure</div>
                                    <div className="soc-mono-text" style={{ display: 'inline-block', marginTop: '0.5rem' }}>{deceptionStats.topBait}</div>
                                </div>
                            </div>
                        </div>

                        <div className="soc-panel" style={{ gridColumn: 'span 2' }}>
                            <div className="soc-panel-header"><div className="soc-panel-title">Endpoint Suspicion Profiles</div></div>
                            <div className="soc-table-wrapper">
                                <table className="soc-table">
                                    <thead><tr><th>Identifier</th><th>Suspicion Score</th><th>Strikes</th><th>Last Beacon</th></tr></thead>
                                    <tbody>
                                        {behavioralProfiles.slice(0, 10).map((profile, i) => (
                                            <tr key={i}>
                                                <td><span className="soc-mono-text">{profile.ip_address || profile.device_hash?.substring(0,12)}</span></td>
                                                <td style={{ width: '200px' }}>
                                                    <div className="soc-threat-profile">
                                                        <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>{profile.suspicion_score.toFixed(0)}</span>
                                                        <div className="soc-threat-bar">
                                                            <div className="soc-threat-fill" style={{ 
                                                                width: `${Math.min(profile.suspicion_score, 100)}%`,
                                                                background: profile.suspicion_score > 70 ? 'var(--soc-accent-red)' : profile.suspicion_score > 30 ? 'var(--soc-accent-amber)' : 'var(--soc-accent-emerald)'
                                                            }}></div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td><span className="soc-badge" style={{ background: 'var(--soc-bg-main)' }}>{profile.strike_count}</span></td>
                                                <td style={{ fontSize: '0.75rem', color: 'var(--soc-text-muted)' }}>{new Date(profile.updated_at).toLocaleTimeString()}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'coupons' && (
                <div className="soc-panel">
                    <div className="soc-panel-header">
                        <div className="soc-panel-title">Coupon Control & Fraud Monitoring</div>
                        <button className="soc-btn soc-btn-secondary" onClick={() => setShowCouponModal(true)}>
                            <Plus size={14} /> New Code
                        </button>
                    </div>
                    <div className="soc-table-wrapper">
                        <table className="soc-table">
                            <thead>
                                <tr>
                                    <th>Code</th>
                                    <th>Discount</th>
                                    <th>Time Remaining</th>
                                    <th>Usage</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {coupons.map(coupon => {
                                    const now = new Date();
                                    const until = new Date(coupon.valid_until);
                                    const diff = until - now;
                                    const isExpired = diff < 0;
                                    
                                    // Human readable time remaining
                                    let timeStr = 'Expired';
                                    if (!isExpired) {
                                        const hours = Math.floor(diff / (1000 * 60 * 60));
                                        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                                        timeStr = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
                                    }

                                    return (
                                        <tr key={coupon.id}>
                                            <td className="soc-mono-text" style={{ fontWeight: 'bold', color: 'var(--soc-accent-indigo)' }}>{coupon.code}</td>
                                            <td>{coupon.discount_percent}%</td>
                                            <td style={{ color: isExpired ? 'var(--soc-accent-red)' : 'inherit' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                                                    <Clock size={14} /> {timeStr}
                                                </div>
                                            </td>
                                            <td>{coupon.usage_count}{coupon.usage_limit ? ` / ${coupon.usage_limit}` : ''}</td>
                                            <td>
                                                <span className={`soc-badge soc-badge-${coupon.is_active && !isExpired ? 'success' : 'error'}`}>
                                                    {coupon.is_active && !isExpired ? 'Active' : 'Inactive'}
                                                </span>
                                            </td>
                                            <td>
                                                {coupon.is_active && (
                                                    <button className="soc-btn soc-btn-danger" style={{ padding: '0.4rem' }} onClick={() => deactivateCoupon(coupon.id)}>
                                                        Neutralize
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                                {coupons.length === 0 && (
                                    <tr><td colSpan="6" style={{ textAlign: 'center', padding: '3rem' }}>No promotional codes found.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === 'bans' && (
                <div className="soc-panel">
                    <div className="soc-panel-header"><div className="soc-panel-title">Active Security Policies (Bans)</div></div>
                    <div className="soc-table-wrapper">
                        <table className="soc-table">
                            <thead><tr><th>Entity</th><th>Type</th><th>Enforcement Reason</th><th>Action</th></tr></thead>
                            <tbody>
                                {bannedClients.map(client => (
                                    <tr key={client.ip_address}>
                                        <td><span className="soc-mono-text">{client.ip_address}</span></td>
                                        <td><span className="soc-badge soc-badge-info">IPv4</span></td>
                                        <td style={{ color: 'var(--soc-text-muted)' }}>{client.reason}</td>
                                        <td><button className="soc-btn soc-btn-secondary" onClick={() => handleUnbanClient(client.ip_address)}>Revoke</button></td>
                                    </tr>
                                ))}
                                {bannedClients.length === 0 && bannedDevices.length === 0 && (
                                    <tr><td colSpan="4" style={{ textAlign: 'center', padding: '2rem' }}>No active block policies.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Modal */}
            {showBanModal && (
                <div className="soc-modal-overlay" onClick={() => setShowBanModal(false)}>
                    <div className="soc-modal-content" onClick={e => e.stopPropagation()}>
                        <h2><Ban size={24} color="var(--soc-accent-red)" /> Enforce Block Policy</h2>
                        <div className="soc-filter-group" style={{ marginBottom: '1rem' }}>
                            <label>Target IP or Device Hash</label>
                            <input type="text" className="soc-input" value={banInput} onChange={e => setBanInput(e.target.value)} />
                        </div>
                        <div className="soc-filter-group" style={{ marginBottom: '1.5rem' }}>
                            <label>Context / Reason</label>
                            <input type="text" className="soc-input" value={banReason} onChange={e => setBanReason(e.target.value)} />
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                            <button className="soc-btn soc-btn-secondary" onClick={() => setShowBanModal(false)}>Cancel</button>
                            <button className="soc-btn soc-btn-danger" onClick={handleBanUser}>Confirm Block</button>
                        </div>
                    </div>
                </div>
            )}
            {/* Coupon Modal */}
            {showCouponModal && (
                <div className="soc-modal-overlay" onClick={() => setShowCouponModal(false)}>
                    <div className="soc-modal-content" onClick={e => e.stopPropagation()}>
                        <h2><Tag size={24} color="var(--soc-accent-emerald)" /> Create Promotional Asset</h2>
                        <div className="soc-filter-group" style={{ marginBottom: '1rem' }}>
                            <label>Coupon Code</label>
                            <input 
                                type="text" className="soc-input" placeholder="e.g. AURA20" 
                                value={newCoupon.code} onChange={e => setNewCoupon({...newCoupon, code: e.target.value})} 
                            />
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                            <div className="soc-filter-group" style={{ flex: 1 }}>
                                <label>Discount (%)</label>
                                <input 
                                    type="number" className="soc-input" 
                                    value={newCoupon.discount_percent} onChange={e => setNewCoupon({...newCoupon, discount_percent: e.target.value})} 
                                />
                            </div>
                            <div className="soc-filter-group" style={{ flex: 1 }}>
                                <label>Usage Limit (Opt.)</label>
                                <input 
                                    type="number" className="soc-input" placeholder="No limit" 
                                    value={newCoupon.usage_limit} onChange={e => setNewCoupon({...newCoupon, usage_limit: e.target.value})} 
                                />
                            </div>
                        </div>
                        <div className="soc-filter-group" style={{ marginBottom: '1.5rem' }}>
                            <label>Valid Until</label>
                            <input 
                                type="datetime-local" className="soc-input" 
                                value={newCoupon.valid_until} onChange={e => setNewCoupon({...newCoupon, valid_until: e.target.value})} 
                            />
                        </div>
                        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
                            <button className="soc-btn soc-btn-secondary" onClick={() => setShowCouponModal(false)}>Cancel</button>
                            <button className="soc-btn soc-btn-primary" onClick={handleCreateCoupon}>Deploy Code</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

function StatCard({ label, count, color, icon }) {
    return (
        <div className="soc-metric-card" style={{ '--card-color': color }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <div className="soc-metric-value">{count}</div>
                    <div className="soc-metric-label">{label}</div>
                </div>
                <div style={{ color, opacity: 0.8 }}>
                    {icon}
                </div>
            </div>
        </div>
    );
}

function TabButton({ label, active, onClick, icon }) {
    return (
        <button className={`soc-tab-btn ${active ? 'active' : ''}`} onClick={onClick}>
            <span style={{ color: active ? 'inherit' : 'var(--soc-text-muted)' }}>{icon}</span> {label}
        </button>
    );
}
