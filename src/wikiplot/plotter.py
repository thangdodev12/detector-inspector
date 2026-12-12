"""Render a list of numbers as a line graph image."""
from __future__ import annotations

from pathlib import Path

import matplotlib

matplotlib.use("Agg")  # render to files only; no display needed (CI, servers)
import matplotlib.pyplot as plt  # noqa: E402  (must follow the backend choice)


def plot_values(values: list[float], output: str | Path, *, title: str, ylabel: str) -> Path:
    """Draw ``values`` in table order and save the image to ``output``.

    The x axis is the row number: tables are not guaranteed to have a usable
    x column, but their row order is meaningful (e.g. chronological records).
    The image format follows the file extension (.png, .svg, .jpg, .pdf).
    """
    if not values:
        raise ValueError("Nothing to plot: no values")

    output = Path(output)
    output.parent.mkdir(parents=True, exist_ok=True)

    fig, ax = plt.subplots(figsize=(10, 5.5))
    try:
        ax.plot(range(1, len(values) + 1), values, marker="o", markersize=4, linewidth=1.5)
        ax.set_title(title)
        ax.set_xlabel("Row in table")
        ax.set_ylabel(ylabel)
        ax.grid(True, alpha=0.3)
        fig.tight_layout()
        fig.savefig(output, dpi=120)
    finally:
        plt.close(fig)  # free memory when called repeatedly
    return output
