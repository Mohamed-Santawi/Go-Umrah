import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import {
  collection,
  addDoc,
  serverTimestamp,
  getDocs,
  setDoc,
  doc,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import {
  FaArrowRight,
  FaSave,
  FaTimes,
  FaSearch,
  FaSync,
} from "react-icons/fa";

const AdminAddAffiliate = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [products, setProducts] = useState([]);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [productSearchQuery, setProductSearchQuery] = useState("");
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [categories, setCategories] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [categorySearchQuery, setCategorySearchQuery] = useState("");
  const [loadingCategories, setLoadingCategories] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    phoneNumber: "",
    country: "",
    commissionType: "percentage",
    commissionValue: 0,
    commissionRate: 0,
    commissionApplyOn: "total",
    commissionApplyWhen: "new",
    couponCode: "",
    productScope: "all",
    isActive: true,
  });

  useEffect(() => {
    if (!currentUser || currentUser.email !== "taw3iaaa@gmail.com") {
      navigate("/admin/login");
      return;
    }
    // Always fetch when scope changes to ensure fresh data
    if (formData.productScope === "specific") {
      fetchProducts();
    } else if (formData.productScope === "categories") {
      fetchCategories();
    }
  }, [currentUser, navigate, formData.productScope]);

  // Also fetch products/categories when the selection area is opened
  // This ensures new products appear automatically
  useEffect(() => {
    if (formData.productScope === "specific" && products.length === 0) {
      fetchProducts();
    } else if (
      formData.productScope === "categories" &&
      categories.length === 0
    ) {
      fetchCategories();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.productScope]);

  const fetchProducts = async () => {
    try {
      setLoadingProducts(true);
      const allProducts = [];

      // Fetch from different collections
      const collections = [
        { name: "products", label: "منتج" },
        { name: "attractions", label: "مزار" },
        { name: "tours", label: "جولة سياحية" },
        { name: "hotels", label: "فندق" },
        { name: "transportationOptions", label: "نقل" },
      ];

      // Fetch all collections in parallel
      const fetchPromises = collections.map(async (col) => {
        try {
          const ref = collection(db, col.name);
          const snapshot = await getDocs(ref);
          return snapshot.docs.map((doc) => ({
            id: doc.id,
            collectionName: col.name,
            productType: col.label,
            ...doc.data(),
          }));
        } catch (err) {
          console.error(`Error fetching ${col.name}:`, err);
          return [];
        }
      });

      const results = await Promise.all(fetchPromises);
      results.forEach((products) => {
        // Filter out products without a name or title
        const validProducts = products.filter((product) => {
          const hasName = product.name && product.name.trim() !== "";
          const hasTitle = product.title && product.title.trim() !== "";
          return hasName || hasTitle;
        });
        allProducts.push(...validProducts);
      });

      // Also fetch store products from storeCategories
      try {
        const storeCategoriesRef = collection(db, "storeCategories");
        const storeCategoriesSnapshot = await getDocs(storeCategoriesRef);
        storeCategoriesSnapshot.docs.forEach((categoryDoc) => {
          const categoryData = categoryDoc.data();
          if (categoryData.products && Array.isArray(categoryData.products)) {
            categoryData.products.forEach((product, index) => {
              // Only add products with a name or title
              const hasName = product.name && product.name.trim() !== "";
              const hasTitle = product.title && product.title.trim() !== "";
              if (hasName || hasTitle) {
                allProducts.push({
                  id: `store_${categoryDoc.id}_${index}`,
                  collectionName: "storeCategories",
                  productType: "منتج متجر",
                  categoryId: categoryDoc.id,
                  categoryName: categoryData.title,
                  ...product,
                });
              }
            });
          }
        });
      } catch (err) {
        console.error("Error fetching store products:", err);
      }

      setProducts(allProducts);
    } catch (err) {
      console.error("Error fetching products:", err);
      setError("حدث خطأ في تحميل المنتجات");
    } finally {
      setLoadingProducts(false);
    }
  };

  const fetchCategories = async () => {
    try {
      setLoadingCategories(true);
      const allCategories = [];

      // Fetch from different category collections
      const categoryCollections = [
        { name: "categories", label: "فئة رحلة" },
        { name: "storeCategories", label: "فئة متجر" },
      ];

      // Fetch all category collections in parallel
      const fetchPromises = categoryCollections.map(async (col) => {
        try {
          const ref = collection(db, col.name);
          const snapshot = await getDocs(ref);
          return snapshot.docs.map((doc) => ({
            id: doc.id,
            collectionName: col.name,
            categoryType: col.label,
            ...doc.data(),
          }));
        } catch (err) {
          console.error(`Error fetching ${col.name}:`, err);
          return [];
        }
      });

      const results = await Promise.all(fetchPromises);
      results.forEach((cats) => {
        allCategories.push(...cats);
      });

      setCategories(allCategories);
    } catch (err) {
      console.error("Error fetching categories:", err);
      setError("حدث خطأ في تحميل الفئات");
    } finally {
      setLoadingCategories(false);
    }
  };

  const handleProductToggle = (productId) => {
    setSelectedProducts((prev) => {
      if (prev.includes(productId)) {
        return prev.filter((id) => id !== productId);
      } else {
        return [...prev, productId];
      }
    });
  };

  const handleCategoryToggle = (categoryId) => {
    setSelectedCategories((prev) => {
      if (prev.includes(categoryId)) {
        return prev.filter((id) => id !== categoryId);
      } else {
        return [...prev, categoryId];
      }
    });
  };

  const filteredProducts = products.filter((product) => {
    if (!productSearchQuery) return true;
    const query = productSearchQuery.toLowerCase();
    const name = (product.name || product.title || "").toLowerCase();
    return name.includes(query);
  });

  const filteredCategories = categories.filter((category) => {
    if (!categorySearchQuery) return true;
    const query = categorySearchQuery.toLowerCase();
    const name = (category.name || category.title || "").toLowerCase();
    return name.includes(query);
  });

  const generateAffiliateCode = () => {
    const chars =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let code = "";
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const generateReportCode = () => {
    const chars =
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        type === "checkbox"
          ? checked
          : type === "number"
          ? parseFloat(value) || 0
          : value,
    }));
  };

  const validateForm = () => {
    if (!formData.name.trim()) {
      setError("اسم المسوق مطلوب");
      return false;
    }

    if (!formData.email.trim()) {
      setError("البريد الإلكتروني مطلوب");
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError("البريد الإلكتروني غير صحيح");
      return false;
    }

    if (!formData.phone.trim() && !formData.phoneNumber.trim()) {
      setError("رقم الهاتف مطلوب");
      return false;
    }

    if (formData.commissionValue < 0) {
      setError("قيمة العمولة يجب أن تكون أكبر من أو تساوي صفر");
      return false;
    }

    if (
      formData.commissionType === "percentage" &&
      formData.commissionValue > 100
    ) {
      setError("النسبة المئوية للعمولة يجب أن تكون أقل من أو تساوي 100%");
      return false;
    }

    setError("");
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      setLoading(true);
      setError("");

      const affiliateCode = generateAffiliateCode();
      const reportCode = generateReportCode();

      const affiliateData = {
        name: formData.name,
        email: formData.email.trim(),
        phone: formData.phone || formData.phoneNumber,
        phoneNumber: formData.phoneNumber || formData.phone,
        country: formData.country || "غير محدد",
        commissionType: formData.commissionType,
        commissionValue: parseFloat(formData.commissionValue) || 0,
        commissionRate: parseFloat(formData.commissionValue) || 0,
        commissionApplyOn: formData.commissionApplyOn,
        commissionApplyWhen: formData.commissionApplyWhen,
        couponCode: formData.couponCode || "",
        productScope: formData.productScope,
        selectedProducts:
          formData.productScope === "specific" ? selectedProducts : [],
        selectedCategories:
          formData.productScope === "categories" ? selectedCategories : [],
        isActive: formData.isActive !== false,
        affiliateCode,
        reportCode,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      const affiliateRef = await addDoc(collection(db, "affiliates"), affiliateData);
      const affiliateId = affiliateRef.id;

      // If marketer is active and has percentage commission, create discount code
      if (affiliateData.isActive &&
          affiliateData.commissionType === "percentage" &&
          affiliateData.commissionValue > 0) {
        const couponCode = affiliateData.couponCode || affiliateCode;

        try {
          await setDoc(doc(db, "discountCodes", couponCode), {
            type: "percent",
            value: affiliateData.commissionValue,
            categories: ["المتجر"], // Default to store, can be expanded
            affiliateId: affiliateId,
            affiliateName: affiliateData.name,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
        } catch (err) {
          console.error("Error creating discount code:", err);
          // Continue even if discount code creation fails
        }
      }

      alert("✅ تم إضافة المسوق بنجاح!");
      navigate("/admin/affiliate-marketing");
    } catch (err) {
      console.error("Error adding affiliate:", err);
      setError("حدث خطأ في إضافة المسوق. يرجى المحاولة مرة أخرى.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div
        className="container mx-auto px-4 py-6"
        style={{ fontFamily: "'Cairo', sans-serif" }}
      >
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
            <button
              onClick={() => navigate("/admin/affiliate-marketing")}
              className="hover:text-purple-600 cursor-pointer"
            >
              التسويق بالعمولة
            </button>
            <FaArrowRight className="text-xs" />
            <span>إضافة مسوق</span>
          </div>
          <h1 className="text-2xl font-bold text-[hsl(173,100%,25%)]">
            إضافة مسوق جديد
          </h1>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-lg shadow-md p-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Personal Information Section */}
            <div className="md:col-span-2">
              <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">
                البيانات الشخصية
              </h2>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                اسم المسوق <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="اسم المسوق"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                البريد الإلكتروني <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="example@email.com"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                رقم الهاتف <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="+966501234567"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                الدولة
              </label>
              <input
                type="text"
                name="country"
                value={formData.country}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="مثال: السعودية، مصر"
              />
            </div>

            {/* Commission Settings Section */}
            <div className="md:col-span-2 mt-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">
                إعدادات العمولة
              </h2>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                نوع العمولة
              </label>
              <select
                name="commissionType"
                value={formData.commissionType}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent cursor-pointer"
              >
                <option value="percentage">نسبة مئوية (%)</option>
                <option value="fixed">مبلغ ثابت (SAR)</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                قيمة العمولة{" "}
                {formData.commissionType === "percentage" ? "(%)" : "(SAR)"}
              </label>
              <input
                type="number"
                name="commissionValue"
                value={formData.commissionValue}
                onChange={handleChange}
                min="0"
                max={
                  formData.commissionType === "percentage" ? "100" : undefined
                }
                step={formData.commissionType === "percentage" ? "0.1" : "1"}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="0"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                تطبيق العمولة على
              </label>
              <select
                name="commissionApplyOn"
                value={formData.commissionApplyOn}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent cursor-pointer"
              >
                <option value="total">إجمالي الطلب بدون الضريبة والشحن</option>
                <option value="subtotal">المجموع الفرعي</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                تطبيق العمولة عند حالة طلب
              </label>
              <select
                name="commissionApplyWhen"
                value={formData.commissionApplyWhen}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent cursor-pointer"
              >
                <option value="new">جديد</option>
                <option value="paid">مدفوع</option>
                <option value="completed">مكتمل</option>
              </select>
            </div>

            {/* Products Section */}
            <div className="md:col-span-2 mt-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">
                إعدادات المنتجات
              </h2>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                تطبيق العمولة على
              </label>
              <div className="space-y-2">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="productScope"
                    value="all"
                    checked={formData.productScope === "all"}
                    onChange={(e) => {
                      handleChange(e);
                      if (e.target.value === "all") {
                        setSelectedProducts([]);
                      }
                    }}
                    className="cursor-pointer"
                  />
                  <span>جميع المنتجات</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="productScope"
                    value="specific"
                    checked={formData.productScope === "specific"}
                    onChange={(e) => {
                      handleChange(e);
                      if (e.target.value === "specific") {
                        setSelectedCategories([]);
                      }
                    }}
                    className="cursor-pointer"
                  />
                  <span>منتجات محددة</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="radio"
                    name="productScope"
                    value="categories"
                    checked={formData.productScope === "categories"}
                    onChange={(e) => {
                      handleChange(e);
                      if (e.target.value === "categories") {
                        setSelectedProducts([]);
                      }
                    }}
                    className="cursor-pointer"
                  />
                  <span>منتجات تصنيفات محددة</span>
                </label>
              </div>

              {/* Product Selection */}
              {formData.productScope === "specific" && (
                <div className="mt-4 p-4 border border-gray-300 rounded-lg bg-gray-50">
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-semibold text-gray-700">
                        اختر المنتجات
                        <span className="text-xs text-gray-500 mr-2">
                          ({products.length} منتج متاح)
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          fetchProducts();
                        }}
                        disabled={loadingProducts}
                        className="flex items-center gap-2 px-3 py-1 text-sm text-purple-600 hover:text-purple-700 hover:bg-purple-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                        title="تحديث قائمة المنتجات - سيتم جلب جميع المنتجات الجديدة"
                      >
                        <FaSync
                          className={loadingProducts ? "animate-spin" : ""}
                        />
                        <span>تحديث</span>
                      </button>
                    </div>
                    <div className="relative">
                      <FaSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={productSearchQuery}
                        onChange={(e) => setProductSearchQuery(e.target.value)}
                        placeholder="ابحث عن منتج..."
                        className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                    </div>
                    {selectedProducts.length > 0 && (
                      <p className="text-sm text-gray-600 mt-2">
                        تم اختيار {selectedProducts.length} منتج
                      </p>
                    )}
                  </div>

                  {loadingProducts ? (
                    <div className="flex justify-center items-center py-8">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
                    </div>
                  ) : (
                    <div className="max-h-64 overflow-y-auto space-y-2">
                      {filteredProducts.length === 0 ? (
                        <p className="text-gray-500 text-center py-4">
                          {productSearchQuery
                            ? "لا توجد نتائج للبحث"
                            : "لا توجد منتجات متاحة"}
                        </p>
                      ) : (
                        filteredProducts.map((product) => (
                          <label
                            key={product.id}
                            className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200 hover:bg-purple-50 hover:border-purple-300 transition-colors cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={selectedProducts.includes(product.id)}
                              onChange={() => handleProductToggle(product.id)}
                              className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500 cursor-pointer"
                            />
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-gray-700">
                                  {product.name ||
                                    product.title ||
                                    "منتج بدون اسم"}
                                </span>
                                <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded">
                                  {product.productType || "منتج"}
                                </span>
                              </div>
                              {product.price && (
                                <span className="text-xs text-gray-500 mr-2">
                                  - {product.price} SAR
                                </span>
                              )}
                            </div>
                          </label>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Category Selection */}
              {formData.productScope === "categories" && (
                <div className="mt-4 p-4 border border-gray-300 rounded-lg bg-gray-50">
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <label className="block text-sm font-semibold text-gray-700">
                        اختر فئات المنتجات
                        <span className="text-xs text-gray-500 mr-2">
                          ({categories.length} فئة متاحة)
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          fetchCategories();
                        }}
                        disabled={loadingCategories}
                        className="flex items-center gap-2 px-3 py-1 text-sm text-purple-600 hover:text-purple-700 hover:bg-purple-50 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                        title="تحديث قائمة الفئات - سيتم جلب جميع الفئات الجديدة"
                      >
                        <FaSync
                          className={loadingCategories ? "animate-spin" : ""}
                        />
                        <span>تحديث</span>
                      </button>
                    </div>
                    <div className="relative">
                      <FaSearch className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        value={categorySearchQuery}
                        onChange={(e) => setCategorySearchQuery(e.target.value)}
                        placeholder="ابحث عن فئة..."
                        className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                      />
                    </div>
                    {selectedCategories.length > 0 && (
                      <p className="text-sm text-gray-600 mt-2">
                        تم اختيار {selectedCategories.length} فئة
                      </p>
                    )}
                  </div>

                  {loadingCategories ? (
                    <div className="flex justify-center items-center py-8">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
                    </div>
                  ) : (
                    <div className="max-h-64 overflow-y-auto space-y-2">
                      {filteredCategories.length === 0 ? (
                        <p className="text-gray-500 text-center py-4">
                          {categorySearchQuery
                            ? "لا توجد نتائج للبحث"
                            : "لا توجد فئات متاحة"}
                        </p>
                      ) : (
                        filteredCategories.map((category) => (
                          <label
                            key={category.id}
                            className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200 hover:bg-purple-50 hover:border-purple-300 transition-colors cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={selectedCategories.includes(category.id)}
                              onChange={() => handleCategoryToggle(category.id)}
                              className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500 cursor-pointer"
                            />
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-gray-700">
                                  {category.name ||
                                    category.title ||
                                    "فئة بدون اسم"}
                                </span>
                                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                                  {category.categoryType || "فئة"}
                                </span>
                              </div>
                              {category.slug && (
                                <span className="text-xs text-gray-500 mr-2">
                                  ({category.slug})
                                </span>
                              )}
                            </div>
                          </label>
                        ))
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Discount Section */}
            <div className="md:col-span-2 mt-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-2">
                إعدادات الخصم
              </h2>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                الكوبون المستخدم
              </label>
              <input
                type="text"
                name="couponCode"
                value={formData.couponCode}
                onChange={handleChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="كود الكوبون (اختياري)"
              />
            </div>

            {/* Status */}
            <div className="md:col-span-2 mt-6">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  name="isActive"
                  checked={formData.isActive}
                  onChange={handleChange}
                  className="w-5 h-5 cursor-pointer"
                />
                <span className="text-sm font-semibold text-gray-700">
                  المسوق نشط
                </span>
              </label>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-4 mt-8 pt-6 border-t">
            <button
              type="button"
              onClick={() => navigate("/admin/affiliate-marketing")}
              className="flex items-center gap-2 px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              <FaTimes />
              <span>إلغاء</span>
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-2 px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>جاري الحفظ...</span>
                </>
              ) : (
                <>
                  <FaSave />
                  <span>حفظ المسوق</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
};

export default AdminAddAffiliate;
