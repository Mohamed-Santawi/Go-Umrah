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
      console.error("Error fetching categories:", err);
    }
  };

  // Get trip type display name
  const getTripTypeDisplayName = (tripType) => {
    if (!tripType) return "غير محدد";
    
    // Find the category by slug
    const category = tripCategories.find(cat => cat.slug === tripType);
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
      console.error(err);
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
              console.error(
                "Could not delete image from storage, but proceeding with Firestore delete.",
                img.ref,
                storageError
              );
            }
          }
        }
      }
      // Delete from Firestore
      await deleteDoc(doc(db, "products", product.id));
      // Refresh the product list in the UI
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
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
  };

  const handleLogout = async () => {
    await signOut(auth);
    navigate("/admin/login");
  };

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold text-[#0c8a4d]">المنتجات</h1>
        <button
          className="cursor-pointer bg-[#0c8a4d] text-white px-6 py-2 rounded-md hover:bg-green-800 transition-colors"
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
          <div className="hidden overflow-x-auto bg-white rounded-lg shadow md:block">
            <table className="min-w-full text-right">
              <thead>
                <tr className="bg-gray-100">
                  <th className="px-4 py-3 font-semibold">صورة المنتج</th>
                  <th className="px-4 py-3 font-semibold">اسم المنتج</th>
                  <th className="px-4 py-3 font-semibold">السعر</th>
                  <th className="px-4 py-3 font-semibold">نوع الرحلة</th>
                  <th className="px-4 py-3 font-semibold">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id} className="border-b">
                    <td className="px-4 py-3">
                      <img
                        src={
                          product.images?.[0]?.url ||
                          "https://via.placeholder.com/40"
                        }
                        alt={product.name}
                        className="object-cover w-10 h-10 rounded-md"
                      />
                    </td>
                    <td className="px-4 py-3">{product.name}</td>
                    <td className="px-4 py-3">{product.price} ريال</td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-1 text-xs rounded-full ${getTripTypeClasses(product.tripType)}`}
                      >
                        {getTripTypeDisplayName(product.tripType)}
                      </span>
                    </td>

                    <td className="px-4 py-3 space-x-4 space-x-reverse">
                      <div className="flex items-center gap-4">
                        <button
                          className="text-blue-600 cursor-pointer hover:underline"
                          onClick={() => handleEdit(product)}
                          disabled={actionLoading}
                        >
                          تعديل
                        </button>
                        <button
                          className="text-red-600 cursor-pointer hover:underline"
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
                    <p className="text-lg font-bold text-[#0c8a4d] mt-1">
                      {product.price} ريال
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t">
                  <span
                    className={`px-3 py-1 text-xs rounded-full ${getTripTypeClasses(product.tripType)}`}
                  >
                    {getTripTypeDisplayName(product.tripType)}
                  </span>
                  <div className="flex items-center gap-4">
                    <button
                      className="text-blue-600 cursor-pointer hover:underline"
                      onClick={() => handleEdit(product)}
                      disabled={actionLoading}
                    >
                      تعديل
                    </button>
                    <button
                      className="text-red-600 cursor-pointer hover:underline"
                      onClick={() => handleDelete(product)}
                      disabled={actionLoading}
                    >
                      حذف
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40">
          <div className=" bg-white rounded-lg shadow-lg p-8 w-full max-w-2xl relative overflow-y-auto max-h-[90vh]">
            <button
              className="absolute text-2xl text-gray-500 cursor-pointer top-2 left-2 hover:text-gray-700"
              onClick={() => setShowForm(false)}
            >
              &times;
            </button>
            <h2 className="text-xl font-bold mb-4 text-[#0c8a4d]">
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
