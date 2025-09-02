import { db } from "../firebase/config";
import {
  collection,
  getDocs,
  doc,
  setDoc,
  deleteDoc,
  addDoc,
  query,
  where,
  getDoc,
} from "firebase/firestore";

const colRef = collection(db, "tripOrders");

export const getTripOrders = async () => {
  const snap = await getDocs(colRef);
  return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
};

export const addTripOrder = async (order) => {
  const docRef = await addDoc(colRef, { ...order });
  await setDoc(
    doc(db, "tripOrders", docRef.id),
    { ...order, id: docRef.id },
    { merge: true }
  );
  return docRef.id;
};

export const deleteTripOrder = async (id) => {
  await deleteDoc(doc(db, "tripOrders", id));
};

export const getUserTripOrderByProduct = async (userId, productId) => {
  const q = query(colRef, where("userId", "==", userId), where("productId", "==", productId));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  return { id: snap.docs[0].id, ...snap.docs[0].data() };
};
