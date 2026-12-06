// Web Audio API mechanical keyboard sound synthesizer with cached AudioBuffers
const KEY_FREQUENCIES = [300, 320, 340, 360, 380];

function triangleSample(phase) {
    const p = phase - Math.floor(phase);
    return 4 * Math.abs(p - 0.5) - 1;
}

function sawtoothSample(phase) {
    const p = phase - Math.floor(phase);
    return 2 * p - 1;
}

function expRamp(start, end, t, duration) {
    if (t >= duration) return end;
    return start * Math.pow(end / start, t / duration);
}

class SoundEffects {
    constructor() {
        this.ctx = null;
        this.enabled = true;
        this.buffers = null;
    }

    init() {
        if (!this.ctx && typeof window !== 'undefined') {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                this.ctx = new AudioContext();
                this.buildCache();
            }
        }
    }

    buildCache() {
        if (!this.ctx || this.buffers) return;

        this.buffers = {
            keys: KEY_FREQUENCIES.map((freq) =>
                this.renderBuffer(0.045, (t) => {
                    const gain = expRamp(0.06, 0.001, t, 0.04);
                    return triangleSample(t * freq) * gain;
                })
            ),
            error: this.renderBuffer(0.085, (t) => {
                const gain = expRamp(0.08, 0.001, t, 0.08);
                return sawtoothSample(t * 140) * gain;
            }),
            success: this.renderSuccessBuffer(),
        };
    }

    renderBuffer(duration, sampleAt) {
        const sampleRate = this.ctx.sampleRate;
        const frameCount = Math.ceil(duration * sampleRate);
        const buffer = this.ctx.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);

        for (let i = 0; i < frameCount; i++) {
            data[i] = sampleAt(i / sampleRate);
        }
        return buffer;
    }

    renderSuccessBuffer() {
        const sampleRate = this.ctx.sampleRate;
        const duration = 0.15;
        const frameCount = Math.ceil(duration * sampleRate);
        const buffer = this.ctx.createBuffer(1, frameCount, sampleRate);
        const data = buffer.getChannelData(0);

        let phase = 0;
        for (let i = 0; i < frameCount; i++) {
            const t = i / sampleRate;
            const freq = expRamp(587.33, 880, t, 0.12); // D5 -> A5
            phase += (2 * Math.PI * freq) / sampleRate;
            const gain = expRamp(0.1, 0.001, t, duration);
            data[i] = Math.sin(phase) * gain;
        }
        return buffer;
    }

    ensureReady() {
        if (!this.enabled) return false;
        this.init();
        if (!this.ctx || !this.buffers) return false;
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
        return true;
    }

    playBuffer(buffer) {
        if (!buffer || !this.ctx) return;
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(this.ctx.destination);
        source.start();
    }

    playKey() {
        if (!this.ensureReady()) return;
        const keys = this.buffers.keys;
        const buffer = keys[Math.floor(Math.random() * keys.length)];
        this.playBuffer(buffer);
    }

    playError() {
        if (!this.ensureReady()) return;
        this.playBuffer(this.buffers.error);
    }

    playSuccess() {
        if (!this.ensureReady()) return;
        this.playBuffer(this.buffers.success);
    }
}

export const sound = new SoundEffects();

