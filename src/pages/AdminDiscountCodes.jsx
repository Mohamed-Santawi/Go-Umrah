import React, { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  setDoc,
} from "firebase/firestore";
import { db } from "../firebase/config";
import AdminLayout from "../components/AdminLayout";

const AdminDiscountCodes = () => {
  const [codes, setCodes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([
    "الفنادق",
    "الطيران",
    "المتجر",
  ]);
  const [newCategory, setNewCategory] = useState("");
  const [form, setForm] = useState({
    code: "",
    type: "percent",
    value: "",
    category: "الفنادق",
  });
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchCodes = async () => {
    setLoading(true);
    const snap = await getDocs(collection(db, "discountCodes"));
    setCodes(snap.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    setLoading(false);
  };

  useEffect(() => {
    fetchCodes();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    if (categories.includes(newCategory.trim())) return;
    setCategories((prev) => [...prev, newCategory.trim()]);
    setForm((f) => ({ ...f, category: newCategory.trim() }));
    setNewCategory("");
  };

  const handleDeleteCategory = (cat) => {
    if (form.category === cat) {
      // If deleting the currently selected category, switch to first available
      const newCats = categories.filter((c) => c !== cat);
      setCategories(newCats);
      setForm((f) => ({ ...f, category: newCats[0] || "" }));
    } else {
      setCategories((prev) => prev.filter((c) => c !== cat));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    if (!form.code || !form.value || !form.category) {
      setError("جميع الحقول مطلوبة");
      return;
    }
    try {
      if (editingId) {
        await updateDoc(doc(db, "discountCodes", editingId), {
          type: form.type,
          value: Number(form.value),
          category: form.category,
        });
        setSuccess("تم تحديث الكود بنجاح");
      } else {
        await setDoc(doc(db, "discountCodes", form.code), {
          type: form.type,
          value: Number(form.value),
          category: form.category,
        });
        setSuccess("تمت إضافة الكود بنجاح");
      }
      setForm({
        code: "",
        type: "percent",
        value: "",
        category: categories[0],
      });
      setEditingId(null);
      fetchCodes();
    } catch {
      setError("حدث خطأ. حاول مرة أخرى");
    }
  };

  const handleEdit = (code) => {
    setForm({
      code: code.id,
      type: code.type,
      value: code.value,
      category: code.category || categories[0],
    });
    setEditingId(code.id);
  };

  const handleDelete = async (id) => {
    if (!window.confirm("هل أنت متأكد من حذف الكود؟")) return;
    await deleteDoc(doc(db, "discountCodes", id));
    fetchCodes();
  };

  return (
    <AdminLayout>
      <div className="max-w-2xl mx-auto bg-white p-6 rounded-lg shadow">
        <h1 className="text-2xl font-bold mb-6 text-[hsl(173,100%,25%)]">
          إدارة أكواد الخصم
        </h1>
        <form onSubmit={handleSubmit} className="mb-8 space-y-4">
          <div>
            <label className="block mb-1 font-medium">كود الخصم</label>
            <input
              name="code"
              value={form.code}
              onChange={handleChange}
              className="w-full p-2 border rounded"
              disabled={!!editingId}
            />
          </div>
          <div>
            <label className="block mb-1 font-medium">نوع الخصم</label>
            <select
              name="type"
              value={form.type}
              onChange={handleChange}
              className="w-full p-2 border rounded"
            >
              <option value="percent">نسبة مئوية (%)</option>
              <option value="fixed">مبلغ ثابت (ريال)</option>
            </select>
          </div>
          <div>
            <label className="block mb-1 font-medium">القسم</label>
            <div className="flex gap-2 items-center flex-wrap">
              <select
                name="category"
                value={form.category}
                onChange={handleChange}
                className="w-full p-2 border rounded max-w-[200px]"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="إضافة قسم جديد"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="p-2 border rounded"
              />
              <button
                type="button"
                onClick={handleAddCategory}
                className="bg-gray-200 px-3 py-1 rounded cursor-pointer hover:bg-gray-300"
              >
                إضافة
              </button>
              {/* List categories with delete buttons */}
              <div className="flex gap-2 flex-wrap mt-2">
                {categories.map((cat) => (
                  <span
                    key={cat}
                    className="flex items-center bg-gray-100 px-2 py-1 rounded text-sm"
                  >
                    {cat}
                    <button
                      type="button"
                      className="ml-1 text-red-500 hover:text-red-700 cursor-pointer"
                      onClick={() => handleDeleteCategory(cat)}
                      disabled={categories.length === 1}
                      title={
                        categories.length === 1
                          ? "لا يمكن حذف آخر قسم"
                          : "حذف القسم"
                      }
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div>
            <label className="block mb-1 font-medium">قيمة الخصم</label>
            <input
              name="value"
              type="number"
              value={form.value}
              onChange={handleChange}
              className="w-full p-2 border rounded"
            />
          </div>
          <button
            type="submit"
            className="bg-[hsl(173,100%,25%)]  text-white px-6 py-2 rounded hover:bg-[hsl(173,100%,30%)] cursor-pointer"
          >
            {editingId ? "تحديث الكود" : "إضافة كود"}
          </button>
          {editingId && (
            <button
              type="button"
              className="ml-4 text-gray-600 underline cursor-pointer"
              onClick={() => {
                setEditingId(null);
                setForm({
                  code: "",
                  type: "percent",
                  value: "",
                  category: categories[0],
                });
              }}
            >
              إلغاء التعديل
            </button>
          )}
          {error && <div className="text-red-500 mt-2">{error}</div>}
          {success && <div className="text-green-600 mt-2">{success}</div>}
        </form>
        <h2 className="text-lg font-bold mb-4">جميع الأكواد</h2>
        {loading ? (
          <div>جاري التحميل...</div>
        ) : (
          <table className="w-full text-right border">
            <thead>
              <tr className="bg-gray-100">
                <th className="p-2">الكود</th>
                <th className="p-2">النوع</th>
                <th className="p-2">القسم</th>
                <th className="p-2">القيمة</th>
                <th className="p-2">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {codes.map((code) => (
                <tr key={code.id} className="border-t">
                  <td className="p-2 font-mono">{code.id}</td>
                  <td className="p-2">
                    {code.type === "percent" ? "نسبة مئوية" : "مبلغ ثابت"}
                  </td>
                  <td className="p-2">{code.category || "-"}</td>
                  <td className="p-2">{code.value}</td>
                  <td className="p-2 space-x-2 space-x-reverse">
                    <div className="flex gap-2">
                      <button
                        className="text-blue-600 underline cursor-pointer"
                        onClick={() => handleEdit(code)}
                      >
                        تعديل
                      </button>
                      <button
                        className="text-red-600 underline cursor-pointer"
                        onClick={() => handleDelete(code.id)}
                      >
                        حذف
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminDiscountCodes;
