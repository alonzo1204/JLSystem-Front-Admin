import { Injectable } from "@angular/core";
import {
  Storage,
  ref,
  uploadBytes,
  getDownloadURL,
} from "@angular/fire/storage";
import { v4 as uuidv4 } from "uuid";

@Injectable({ providedIn: "root" })
export class FirebaseStorageService {
  constructor(private storage: Storage) {}

  async uploadImage(file: File, folder: string = "JL"): Promise<string> {
    const maxSize = 2 * 1024 * 1024; // 2MB antes de comprimir

    // ✅ Validar tipo de archivo
    if (!file.type.startsWith("image/")) {
      throw new Error("Solo se permiten archivos de imagen.");
    }

    // ✅ Convertir imagen a WebP
    const webpFile = await this.convertToWebP(file);

    if (webpFile.size > maxSize) {
      throw new Error("La imagen comprimida aún supera los 2MB.");
    }

    const uniqueName = `public/${folder}/${uuidv4()}_${
      file.name.split(".")[0]
    }.webp`;
    const storageRef = ref(this.storage, uniqueName);

    await uploadBytes(storageRef, webpFile);
    return await getDownloadURL(storageRef);
  }

  private async convertToWebP(file: File): Promise<Blob> {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;

    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No se pudo crear contexto canvas");

    ctx.drawImage(bitmap, 0, 0);

    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error("No se pudo convertir a WebP"));
        },
        "image/webp",
        0.8 // calidad (0.0 a 1.0)
      );
    });
  }
}
