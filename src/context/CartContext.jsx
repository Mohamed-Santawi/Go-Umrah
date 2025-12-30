import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
} from "react";
import { useAuth } from "./AuthContext";
import {
  syncStoreCartToFirestore,
  deleteStoreCartFromFirestore,
} from "../services/storeCartSync";
import { collection, query, where, onSnapshot } from "firebase/firestore";
import { db } from "../firebase/config";

const CartContext = createContext();

export const useCart = () => {
  return useContext(CartContext);
};

export const CartProvider = ({ children }) => {
  const { currentUser } = useAuth();
  const syncTimeoutRef = useRef(null);
  const processedOrderIdsRef = useRef(new Set());

  // Load cart from localStorage on mount
  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = localStorage.getItem("cartItems");
      return savedCart ? JSON.parse(savedCart) : [];
    } catch (error) {
      console.error("Error loading cart from localStorage:", error);
      return [];
    }
  });
  const [total, setTotal] = useState(0);
  const [pendingOrders, setPendingOrders] = useState({}); // Track pending orders for cart items

  const getPendingKeyForOrder = (order) => {
    if (order?.cartItemId) return `cart:${order.cartItemId}`;
    if (order?.productId && order?.productType)
      return `product:${order.productId}-${order.productType}`;
    return null;
  };

  // Save cart to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem("cartItems", JSON.stringify(cartItems));
    } catch (error) {
      console.error("Error saving cart to localStorage:", error);
    }
  }, [cartItems]);

  useEffect(() => {
    // Calculate total whenever cart items change
    const newTotal = cartItems.reduce(
      (sum, item) => sum + (item.price || 0) * (item.quantity || 1),
      0
    );
    setTotal(newTotal);
  }, [cartItems]);

  // Listen for orders and track pending ones, remove completed ones from cart
  useEffect(() => {
    if (!currentUser?.uid) return;

    // Query for all orders for this user (to catch status changes)
    const ordersQuery = query(
      collection(db, "bookings"),
      where("userId", "==", currentUser.uid)
    );

    const unsubscribe = onSnapshot(
      ordersQuery,
      (snapshot) => {
        const pendingOrdersMap = {};

        // First, build pending orders map from all orders
        snapshot.docs.forEach((doc) => {
          const order = doc.data();
          const orderId = doc.id;

          // Track pending orders (not completed)
          if (
            order.orderStatus !== "completed" &&
            order.orderStatus !== "cancelled"
          ) {
            // If order has cartItems (cart checkout), track each item
            if (order.cartItems && Array.isArray(order.cartItems)) {
              order.cartItems.forEach((orderItem) => {
                const itemKey =
                  (orderItem?.cartItemId && `cart:${orderItem.cartItemId}`) ||
                  (orderItem?.id &&
                    orderItem?.productType &&
                    `product:${orderItem.id}-${orderItem.productType}`) ||
                  null;
                if (!itemKey) return;
                if (!pendingOrdersMap[itemKey]) {
                  pendingOrdersMap[itemKey] = [];
                }
                pendingOrdersMap[itemKey].push({
                  orderId,
                  productId: orderItem.id,
                  productType: orderItem.productType,
                  cartItemId: orderItem.cartItemId,
                  orderStatus: order.orderStatus,
                  paymentStatus: order.paymentStatus,
                  createdAt: order.createdAt,
                  updatedAt: order.updatedAt,
                });
              });
            } else {
              // Single item order
              const itemKey = getPendingKeyForOrder(order);
              if (!itemKey) return;
              if (!pendingOrdersMap[itemKey]) {
                pendingOrdersMap[itemKey] = [];
              }
              pendingOrdersMap[itemKey].push({
                orderId,
                productId: order.productId,
                productType: order.productType,
                cartItemId: order.cartItemId,
                orderStatus: order.orderStatus,
                paymentStatus: order.paymentStatus,
                createdAt: order.createdAt,
                updatedAt: order.updatedAt,
              });
            }
          }
        });

        // Then, process changes to remove completed items from cart
        snapshot.docChanges().forEach((change) => {
          const order = change.doc.data();
          const orderId = change.doc.id;

          // Remove items from cart when order is completed
          if (
            order.orderStatus === "completed" &&
            (change.type === "modified" || change.type === "added")
          ) {
            // Skip if we've already processed this order
            if (processedOrderIdsRef.current.has(orderId)) {
              return;
            }

            // Mark as processed
            processedOrderIdsRef.current.add(orderId);

            setCartItems((prevItems) => {
              if (prevItems.length === 0) return prevItems;

              let updatedItems = [...prevItems];
              let itemsRemoved = false;

              // If order has cartItems (cart checkout), remove all matching items
              if (order.cartItems && Array.isArray(order.cartItems)) {
                order.cartItems.forEach((orderItem) => {
                  // Find and remove matching cart items
                  updatedItems = updatedItems.filter((cartItem) => {
                    // Prefer cartItemId match
                    if (orderItem?.cartItemId && cartItem?.cartItemId) {
                      if (cartItem.cartItemId === orderItem.cartItemId) {
                        itemsRemoved = true;
                        return false;
                      }
                      return true;
                    }
                    // Match by productId and productType
                    if (
                      cartItem.id === orderItem.id &&
                      cartItem.productType === orderItem.productType
                    ) {
                      // For items with options, also match by selectedOptions
                      if (
                        orderItem.selectedOptions &&
                        orderItem.selectedOptions.length > 0
                      ) {
                        const orderOptions = JSON.stringify(
                          (orderItem.selectedOptions || []).sort((a, b) =>
                            (a.label || a.name || "").localeCompare(
                              b.label || b.name || ""
                            )
                          )
                        );
                        const cartOptions = JSON.stringify(
                          (cartItem.selectedOptions || []).sort((a, b) =>
                            (a.label || a.name || "").localeCompare(
                              b.label || b.name || ""
                            )
                          )
                        );
                        // If options match, remove the item
                        if (orderOptions === cartOptions) {
                          itemsRemoved = true;
                          return false;
                        }
                        return true;
                      }
                      // For items without options, remove if IDs match
                      itemsRemoved = true;
                      return false;
                    }
                    return true;
                  });
                });
              } else {
                // Single item order - remove matching item by productId
                updatedItems = updatedItems.filter((cartItem) => {
                  // Prefer cartItemId match
                  if (order?.cartItemId && cartItem?.cartItemId) {
                    if (cartItem.cartItemId === order.cartItemId) {
                      itemsRemoved = true;
                      return false;
                    }
                    return true;
                  }
                  // Match by productId and productType
                  if (
                    cartItem.id === order.productId &&
                    cartItem.productType === order.productType
                  ) {
                    // For items with options, also check selectedOptions
                    if (
                      order.selectedOptions &&
                      order.selectedOptions.length > 0
                    ) {
                      const orderOptions = JSON.stringify(
                        (order.selectedOptions || []).sort((a, b) =>
                          (a.label || a.name || "").localeCompare(
                            b.label || b.name || ""
                          )
                        )
                      );
                      const cartOptions = JSON.stringify(
                        (cartItem.selectedOptions || []).sort((a, b) =>
                          (a.label || a.name || "").localeCompare(
                            b.label || b.name || ""
                          )
                        )
                      );
                      // If options match, remove the item
                      if (orderOptions === cartOptions) {
                        itemsRemoved = true;
                        return false;
                      }
                      return true;
                    }
                    // For items without options, remove if IDs match
                    itemsRemoved = true;
                    return false;
                  }
                  return true;
                });
              }

              // Return updated items if any were removed
              return itemsRemoved ? updatedItems : prevItems;
            });
          }
        });

        // Update pending orders map
        setPendingOrders(pendingOrdersMap);
      },
      (error) => {
        console.error("Error listening to orders:", error);
      }
    );

    return () => {
      unsubscribe();
    };
  }, [currentUser?.uid]);

  // Sync store and attraction carts to Firestore when user is logged in (debounced)
  useEffect(() => {
    // Clear any pending sync
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
    }

    // Sync if user is logged in and has store, attraction, trip, or hotel items in cart
    const syncableItems = cartItems.filter(
      (item) =>
        item.productType === "store" ||
        item.productType === "attraction" ||
        item.productType === "trip" ||
        item.productType === "hotel"
    );

    if (currentUser?.uid && syncableItems.length > 0) {
      // Debounce sync to avoid too many Firestore writes
      syncTimeoutRef.current = setTimeout(async () => {
        try {
          await syncStoreCartToFirestore(
            syncableItems,
            currentUser.uid,
            currentUser.email,
            currentUser.displayName,
            currentUser.phoneNumber || currentUser.phone
          );
        } catch (error) {
          console.error("Error syncing cart:", error);
        }
      }, 2000); // Wait 2 seconds after last cart change
    } else if (currentUser?.uid && syncableItems.length === 0) {
      // If cart is empty, delete the abandoned cart from Firestore
      deleteStoreCartFromFirestore(currentUser.uid);
    }

    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, [cartItems, currentUser]);

  const addToCart = (item) => {
    setCartItems((prevItems) => {
      // Create a unique ID for cart items (productId + selected options)
      const itemId =
        item.cartItemId ||
        `${item.id}-${JSON.stringify(item.selectedOptions || [])}`;

      const existingItem = prevItems.find((i) => i.cartItemId === itemId);
      if (existingItem) {
        return prevItems.map((i) =>
          i.cartItemId === itemId
            ? { ...i, quantity: (i.quantity || 1) + 1 }
            : i
        );
      }
      return [
        ...prevItems,
        { ...item, cartItemId: itemId, quantity: item.quantity || 1 },
      ];
    });
  };

  const removeFromCart = (itemId) => {
    setCartItems((prevItems) =>
      prevItems.filter(
        (item) => item.cartItemId !== itemId && item.id !== itemId
      )
    );
  };

  const updateQuantity = (itemId, quantity) => {
    if (quantity < 1) return;
    setCartItems((prevItems) =>
      prevItems.map((item) =>
        item.cartItemId === itemId || item.id === itemId
          ? { ...item, quantity }
          : item
      )
    );
  };

  const clearCart = () => {
    setCartItems([]);
  };

  const value = {
    cartItems,
    total,
    pendingOrders,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};
