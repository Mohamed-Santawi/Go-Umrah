import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import Header from "../components/Header";
import Footer from "../components/Footer";

const ProductDetailPage = () => {
  const { productId } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedOptions, setSelectedOptions] = useState({});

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
  }, [productId]);

  const handleOptionChange = (optionLabel, value) => {
    setSelectedOptions((prev) => ({ ...prev, [optionLabel]: value }));
  };

  const renderOption = (option) => {
    switch (option.type) {
      case "radio":
        return (
          <fieldset key={option.label} className="mb-6">
            <legend className="font-semibold text-gray-800 mb-2">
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
                    className="text-[#0c8a4d] focus:ring-[#0c8a4d]"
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
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#0c8a4d] focus:border-transparent"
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
              className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-[#0c8a4d] focus:border-transparent"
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

  return (
    <>
      <Header />
      <main className="container mx-auto px-4 py-8 pt-24 sm:pt-32">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12">
          {/* Image Gallery */}
          <div>
            <img
              src={
                product.images?.[0]?.url || "https://via.placeholder.com/500"
              }
              alt={product.name}
              className="w-full h-auto object-cover rounded-lg shadow-lg mb-4"
            />
            <div className="grid grid-cols-4 gap-2">
              {product.images?.slice(1, 5).map((img, idx) => (
                <img
                  key={idx}
                  src={img.url}
                  alt={`${product.name} ${idx + 1}`}
                  className="w-full h-24 object-cover rounded-md cursor-pointer hover:opacity-80"
                />
              ))}
            </div>
          </div>

          {/* Product Info */}
          <div className="flex flex-col">
            <h1 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-3">
              {product.name}
            </h1>
            <p className="text-gray-600 mb-6">{product.description}</p>

            <form>
              {/* Render Options */}
              {product.options && product.options.length > 0 && (
                <div className="bg-gray-50 rounded-lg p-6 my-6 border border-gray-200">
                  <h3 className="text-xl font-bold mb-4 text-[#0c8a4d]">
                    اختر باقتك
                  </h3>
                  {product.options.map(renderOption)}
                </div>
              )}

              <div className="mt-auto">
                <p className="text-4xl font-extrabold text-[#0c8a4d] mb-6">
                  {product.price} ريال
                </p>
                <button
                  type="submit"
                  className="w-full bg-[#0c8a4d] text-white py-4 rounded-lg font-semibold text-lg hover:bg-green-800 transition-colors"
                >
                  أضف إلى السلة
                </button>
              </div>
            </form>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
};

export default ProductDetailPage;
