// utils/uploadProfilePicture.ts
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "@/lib/firebase";

export async function uploadProfilePicture(file: File, userId: string): Promise<string> {
  try {
    // Check if Firebase is configured
    const firebaseConfigured = process.env.NEXT_PUBLIC_FIREBASE_API_KEY && 
                               process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
    
    if (!firebaseConfigured) {
      console.warn("Firebase not configured, using local file storage");
      
      // Create a simple file upload to public directory
      const fileExtension = file.name.split('.').pop() || 'jpg';
      const fileName = `profile-${userId}-${Date.now()}.${fileExtension}`;
      
      // Convert file to form data for upload
      const formData = new FormData();
      formData.append('file', file);
      formData.append('fileName', fileName);
      
      const response = await fetch('/api/upload-image', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('Failed to upload image');
      }
      
      const { filePath } = await response.json();
      return filePath;
    }

    console.log("Starting Firebase upload for user:", userId, "file:", file.name);
    
    const fileRef = ref(storage, `profile-pictures/${userId}-${file.name}`);
    
    const snapshot = await uploadBytes(fileRef, file);
    console.log("Firebase upload successful, snapshot:", snapshot);
    
    const downloadURL = await getDownloadURL(fileRef);
    console.log("Download URL obtained:", downloadURL);
    
    return downloadURL;
  } catch (error) {
    console.error("Upload failed:", error);
    throw new Error("Failed to upload image");
  }
}
