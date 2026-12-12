"""Unit tests for rendering values to an image file."""
import pytest

from wikiplot.plotter import plot_values

PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"


def test_writes_a_png_image(tmp_path):
    out = plot_values([1.0, 2.0, 1.5], tmp_path / "chart.png", title="T", ylabel="Y")
    assert out.read_bytes().startswith(PNG_SIGNATURE)


def test_image_format_follows_the_file_extension(tmp_path):
    out = plot_values([1.0, 2.0], tmp_path / "chart.svg", title="T", ylabel="Y")
    assert b"<svg" in out.read_bytes()[:500]


def test_creates_missing_output_directories(tmp_path):
    out = plot_values([1.0, 2.0], tmp_path / "a" / "b" / "chart.png", title="T", ylabel="Y")
    assert out.exists()


def test_refuses_to_plot_nothing(tmp_path):
    with pytest.raises(ValueError):
        plot_values([], tmp_path / "chart.png", title="T", ylabel="Y")
