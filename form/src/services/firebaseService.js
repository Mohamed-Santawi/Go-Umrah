// form/src/services/firebaseService.js
import { db, storage } from "../firebase/config";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";

export const submitAdvertisingRequest = async (formData) => {
  try {
    // Prepare form data without files first
    const {
      commercialLicenseFile,
      tourismLicenseFile,
      additionalDocsFile,
      ...formDataWithoutFiles
    } = formData;

    // Create base request data
    const baseRequestData = {
      ...formDataWithoutFiles,
      status: "pending",
      submittedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    // If no files to upload, save directly to Firestore
    if (!commercialLicenseFile && !tourismLicenseFile && !additionalDocsFile) {
      const docRef = await addDoc(collection(db, "advertisingRequests"), baseRequestData);
      return {
        success: true,
        docId: docRef.id,
        requestId: formData.requestId,
      };
    }

    // Upload files in parallel with optimized paths
    const fileUploadPromises = [];
    const fileUrls = {};
    const timestamp = Date.now();

    if (commercialLicenseFile) {
      const commercialRef = ref(storage, `advertising-requests/${formData.requestId}/commercial-${timestamp}`);
      fileUploadPromises.push(
        uploadBytes(commercialRef, commercialLicenseFile)
          .then(snapshot => getDownloadURL(snapshot.ref))
          .then(url => { fileUrls.commercialLicenseUrl = url; })
      );
    }

    if (tourismLicenseFile) {
      const tourismRef = ref(storage, `advertising-requests/${formData.requestId}/tourism-${timestamp}`);
      fileUploadPromises.push(
        uploadBytes(tourismRef, tourismLicenseFile)
          .then(snapshot => getDownloadURL(snapshot.ref))
          .then(url => { fileUrls.tourismLicenseUrl = url; })
      );
    }

    if (additionalDocsFile) {
      const additionalRef = ref(storage, `advertising-requests/${formData.requestId}/additional-${timestamp}`);
      fileUploadPromises.push(
        uploadBytes(additionalRef, additionalDocsFile)
          .then(snapshot => getDownloadURL(snapshot.ref))
          .then(url => { fileUrls.additionalDocsUrl = url; })
      );
    }

    // Wait for all uploads to complete
    await Promise.all(fileUploadPromises);

    // Combine base data with file URLs
    const finalRequestData = {
      ...baseRequestData,
      ...fileUrls,
    };

    // Save to Firestore
    const docRef = await addDoc(collection(db, "advertisingRequests"), finalRequestData);

    return {
      success: true,
      docId: docRef.id,
      requestId: formData.requestId,
    };
  } catch (error) {

    throw error;
  }
};
