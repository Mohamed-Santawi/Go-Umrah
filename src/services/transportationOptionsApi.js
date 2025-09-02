import { db } from "../firebase/config";
import { doc, getDoc, setDoc } from "firebase/firestore";

const docRef = doc(db, "transportationOptions", "main");

export const getTransportationOptions = async () => {
  const snap = await getDoc(docRef);
  if (snap.exists()) return snap.data();
  // Default fallback
  return {
    locations: ["مكة المكرمة", "المدينة المنورة"],
    carTypes: [
      { label: "سيارة صغيرة", capacity: 4 },
      { label: "H1", capacity: 7 },
      { label: "تويوتا", capacity: 12 },
      { label: "كوستر", capacity: 23 },
      { label: "باص", capacity: 45 },
    ],
  };
};

export const setTransportationOptions = async (data) => {
  await setDoc(docRef, data, { merge: true });
};
