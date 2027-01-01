import { Injectable } from "@angular/core";
import {
  Storage,
  ref,
  uploadBytes,
  getDownloadURL,
} from "@angular/fire/storage";

@Injectable({ providedIn: "root" })
export class FirebaseStorageService {
  constructor(private storage: Storage) { }

  /**
   * Sube imágenes: convierte a WebP, comprime y valida tipo.
   * (Se mantiene igual para productos, vehículos, JL, etc.)
   */
  async uploadImage(file: File, folder: string = "JL"): Promise<string> {
    const maxSize = 15 * 1024 * 1024; // 15MB

    const allowedTypes = [
      "image/png",
      "image/jpeg",
      "image/jpg",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
      throw new Error("Formato no permitido.");
    }

    if (file.size > maxSize) {
      throw new Error("La imagen supera los 15MB.");
    }

    const safeFolder = this.slugifyFolder(folder).slice(0, 40) || "JL";
    const baseName = this.slugifyBaseName(file.name).slice(0, 24) || "img";
    const shortId = this.shortId();

    const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";

    const fileName = `${baseName}-${shortId}.${extension}`;
    const objectPath = `public/${safeFolder}/${fileName}`;

    const storageRef = ref(this.storage, objectPath);

    await uploadBytes(storageRef, file, {
      contentType: file.type,
      cacheControl: "public, max-age=2592000, immutable",
    });

    return await getDownloadURL(storageRef);
  }

  /**
   * Foto tomada con el celular: la reduce para que entre en el límite de
   * Storage (5 MB) y, al redibujarla, le quita la ubicación y demás datos ocultos.
   */
  async uploadPhoto(file: File, folder: string): Promise<string> {
    if (file.type && !file.type.startsWith("image/")) {
      throw new Error("El archivo no es una imagen.");
    }
    // Safari no genera WebP
    const type = this.makeCanvas(1, 1).canvas
      .toDataURL("image/webp")
      .startsWith("data:image/webp")
      ? "image/webp"
      : "image/jpeg";
    const blob = await this.convertToWebP(file, 4.5 * 1024 * 1024, type);
    const name = `${this.slugifyBaseName(file.name).slice(0, 24) || "foto"}.${type.split("/")[1]}`;
    return this.uploadImage(new File([blob], name, { type }), folder);
  }

  /**
   * 🚀 NUEVO: Subir PDF (para tickets/QR)
   * - No convierte ni comprime.
   * - Guarda con contentType application/pdf
   * - Ruta: public/<folder>/<fileName>.pdf
   */
  async uploadPdf(
    file: File | Blob,
    folder: string = "entry-passes",
    fileName?: string
  ): Promise<string> {
    const ct = (file as any).type || "application/pdf";
    if (ct !== "application/pdf") {
      throw new Error("Solo se permiten archivos PDF.");
    }

    const safeFolder = this.slugifyFolder(folder).slice(0, 60) || "entry-passes";
    // Si viene nombre, lo sanetizamos/forzamos .pdf; si no, generamos uno
    let safeName =
      fileName ||
      (file as any).name ||
      `ticket-${this.shortId()}.pdf`;

    // Asegurar .pdf y nombre seguro
    if (!/\.pdf$/i.test(safeName)) {
      safeName = `${this.slugifyBaseName(safeName)}.pdf`;
    } else {
      // quitar extensión y volver a poner para limpiar caracteres
      const base = safeName.replace(/\.pdf$/i, "");
      safeName = `${this.slugifyBaseName(base)}.pdf`;
    }

    const objectPath = `public/${safeFolder}/${safeName}`;
    const storageRef = ref(this.storage, objectPath);

    await uploadBytes(storageRef, file, {
      contentType: "application/pdf",
      cacheControl: "public, max-age=31536000, immutable",
    });

    return await getDownloadURL(storageRef);
  }

  // ======================
  // Conversión robusta a WebP (para uploadImage)
  // ======================
  private async convertToWebP(
    file: File,
    maxSize: number,
    type = "image/webp"
  ): Promise<Blob> {
    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isHeic =
      /image\/heic|image\/heif/i.test(file.type) ||
      /\.(heic|heif)$/i.test(file.name);
    const useBitmap =
      typeof createImageBitmap === "function" && !isIOS && !isHeic;

    let width: number,
      height: number,
      draw: (c: CanvasRenderingContext2D, w: number, h: number) => void;

    try {
      if (useBitmap) {
        const bmp = await createImageBitmap(file);
        width = bmp.width;
        height = bmp.height;
        draw = (c, w, h) => c.drawImage(bmp, 0, 0, w, h);
      } else {
        throw new Error("force fallback");
      }
    } catch {
      const img = await this.loadImage(file);
      width = img.naturalWidth;
      height = img.naturalHeight;
      draw = (c, w, h) => c.drawImage(img, 0, 0, w, h);
    }

    const { w, h } = this.fitWithin(width, height, 2048);
    const { canvas, ctx } = this.makeCanvas(w, h);
    draw(ctx, w, h);

    // Compresión dinámica
    let quality = 0.85;
    let blob = await this.toBlobAsync(canvas, type, quality);
    while (blob.size > maxSize && quality > 0.5) {
      quality -= 0.05;
      blob = await this.toBlobAsync(canvas, type, quality);
    }

    if (blob.size > maxSize) {
      throw new Error("No se pudo reducir la imagen por debajo de 5MB.");
    }

    return blob;
  }

  // ======================
  // Helpers de imagen
  // ======================
  private loadImage(file: File): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("No se pudo leer el archivo"));
      reader.onload = () => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error("No se pudo decodificar la imagen"));
        img.src = typeof reader.result === "string" ? reader.result : "";
      };
      reader.readAsDataURL(file);
    });
  }

  private makeCanvas(w: number, h: number) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No se pudo crear contexto canvas");
    return { canvas, ctx };
  }

  private fitWithin(w: number, h: number, maxSide = 2048) {
    if (Math.max(w, h) <= maxSide) return { w, h };
    const s = maxSide / Math.max(w, h);
    return { w: Math.round(w * s), h: Math.round(h * s) };
  }

  private toBlobAsync(
    canvas: HTMLCanvasElement,
    type = "image/webp",
    quality = 0.8
  ): Promise<Blob> {
    return new Promise((resolve) => {
      if (canvas.toBlob) {
        canvas.toBlob((b) => resolve(b as Blob), type, quality);
      } else {
        const dataURL = canvas.toDataURL(type, quality);
        const byteString = atob(dataURL.split(",")[1]);
        const mimeString = dataURL.split(",")[0].split(":")[1].split(";")[0];
        const ab = new ArrayBuffer(byteString.length);
        const ia = new Uint8Array(ab);
        for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
        resolve(new Blob([ab], { type: mimeString }));
      }
    });
  }

  // ======================
  // Helpers de nombre seguro
  // ======================
  private slugifyBaseName(name: string): string {
    const base = (name || "").trim().replace(/\.[^/.]+$/, "");
    return base
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/--+/g, "-");
  }

  private slugifyFolder(path: string): string {
    const clean = (path || "").trim();
    return clean
      .split("/")
      .map((p) =>
        p
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .replace(/[^a-z0-9-_]/g, "")
      )
      .filter(Boolean)
      .join("/");
  }

  private shortId(): string {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
}
