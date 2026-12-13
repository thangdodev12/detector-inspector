/** Render a list of numbers as a line graph image. */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, extname } from "node:path";
import { createCanvas } from "canvas";
import { Chart } from "chart.js/auto";

const WIDTH = 1200;
const HEIGHT = 660;

// Extension -> [canvas type, MIME type passed to toBuffer]
const FORMATS = {
  ".png": [undefined, "image/png"],
  ".jpg": [undefined, "image/jpeg"],
  ".jpeg": [undefined, "image/jpeg"],
  ".svg": ["svg"],
  ".pdf": ["pdf"],
};

/** The output file extension is not an image format we can write. */
export class UnsupportedFormatError extends Error {}

// Canvases are transparent by default, which JPEG would render as black.
const whiteBackground = {
  id: "whiteBackground",
  beforeDraw({ ctx, width, height }) {
    ctx.save();
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  },
};

/**
 * Draw `values` in table order, save the image to `output` and return the path.
 *
 * The x axis is the row number: tables are not guaranteed to have a usable
 * x column, but their row order is meaningful (e.g. chronological records).
 * The image format follows the file extension (.png, .svg, .jpg, .pdf).
 */
export function plotValues(values, output, { title, ylabel }) {
  if (values.length === 0) throw new Error("Nothing to plot: no values");

  const format = FORMATS[extname(output).toLowerCase()];
  if (!format) {
    throw new UnsupportedFormatError(
      `Unsupported image format '${output}': use ${Object.keys(FORMATS).join(", ")}`,
    );
  }
  const [canvasType, mimeType] = format;
  const canvas = createCanvas(WIDTH, HEIGHT, canvasType);

  const axis = (text) => ({ title: { display: true, text } });
  const chart = new Chart(canvas, {
    type: "line",
    data: {
      labels: values.map((_, i) => i + 1),
      datasets: [{ data: values, borderColor: "#1f77b4", backgroundColor: "#1f77b4", borderWidth: 2, pointRadius: 3 }],
    },
    options: {
      // There is no browser: draw once, at exactly the canvas size.
      responsive: false,
      animation: false,
      devicePixelRatio: 1,
      plugins: { legend: { display: false }, title: { display: true, text: title, font: { size: 18 } } },
      scales: { x: axis("Row in table"), y: { ...axis(ylabel), beginAtZero: false } },
    },
    plugins: [whiteBackground],
  });

  try {
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, canvas.toBuffer(mimeType));
  } finally {
    chart.destroy(); // free memory when called repeatedly
  }
  return output;
}
