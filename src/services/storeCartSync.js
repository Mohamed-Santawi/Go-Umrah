import { doc, setDoc, getDoc, deleteDoc, collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../firebase/config";

/**
 * Sync store cart items from localStorage to Firestore as abandoned carts
 */
export const syncStoreCartToFirestore = async (cartItems, userId, userEmail, userName, userPhone) => {
  if (!userId || !cartItems || cartItems.length === 0) {
    return null;
  }

  try {
    // Calculate cart totals
    const subtotal = cartItems.reduce(
      (sum, item) => sum + (item.price || 0) * (item.quantity || 1),
      0
    );

    const shipping = cartItems.reduce((sum, item) => {
      // Attraction, trip, and hotel items don't have shipping
      if (item.productType === "attraction" || item.productType === "trip" || item.productType === "hotel") {
        return sum;
      }
      let itemShipping = 20; // Default for store items
      if (item.shippingPrice !== undefined && item.shippingPrice !== null && item.shippingPrice !== "") {
        const parsedShipping = Number(item.shippingPrice);
        if (!isNaN(parsedShipping) && parsedShipping >= 0) {
          itemShipping = parsedShipping;
        }
      }
      const quantity = item.quantity || 1;
      return sum + (itemShipping * quantity);
    }, 0);

    const totalPrice = subtotal + shipping;

    // Check if user already has an abandoned store cart
    const storeCartsRef = collection(db, "storeCarts");
    const q = query(storeCartsRef, where("userId", "==", userId));
    const snapshot = await getDocs(q);

    let cartDocId = null;

    // If user has existing cart, update it; otherwise create new
    if (!snapshot.empty) {
      cartDocId = snapshot.docs[0].id;
      await setDoc(
        doc(db, "storeCarts", cartDocId),
        {
          cartItems: cartItems,
          totalPrice: totalPrice,
          subtotal: subtotal,
          shipping: shipping,
          customerName: userName || userEmail?.split("@")[0] || "المستخدم",
          customerEmail: userEmail || "غير محدد",
          customerPhone: userPhone || "غير محدد",
          userId: userId,
          updatedAt: new Date().toISOString(),
          createdAt: snapshot.docs[0].data().createdAt || new Date().toISOString(),
          sourceCollection: "storeCarts",
        },
        { merge: true }
      );
    } else {
      // Create new cart document
      const newCartRef = doc(collection(db, "storeCarts"));
      cartDocId = newCartRef.id;
      await setDoc(newCartRef, {
        cartItems: cartItems,
        totalPrice: totalPrice,
        subtotal: subtotal,
        shipping: shipping,
        customerName: userName || userEmail?.split("@")[0] || "المستخدم",
        customerEmail: userEmail || "غير محدد",
        customerPhone: userPhone || "غير محدد",
        userId: userId,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        sourceCollection: "storeCarts",
      });
    }

    return cartDocId;
  } catch (error) {
    console.error("Error syncing store cart to Firestore:", error);
    return null;
  }
};

/**
 * Delete store cart from Firestore (when user completes payment or clears cart)
 */
export const deleteStoreCartFromFirestore = async (userId) => {
  if (!userId) return;

  try {
    const storeCartsRef = collection(db, "storeCarts");
    const q = query(storeCartsRef, where("userId", "==", userId));
    const snapshot = await getDocs(q);

    // Delete all store carts for this user
    const deletePromises = snapshot.docs.map((docSnap) =>
      deleteDoc(doc(db, "storeCarts", docSnap.id))
    );
    await Promise.all(deletePromises);
  } catch (error) {
    console.error("Error deleting store cart from Firestore:", error);
  }
};

/**
 * Delete store cart by document ID
 */
export const deleteStoreCartById = async (cartId) => {
  if (!cartId) return;

  try {
    await deleteDoc(doc(db, "storeCarts", cartId));
  } catch (error) {
    console.error("Error deleting store cart by ID:", error);
  }
};


