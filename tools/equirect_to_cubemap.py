"""Convert a 2:1 equirectangular panorama to Pannellum cubemap faces.

Face order follows Pannellum: +z, +x, -z, -x, +y, -y.
"""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
from PIL import Image


FACE_NAMES = ("front", "right", "back", "left", "up", "down")


def face_vectors(name: str, size: int) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    axis = (np.arange(size, dtype=np.float32) + 0.5) / size * 2 - 1
    u, v = np.meshgrid(axis, axis)
    if name == "front":
        return u, -v, np.ones_like(u)
    if name == "right":
        return np.ones_like(u), -v, -u
    if name == "back":
        return -u, -v, -np.ones_like(u)
    if name == "left":
        return -np.ones_like(u), -v, u
    if name == "up":
        return u, np.ones_like(u), v
    return u, -np.ones_like(u), -v


def sample_face(source: np.ndarray, name: str, size: int) -> np.ndarray:
    height, width, _ = source.shape
    x, y, z = face_vectors(name, size)
    length = np.sqrt(x * x + y * y + z * z)
    longitude = np.arctan2(x, z)
    latitude = np.arcsin(y / length)

    px = (longitude / (2 * np.pi) + 0.5) * width
    py = (0.5 - latitude / np.pi) * height
    x0 = np.floor(px).astype(np.int32) % width
    x1 = (x0 + 1) % width
    y0 = np.clip(np.floor(py).astype(np.int32), 0, height - 1)
    y1 = np.clip(y0 + 1, 0, height - 1)
    wx = (px - np.floor(px))[..., None]
    wy = (py - np.floor(py))[..., None]

    top = source[y0, x0] * (1 - wx) + source[y0, x1] * wx
    bottom = source[y1, x0] * (1 - wx) + source[y1, x1] * wx
    return np.clip(top * (1 - wy) + bottom * wy, 0, 255).astype(np.uint8)


def convert(input_path: Path, output_dir: Path, size: int) -> None:
    image = Image.open(input_path).convert("RGB")
    if image.width != image.height * 2:
        raise ValueError(f"Expected a 2:1 panorama, got {image.width}x{image.height}")
    source = np.asarray(image, dtype=np.float32)
    output_dir.mkdir(parents=True, exist_ok=True)
    for face in FACE_NAMES:
        rendered = Image.fromarray(sample_face(source, face, size), mode="RGB")
        rendered.save(output_dir / f"{face}.jpg", quality=90, optimize=True)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("input", type=Path)
    parser.add_argument("output_dir", type=Path)
    parser.add_argument("--size", type=int, default=512)
    args = parser.parse_args()
    convert(args.input, args.output_dir, args.size)


if __name__ == "__main__":
    main()
