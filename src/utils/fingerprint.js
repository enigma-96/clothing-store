/**
 * Generates a unique "Device Fingerprint" based on browser attributes.
 * This is used to block devices even if they change IP or clear cookies.
 */
export async function getDeviceFingerprint() {
    try {
        const components = [
            navigator.userAgent,
            navigator.language,
            window.screen.colorDepth,
            `${window.screen.width}x${window.screen.height}`,
            new Date().getTimezoneOffset(),
            getCanvasFingerprint()
        ];

        // Join components and hash them
        const fpString = components.join('||');
        return await sha256(fpString);
    } catch (e) {
        console.error('Fingerprinting failed', e);
        return null;
    }
}

function getCanvasFingerprint() {
    try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return 'no-canvas-context';
        canvas.width = 200;
        canvas.height = 50;

        ctx.textBaseline = 'top';
        ctx.font = '14px "Arial"';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#f60';
        ctx.fillRect(125, 1, 62, 20);

        ctx.fillStyle = '#069';
        ctx.fillText('CyberWear_Sec_v1', 2, 15);
        ctx.fillStyle = 'rgba(102, 204, 0, 0.7)';
        ctx.fillText('CyberWear_Sec_v1', 4, 17);

        return canvas.toDataURL();
    } catch (e) {
        return 'canvas-error';
    }
}

async function sha256(message) {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}
