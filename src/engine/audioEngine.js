class AuraAudioEngine {
    constructor() {
        this.ctx = null;
        this.analyser = null;
        this.freqData = null;
        this.mediaSources = new WeakMap();
        this.ambientGain = null;
        this.ambientNodes = [];
        this.currentPreset = 'off';
    }

    ensureContext() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return null;

            this.ctx = new AudioCtx();
            this.analyser = this.ctx.createAnalyser();
            this.analyser.fftSize = 64;
            this.analyser.smoothingTimeConstant = 0.82;
            this.freqData = new Uint8Array(this.analyser.frequencyBinCount);

            this.ambientGain = this.ctx.createGain();
            this.ambientGain.gain.value = 0;
            this.ambientGain.connect(this.analyser);
            this.analyser.connect(this.ctx.destination);
        }

        if (this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => { });
        }

        return this.ctx;
    }

    connectMediaElement(mediaEl) {
        if (!mediaEl) return;
        const ctx = this.ensureContext();
        if (!ctx || this.mediaSources.has(mediaEl)) return;

        try {
            const source = ctx.createMediaElementSource(mediaEl);
            source.connect(this.analyser);
            this.mediaSources.set(mediaEl, source);
        } catch {
            // Abaikan jika elemen media sudah terhubung
        }
    }

    stopAmbientNodes() {
        for (const node of this.ambientNodes) {
            try {
                if (typeof node.stop === 'function') node.stop();
                node.disconnect();
            } catch {
                // Abaikan node yang sudah berhenti
            }
        }
        this.ambientNodes = [];
    }

    createNoiseBuffer(ctx, type) {
        const sampleRate = ctx.sampleRate;
        const length = sampleRate * 3;
        const buffer = ctx.createBuffer(1, length, sampleRate);
        const output = buffer.getChannelData(0);

        if (type === 'brown') {
            let lastOut = 0;
            for (let i = 0; i < length; i++) {
                const white = Math.random() * 2 - 1;
                output[i] = (lastOut + 0.02 * white) / 1.02;
                lastOut = output[i];
                output[i] *= 2.8;
            }
        } else {
            let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
            for (let i = 0; i < length; i++) {
                const white = Math.random() * 2 - 1;
                b0 = 0.99886 * b0 + white * 0.0555179;
                b1 = 0.99332 * b1 + white * 0.0750759;
                b2 = 0.96900 * b2 + white * 0.1538520;
                b3 = 0.86650 * b3 + white * 0.3104856;
                b4 = 0.55000 * b4 + white * 0.5329522;
                b5 = -0.7616 * b5 - white * 0.0168980;
                output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
                b6 = white * 0.115926;
            }
        }

        return buffer;
    }

    setAmbient(preset, volumePercent) {
        const normalizedGain = Math.min(1, Math.max(0, volumePercent / 100)) * 0.45;

        if (preset === 'off') {
            this.currentPreset = 'off';
            if (this.ambientGain && this.ctx) {
                this.ambientGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
            }
            this.stopAmbientNodes();
            return;
        }

        const ctx = this.ensureContext();
        if (!ctx) return;

        if (this.currentPreset !== preset) {
            this.stopAmbientNodes();
            this.currentPreset = preset;

            const source = ctx.createBufferSource();
            source.buffer = this.createNoiseBuffer(ctx, preset === 'brown' ? 'brown' : 'pink');
            source.loop = true;

            const filter = ctx.createBiquadFilter();
            if (preset === 'rain') {
                filter.type = 'bandpass';
                filter.frequency.value = 1100;
                filter.Q.value = 0.65;
                source.connect(filter);
                filter.connect(this.ambientGain);
                this.ambientNodes.push(source, filter);
            } else if (preset === 'brown') {
                filter.type = 'lowpass';
                filter.frequency.value = 340;
                source.connect(filter);
                filter.connect(this.ambientGain);
                this.ambientNodes.push(source, filter);
            } else if (preset === 'wind') {
                filter.type = 'bandpass';
                filter.frequency.value = 420;
                filter.Q.value = 2.4;

                const lfo = ctx.createOscillator();
                const lfoGain = ctx.createGain();
                lfo.frequency.value = 0.14;
                lfoGain.gain.value = 210;
                lfo.connect(lfoGain);
                lfoGain.connect(filter.frequency);
                lfo.start();

                source.connect(filter);
                filter.connect(this.ambientGain);
                this.ambientNodes.push(source, filter, lfo, lfoGain);
            }

            source.start();
        }

        this.ambientGain.gain.setTargetAtTime(normalizedGain, ctx.currentTime, 0.08);
    }

    getFrequencyBins(binCount = 24) {
        if (!this.analyser || !this.freqData || !this.ctx || this.ctx.state !== 'running') {
            return null;
        }
        this.analyser.getByteFrequencyData(this.freqData);
        const result = new Array(binCount);
        const step = Math.max(1, Math.floor((this.freqData.length * 0.75) / binCount));
        for (let i = 0; i < binCount; i++) {
            result[i] = (this.freqData[i * step] || 0) / 255;
        }
        return result;
    }

    playChime() {
        const ctx = this.ensureContext();
        if (!ctx) return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);

        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.14, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.68);
    }
}

export const audioEngine = new AuraAudioEngine();