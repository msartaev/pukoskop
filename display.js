export function waves(canvas, mascot) {
    const ctx = canvas.getContext("2d");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, height = 0, gap = 0, live = false, level = 0, visible = true;
    let previous = -100, raf = 0;
    function resize() {
        const scale = Math.min(3, window.devicePixelRatio || 1);
        width = canvas.clientWidth;
        height = canvas.clientHeight;
        gap = mascot.clientWidth * 0.46;
        canvas.width = width * scale;
        canvas.height = height * scale;
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        draw(0);
    }
    function draw(time) {
        ctx.clearRect(0, 0, width, height);
        const step = width < 410 ? 5.3 : 7.6;
        const count = Math.max(2, Math.floor((width * 0.5 - gap) / step));
        const middle = height * 0.5;
        const t = reduced.matches ? 0 : time / 650;
        ctx.strokeStyle = "#ccfb91";
        ctx.lineWidth = step * 0.58;
        ctx.lineCap = "round";
        for (const side of [-1, 1]) {
            for (let i = 0; i < count; i++) {
                const d = i / count;
                const x = side === -1 ? 3 + step * i : width - 3 - step * i;
                const shape = Math.exp(-(((d - 0.49) * 5.7) ** 2)) +
                    0.46 * Math.exp(-(((d - 0.18) * 12) ** 2)) + 0.45 * Math.exp(-(((d - 0.81) * 12) ** 2));
                const texture = 0.67 + 0.22 * Math.sin(i * 2.35 + side + t * 1.6) + 0.11 * Math.cos(i * 1.55 - t);
                const scale = live ? 0.08 + Math.pow(level, 0.6) * 1.24 : 0.91 + 0.09 * Math.cos(1.7 * t + i * .27);
                const half = 1.5 + (3 + Math.min(height * 0.32, width * 0.12) * shape) * texture * scale;
                ctx.beginPath();
                ctx.moveTo(x, middle - half);
                ctx.lineTo(x, middle + half);
                ctx.stroke();
            }
        }
    }
    function tick(time) {
        if (!visible || reduced.matches) {
            raf = 0;
            return;
        }
        if (time - previous >= 32) {
            draw(time);
            previous = time;
        }
        raf = requestAnimationFrame(tick);
    }
    function sync() {
        if (!raf && visible && !reduced.matches)
            raf = requestAnimationFrame(tick);
        else if (reduced.matches)
            draw(0);
    }
    new ResizeObserver(resize).observe(canvas);
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(canvas);
    reduced.addEventListener("change", sync);
    resize();
    sync();
    return (value) => {
        live = value !== undefined;
        level = value ?? 0;
        if (reduced.matches)
            draw(0);
    };
}
