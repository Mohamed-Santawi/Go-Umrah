import { db } from "../firebase/config";
import {
  collection,
  getDocs,
  doc,
  setDoc,
  deleteDoc,
  addDoc,
} from "firebase/firestore";

const colRef = collection(db, "storeCategories");

export const getStoreCategories = async () => {
  const snap = await getDocs(colRef);
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const setStoreCategory = async (category) => {
  if (category.id) {
    await setDoc(doc(db, "storeCategories", category.id), category, {
      merge: true,
    });
  } else {
    const docRef = await addDoc(colRef, { ...category });
    await setDoc(
      doc(db, "storeCategories", docRef.id),
      { ...category, id: docRef.id },
      { merge: true }
    );
  }
};

export const deleteStoreCategory = async (id) => {
  await deleteDoc(doc(db, "storeCategories", id));
};
