import React, { useState, useEffect } from "react";
import AdminLayout from "../components/AdminLayout";
import {
  FaTshirt,
  FaSuitcase,
  FaBook,
  FaGift,
  FaMobileAlt,
  FaTags,
  FaRegQuestionCircle,
} from "react-icons/fa";
import ProductCard from "../components/ProductCard";
import ImageUploader from "../components/ImageUploader";
import {
  getStoreCategories,
  setStoreCategory,
  deleteStoreCategory,
} from "../services/storeCategoriesApi";

const iconOptions = [
  {
    value: "tshirt",
    label: "ملابس الإحرام",
    icon: <FaTshirt className="text-2xl text-[hsl(173,100%,25%)]" />,
  },
  {
    value: "suitcase",
    label: "إكسسوارات",
    icon: <FaSuitcase className="text-2xl text-[hsl(173,100%,25%)]" />,
  },
  {
    value: "book",
    label: "كتب ومطبوعات",
    icon: <FaBook className="text-2xl text-[hsl(173,100%,25%)]" />,
  },
  {
    value: "gift",
    label: "هدايا وتذكارات",
    icon: <FaGift className="text-2xl text-[hsl(173,100%,25%)]" />,
  },
  {
    value: "mobile",
    label: "إلكترونيات",
    icon: <FaMobileAlt className="text-2xl text-[hsl(173,100%,25%)]" />,
  },
  {
    value: "tags",
    label: "عروض خاصة",
    icon: <FaTags className="text-2xl text-[hsl(173,100%,25%)]" />,
  },
];

const defaultCategories = [
  {
    icon: "tshirt",
    title: "ملابس الإحرام",
    description: "ملابس إحرام للرجال والنساء بأفضل الخامات",
    link: "#ihram-clothing",
    sectionTitle: "ملابس الإحرام",
    sectionSubtitle: "ملابس إحرام عالية الجودة للرجال والنساء",
    products: [
      {
        image: "/img/islamic/ihram_men.jpg",
        title: "ثوب إحرام للرجال",
        description:
          "ثوب إحرام للرجال من القطن عالي الجودة، مريح وسهل الارتداء",
        price: 80,
        rating: 4.5,
        badge: "الأكثر مبيعاً",
        badgeType: "bestseller",
      },
      {
        image: "/img/islamic/ihram_women.jpg",
        title: "ملابس إحرام للنساء",
        description: "ملابس إحرام للنساء من القطن عالي الجودة، مريحة وعملية",
        price: 102,
        originalPrice: 120,
        rating: 4,
        badge: "خصم 15%",
        badgeType: "discount",
      },
      {
        image: "/img/islamic/ihram_premium.jpg",
        title: "طقم إحرام فاخر",
        description: "طقم إحرام فاخر يشمل ثوبين وحزام وحقيبة تخزين",
        price: 150,
        rating: 5,
      },
    ],
  },
  {
    icon: "suitcase",
    title: "إكسسوارات",
    description: "إكسسوارات وأدوات ضرورية لرحلة العمرة",
    link: "#accessories",
    sectionTitle: "إكسسوارات",
    sectionSubtitle: "إكسسوارات وأدوات ضرورية لرحلة العمرة",
    products: [
      {
        image: "/img/islamic/prayer_rug.jpg",
        title: "سجادة صلاة فاخرة",
        description:
          "سجادة صلاة فاخرة مصنوعة من أجود أنواع القطن، خفيفة الوزن وسهلة الحمل",
        price: 60,
        rating: 4.5,
      },
      {
        image: "/img/islamic/prayer_beads.jpg",
        title: "مسبحة خشبية فاخرة",
        description: "مسبحة خشبية فاخرة مصنوعة يدوياً من خشب الزيتون",
        price: 45,
        rating: 4,
        badge: "جديد",
        badgeType: "new",
      },
      {
        image: "/img/islamic/travel_bag.jpg",
        title: "حقيبة سفر للعمرة",
        description:
          "حقيبة سفر عملية مصممة خصيصاً لرحلات العمرة، مقاومة للماء ومتينة",
        price: 120,
        rating: 5,
      },
    ],
  },
  {
    icon: "book",
    title: "كتب ومطبوعات",
    description: "كتب ومطبوعات دينية وأدعية للعمرة والحج",
    link: "#books",
    sectionTitle: "كتب ومطبوعات",
    sectionSubtitle: "كتب ومطبوعات دينية وأدعية للعمرة والحج",
    products: [
      {
        image: "/img/islamic/umrah_guide.jpg",
        title: "دليل العمرة المصور",
        description: "دليل شامل ومصور لمناسك العمرة خطوة بخطوة",
        price: 35,
        rating: 5,
        badge: "الأكثر مبيعاً",
        badgeType: "bestseller",
      },
      {
        image: "/img/islamic/quran.jpg",
        title: "مصحف مدينة (حجم متوسط)",
        description: "مصحف مدينة بحجم متوسط، طباعة واضحة وجودة عالية",
        price: 25,
        rating: 5,
      },
      {
        image: "/img/islamic/dua_book.jpg",
        title: "كتاب الأدعية والأذكار",
        description: "كتاب شامل للأدعية والأذكار اليومية وأدعية العمرة والحج",
        price: 30,
        rating: 4.5,
      },
    ],
  },
];

