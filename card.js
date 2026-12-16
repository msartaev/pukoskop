const ink = "#221c2d";
const paper = "#fffbf1";
export const duration = (n) => n.toFixed(2).replace(".", ",") + " с";
export const peak = (n) => String(n).replace("-", "−") + " dBFS";
export const calories = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + " ккал";
// This function receives an aggregate report only. Raw sound never enters the share path.
export async function makeCard(report, puff, label) {
    await document.fonts.ready;
    await puff.decode().catch(() => undefined);
    const c = document.createElement("canvas");
    c.width = 1080;
    c.height = 1350;
    const g = c.getContext("2d");
    function box(x, y, w, h, fill, radius = 30) {
        g.beginPath();
        if (g.roundRect)
            g.roundRect(x, y, w, h, radius);
        else
            g.rect(x, y, w, h);
        g.fillStyle = fill;
        g.fill();
        g.strokeStyle = ink;
        g.lineWidth = 6;
        g.stroke();
    }
    function text(value, x, y, size, maxWidth, color = ink, align = "left", weight = 700) {
        g.font = weight + " " + size + "px Manrope, sans-serif";
        g.textAlign = align;
        g.fillStyle = color;
        g.fillText(value, x, y, maxWidth);
    }
    g.fillStyle = "#bba2ff";
    g.fillRect(0, 0, c.width, c.height);
    box(42, 42, 996, 1266, ink, 46);
    box(42, 32, 996, 1266, paper, 46);
    text("Пукоскоп", 100, 133, 52, 460);
    text(label.toUpperCase(), 976, 127, 28, 460, "#645774", "right");
    box(94, 182, 892, 287, ink);
    if (puff.naturalWidth)
        g.drawImage(puff, 116, 227, 242, 188);
    text(report.headline, 375, 287, 56, 565, paper);
    text(duration(report.stats.seconds) + "   /   " + peak(report.stats.peakDb), 375, 358, 37, 550, "#ccfc88");
    text("Всплесков — " + report.stats.bursts, 375, 410, 31, 550, paper);
    g.font = "700 36px Manrope, sans-serif";
    let line = "", y = 542;
    for (const word of report.line.split(" ")) {
        if (g.measureText(line + word).width > 860) {
            text(line.trim(), 100, y, 36, 875);
            y += 49;
            line = "";
        }
        line += word + " ";
    }
    text(line.trim(), 100, y, 36, 875);
    report.rows.forEach((row, i) => {
        const base = 696 + i * 87;
        text(row.meal.toUpperCase() + "  ·  " + row.grams + " г", 100, base, 24, 570, "#685480");
        text(row.dish, 100, base + 39, 31, 695);
        text(calories(row.kcal), 975, base + 39, 28, 155, ink, "right");
    });
    box(94, 1032, 892, 123, "#ffde60", 22);
    text("Итого за день", 130, 1107, 38, 346);
    text(report.totalGrams.toLocaleString("ru-RU") + " г", 612, 1107, 32, 158, ink, "right");
    text(calories(report.total), 945, 1107, 42, 310, ink, "right");
    text("А ты что сегодня ел?", 540, 1212, 30, 875, ink, "center");
    text("msartaev.github.io/pukoskop", 540, 1260, 28, 875, "#645774", "center");
    return new Promise((resolve, reject) => c.toBlob(blob => {
        if (blob)
            resolve(blob);
        else
            reject(new Error("Cannot encode PNG"));
    }, "image/png"));
}
