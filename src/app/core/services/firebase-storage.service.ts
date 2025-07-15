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
    const maxSize = 2 * 1024 * 1024; // 2MB
    if (file.size > maxSize)
      throw new Error("La imagen supera los 2MB permitidos");

    const uniqueName = `public/${folder}/${uuidv4()}_${file.name}`;
    const storageRef = ref(this.storage, uniqueName);

    await uploadBytes(storageRef, file);
    return await getDownloadURL(storageRef);
  }
}
