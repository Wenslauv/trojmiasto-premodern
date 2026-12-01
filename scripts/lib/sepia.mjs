import jpeg from 'jpeg-js';

// Scales a JPEG down to the given width (averaging source pixels) and tones it in sepia.
export function toSepia(jpegBuffer, width, quality) {
  const source = jpeg.decode(jpegBuffer, { useTArray: true });
  const outWidth = Math.min(width, source.width);
  const outHeight = Math.round((source.height * outWidth) / source.width);
  const data = Buffer.alloc(outWidth * outHeight * 4);

  for (let y = 0; y < outHeight; y += 1) {
    const top = Math.floor((y * source.height) / outHeight);
    const bottom = Math.max(top + 1, Math.ceil(((y + 1) * source.height) / outHeight));
    for (let x = 0; x < outWidth; x += 1) {
      const left = Math.floor((x * source.width) / outWidth);
      const right = Math.max(left + 1, Math.ceil(((x + 1) * source.width) / outWidth));
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = top; sy < bottom; sy += 1) {
        for (let sx = left; sx < right; sx += 1) {
          const i = (sy * source.width + sx) * 4;
          r += source.data[i];
          g += source.data[i + 1];
          b += source.data[i + 2];
        }
      }
      const count = (bottom - top) * (right - left);
      r /= count;
      g /= count;
      b /= count;
      const o = (y * outWidth + x) * 4;
      data[o] = Math.min(255, 0.393 * r + 0.769 * g + 0.189 * b);
      data[o + 1] = Math.min(255, 0.349 * r + 0.686 * g + 0.168 * b);
      data[o + 2] = Math.min(255, 0.272 * r + 0.534 * g + 0.131 * b);
      data[o + 3] = 255;
    }
  }

  return jpeg.encode({ data, width: outWidth, height: outHeight }, quality).data;
}
