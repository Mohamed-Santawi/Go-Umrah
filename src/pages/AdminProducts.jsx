import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth, db, storage } from "../firebase/config";
import { collection, getDocs, deleteDoc, doc } from "firebase/firestore";
import { ref, deleteObject } from "firebase/storage";
import AdminProductStepperForm from "./AdminProductStepperForm";
import AdminLayout from "../components/AdminLayout";

const ADMIN_EMAIL = "taw3iaaa@gmail.com";

const AdminProducts = () => {
  const [showForm, setShowForm] = useState(false);
  const [productToEdit, setProductToEdit] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [tripCategories, setTripCategories] = useState([]);
  const [toast, setToast] = useState("");
  const navigate = useNavigate();

  // Fetch trip categories to get proper display names
  const fetchTripCategories = async () => {
    try {
      const querySnapshot = await getDocs(collection(db, "categories"));
      const categoriesData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        slug: doc.data().slug,
        name: doc.data().name,
      }));
      setTripCategories(categoriesData);
    } catch (err) {

    }
  };

  // Get trip type display name
  const getTripTypeDisplayName = (tripType) => {
    if (!tripType) return "غير محدد";

    // Find the category by slug
    const category = tripCategories.find((cat) => cat.slug === tripType);
    if (category) {
      return category.name;
    }

    // Fallback to hardcoded mappings for common types
    switch (tripType) {
      case "complete":
        return "عمرة كاملة";
      case "transit":
        return "عمرة ترانزيت";
      case "flexible":
        return "عمرة مرنة";
      default:
        return tripType || "غير محدد";
    }
  };

  // Get trip type CSS classes
  const getTripTypeClasses = (tripType) => {
    switch (tripType) {
      case "complete":
        return "bg-blue-100 text-blue-700";
      case "transit":
        return "bg-purple-100 text-purple-700";
      case "flexible":
        return "bg-yellow-100 text-yellow-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  // Define fetchProducts at the component level so it can be reused
  const fetchProducts = async () => {
    setLoading(true);
    setError("");
    try {
      const querySnapshot = await getDocs(collection(db, "products"));
      const productsData = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setProducts(productsData);
    } catch (err) {
      setError("فشل في تحميل المنتجات.");

    }
    setLoading(false);
  };

  // Auth check
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user || user.email !== ADMIN_EMAIL) {
        navigate("/admin/login");
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  // Fetch products only on initial component mount
  useEffect(() => {
    fetchProducts();
    fetchTripCategories();
  }, []);

  // Toast effect
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(""), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Open form for adding a new product
  const handleAdd = () => {
    setProductToEdit(null);
    setShowForm(true);
  };

  // Open form for editing an existing product
  const handleEdit = (product) => {
    setProductToEdit(product);
    setShowForm(true);
  };

  // Delete product (and images)
  const handleDelete = async (product) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا المنتج؟")) return;
    setActionLoading(true);
    setError("");
    try {
      // Delete images from storage robustly
      if (product.images && product.images.length > 0) {
        for (const img of product.images) {
          if (img.ref) {
            try {
              await deleteObject(ref(storage, img.ref));
            } catch (storageError) {

            }
          }
        }
      }
      // Delete from Firestore
      await deleteDoc(doc(db, "products", product.id));
      // Refresh the product list in the UI
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      setToast("تم حذف المنتج بنجاح!");
    } catch {
      setError("فشل حذف المنتج.");
    }
    setActionLoading(false);
  };

  // After save (add/edit), close form and refresh data
  const handleFormSave = () => {
    setShowForm(false);
    setProductToEdit(null);
    fetchProducts();
    setToast("تم حفظ المنتج بنجاح!");
  };

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/admin/login");
  };

  return (
    <AdminLayout>
      {toast && (
        <div className="fixed z-50 px-6 py-3 text-white bg-green-500 rounded shadow-lg top-8 right-8">
          {toast}
        </div>
      )}
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-[hsl(173,100%,25%)]">
          المنتجات
        </h1>
        <button
          className="bg-[hsl(173,100%,25%)] text-white px-6 py-2 rounded-md cursor-pointer hover:bg-[hsl(173,100%,20%)] transition-colors"
          onClick={handleAdd}
        >
          إضافة منتج
        </button>
      </div>

      {/* Loading and Error states */}
      {loading ? (
        <div className="text-center text-gray-500">جاري التحميل...</div>
      ) : error ? (
        <div className="text-center text-red-600">{error}</div>
      ) : products.length === 0 ? (
        <div className="text-center text-gray-500">لا توجد منتجات بعد.</div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block">
            <div className="overflow-x-auto bg-white rounded-lg shadow">
              <table className="w-full text-right">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="px-2 py-3 font-semibold w-20">صورة</th>
                    <th className="px-2 py-3 font-semibold w-40">اسم المنتج</th>
                    <th className="px-2 py-3 font-semibold w-32">السعر</th>
                    <th className="px-2 py-3 font-semibold w-40">الفئة</th>
                    <th className="px-2 py-3 font-semibold w-32">الشارة</th>
                    <th className="px-2 py-3 font-semibold w-32">إجراءات</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((product) => (
                    <tr key={product.id} className="border-b align-top">
                      <td className="px-2 py-3">
                        <img
                          src={
                            product.images?.[0]?.url ||
                            "https://via.placeholder.com/40"
                          }
                          alt={product.name}
                          className="object-cover w-10 h-10 rounded-md"
                        />
                      </td>
                      <td className="px-2 py-3">{product.name}</td>
                      <td className="px-2 py-3">{product.price} ريال</td>
                      <td className="px-2 py-3">
                        <span
                          className={`px-2 py-1 text-xs rounded-full ${
                            product.category === "domestic"
                              ? "bg-green-100 text-green-700"
                              : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {product.category === "domestic"
                            ? "عمرة الداخل"
                            : "عمرة الخارج"}
                        </span>
                      </td>
                      <td className="px-2 py-3">
                        {product.showBadge && product.badge ? (
                          <span className="bg-red-500 text-white px-2 py-1 text-xs rounded-full">
                            {product.badge}
                          </span>
                        ) : (
                          <span className="text-gray-400 text-xs">-</span>
                        )}
                      </td>
                      <td className="px-2 py-3">
                        <div className="flex flex-col gap-2">
                          <button
                            className="bg-yellow-400 cursor-pointer text-white px-3 py-1 rounded hover:bg-yellow-500"
                            onClick={() => handleEdit(product)}
                          >
                            تعديل
                          </button>
                          <button
                            className="bg-red-500 cursor-pointer text-white px-3 py-1 rounded hover:bg-red-600"
                            onClick={() => handleDelete(product)}
                            disabled={actionLoading}
                          >
                            حذف
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List */}
          <div className="grid grid-cols-1 gap-4 md:hidden">
            {products.map((product) => (
              <div
                key={product.id}
                className="p-4 space-y-3 bg-white rounded-lg shadow"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={
                      product.images?.[0]?.url ||
                      "https://via.placeholder.com/60"
                    }
                    alt={product.name}
                    className="flex-shrink-0 object-cover w-16 h-16 rounded-md"
                  />
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-800 break-words">
                      {product.name}
                    </h3>
                    <p className="text-lg font-bold text-[hsl(173,100%,25%)] mt-1">
                      {product.price} ريال
                    </p>
                    <span
                      className={`inline-block mt-2 px-3 py-1 text-xs rounded-full ${
                        product.category === "domestic"
                          ? "bg-green-100 text-green-700"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {product.category === "domestic"
                        ? "عمرة الداخل"
                        : "عمرة الخارج"}
                    </span>
                    {product.showBadge && product.badge && (
                      <span className="inline-block mt-1 mr-2 bg-red-500 text-white px-2 py-1 text-xs rounded-full">
                        {product.badge}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 justify-end mt-2">
                  <button
                    className="bg-yellow-400 cursor-pointer text-white px-3 py-1 rounded hover:bg-yellow-500"
                    onClick={() => handleEdit(product)}
                  >
                    تعديل
                  </button>
                  <button
                    className="bg-red-500 text-white cursor-pointer px-3 py-1 rounded hover:bg-red-600"
                    onClick={() => handleDelete(product)}
                    disabled={actionLoading}
                  >
                    حذف
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-40 z-50 flex items-center justify-center">
          <div className="bg-white rounded-lg shadow-lg p-8 w-full max-w-2xl relative overflow-y-auto max-h-[97vh]">
            <button
              className="absolute top-2 left-2 text-gray-500 hover:text-gray-700 cursor-pointer"
              onClick={() => setShowForm(false)}
            >
              ×
            </button>
            <h2 className="text-xl font-bold mb-6 text-[hsl(173,100%,25%)]">
              {productToEdit ? "تعديل المنتج" : "إضافة منتج جديد"}
            </h2>
            <AdminProductStepperForm
              onClose={() => setShowForm(false)}
              onSave={handleFormSave}
              productToEdit={productToEdit}
            />
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default AdminProducts;
