import React, { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { Helmet } from "react-helmet-async";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";

const ProductDetailPage = () => {
  const { productId } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedOptions, setSelectedOptions] = useState({});
  const [userOrder, setUserOrder] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      try {
        const docRef = doc(db, "products", productId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const productData = { id: docSnap.id, ...docSnap.data() };
          console.log("Product data from Firestore:", productData);
          console.log("Options array:", productData.options);
          console.log("Options length:", productData.options?.length);
          console.log(
            "Options condition check:",
            productData.options && productData.options.length > 0
          );
          setProduct(productData);
        } else {
          setError("لم يتم العثور على المنتج.");
        }
      } catch (err) {
        setError("فشل في تحميل المنتج.");
        console.error(err);
      }
      setLoading(false);
    };
    fetchProduct();
    // Always load user order from localStorage on mount
    const orderStr = localStorage.getItem(`tripOrder_${productId}`);
    if (orderStr) {
      try {
        const parsedOrder = JSON.parse(orderStr);
        setUserOrder(parsedOrder);
        console.log("Loaded userOrder from localStorage:", parsedOrder);
      } catch (e) {
        console.error("Failed to parse userOrder from localStorage", e);
      }
    } else {
      setUserOrder(null);
      console.log("No userOrder found in localStorage for", productId);
    }
  }, [productId]);

  const handleOptionChange = (optionLabel, value) => {
    setSelectedOptions((prev) => ({ ...prev, [optionLabel]: value }));
  };

  const renderOption = (option) => {
    switch (option.type) {
      case "radio":
        return (
          <fieldset key={option.label} className="mb-6">
            <legend className="font-semibold text-[hsl(173,100%,25%)] mb-2">
              {option.label}
              {option.required && <span className="text-red-500 ml-1">*</span>}
            </legend>
            <div className="flex flex-wrap gap-x-6 gap-y-2">
              {option.values.map((value) => (
                <label
                  key={value}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <input
                    type="radio"
                    name={option.label}
                    value={value}
                    checked={selectedOptions[option.label] === value}
                    onChange={(e) =>
                      handleOptionChange(option.label, e.target.value)
                    }
                    className="text-[hsl(173,100%,25%)] focus:ring-[hsl(173,100%,25%)]"
                    required={option.required}
                  />
                  <span>{value}</span>
                </label>
              ))}
            </div>
          </fieldset>
        );
      case "list":
        return (
          <div key={option.label} className="mb-6">
            <label
              htmlFor={option.label}
              className="font-semibold text-gray-800 mb-2 block"
            >
              {option.label}
              {option.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <select
              id={option.label}
              name={option.label}
              onChange={(e) => handleOptionChange(option.label, e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
              required={option.required}
            >
              <option value="">اختر...</option>
              {option.values.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </div>
        );
      case "text":
        return (
          <div key={option.label} className="mb-6">
            <label
              htmlFor={option.label}
              className="font-semibold text-gray-800 mb-2 block"
            >
              {option.label}
              {option.required && <span className="text-red-500 ml-1">*</span>}
            </label>
            <input
              type="text"
              id={option.label}
              name={option.label}
              onChange={(e) => handleOptionChange(option.label, e.target.value)}
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent"
              required={option.required}
            />
          </div>
        );
      default:
        return null;
    }
  };

  if (loading) return <div className="text-center py-40">جاري التحميل...</div>;
  if (error)
    return <div className="text-center py-40 text-red-600">{error}</div>;
  if (!product) return null;

  // Helper to render all user images
  const renderUserImages = () => {
    if (!userOrder?.fields || !userOrder?.images) return null;
    return userOrder.fields
      .filter((f) => f.type === "image")
      .map((f, idx) => {
        // Skip passport/personal images if we have Firebase URLs for them
        if (
          (f.label.includes("جواز السفر") && userOrder.passportImageUrl) ||
          (f.label.includes("شخصية") && userOrder.personalImageUrl)
        ) {
          return null;
        }
        return (
          <div key={idx}>
            <div className="font-semibold text-sm text-[hsl(173,100%,25%)]">{f.label}:</div>
            {userOrder.images[f.label]?.map((img, i) => (
              <img
                key={i}
                src={img.url}
                alt={f.label}
                className="w-24 h-24 object-cover rounded border mb-2 shadow-md hover:scale-105 transition-transform duration-300"
              />
            ))}
          </div>
        );
      });
  };

  return (
    <>
      <Helmet>
        <title>
          {product
            ? `${product.name} | Go Umrah`
            : "Product Details | Go Umrah"}
        </title>
        <meta
          name="description"
          content={
            product
              ? product.description
              : "View details and book this Umrah trip package on Go Umrah."
          }
        />
      </Helmet>
      <Header />
      <main className="container mx-auto px-4 py-8 pt-24 sm:pt-32">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
          {/* Image Gallery */}
          <motion.div
            initial={{ opacity: 0, x: 80 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 1 }}
          >
            <img
              src={
                product.images?.[0]?.url || "https://via.placeholder.com/500"
              }
              alt={product.name}
              className="w-full h-auto object-cover rounded-lg shadow-lg mb-4 transition-transform duration-500 hover:scale-105"
            />
            <div className="grid grid-cols-4 gap-2">
              {product.images?.slice(1, 5).map((img, idx) => (
                <img
                  key={idx}
                  src={img.url}
                  alt={`${product.name} ${idx + 1}`}
                  className="w-full h-24 object-cover rounded-md cursor-pointer hover:opacity-80 transition duration-300"
                />
              ))}
            </div>
          </motion.div>

          {/* Product Info */}
          <motion.div
            className="flex flex-col"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1 }}
          >
            <h1 className="text-3xl lg:text-4xl font-bold text-[hsl(173,100%,25%)] mb-3">
              {product.name}
            </h1>
            <p className="text-gray-600 mb-6">{product.description}</p>

            {userOrder && (
              <div className="bg-gradient-to-br from-green-100 via-white to-green-200 border-2 border-green-300 rounded-2xl p-8 mb-8 shadow-2xl animate-fade-in-left transition-transform hover:scale-102 hover:shadow-green-300 ">
                <h2 className="text-2xl font-bold text-[hsl(173,100%,25%)] mb-4 flex items-center gap-2">
                  <svg
                    className="w-7 h-7 text-[hsl(173,100%,25%)] animate-bounce"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                    />
                  </svg>
                  ملخص الحجز الخاص بك
                </h2>
                <div className="mb-2">
                  <span className="font-semibold text-xl text-[hsl(173,100%,25%)]">اسم المعتمر:</span>{" "}
                  <span className="font-bold text-[hsl(45,85%,60%)] text-xl mr-2">
                    {userOrder.values?.["اسم المعتمر"] || userOrder.name || "-"}
                  </span>
                </div>
                <div className="mb-2">
                  <span className="font-semibold text-xl text-[hsl(173,100%,25%)]">نوع الحجز:</span>{" "}
                  <span className=" text-xl font-bold text-[hsl(45,85%,60%)] mr-2">
                    {userOrder.values?.["نوع الحجز"] ||
                      (userOrder.roomType &&
                        {
                          quad: "غرفة رباعية",
                          triple: "غرفة ثلاثية",
                          double: "غرفة ثنائية",
                          single: "غرفة فردية",
                        }[userOrder.roomType]) ||
                      "-"}
                  </span>
                </div>
                <div className="mb-2">
                  <span className="font-semibold text-xl text-[hsl(173,100%,25%)]">
                    هل يرافقك أطفال؟
                  </span>{" "}
                  <span className="font-bold text-[hsl(45,85%,60%)] text-xl mr-2">
                    {userOrder.values?.["هل يرافقك أطفال في الرحلة ؟"] ||
                      (userOrder.childOption &&
                        {
                          none: "لا يرافقني طفل",
                          infant: "نعم معي رضيع أقل من سنتين",
                          child:
                            "نعم معي طفل أكبر من سنتين لا يحتاج سرير أو مقعد باص",
                        }[userOrder.childOption]) ||
                      "-"}
                  </span>
                </div>
                <div className="mb-2">
                  <span className="font-semibold text-xl text-[hsl(173,100%,25%)]">السعر النهائي:</span>{" "}
                  <span className="text-2xl font-extrabold text-[hsl(45,85%,60%)] mr-2 animate-pulse">
                    {userOrder.finalPrice} ر.س
                  </span>
                </div>
                <div className="mb-2 flex gap-4 flex-wrap">
                  {renderUserImages()}
                  {userOrder.passportImageUrl && (
                    <div>
                      <div className="font-semibold text-sm text-[hsl(173,100%,25%)]">جواز السفر:</div>
                      <img
                        src={userOrder.passportImageUrl}
                        alt="جواز السفر"
                        className="w-24 h-24 object-cover rounded border shadow-md mb-2 hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  )}
                  {userOrder.personalImageUrl && (
                    <div>
                      <div className="font-semibold text-sm text-[hsl(173,100%,25%)]">
                        الصورة الشخصية:
                      </div>
                      <img
                        src={userOrder.personalImageUrl}
                        alt="الصورة الشخصية"
                        className="w-24 h-24 object-cover rounded border shadow-md mb-2 hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            <form>
              {/* Render Options */}
              {product.options && product.options.length > 0 && (
                <div className="bg-gray-50 rounded-lg p-6 my-6 border border-gray-200 animate-fade-in">
                  <h3 className="text-xl font-bold mb-4 text-[hsl(173,100%,25%)]">
                    اختر باقتك
                  </h3>
                  {product.options.map(renderOption)}
                </div>
              )}

              <div className="mt-auto w-full">
                <p className="text-4xl font-extrabold text-[hsl(173,100%,25%)] mb-6 animate-fade-in-up">
                  {userOrder
                    ? `${userOrder.finalPrice} ريال`
                    : `${product.price} ريال`}
                </p>
                <button
                  type="button"
                  onClick={() => navigate(`/checkout/${product.id}`)}
                  className="w-full cursor-pointer bg-gradient-to-r from-[hsl(173,100%,25%)] to-[hsl(173,100%,20%)] text-white py-4 rounded-xl font-semibold text-lg hover:scale-105 transition-all duration-300 shadow-lg hover:shadow-2xl animate-fade-in"
                >
                  أضف إلى السلة
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      </main>
      <Footer />
    </>
  );
};

export default ProductDetailPage;
