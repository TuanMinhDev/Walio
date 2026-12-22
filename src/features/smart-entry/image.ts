/** Thu nhỏ ảnh hóa đơn trước khi gửi: cạnh dài tối đa 1600px, JPEG. Ảnh điện thoại 4 MB còn khoảng 300 KB. */
const MAX_SIDE = 1600;
const QUALITY = 0.85;

export async function shrinkImage(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob"))), "image/jpeg", QUALITY));
  } catch {
    // Trình duyệt không vẽ được ảnh này (ví dụ HEIC trên Chrome): gửi nguyên ảnh, máy chủ vẫn nhận.
    return file;
  }
}
