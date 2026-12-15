/**
 * Anomaly Detection Model Loader & Predictor
 * Uses TensorFlow.js to load the trained Autoencoder and detect bots.
 */
import * as tf from '@tensorflow/tfjs';

export class AnomalyModel {
    constructor() {
        this.model = null;
        this.stats = null;
        this.threshold = 0;
    }

    async load() {
        try {
            console.log('🤖 Loading ML Model...');
            // Load Model
            this.model = await tf.loadLayersModel('/models/model.json');

            // Load Stats for normalization & threshold
            const response = await fetch('/models/normalization_stats.json');
            this.stats = await response.json();
            this.threshold = this.stats.threshold;

            console.log(`✅ Model Loaded. Threshold: ${this.threshold.toFixed(4)}`);
            return true;
        } catch (err) {
            console.error('❌ Failed to load ML model:', err);
            return false;
        }
    }

    /**
     * Predicts if the behavior is anomalous (Human=0, Bot=1)
     * @param {Object} features - Raw 20-feature object
     * @returns {Object} result - { score, isAnomaly, threshold }
     */
    predict(features) {
        if (!this.model || !this.stats) {
            console.warn('Model not loaded yet.');
            return null;
        }

        return tf.tidy(() => {
            // 1. Convert to Tensor
            const featureKeys = this.stats.featureKeys;
            const values = featureKeys.map(k => features[k] || 0);
            const inputTensor = tf.tensor2d([values]);

            // 2. Normalize
            const mean = tf.tensor1d(this.stats.mean);
            const std = tf.tensor1d(this.stats.std);
            const normalized = inputTensor.sub(mean).div(std.add(tf.scalar(1e-6)));

            // 3. Predict (Reconstruct)
            const reconstruction = this.model.predict(normalized);

            // 4. Calculate Error (MSE)
            const errorTensor = tf.losses.meanSquaredError(normalized, reconstruction);
            const error = errorTensor.dataSync()[0];

            // 5. Result
            return {
                score: error,
                isAnomaly: error > this.threshold,
                threshold: this.threshold
            };
        });
    }
}
