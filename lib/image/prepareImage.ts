import sharp from "sharp";

export async function createPreviewImage(imageBuffer: Buffer) {
  return sharp(imageBuffer)
    .rotate()
    .resize({ width: 1600, withoutEnlargement: true })
    .jpeg({ quality: 86, mozjpeg: true })
    .toBuffer();
}

export async function createOcrImage(imageBuffer: Buffer) {
  const image = sharp(imageBuffer).rotate();
  const metadata = await image.metadata();
  const width = metadata.width ?? 0;
  return image
    .resize({
      width: width > 0 && width < 2000 ? 2000 : undefined,
      withoutEnlargement: width >= 2000,
    })
    .normalize()
    .sharpen({ sigma: 1.2 })
    .jpeg({ quality: 92, mozjpeg: true })
    .toBuffer();
}
