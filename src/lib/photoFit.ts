/**
 * Regla de encuadre de fotos (Actualización 02, sección 2.2):
 * - Calcular cuánto de la imagen se pierde al llenar el marco con object-fit: cover.
 * - Si se pierde menos del 12 % de la imagen, usar "cover".
 * - Si se pierde 12 % o más, usar "contain" sobre fondo --paper para nunca recortar caras.
 */
export function computeCoverCropLoss(
  imageWidth: number,
  imageHeight: number,
  frameWidth: number,
  frameHeight: number,
): number {
  if (
    imageWidth <= 0 ||
    imageHeight <= 0 ||
    frameWidth <= 0 ||
    frameHeight <= 0
  ) {
    return 1;
  }

  const imageRatio = imageWidth / imageHeight;
  const frameRatio = frameWidth / frameHeight;

  if (imageRatio === frameRatio) return 0;

  // Con cover, la fracción visible del área original es min(rImg/rFrame, rFrame/rImg)
  const visibleFraction =
    imageRatio > frameRatio
      ? frameRatio / imageRatio
      : imageRatio / frameRatio;

  return Math.max(0, 1 - visibleFraction);
}

export function computePhotoObjectFit(
  imageWidth: number,
  imageHeight: number,
  frameWidth: number,
  frameHeight: number,
  maxCropLoss = 0.12,
): "cover" | "contain" {
  const loss = computeCoverCropLoss(
    imageWidth,
    imageHeight,
    frameWidth,
    frameHeight,
  );
  return loss < maxCropLoss ? "cover" : "contain";
}
