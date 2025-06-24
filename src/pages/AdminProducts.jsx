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
  const navigate = useNavigate();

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
      <div className="flex justify-between items-center mb-8">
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
          <div className="bg-white rounded-lg shadow overflow-x-auto hidden md:block">
            <table className="min-w-full text-right">
              <thead>
                <tr className="bg-gray-100">
                  <th className="py-3 px-4 font-semibold">صورة المنتج</th>
                  <th className="py-3 px-4 font-semibold">اسم المنتج</th>
                  <th className="py-3 px-4 font-semibold">السعر</th>
                  <th className="py-3 px-4 font-semibold">نوع الرحلة</th>
                  <th className="py-3 px-4 font-semibold">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id} className="border-b">
                    <td className="py-3 px-4">
                      <img
                        src={
                          product.images?.[0]?.url ||
                          "https://via.placeholder.com/40"
                        }
                        alt={product.name}
                        className="w-10 h-10 rounded-md object-cover"
                      />
                    </td>
                    <td className="py-3 px-4">{product.name}</td>
                    <td className="py-3 px-4">{product.price} ريال</td>
                    <td className="py-3 px-4">
                      <span
                        className={
                          product.tripType === "complete"
                            ? "bg-blue-100 text-blue-700"
                            : product.tripType === "transit"
                            ? "bg-purple-100 text-purple-700"
                            : product.tripType === "flexible"
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-gray-100 text-gray-700"
                        }
                      >
                        {product.tripType === "complete"
                          ? "رحلة كاملة"
                          : product.tripType === "transit"
                          ? "رحلة تحويل"
                          : product.tripType === "flexible"
                          ? "رحلة مرنة"
                          : "غير محدد"}
                      </span>
                    </td>

                    <td className="py-3 px-4 space-x-4 space-x-reverse">
                      <div className="flex items-center gap-4">
                        <button
                          className="cursor-pointer text-blue-600 hover:underline"
                          onClick={() => handleEdit(product)}
                          disabled={actionLoading}
                        >
                          تعديل
                        </button>
                        <button
                          className="cursor-pointer text-red-600 hover:underline"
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
                className="bg-white rounded-lg shadow p-4 space-y-3"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={
                      product.images?.[0]?.url ||
                      "https://via.placeholder.com/60"
                    }
                    alt={product.name}
                    className="w-16 h-16 rounded-md object-cover flex-shrink-0"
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
                <div className="border-t pt-3 flex justify-between items-center">
                  <span
                    className={`px-3 py-1 text-xs rounded-full ${
                      product.tripType === "complete"
                        ? "bg-blue-100 text-blue-700"
                        : product.tripType === "transit"
                        ? "bg-purple-100 text-purple-700"
                        : product.tripType === "flexible"
                        ? "bg-yellow-100 text-yellow-700"
                        : "bg-gray-100 text-gray-700"
                    }`}
                  >
                    {product.tripType === "complete"
                      ? "رحلة كاملة"
                      : product.tripType === "transit"
                      ? "رحلة تحويل"
                      : product.tripType === "flexible"
                      ? "رحلة مرنة"
                      : "غير محدد"}
                  </span>
                  <div className="flex items-center gap-4">
                    <button
                      className="cursor-pointer text-blue-600 hover:underline"
                      onClick={() => handleEdit(product)}
                      disabled={actionLoading}
                    >
                      تعديل
                    </button>
                    <button
                      className="cursor-pointer text-red-600 hover:underline"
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
        <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
          <div className=" bg-white rounded-lg shadow-lg p-8 w-full max-w-2xl relative overflow-y-auto max-h-[90vh]">
            <button
              className="cursor-pointer absolute top-2 left-2 text-gray-500 hover:text-gray-700 text-2xl"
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
