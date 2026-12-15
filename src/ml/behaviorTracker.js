/**
 * Behavior Tracker & Feature Extractor
 * Collects user interaction events and calculates behavioral features.
 */

export class BehaviorTracker {
    constructor() {
        this.events = [];
        this.isTracking = false;
        this.startTime = 0;

        // Bind listeners
        this.handleEvent = this.handleEvent.bind(this);
    }

    start() {
        if (this.isTracking) return;
        this.events = [];
        this.isTracking = true;
        this.startTime = Date.now();

        window.addEventListener('mousemove', this.handleEvent);
        window.addEventListener('click', this.handleEvent);
        window.addEventListener('scroll', this.handleEvent);
        window.addEventListener('keydown', this.handleEvent);
    }

    stop() {
        if (!this.isTracking) return;
        this.isTracking = false;

        window.removeEventListener('mousemove', this.handleEvent);
        window.removeEventListener('click', this.handleEvent);
        window.removeEventListener('scroll', this.handleEvent);
        window.removeEventListener('keydown', this.handleEvent);
    }

    handleEvent(e) {
        // We strictly need mousemove for the 20-feature model trained on mouse dynamics
        // But we capture others for future extensions or heuristic checks
        if (e.type === 'mousemove') {
            this.events.push({
                x: e.clientX,
                y: e.clientY,
                time: Date.now() // Absolute time
            });
        }
        // Limit buffer size to avoid memory leaks
        if (this.events.length > 5000) this.events.shift();
    }

    getFeatures() {
        return extractFeatures(this.events);
    }

    clear() {
        this.events = [];
    }
}

/**
 * Extracts a 20-feature vector from a sequence of mouse events.
 * Input: Array of { x, y, time } objects. time is in ms.
 * MUST MATCH logic in scripts/processDatasets.js
 */
export function extractFeatures(events) {
    if (!events || events.length < 2) return null;

    // Sort by time just in case
    // Clone to avoid mutating buffer
    const sortedEvents = [...events].sort((a, b) => a.time - b.time);

    // Derived arrays for calculations
    const speeds = [];
    const accelerations = [];
    const angles = [];
    const pauses = [];

    let totalDistance = 0;
    let moveCount = 0;
    let totalTime = sortedEvents[sortedEvents.length - 1].time - sortedEvents[0].time;

    // Single pass derivation
    for (let i = 1; i < sortedEvents.length; i++) {
        const p1 = sortedEvents[i - 1];
        const p2 = sortedEvents[i];

        // Time delta (ms)
        const dt = p2.time - p1.time;
        if (dt === 0) continue; // Skip duplicate timestamps

        // Distance (pixels)
        const dist = Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
        totalDistance += dist;
        moveCount++;

        // Speed (px/ms)
        const speed = dist / dt;
        speeds.push(speed);

        // Acceleration (px/ms^2) - requires previous speed
        if (speeds.length > 1) {
            const prevSpeed = speeds[speeds.length - 2];
            const accel = (speed - prevSpeed) / dt;
            accelerations.push(accel);
        }

        // Angle (radians)
        const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
        angles.push(angle);

        // Pause detection (>100ms stationary)
        if (dt > 100 && dist < 2) {
            pauses.push(dt);
        }
    }

    if (speeds.length === 0) return null;

    // --- Statistical Helpers ---
    const avg = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
    const max = arr => arr.length ? Math.max(...arr) : 0;
    const min = arr => arr.length ? Math.min(...arr) : 0;
    const stdDev = (arr, meanVal) => {
        if (!arr.length) return 0;
        const mean = meanVal || avg(arr);
        return Math.sqrt(arr.reduce((sq, n) => sq + Math.pow(n - mean, 2), 0) / arr.length);
    };

    // --- Feature Calculation ---

    // 1. Velocity Metrics
    const meanSpeed = avg(speeds);
    const maxSpeedVal = max(speeds);
    const stdSpeed = stdDev(speeds, meanSpeed);

    // 2. Acceleration Metrics
    const meanAccel = avg(accelerations);
    const maxAccel = max(accelerations);
    const stdAccel = stdDev(accelerations, meanAccel);

    // 3. Movement Quality
    const start = sortedEvents[0];
    const end = sortedEvents[sortedEvents.length - 1];
    const directDist = Math.sqrt(Math.pow(end.x - start.x, 2) + Math.pow(end.y - start.y, 2));
    const straightness = totalDistance > 0 ? directDist / totalDistance : 0;

    // 4. Direction Changes
    let angleChangeSum = 0;
    for (let i = 1; i < angles.length; i++) {
        let diff = Math.abs(angles[i] - angles[i - 1]);
        if (diff > Math.PI) diff = 2 * Math.PI - diff;
        angleChangeSum += diff;
    }
    const avgAngleChange = angles.length > 1 ? angleChangeSum / (angles.length - 1) : 0;

    // 5. Pause Analysis
    const pauseCount = pauses.length;
    const avgPauseTime = avg(pauses);

    // 6. Session Metrics
    const eventRate = totalTime > 0 ? sortedEvents.length / (totalTime / 1000) : 0;

    // 7. Bounding Box
    const xCoords = sortedEvents.map(e => e.x);
    const yCoords = sortedEvents.map(e => e.y);
    const width = max(xCoords) - min(xCoords);
    const height = max(yCoords) - min(yCoords);
    const area = width * height;

    // THE 20 FEATURES VECTOR
    return {
        velocity_avg: meanSpeed * 1000,
        velocity_max: maxSpeedVal * 1000,
        velocity_std: stdSpeed * 1000,

        accel_avg: meanAccel * 1000000,
        accel_max: maxAccel * 1000000,
        accel_std: stdAccel * 1000000,

        straightness: straightness,
        trajectory_length: totalDistance,
        direct_length: directDist,

        angle_change_avg: avgAngleChange,

        duration: totalTime,
        event_count: sortedEvents.length,
        event_rate: eventRate,

        pause_count: pauseCount,
        pause_avg_duration: avgPauseTime,

        box_width: width,
        box_height: height,
        box_area: area,

        start_x: start.x,
        start_y: start.y
    };
}
