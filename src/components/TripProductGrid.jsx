import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { db } from "../firebase/config";
import { collection, getDocs, query, where } from "firebase/firestore";
import Hero from "./Hero";
import TripBookingForm from "./TripBookingForm";
import { addTripOrder } from "../services/tripOrdersApi";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { useAuth } from "../context/AuthContext";
import { motion } from "framer-motion";
import ScrollFadeSection, { ScrollFadeItem } from "./ScrollFadeSection";
import { scrollAnimationVariants } from "../utils/useScrollAnimation";

// Animation variants for grid and cards
const gridVariants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.15,
    },
  },
};
const cardVariants = {
  hidden: { opacity: 0, y: 40 },
  show: { opacity: 1, y: 0, transition: { duration: 0.7 } },
};

const TripProductGrid = ({ title, description, heroImage, tripType }) => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [bookingOpen, setBookingOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const { currentUser } = useAuth();

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      setError("");
      try {
        let q = query(
          collection(db, "products"),
          where("tripType", "==", tripType)
        );
        const snap = await getDocs(q);
        setProducts(snap.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
      } catch {
        setError("فشل تحميل المنتجات.");
      }
      setLoading(false);
    };
    fetchProducts();
  }, [tripType]);

  // Get card style classes based on cardStyle
  const getCardStyleClasses = (cardStyle) => {
    switch (cardStyle) {
      case "featured":
        return "border-2 border-gradient-to-r from-[hsl(173,100%,25%)] to-[hsl(178,100%,25%)] shadow-lg";
      case "premium":
        return "border-2 border-gradient-to-r from-[hsl(173,100%,25%)] to-[hsl(178,100%,25%)]  shadow-xl transform hover:scale-105 transition-transform";
      default:
        return "shadow-md hover:shadow-lg";
    }
  };

  // Get badge style classes
  const getBadgeStyleClasses = (cardStyle) => {
    switch (cardStyle) {
      case "featured":
        return "bg-[hsl(173,100%,25%)] text-white";
      case "premium":
        return "bg-gradient-to-r from-[hsl(173,100%,25%)] to-[hsl(178,100%,25%)] text-white";
      default:
        return "bg-red-500 text-white";
    }
  };

  const handleBook = (product) => {
    console.log("[DEBUG] handleBook called for product:", product);
    if (!currentUser) {
      console.error("[DEBUG] User not logged in. Cannot open booking form.");
      alert("يجب تسجيل الدخول أولاً قبل الحجز.");
      return;
    }
    setSelectedProduct(product);
    setBookingOpen(true);
    console.log("[DEBUG] Booking modal should now open.");
  };

  const handleBookingSubmit = async (formData) => {
    console.log("=== TRIP BOOKING DEBUG START ===");
    console.log("Form data received:", formData);
    console.log("Product:", selectedProduct);

    try {
      // Upload images to Firebase Storage
      const storage = getStorage();
      console.log("Storage initialized");

      const uploadImage = async (file, path) => {
        console.log("Uploading image:", file.name, "to path:", path);
        const storageRef = ref(storage, path);
        await uploadBytes(storageRef, file);
        const url = await getDownloadURL(storageRef);
        console.log("Image uploaded successfully:", url);
        return url;
      };

      // Upload passport image
      console.log("Processing passport images:", formData.images);
      const passportField = formData.fields?.find((f) =>
        f.label.includes("جواز السفر")
      );
      const passportImages = passportField
        ? formData.images[passportField.label]
        : [];
      console.log("Passport images found:", passportImages);

      const passportFile = passportImages?.[0]?.file;
      const personalField = formData.fields?.find((f) =>
        f.label.includes("شخصية")
      );
      const personalImages = personalField
        ? formData.images[personalField.label]
        : [];
      console.log("Personal images found:", personalImages);

      const personalFile = personalImages?.[0]?.file;

      let passportUrl = "";
      let personalUrl = "";

      if (passportFile) {
        console.log("Uploading passport file:", passportFile.name);
        passportUrl = await uploadImage(
          passportFile,
          `tripOrders/passports/${Date.now()}_${passportFile.name}`
        );
      } else {
        console.log("No passport file found");
      }

      if (personalFile) {
        console.log("Uploading personal file:", personalFile.name);
        personalUrl = await uploadImage(
          personalFile,
          `tripOrders/personal/${Date.now()}_${personalFile.name}`
        );
      } else {
        console.log("No personal file found");
      }

      console.log(
        "Image URLs - Passport:",
        passportUrl,
        "Personal:",
        personalUrl
      );

      // Remove File objects from images before saving
      const cleanedImages = {};
      if (formData.images) {
        Object.keys(formData.images).forEach((key) => {
          cleanedImages[key] = (formData.images[key] || []).map((img) => ({
            url: img.url,
          }));
        });
      }

      const order = {
        ...formData,
        images: cleanedImages,
        passportImageUrl: passportUrl,
        personalImageUrl: personalUrl,
        createdAt: new Date().toISOString(),
        status: "pending",
        userId: currentUser ? currentUser.uid : null,
        productId: selectedProduct ? selectedProduct.id : null,
        // Add customer profile data for admin access
        customerName: currentUser?.displayName || formData.name || "-",
        customerEmail: currentUser?.email || formData.email || "-",
        customerPhone:
          currentUser?.phoneNumber ||
          currentUser?.phone ||
          formData.phone ||
          "-",
      };
      // Remove any undefined fields
      delete order.passportImages;
      delete order.personalImages;
      console.log(
        "[DEBUG] currentUser.uid:",
        currentUser ? currentUser.uid : null
      );
      console.log("[DEBUG] order.userId:", order.userId);
      console.log("Order object prepared (to Firestore):", order);
      console.log("Adding order to Firestore...");
      const orderId = await addTripOrder(order);
      console.log("Order added successfully with ID:", orderId);

      // Save to localStorage for /buy/:productId page (or use context)
      const orderForLocalStorage = { ...order, id: orderId };
      console.log("Saving to localStorage:", orderForLocalStorage);
      localStorage.setItem(
        `tripOrder_${formData.productId}`,
        JSON.stringify(orderForLocalStorage)
      );

      console.log("Redirecting to:", `/buy/${formData.productId}`);
      window.location.href = `/buy/${formData.productId}`;
    } catch (error) {
      console.error("=== TRIP BOOKING ERROR ===");
      console.error("Error details:", error);
      console.error("Error message:", error.message);
      console.error("Error stack:", error.stack);
      alert("حدث خطأ أثناء حفظ الطلب. راجع الكونسول للمزيد من التفاصيل.");
      throw error;
    }
  };

  return (
    <main className="min-h-screen bg-gray-50 pt-10">
      {/* Hero Section */}
      <Hero title={title} description={description} image={heroImage} />
      {/* Page Title Section */}
      <motion.section
        className="py-8 sm:py-12"
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        viewport={{ once: true }}
      >
        <div className="container mx-auto px-4">
          <div className="text-center mb-10">
            <motion.h1
              className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-2 relative inline-block"
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.1 }}
              viewport={{ once: true }}
            >
              {title}
              <span className="absolute bottom-[-10px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
            </motion.h1>
            <motion.p
              className="text-gray-600 mt-6"
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2 }}
              viewport={{ once: true }}
            >
              {description}
            </motion.p>
          </div>
          {/* Products Grid */}
          {loading ? (
            <div className="text-center text-gray-500">جاري التحميل...</div>
          ) : error ? (
            <div className="text-center text-red-600">{error}</div>
          ) : products.length === 0 ? (
            <div className="text-center text-gray-500">
              لا توجد منتجات متاحة حالياً.
            </div>
          ) : (
            <motion.div
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8"
              variants={gridVariants}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true }}
            >
              {products.map((product) => (
                <motion.div
                  key={product.id}
                  variants={cardVariants}
                  className={`bg-white rounded-lg overflow-hidden transition-all duration-300 flex flex-col ${getCardStyleClasses(
                    product.cardStyle || "default"
                  )}`}
                >
                  {/* Image with Badge */}
                  <div className="relative">
                    {product.images && product.images[0] && (
                      <img
                        src={product.images[0].url}
                        alt={product.name}
                        className="w-full h-64 object-cover"
                      />
                    )}
                    {product.showBadge && product.badge && (
                      <span
                        className={`absolute top-3 right-3 px-3 py-1 rounded-full text-sm font-medium ${getBadgeStyleClasses(
                          product.cardStyle || "default"
                        )}`}
                      >
                        {product.badge}
                      </span>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-6 flex-1 flex flex-col">
                    <h3 className="text-xl font-bold mb-3 text-center text-[hsl(45,85%,60%)]">
                      {product.name}
                    </h3>

                    {/* Price */}
                    <div className="text-center mb-4">
                      {product.salePrice ? (
                        <div>
                          <span className="text-lg line-through text-gray-500">
                            {product.price} ريال
                          </span>
                          <span className="text-2xl font-bold text-[hsl(173,100%,25%)] block">
                            {product.salePrice} ريال
                          </span>
                        </div>
                      ) : (
                        <span className="text-2xl font-bold text-[hsl(173,100%,25%)]">
                          {product.price} ريال
                        </span>
                      )}
                    </div>

                    {/* Description */}
                    {product.description && (
                      <div className="mb-4 text-gray-600 text-sm text-center">
                        {product.description}
                      </div>
                    )}

                    {/* Features List */}
                    {product.showFeatures &&
                      product.features &&
                      product.features.length > 0 && (
                        <div className="mb-4 flex-1">
                          <ul className="space-y-2 text-sm text-gray-700">
                            {product.features.map((feature, index) => (
                              <li
                                key={index}
                                className="flex items-start gap-2"
                              >
                                <i className="fas fa-check text-[hsl(173,100%,25%)] mt-1 flex-shrink-0"></i>
                                <span>{feature}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                    {/* Book Button */}
                    <div className="mt-auto">
                      <button
                        onClick={() => handleBook(product)}
                        className="bg-[hsl(173,100%,25%)] cursor-pointer text-white px-6 py-3 rounded-md hover:bg-[hsl(45,85%,60%)] hover:text-[hsl(173,100%,25%)] transition-colors w-full text-center block transform duration-300 ease-in-out"
                      >
                        حجز الباقة
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          )}
        </div>
      </motion.section>
      <TripBookingForm
        open={bookingOpen}
        onClose={() => setBookingOpen(false)}
        product={selectedProduct}
        onSubmit={handleBookingSubmit}
      />
    </main>
  );
};

export default TripProductGrid;