const AdminStoreDashboard = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newCategory, setNewCategory] = useState({
    title: "",
    description: "",
    link: "",
  });
  const [editingCategoryId, setEditingCategoryId] = useState(null);
  const [editingProduct, setEditingProduct] = useState({});
  const [newProduct, setNewProduct] = useState({
    title: "",
    description: "",
    price: "",
    shippingPrice: "", // سعر الشحن
    image: "",
    rating: 0,
    badge: "",
    badgeType: "",
    link: "",
    colors: [],
    sizes: [],
    customTextEnabled: false,
    colorDisplayMethod: "baseImage", // "baseImage" or "multipleImages"
    colorImages: {}, // Object mapping color names to image URLs
  });
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");

  // Fetch categories from Firestore
  const fetchAndSeed = async () => {
    setLoading(true);
    const cats = await getStoreCategories();
    if (cats.length) {
      setCategories(cats);
    } else {
      // Seed Firestore with defaultCategories
      for (const cat of defaultCategories) {
        const catWithoutId = { ...cat };
        delete catWithoutId.id;
        catWithoutId.products = (catWithoutId.products || []).map((p) => ({
          ...p,
          id: p.id ? String(p.id) : String(Date.now() + Math.random()),
        }));
        await setStoreCategory(catWithoutId);
      }
      const seeded = await getStoreCategories();
      setCategories(seeded);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchAndSeed();
  }, []);

  // Category CRUD
  const handleAddCategory = async (e) => {
    e.preventDefault();
    setError("");
    // Validation: require name, and at least one of icon, customIcon, or image
    if (!newCategory.title) {
      setError("يجب إدخال اسم الفئة.");
      return;
    }
    if (!newCategory.icon && !newCategory.customIcon && !newCategory.image) {
      setError("يجب اختيار أيقونة افتراضية أو إدخال أيقونة مخصصة أو رفع صورة.");
      return;
    }
    try {
      const categoryData = { ...newCategory };
      delete categoryData.id;
      await setStoreCategory({
        ...categoryData,
        products: [],
      });
      setToast("تمت إضافة الفئة بنجاح!");
      fetchAndSeed();
      setNewCategory({
        title: "",
        description: "",
        sectionTitle: "",
        sectionSubtitle: "",
        iconType: "default",
        icon: "",
        image: "",
        link: "",
        customIcon: "",
      });
      setEditingCategoryId(null);
    } catch (err) {
      setError("حدث خطأ أثناء حفظ الفئة. حاول مرة أخرى.");
    }
  };

  const handleDeleteCategory = async (id) => {
    await deleteStoreCategory(id);
    fetchAndSeed();
  };

  const handleUpdateCategory = async (e) => {
    e.preventDefault();
    await setStoreCategory({
      ...categories.find((cat) => cat.id === editingCategoryId),
      ...newCategory,
      link: `#${newCategory.title.replace(/\s+/g, "-")}`,
    });
    fetchAndSeed();
    setEditingCategoryId(null);
    setNewCategory({
      title: "",
      description: "",
      sectionTitle: "",
      sectionSubtitle: "",
      iconType: "default",
    });
  };

  // Product CRUD
  const handleAddProduct = async (catId, e) => {
    e.preventDefault();
    if (!newProduct.title) return;
    const cat = categories.find((c) => c.id === catId);
    const updatedCat = {
      ...cat,
      products: [
        ...(cat.products || []),
        {
          ...newProduct,
          id: String(Date.now() + Math.random()),
          price: Number(newProduct.price),
          shippingPrice: newProduct.shippingPrice ? Number(newProduct.shippingPrice) : undefined,
          rating: Number(newProduct.rating),
          // Ensure colorImages is included
          colorImages: newProduct.colorImages || {},
          colorDisplayMethod: newProduct.colorDisplayMethod || "baseImage",
        },
      ],
    };
    await setStoreCategory(updatedCat);
    fetchAndSeed();
    setNewProduct({
      title: "",
      description: "",
      price: "",
      shippingPrice: "",
      image: "",
      rating: 0,
      colors: [],
      sizes: [],
      customTextEnabled: false,
      colorDisplayMethod: "baseImage",
      colorImages: {},
    });
    setEditingProduct({});
  };

  const handleDeleteProduct = async (catId, prodId) => {
    const cat = categories.find((c) => c.id === catId);
    const updatedCat = {
      ...cat,
      products: cat.products.filter((p) => p.id !== prodId),
    };
    await setStoreCategory(updatedCat);
    fetchAndSeed();
  };

  const handleEditProduct = (catId, prod) => {
    setEditingProduct({ ...prod, catId });
  };

  const handleUpdateProduct = async (catId, prodId, e) => {
    e.preventDefault();
    const cat = categories.find((c) => c.id === catId);
    const updatedCat = {
      ...cat,
      products: cat.products.map((p) =>
        p.id === prodId
          ? {
              ...editingProduct,
              price: Number(editingProduct.price),
              shippingPrice: editingProduct.shippingPrice ? Number(editingProduct.shippingPrice) : undefined,
              rating: Number(editingProduct.rating),
              // Ensure colorImages and colorDisplayMethod are included
              colorImages: editingProduct.colorImages || {},
              colorDisplayMethod: editingProduct.colorDisplayMethod || "baseImage",
            }
          : p
      ),
    };
    await setStoreCategory(updatedCat);
    fetchAndSeed();
    setEditingProduct({});
  };

  function moveCategory(idx, direction) {
    if (
      (direction === -1 && idx === 0) ||
      (direction === 1 && idx === categories.length - 1)
    )
      return;
    const newCats = [...categories];
    const temp = newCats[idx];
    newCats[idx] = newCats[idx + direction];
    newCats[idx + direction] = temp;
    // Update order in Firestore
    newCats.forEach((cat, i) => {
      setStoreCategory({ ...cat, order: i });
    });
    fetchAndSeed();
  }

  function moveProduct(catId, idx, direction) {
    const cat = categories.find((c) => c.id === catId);
    const newProducts = [...cat.products];
    const temp = newProducts[idx];
    newProducts[idx] = newProducts[idx + direction];
    newProducts[idx + direction] = temp;
    setStoreCategory({ ...cat, products: newProducts });
    fetchAndSeed();
  }

  // Toast effect
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(""), 2500);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  if (loading) {
    return (
      <AdminLayout>
        <div className="text-center py-20 text-gray-500 text-xl">
          جاري التحميل...
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <h1 className="text-3xl font-bold mb-6 text-[hsl(173,100%,25%)] text-center">
        إدارة فئات المتجر
      </h1>
      {toast && (
        <div className="fixed bottom-8 right-8 z-50 px-6 py-3 text-white bg-green-500 rounded shadow-lg animate-fade-in">
          {toast}
        </div>
      )}
      {error && (
        <div className="fixed bottom-8 right-8 z-50 px-6 py-3 text-white bg-red-500 rounded shadow-lg animate-fade-in">
          {error}
        </div>
      )}
      <section className="mb-12">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold border-b-4 border-[hsl(173,100%,25%)] pb-2">
            قائمة الفئات
          </h2>
          <button
            onClick={() => setEditingCategoryId("add")}
            className="bg-[hsl(173,100%,25%)] text-white px-4 py-2 rounded cursor-pointer hover:bg-[hsl(173,100%,25%)]/90 transition-colors duration-300"
          >
            إضافة فئة
          </button>
        </div>
        <div className="bg-white rounded-lg shadow-md p-4">
          <table className="w-full text-right">
            <thead>
              <tr className="bg-gray-100">
                <th className="px-2 py-3 font-semibold w-20">الترتيب</th>
                <th className="px-2 py-3 font-semibold w-20">صورة/أيقونة</th>
                <th className="px-2 py-3 font-semibold w-40">الاسم</th>
                <th className="px-2 py-3 font-semibold max-w-[180px]">الوصف</th>
                <th className="px-2 py-3 font-semibold w-32">إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat, idx) => (
                <tr key={cat.id || cat.title} className="border-b align-top">
                  <td className="px-2 py-3">
                    <div className="flex flex-col gap-1">
                      <button
                        disabled={idx === 0}
                        onClick={() => moveCategory(idx, -1)}
                        className="bg-gray-200 cursor-pointer text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50"
                      >
                        ↑
                      </button>
                      <span className="text-center font-semibold">
                        {idx + 1}
                      </span>
                      <button
                        disabled={idx === categories.length - 1}
                        onClick={() => moveCategory(idx, 1)}
                        className="bg-gray-200 cursor-pointer text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50"
                      >
                        ↓
                      </button>
                    </div>
                  </td>
                  <td className="px-2 py-3">
                    {cat.customIcon ? (
                      <i
                        className={`fa ${cat.customIcon} text-2xl text-[hsl(173,100%,25%)]`}
                      ></i>
                    ) : cat.image ? (
                      <img
                        alt={cat.title}
                        className="object-cover w-10 h-10 rounded-md"
                        src={cat.image}
                      />
                    ) : (
                      iconOptions.find((opt) => opt.value === cat.icon)
                        ?.icon || (
                        <FaRegQuestionCircle className="text-2xl text-gray-400" />
                      )
                    )}
                  </td>
                  <td className="px-2 py-3">{cat.title}</td>
                  <td className="px-2 py-3 max-w-[180px] whitespace-normal break-words">
                    {cat.description}
                  </td>
                  <td className="px-2 py-3">
                    <div className="flex flex-col gap-2">
                      <button
                        onClick={() => {
                          setEditingCategoryId(cat.id);
                          setNewCategory(cat);
                        }}
                        className="bg-yellow-400 cursor-pointer text-white px-3 py-1 rounded hover:bg-yellow-500"
                      >
                        تعديل
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="bg-red-500 cursor-pointer text-white px-3 py-1 rounded hover:bg-red-600"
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
        {(editingCategoryId || editingCategoryId === "add") && (
          <form
            onSubmit={
              editingCategoryId === "add"
                ? handleAddCategory
                : handleUpdateCategory
            }
            className="bg-white rounded-lg shadow-md p-6 max-w-xl mx-auto mt-8"
          >
            <h3 className="text-lg font-semibold mb-4">
              {editingCategoryId === "add" ? "إضافة فئة جديدة" : "تعديل الفئة"}
            </h3>
            <div className="mb-3">
              <label className="block mb-1">الأيقونة الافتراضية</label>
              <select
                className="w-full px-3 py-2 border rounded mb-2"
                value={newCategory.icon || ""}
                onChange={(e) =>
                  setNewCategory({ ...newCategory, icon: e.target.value })
                }
              >
                <option value="">بدون أيقونة افتراضية</option>
                {iconOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <div className="mb-2">
                معاينة:{" "}
                {
                  iconOptions.find(
                    (opt) => opt.value === (newCategory.icon || "")
                  )?.icon
                }
              </div>
              <label className="block mb-1">
                أيقونة مخصصة (FontAwesome class مثل fa-mosque أو SVG)
              </label>
              <input
                type="text"
                className="w-full px-3 py-2 border rounded mb-2"
                placeholder="مثال: fa-mosque أو SVG"
                value={newCategory.customIcon || ""}
                onChange={(e) =>
                  setNewCategory({ ...newCategory, customIcon: e.target.value })
                }
              />
              {newCategory.customIcon && (
                <div className="mb-2 flex items-center gap-2">
                  <i
                    className={`fa ${newCategory.customIcon} text-2xl text-[hsl(173,100%,25%)]`}
                  ></i>
                  <span>معاينة الأيقونة المخصصة</span>
                </div>
              )}
              <label className="block mb-1">صورة مخصصة</label>
              <ImageUploader
                images={newCategory.image ? [{ url: newCategory.image }] : []}
                onUpload={(e) => {
                  const file = e.target.files[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = (ev) => {
                    setNewCategory((prev) => ({
                      ...prev,
                      image: ev.target.result,
                    }));
                  };
                  reader.readAsDataURL(file);
                }}
                onRemove={() =>
                  setNewCategory((prev) => ({ ...prev, image: "" }))
                }
                multiple={false}
                label="اضغط أو اسحب صورة هنا للرفع"
              />
              <label className="block mb-1">اسم الفئة</label>
              <input
                type="text"
                className="w-full px-3 py-2 border rounded mb-2"
                placeholder="اسم الفئة"
                value={newCategory.title}
                onChange={(e) =>
                  setNewCategory({ ...newCategory, title: e.target.value })
                }
              />
              <label className="block mb-1">وصف الفئة</label>
              <input
                type="text"
                className="w-full px-3 py-2 border rounded mb-2"
                placeholder="وصف الفئة"
                value={newCategory.description}
                onChange={(e) =>
                  setNewCategory({
                    ...newCategory,
                    description: e.target.value,
                  })
                }
              />
            </div>
            <div className="flex gap-5">
              <button
                type="submit"
                className="bg-[hsl(173,100%,25%)] text-white px-6 py-2 rounded cursor-pointer hover:bg-[hsl(173,100%,25%)]/90 transition-all duration-300"
              >
                {editingCategoryId === "add" ? "إضافة" : "تحديث"}
              </button>
              <button
                type="button"
                className="ml-4 text-gray-600 cursor-pointer hover:text-gray-800 transition-all duration-300"
                onClick={() => {
                  setEditingCategoryId(null);
                  setNewCategory({
                    title: "",
                    description: "",
                    sectionTitle: "",
                    sectionSubtitle: "",
                    icon: "",
                    image: "",
                    link: "",
                    customIcon: "",
                    iconType: "default",
                  });
                }}
              >
                إلغاء
              </button>
            </div>
          </form>
        )}
      </section>
      {/* Product Management for each category (forms only, not product cards) */}
      {categories.map((cat) => (
        <section key={cat.id || cat.title} className="mb-16">
          <h3 className="text-xl font-bold mb-4 text-[hsl(173,100%,25%)]">
            منتجات {cat.title}
          </h3>
          <div className="bg-white rounded-lg shadow-md p-4 mb-6">
            <table className="w-full text-right">
              <thead>
                <tr className="bg-gray-100">
                  <th className="px-2 py-3 font-semibold w-20">الترتيب</th>
                  <th className="px-2 py-3 font-semibold w-20">صورة/أيقونة</th>
                  <th className="px-2 py-3 font-semibold w-40">الاسم</th>
                  <th className="px-2 py-3 font-semibold max-w-[180px]">
                    الوصف
                  </th>
                  <th className="px-2 py-3 font-semibold w-32">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                {cat.products.map((product, idx) => (
                  <tr
                    key={product.id ? String(product.id) : product.title + idx}
                    className="border-b align-top"
                  >
                    <td className="px-2 py-3">
                      <div className="flex flex-col gap-1">
                        <button
                          disabled={idx === 0}
                          onClick={() => moveProduct(cat.id, idx, -1)}
                          className="bg-gray-200 cursor-pointer text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50"
                        >
                          ↑
                        </button>
                        <span className="text-center font-semibold">
                          {idx + 1}
                        </span>
                        <button
                          disabled={idx === cat.products.length - 1}
                          onClick={() => moveProduct(cat.id, idx, 1)}
                          className="bg-gray-200 cursor-pointer text-gray-600 px-2 py-1 rounded text-xs hover:bg-gray-300 disabled:opacity-50"
                        >
                          ↓
                        </button>
                      </div>
                    </td>
                    <td className="px-2 py-3">
                      {product.image ? (
                        <img
                          alt={product.title}
                          className="object-cover w-10 h-10 rounded-md"
                          src={product.image}
                        />
                      ) : (
                        <span className="text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-2 py-3">{product.title}</td>
                    <td className="px-2 py-3 max-w-[180px] whitespace-normal break-words">
                      {product.description}
                    </td>
                    <td className="px-2 py-3">
                      <div className="flex flex-col gap-2">
                        <button
                          onClick={() => handleEditProduct(cat.id, product)}
                          className="bg-yellow-400 cursor-pointer text-white px-3 py-1 rounded hover:bg-yellow-500"
                        >
                          تعديل
                        </button>
                        <button
                          onClick={() =>
                            handleDeleteProduct(cat.id, product.id)
                          }
                          className="bg-red-500 cursor-pointer text-white px-3 py-1 rounded hover:bg-red-600"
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
          {/* Add/Edit Product Form */}
          {editingProduct.catId === cat.id ? (
            <form
              onSubmit={
                editingProduct.id
                  ? (e) => handleUpdateProduct(cat.id, editingProduct.id, e)
                  : (e) => handleAddProduct(cat.id, e)
              }
              className="bg-white rounded-lg shadow-md p-6 max-w-xl mx-auto mt-8"
            >
              <h4 className="text-lg font-semibold mb-4">
                {editingProduct.id ? "تعديل المنتج" : "إضافة منتج جديد"}
              </h4>
              <div className="mb-3">
                <label className="block mb-1">اسم المنتج</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border rounded mb-2"
                  placeholder="اسم المنتج"
                  value={
                    editingProduct.id ? editingProduct.title : newProduct.title
                  }
                  onChange={(e) =>
                    editingProduct.id
                      ? setEditingProduct({
                          ...editingProduct,
                          title: e.target.value,
                        })
                      : setNewProduct({ ...newProduct, title: e.target.value })
                  }
                />
                <label className="block mb-1">وصف المنتج</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border rounded mb-2"
                  placeholder="وصف المنتج"
                  value={
                    editingProduct.id
                      ? editingProduct.description
                      : newProduct.description
                  }
                  onChange={(e) =>
                    editingProduct.id
                      ? setEditingProduct({
                          ...editingProduct,
                          description: e.target.value,
                        })
                      : setNewProduct({
                          ...newProduct,
                          description: e.target.value,
                        })
                  }
                />
                <label className="block mb-1">رابط صورة المنتج</label>
                <ImageUploader
                  images={
                    editingProduct.id
                      ? editingProduct.image
                        ? [{ url: editingProduct.image }]
                        : []
                      : newProduct.image
                      ? [{ url: newProduct.image }]
                      : []
                  }
                  onUpload={(e) => {
                    const file = e.target.files[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = (ev) => {
                      if (editingProduct.id) {
                        setEditingProduct((prev) => ({
                          ...prev,
                          image: ev.target.result,
                        }));
                      } else {
                        setNewProduct((prev) => ({
                          ...prev,
                          image: ev.target.result,
                        }));
                      }
                    };
                    reader.readAsDataURL(file);
                  }}
                  onRemove={() => {
                    if (editingProduct.id) {
                      setEditingProduct((prev) => ({ ...prev, image: "" }));
                    } else {
                      setNewProduct((prev) => ({ ...prev, image: "" }));
                    }
                  }}
                  multiple={false}
                  label="اضغط أو اسحب صورة هنا للرفع"
                />
                <label className="block mb-1">السعر</label>
                <input
                  type="number"
                  className="w-full px-3 py-2 border rounded mb-2"
                  placeholder="السعر"
                  value={
                    editingProduct.id ? editingProduct.price : newProduct.price
                  }
                  onChange={(e) =>
                    editingProduct.id
                      ? setEditingProduct({
                          ...editingProduct,
                          price: e.target.value,
                        })
                      : setNewProduct({ ...newProduct, price: e.target.value })
                  }
                />
                <label className="block mb-1">سعر الشحن (اختياري)</label>
                <input
                  type="number"
                  className="w-full px-3 py-2 border rounded mb-2"
                  placeholder="سعر الشحن"
                  value={
                    editingProduct.id
                      ? editingProduct.shippingPrice || ""
                      : newProduct.shippingPrice || ""
                  }
                  onChange={(e) =>
                    editingProduct.id
                      ? setEditingProduct({
                          ...editingProduct,
                          shippingPrice: e.target.value,
                        })
                      : setNewProduct({
                          ...newProduct,
                          shippingPrice: e.target.value,
                        })
                  }
                />
                <p className="text-xs text-gray-500 mb-2">
                  إذا لم يتم تحديد سعر الشحن، سيتم استخدام السعر الافتراضي (20 ريال)
                </p>
                <label className="block mb-1">التقييم (0-5)</label>
                <input
                  type="number"
                  className="w-full px-3 py-2 border rounded mb-2"
                  placeholder="التقييم (0-5)"
                  value={
                    editingProduct.id
                      ? editingProduct.rating
                      : newProduct.rating
                  }
                  onChange={(e) =>
                    editingProduct.id
                      ? setEditingProduct({
                          ...editingProduct,
                          rating: e.target.value,
                        })
                      : setNewProduct({ ...newProduct, rating: e.target.value })
                  }
                />
                <label className="block mb-1">شارة المنتج (اختياري)</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border rounded mb-2"
                  placeholder="شارة المنتج (اختياري)"
                  value={
                    editingProduct.id
                      ? editingProduct.badge || ""
                      : newProduct.badge || ""
                  }
                  onChange={(e) =>
                    editingProduct.id
                      ? setEditingProduct({
                          ...editingProduct,
                          badge: e.target.value,
                        })
                      : setNewProduct({ ...newProduct, badge: e.target.value })
                  }
                />
                <label className="block mb-1">نوع الشارة (اختياري)</label>
                <input
                  type="text"
                  className="w-full px-3 py-2 border rounded mb-2"
                  placeholder="نوع الشارة (اختياري)"
                  value={
                    editingProduct.id
                      ? editingProduct.badgeType || ""
                      : newProduct.badgeType || ""
                  }
                  onChange={(e) =>
                    editingProduct.id
                      ? setEditingProduct({
                          ...editingProduct,
                          badgeType: e.target.value,
                        })
                      : setNewProduct({
                          ...newProduct,
                          badgeType: e.target.value,
                        })
                  }
                />

                {/* Colors Field */}
                <div className="mb-4">
                  <label className="block mb-2 font-semibold">الألوان المتاحة</label>
                  <div className="space-y-2">
                    {(editingProduct.id
                      ? (Array.isArray(editingProduct.colors) ? editingProduct.colors : [])
                      : (Array.isArray(newProduct.colors) ? newProduct.colors : [])
                    ).map((color, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          type="text"
                          className="flex-1 px-3 py-2 border rounded"
                          placeholder="اسم اللون"
                          value={color}
                          onChange={(e) => {
                            const colors = editingProduct.id
                              ? [...(editingProduct.colors || [])]
                              : [...(newProduct.colors || [])];
                            colors[index] = e.target.value;
                            if (editingProduct.id) {
                              setEditingProduct({
                                ...editingProduct,
                                colors: colors,
                              });
                            } else {
                              setNewProduct({ ...newProduct, colors: colors });
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const colors = editingProduct.id
                              ? [...(editingProduct.colors || [])]
                              : [...(newProduct.colors || [])];
                            colors.splice(index, 1);
                            if (editingProduct.id) {
                              setEditingProduct({
                                ...editingProduct,
                                colors: colors,
                              });
                            } else {
                              setNewProduct({ ...newProduct, colors: colors });
                            }
                          }}
                          className="px-3 py-2 bg-red-500 text-white rounded hover:bg-red-600 cursor-pointer"
                        >
                          حذف
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const colors = editingProduct.id
                          ? [...(editingProduct.colors || [])]
                          : [...(newProduct.colors || [])];
                        colors.push("");
                        if (editingProduct.id) {
                          setEditingProduct({
                            ...editingProduct,
                            colors: colors,
                          });
                        } else {
                          setNewProduct({ ...newProduct, colors: colors });
                        }
                      }}
                      className="w-full px-4 py-2 bg-[hsl(173,100%,25%)] text-white rounded hover:bg-[hsl(173,100%,35%)] cursor-pointer"
                    >
                      إضافة لون
                    </button>
                  </div>
                </div>

                {/* Sizes Field */}
                <div className="mb-4">
                  <label className="block mb-2 font-semibold">المقاسات المتاحة (اختياري)</label>
                  <div className="space-y-2">
                    {(editingProduct.id
                      ? (Array.isArray(editingProduct.sizes) ? editingProduct.sizes : [])
                      : (Array.isArray(newProduct.sizes) ? newProduct.sizes : [])
                    ).map((size, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          type="text"
                          className="flex-1 px-3 py-2 border rounded"
                          placeholder="اسم المقاس"
                          value={size}
                          onChange={(e) => {
                            const sizes = editingProduct.id
                              ? [...(editingProduct.sizes || [])]
                              : [...(newProduct.sizes || [])];
                            sizes[index] = e.target.value;
                            if (editingProduct.id) {
                              setEditingProduct({
                                ...editingProduct,
                                sizes: sizes,
                              });
                            } else {
                              setNewProduct({ ...newProduct, sizes: sizes });
                            }
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const sizes = editingProduct.id
                              ? [...(editingProduct.sizes || [])]
                              : [...(newProduct.sizes || [])];
                            sizes.splice(index, 1);
                            if (editingProduct.id) {
                              setEditingProduct({
                                ...editingProduct,
                                sizes: sizes,
                              });
                            } else {
                              setNewProduct({ ...newProduct, sizes: sizes });
                            }
                          }}
                          className="px-3 py-2 bg-red-500 text-white rounded hover:bg-red-600 cursor-pointer"
                        >
                          حذف
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const sizes = editingProduct.id
                          ? [...(editingProduct.sizes || [])]
                          : [...(newProduct.sizes || [])];
                        sizes.push("");
                        if (editingProduct.id) {
                          setEditingProduct({
                            ...editingProduct,
                            sizes: sizes,
                          });
                        } else {
                          setNewProduct({ ...newProduct, sizes: sizes });
                        }
                      }}
                      className="w-full px-4 py-2 bg-[hsl(173,100%,25%)] text-white rounded hover:bg-[hsl(173,100%,35%)] cursor-pointer"
                    >
                      إضافة مقاس
                    </button>
                  </div>
                </div>

                {/* Color Display Method */}
                <div className="mb-4">
                  <label className="block mb-2 font-semibold">
                    طريقة عرض الألوان
                  </label>
                  <select
                    value={
                      editingProduct.id
                        ? editingProduct.colorDisplayMethod || "baseImage"
                        : newProduct.colorDisplayMethod || "baseImage"
                    }
                    onChange={(e) =>
                      editingProduct.id
                        ? setEditingProduct({
                            ...editingProduct,
                            colorDisplayMethod: e.target.value,
                          })
                        : setNewProduct({
                            ...newProduct,
                            colorDisplayMethod: e.target.value,
                          })
                    }
                    className="w-full px-3 py-2 border rounded mb-2"
                  >
                    <option value="baseImage">
                      استخدام صورة أساسية مع تغيير الألوان تلقائياً
                    </option>
                    <option value="multipleImages">
                      استخدام صور منفصلة لكل لون
                    </option>
                  </select>
                  <p className="text-xs text-gray-500">
                    اختر طريقة عرض الألوان: صورة أساسية واحدة مع تغيير الألوان، أو
                    صور منفصلة لكل لون
                  </p>
                </div>

                {/* Color Images (only show if multipleImages is selected) */}
                {(editingProduct.id
                  ? editingProduct.colorDisplayMethod === "multipleImages"
                  : newProduct.colorDisplayMethod === "multipleImages") && (
                  <div className="mb-4">
                    <label className="block mb-2 font-semibold">
                      صور الألوان (صورة لكل لون)
                    </label>
                    <div className="space-y-3">
                      {(editingProduct.id
                        ? Array.isArray(editingProduct.colors)
                          ? editingProduct.colors
                          : []
                        : Array.isArray(newProduct.colors)
                        ? newProduct.colors
                        : []
                      )
                        .filter((color) => color && color.trim() !== "")
                        .map((color, index) => (
                          <div key={index} className="border rounded-lg p-3">
                            <label className="block mb-2 text-sm font-medium">
                              صورة للون: {color}
                            </label>
                            <ImageUploader
                              images={
                                (editingProduct.id
                                  ? editingProduct.colorImages?.[color]
                                  : newProduct.colorImages?.[color])
                                  ? [
                                      {
                                        url:
                                          editingProduct.id
                                            ? editingProduct.colorImages[color]
                                            : newProduct.colorImages[color],
                                      },
                                    ]
                                  : []
                              }
                              onUpload={(e) => {
                                const file = e.target.files[0];
                                if (!file) return;
                                const reader = new FileReader();
                                reader.onload = (ev) => {
                                  const colorImages = editingProduct.id
                                    ? { ...(editingProduct.colorImages || {}) }
                                    : { ...(newProduct.colorImages || {}) };
                                  colorImages[color] = ev.target.result;
                                  if (editingProduct.id) {
                                    setEditingProduct({
                                      ...editingProduct,
                                      colorImages: colorImages,
                                    });
                                  } else {
                                    setNewProduct({
                                      ...newProduct,
                                      colorImages: colorImages,
                                    });
                                  }
                                };
                                reader.readAsDataURL(file);
                              }}
                              onRemove={() => {
                                const colorImages = editingProduct.id
                                  ? { ...(editingProduct.colorImages || {}) }
                                  : { ...(newProduct.colorImages || {}) };
                                delete colorImages[color];
                                if (editingProduct.id) {
                                  setEditingProduct({
                                    ...editingProduct,
                                    colorImages: colorImages,
                                  });
                                } else {
                                  setNewProduct({
                                    ...newProduct,
                                    colorImages: colorImages,
                                  });
                                }
                              }}
                              multiple={false}
                              label={`اضغط أو اسحب صورة للون ${color} هنا`}
                            />
                          </div>
                        ))}
                      {((editingProduct.id
                        ? Array.isArray(editingProduct.colors)
                          ? editingProduct.colors
                          : []
                        : Array.isArray(newProduct.colors)
                        ? newProduct.colors
                        : []
                      ).filter((color) => color && color.trim() !== "").length ===
                        0 && (
                        <p className="text-sm text-gray-500">
                          يرجى إضافة الألوان أولاً لإضافة صور لكل لون
                        </p>
                      ))}
                    </div>
                  </div>
                )}

                {/* Custom Text Enabled */}
                <div className="flex items-center gap-2 mb-2">
                  <input
                    type="checkbox"
                    id="customTextEnabled"
                    checked={
                      editingProduct.id
                        ? editingProduct.customTextEnabled || false
                        : newProduct.customTextEnabled || false
                    }
                    onChange={(e) =>
                      editingProduct.id
                        ? setEditingProduct({
                            ...editingProduct,
                            customTextEnabled: e.target.checked,
                          })
                        : setNewProduct({
                            ...newProduct,
                            customTextEnabled: e.target.checked,
                          })
                    }
                    className="w-4 h-4"
                  />
                  <label htmlFor="customTextEnabled" className="text-sm">
                    السماح للعميل بإضافة نص مخصص على المنتج (مثل القميص)
                  </label>
                </div>
              </div>
              <div className="flex gap-5">
                <button
                  type="submit"
                  className="bg-[hsl(173,100%,25%)] text-white px-6 py-2 rounded cursor-pointer hover:bg-[hsl(173,100%,25%)]/90 transition-all duration-300"
                >
                  {editingProduct.id ? "تحديث" : "إضافة"}
                </button>
                {editingProduct.id && (
                  <button
                    type="button"
                    className="ml-4 text-gray-600 cursor-pointer"
                    onClick={() => setEditingProduct({})}
                  >
                    إلغاء
                  </button>
                )}
              </div>
            </form>
          ) : (
            <button
              onClick={() => setEditingProduct({ catId: cat.id })}
              className="bg-[hsl(173,100%,25%)] text-white px-4 py-2 rounded"
            >
              إضافة منتج جديد
            </button>
          )}
        </section>
      ))}
    </AdminLayout>
  );
};

export default AdminStoreDashboard;
