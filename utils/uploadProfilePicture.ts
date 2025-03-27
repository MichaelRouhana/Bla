// utils/uploadProfilePicture.ts
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "@/lib/firebase";

export async function uploadProfilePicture(file: File, userId: string) {
  const fileRef = ref(storage, `profile-pictures/${userId}-${file.name}`);
  await uploadBytes(fileRef, file);
  return getDownloadURL(fileRef);
}
