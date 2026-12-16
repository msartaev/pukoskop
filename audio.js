import { example } from "./sound.js?v=d31f18ebc737";
export const limitSeconds = 7;
function envelope(samples) {
    let sum = 0;
    for (const sample of samples)
        sum += sample * sample;
    return Math.min(1, Math.sqrt(sum / Math.max(1, samples.length)) * 6);
}
function stop(stream) {
    stream?.getTracks().forEach(track => track.stop());
}
export class InputError extends Error {
}
// One session owns all handles, including a late getUserMedia result after cancellation.
export class Session {
    context = new AudioContext();
    stream;
    source;
    reader;
    timer;
    raf;
    finish;
    cancelled = false;
    done() {
        this.finish?.();
    }
    dispose() {
        if (this.cancelled)
            return;
        this.cancelled = true;
        clearTimeout(this.timer);
        if (this.raf !== undefined)
            cancelAnimationFrame(this.raf);
        stop(this.stream);
        if (this.source instanceof AudioBufferSourceNode) {
            this.source.onended = null;
            this.source.stop();
        }
        this.source?.disconnect();
        if (this.reader) {
            this.reader.disconnect();
            if ("port" in this.reader)
                this.reader.port.close();
            else
                this.reader.onaudioprocess = null;
        }
        this.finish?.();
        this.finish = undefined;
        void this.context.close().catch(() => undefined);
    }
    async record(onReady, meter, devices = navigator.mediaDevices) {
        if (!window.isSecureContext || !devices?.getUserMedia) {
            throw new InputError("Здесь микрофон недоступен. Открой сайт по HTTPS в браузере или выбери файл.");
        }
        const ctx = this.context;
        // Resume during the tap, before the permissions dialog can consume the gesture.
        const resume = ctx.resume().catch(() => undefined);
        const stream = await devices.getUserMedia({
            audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false }
        });
        if (this.cancelled || document.hidden) {
            stop(stream);
            throw new InputError("Открой вкладку Пукоскопа и начни запись заново.");
        }
        this.stream = stream;
        await resume;
        if (this.cancelled)
            throw new Error("cancelled");
        if (ctx.state !== "running")
            throw new InputError("Браузер приостановил аудио. Нажми «Записать пук» ещё раз.");
        const rate = ctx.sampleRate;
        const samples = new Float32Array(limitSeconds * rate);
        const source = this.source = ctx.createMediaStreamSource(stream);
        let cursor = 0, volume = 0;
        const capture = (block) => {
            if (this.cancelled || cursor >= samples.length)
                return;
            const slice = block.subarray(0, samples.length - cursor);
            samples.set(slice, cursor);
            cursor += slice.length;
            volume = Math.max(volume, envelope(slice));
            if (cursor >= samples.length)
                this.done();
        };
        if (ctx.audioWorklet && typeof AudioWorkletNode !== "undefined") {
            try {
                await ctx.audioWorklet.addModule(new URL("./capture.js?v=d31f18ebc737", import.meta.url));
                if (this.cancelled)
                    throw new Error("cancelled");
                const reader = new AudioWorkletNode(ctx, "pcm-reader", {
                    numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1],
                    channelCount: 1, channelCountMode: "explicit"
                });
                reader.port.onmessage = (event) => capture(event.data);
                this.reader = reader;
            }
            catch {
                if (this.cancelled)
                    throw new Error("cancelled");
            }
        }
        // Older WebViews may lack AudioWorklet. Never route the microphone to speakers.
        if (!this.reader) {
            const fallback = ctx.createScriptProcessor(2048, 1, 1);
            fallback.onaudioprocess = event => capture(event.inputBuffer.getChannelData(0));
            this.reader = fallback;
        }
        const mute = ctx.createGain();
        mute.gain.value = 0;
        source.connect(this.reader).connect(mute).connect(ctx.destination);
        const start = performance.now();
        const update = () => {
            meter((performance.now() - start) / 1000, limitSeconds, volume);
            volume *= 0.62;
            this.raf = requestAnimationFrame(update);
        };
        await new Promise(resolve => {
            this.finish = resolve;
            this.timer = window.setTimeout(resolve, limitSeconds * 1000);
            stream.getAudioTracks()[0]?.addEventListener("ended", () => resolve(), { once: true });
            update();
            onReady();
        });
        return { samples: samples.slice(0, cursor), rate };
    }
    async demo(index, meter) {
        const ctx = this.context;
        await ctx.resume();
        if (this.cancelled)
            throw new Error("cancelled");
        const rate = 48000;
        const samples = example(rate, index);
        const buffer = ctx.createBuffer(1, samples.length, rate);
        buffer.getChannelData(0).set(samples);
        const node = this.source = ctx.createBufferSource();
        node.buffer = buffer;
        const gain = ctx.createGain();
        gain.gain.value = 0.53;
        node.connect(gain).connect(ctx.destination);
        const start = ctx.currentTime;
        const update = () => {
            const elapsed = ctx.currentTime - start;
            const offset = Math.floor(elapsed * rate);
            meter(elapsed, buffer.duration, envelope(samples.subarray(offset, offset + 960)));
            this.raf = requestAnimationFrame(update);
        };
        await new Promise((resolve, reject) => {
            this.finish = resolve;
            node.onended = () => resolve();
            this.timer = window.setTimeout(() => reject(new InputError("Не удалось воспроизвести демо. Попробуй ещё раз.")), 6000);
            node.start();
            update();
        });
        return { samples, rate };
    }
    async fromFile(file) {
        if (file.size > 10 * 1024 * 1024)
            throw new InputError("Выбери аудиофайл до 10 МБ и одной минуты.");
        if (!file.size)
            throw new InputError("Файл пуст. Выбери другую запись.");
        // Inspect the duration without decoding a long compressed recording into memory.
        const audio = new Audio();
        const url = URL.createObjectURL(file);
        try {
            await new Promise(resolve => {
                this.finish = resolve;
                audio.onloadedmetadata = audio.onerror = () => resolve();
                this.timer = window.setTimeout(resolve, 3000);
                audio.preload = "metadata";
                audio.src = url;
            });
            if (Number.isFinite(audio.duration) && audio.duration > 60.05) {
                throw new InputError("Запись длиннее минуты. Выбери фрагмент покороче.");
            }
        }
        finally {
            clearTimeout(this.timer);
            audio.removeAttribute("src");
            audio.load();
            URL.revokeObjectURL(url);
        }
        if (this.cancelled)
            throw new Error("cancelled");
        const decoder = new OfflineAudioContext(1, 1, 48000);
        const buffer = await decoder.decodeAudioData(await file.arrayBuffer());
        if (buffer.duration > 60.05)
            throw new InputError("Запись длиннее минуты. Выбери фрагмент покороче.");
        // Use the loudest channel, so a stereo recording with one silent side also works.
        let samples = buffer.getChannelData(0), loudest = -1;
        for (let i = 0; i < buffer.numberOfChannels; i++) {
            const channel = buffer.getChannelData(i);
            let energy = 0;
            for (let j = 0; j < channel.length; j++)
                energy += channel[j] ** 2;
            if (energy > loudest) {
                samples = channel;
                loudest = energy;
            }
        }
        return { samples, rate: buffer.sampleRate };
    }
}
