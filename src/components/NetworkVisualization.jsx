import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { useTheme } from '../context/ThemeContext';
import { supabase } from '../lib/supabase';

// Helper to generate a consistent hash color from string
function stringToColor(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const color = `hsla(${hash % 360}, 65%, 55%, 0.8)`;
    return color;
}

export default function NetworkVisualization({ data }) {
    const { theme } = useTheme();
    const isDark = theme === 'dark';
    const graphRef = useRef();

    const [graphData, setGraphData] = useState({ nodes: [], links: [] });
    const [dimensions, setDimensions] = useState({ width: 800, height: 400 });

    const containerRef = useRef(null);

    // Theme values for the graph rendering
    const bgCol = isDark ? '#1e293b' : '#f8fafc';
    const linkBaseCol = isDark ? 'rgba(148, 163, 184, 0.2)' : 'rgba(100, 116, 139, 0.2)';
    const textCol = isDark ? '#cbd5e1' : '#334155';

    // Auto-resize observer
    useEffect(() => {
        if (!containerRef.current) return;
        const observer = new ResizeObserver(entries => {
            for (let entry of entries) {
                setDimensions({
                    width: entry.contentRect.width,
                    height: entry.contentRect.height || 400
                });
            }
        });
        observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, []);

    // Build the network diagram from the provided data
    useEffect(() => {
        if (!data || data.length === 0) return;

        const nodesMap = new Map();
        const links = [];

        // Cisco-style Network Topology: 
        // Core node -> IP cluster -> User Endpoint

        // Core Store Node
        nodesMap.set('core_system', { id: 'core_system', group: 0, label: 'AURA Store Core', val: 30, color: isDark ? '#6366f1' : '#4f46e5' });

        data.forEach(session => {
            if (!session.ip_address) return;
            const ipId = `ip_${session.ip_address}`;

            // Ensure IP Node exists
            if (!nodesMap.has(ipId)) {
                // If there's high suspicion on this session, mark the IP node as red/high risk
                const isHighRisk = session.suspicion_score > 60;
                
                nodesMap.set(ipId, {
                    id: ipId,
                    group: 1,
                    label: `IP: ${session.ip_address}`,
                    val: 15,
                    score: session.suspicion_score, // pass score to paintNode for red highlight
                    color: isHighRisk ? '#ef4444' : (isDark ? '#10b981' : '#059669') 
                });

                // Link IP to Core System
                links.push({ source: ipId, target: 'core_system', value: 2, isHighRisk });
            }
        });

        setGraphData({
            nodes: Array.from(nodesMap.values()),
            links: links
        });
    }, [data, isDark]);

    // Graph styling adjustments
    useEffect(() => {
        if (graphRef.current) {
            graphRef.current.d3Force('charge').strength(-150);
            graphRef.current.d3Force('link').distance(45);
        }
    }, [graphData]);


    const paintNode = useCallback((node, ctx, globalScale) => {
        const label = node.label;
        const fontSize = 12 / globalScale;
        
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.val / 2, 0, 2 * Math.PI, false);
        ctx.fillStyle = node.color;
        ctx.fill();

        // Draw selection highlight or risk halo
        if (node.score > 75) {
            ctx.beginPath();
            ctx.arc(node.x, node.y, (node.val / 2) + 3, 0, 2 * Math.PI, false);
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
            ctx.lineWidth = 2;
            ctx.stroke();
        }

        // Draw Label if zoomed in enough
        if (globalScale > 1.2) {
            ctx.font = `${fontSize}px Inter, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = textCol;
            ctx.fillText(label, node.x, node.y + (node.val / 2) + fontSize);
        }
    }, [textCol]);


    return (
        <div ref={containerRef} style={{ width: '100%', height: '100%', minHeight: 400, borderRadius: 10, overflow: 'hidden', background: bgCol }}>
            <ForceGraph2D
                ref={graphRef}
                width={dimensions.width}
                height={dimensions.height}
                graphData={graphData}
                nodeCanvasObject={paintNode}
                nodeRelSize={4}
                linkColor={(link) => link.isHighRisk ? 'rgba(239, 68, 68, 0.6)' : linkBaseCol}
                linkWidth={(link) => link.isHighRisk ? 2 : 1}
                linkDirectionalParticles={(link) => link.value}
                linkDirectionalParticleSpeed={(link) => link.value * 0.005}
                linkDirectionalParticleWidth={2}
                linkDirectionalParticleColor={(link) => link.isHighRisk ? '#ef4444' : (isDark ? '#64748b' : '#94a3b8')}
                enableNodeDrag={true}
                enableZoomPanInteraction={true}
                backgroundColor={bgCol}
            />
            {/* Legend Overlay */}
            <div style={{
                position: 'absolute', bottom: 16, right: 16,
                background: isDark ? 'rgba(15, 23, 42, 0.8)' : 'rgba(255, 255, 255, 0.8)',
                backdropFilter: 'blur(4px)',
                padding: '0.75rem 1rem', borderRadius: 8,
                border: `1px solid ${isDark ? '#334155' : '#e2e8f0'}`,
                fontSize: '0.75rem', color: textCol,
                boxShadow: isDark ? 'none' : '0 1px 3px rgba(0,0,0,0.1)'
            }}>
                <div style={{ fontWeight: 600, marginBottom: 6 }}>Topology Legend</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: isDark ? '#6366f1' : '#4f46e5' }} /> Core System
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: isDark ? '#10b981' : '#059669' }} /> IP Nodes
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444' }} /> High Risk Users
                </div>
            </div>
        </div>
    );
}
