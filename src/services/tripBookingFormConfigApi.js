import { db } from "../firebase/config";
import { doc, getDoc, setDoc } from "firebase/firestore";

const configDocRef = doc(db, "tripBookingFormConfig", "default");

export const getTripBookingFormConfig = async () => {
  const snap = await getDoc(configDocRef);
  return snap.exists() ? snap.data() : null;
};

export const setTripBookingFormConfig = async (config) => {
  await setDoc(configDocRef, config, { merge: true });
};
