import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth, db, storage } from "../firebase/config";
import { collection, getDocs, deleteDoc, doc } from "firebase/firestore";
import { ref, deleteObject } from "firebase/storage";
import AdminProductStepperForm from "./AdminProductStepperForm";

const ADMIN_EMAIL = "taw3iaaa@gmail.com";

const AdminProducts = () => {
  const [showForm, setShowForm] = useState(false);
  const [formMode, setFormMode] = useState("add");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const navigate = useNavigate();

  // Auth check
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!user || user.email !== ADMIN_EMAIL) {
        navigate("/admin/login");
      }
    });
    return () => unsubscribe();
  }, [navigate]);

  // Fetch products
  const fetchProducts = async () => {
    setLoading(true);
    setError("");
    try {
      const snap = await getDocs(collection(db, "products"));
      const list = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      setProducts(list);
    } catch (err) {
      setError("فشل تحميل المنتجات.");
    }
    setLoading(false);
  };
  useEffect(() => {
    fetchProducts();
  }, []);

  // Add product
  const handleAdd = () => {
    setFormMode("add");
    setShowForm(true);
  };

  // Edit product
  const handleEdit = () => {
    setFormMode("edit");
    // Integration for edit mode can be added here if needed
    setShowForm(true);
  };

  // Delete product (and images)
  const handleDelete = async (product) => {
    if (!window.confirm("هل أنت متأكد من حذف هذا المنتج؟")) return;
    setActionLoading(true);
    setError("");
    try {
      // Delete images from storage
      if (product.images && product.images.length > 0) {
        await Promise.all(
          product.images.map((img) =>
            img.ref ? deleteObject(ref(storage, img.ref)) : Promise.resolve()
          )
        );
      }
      // Delete from Firestore
      await deleteDoc(doc(db, "products", product.id));
      await fetchProducts();
    } catch (err) {
      setError("فشل حذف المنتج.");
    }
    setActionLoading(false);
  };

  // After save (add/edit)
  const handleFormSave = () => {
    setShowForm(false);
    fetchProducts();
  };

  return (
    <div className="min-h-screen flex bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-white shadow-lg flex flex-col min-h-screen">
        <div className="p-6 border-b">
          <h2 className="text-2xl font-bold text-[#0c8a4d]">لوحة التحكم</h2>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <a
            href="/admin/dashboard"
            className="block py-2 px-4 rounded hover:bg-gray-100"
          >
            الرئيسية
          </a>
          <a
            href="/admin/products"
            className="block py-2 px-4 rounded hover:bg-gray-100 font-semibold text-[#0c8a4d]"
          >
            المنتجات
          </a>
          <a href="#" className="block py-2 px-4 rounded hover:bg-gray-100">
            الطلبات
          </a>
          <a href="#" className="block py-2 px-4 rounded hover:bg-gray-100">
            العملاء
          </a>
          <a href="#" className="block py-2 px-4 rounded hover:bg-gray-100">
            الإعدادات
          </a>
        </nav>
        <div className="p-4 border-t">
          <button className="w-full bg-red-500 text-white py-2 rounded hover:bg-red-600 transition">
            تسجيل الخروج
          </button>
        </div>
      </aside>
      {/* Main Content */}
      <main className="flex-1 p-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold text-[#0c8a4d]">المنتجات</h1>
          <button
            className="bg-[#0c8a4d] text-white px-6 py-2 rounded-md hover:bg-green-800 transition-colors"
            onClick={handleAdd}
          >
            إضافة منتج
          </button>
        </div>
        {loading ? (
          <div className="text-center text-gray-500">جاري التحميل...</div>
        ) : error ? (
          <div className="text-center text-red-600">{error}</div>
        ) : products.length === 0 ? (
          <div className="text-center text-gray-500">لا توجد منتجات بعد.</div>
        ) : (
          <div className="bg-white rounded-lg shadow overflow-x-auto">
            <table className="min-w-full text-right">
              <thead>
                <tr className="bg-gray-100">
                  <th className="py-3 px-4 font-semibold">اسم المنتج</th>
                  <th className="py-3 px-4 font-semibold">السعر</th>
                  <th className="py-3 px-4 font-semibold">الحالة</th>
                  <th className="py-3 px-4 font-semibold">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id} className="border-b">
                    <td className="py-3 px-4">{product.name}</td>
                    <td className="py-3 px-4">{product.price} ريال</td>
                    <td className="py-3 px-4">
                      <span
                        className={
                          product.status === "active"
                            ? "text-green-600"
                            : "text-gray-400"
                        }
                      >
                        {product.status === "active" ? "نشط" : "غير نشط"}
                      </span>
                    </td>
                    <td className="py-3 px-4 space-x-2 space-x-reverse">
                      <button
                        className="text-blue-600 hover:underline"
                        onClick={handleEdit}
                        disabled={actionLoading}
                      >
                        تعديل
                      </button>
                      <button
                        className="text-red-600 hover:underline"
                        onClick={() => handleDelete(product)}
                        disabled={actionLoading}
                      >
                        حذف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {/* Add/Edit Product Form Modal */}
        {showForm && (
          <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg shadow-lg p-8 w-full max-w-2xl relative overflow-y-auto max-h-[90vh]">
              <button
                className="absolute top-2 left-2 text-gray-500 hover:text-gray-700 text-2xl"
                onClick={() => setShowForm(false)}
              >
                &times;
              </button>
              <h2 className="text-xl font-bold mb-4 text-[#0c8a4d]">
                {formMode === "add" ? "إضافة منتج جديد" : "تعديل المنتج"}
              </h2>
              <AdminProductStepperForm
                onClose={() => setShowForm(false)}
                onSave={handleFormSave}
                // For edit mode, integration can be added here if needed
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminProducts;
