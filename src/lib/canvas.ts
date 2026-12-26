export function toBlob(
  canvas: HTMLCanvasElement,
  type: "jpeg" | "png",
  quality = 0.95,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("The browser could not save the picture.")),
      `image/${type}`,
      quality,
    );
  });
}
