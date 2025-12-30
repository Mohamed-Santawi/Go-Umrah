import React, { useState, useEffect, useMemo } from "react";
import Header from "../components/Header";

import ProductCard from "../components/ProductCard";
import StoreProductModal from "../components/StoreProductModal";
import Hero from "../components/Hero";
import storeHero from "../assets/islamic/store_hero.jpg";
import { collection, getDoc, doc } from "firebase/firestore";
import { db } from "../firebase/config";
import {
  FaTshirt,
  FaSuitcase,
  FaBook,
  FaGift,
  FaMobileAlt,
  FaTags,
  FaRegQuestionCircle,
} from "react-icons/fa";
import { Link } from "react-router-dom";
import { getStoreCategories } from "../services/storeCategoriesApi";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
const Store = () => {
  const [filters, setFilters] = useState({
    category: "all",
    priceRange: "all",
    sortBy: "popularity",
  });

  const [categories, setCategories] = useState([]);
  const [searchResults, setSearchResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [showProductModal, setShowProductModal] = useState(false);

  // Discount code states
  const [discountCode, setDiscountCode] = useState("");
  const [discountInfo, setDiscountInfo] = useState(null);
  const [discountError, setDiscountError] = useState("");

  // Helper function to calculate discounted price
  const calculateDiscountedPrice = (originalPrice) => {
    if (!discountInfo || !originalPrice) return originalPrice;

    const price = Number(originalPrice);
    if (isNaN(price)) return originalPrice;

    if (discountInfo.type === "percent") {
      const discountValue = Number(discountInfo.value);
      return Math.round((price * (100 - discountValue)) / 100);
    } else if (discountInfo.type === "fixed") {
      const discountValue = Number(discountInfo.value);
      return Math.max(0, price - discountValue);
    }
    return originalPrice;
  };

  // Get discount props for ProductCard - always return a new object to ensure React detects changes
  const getDiscountProps = useMemo(() => {
    console.log("getDiscountProps called with discountInfo:", discountInfo);

    if (!discountInfo || discountInfo.value === undefined || discountInfo.value === null) {
      console.log("getDiscountProps: Returning empty object - no discountInfo or value");
      // Return a new object each time to ensure React detects the change
      return { hasDiscount: false };
    }

    // Ensure discountValue is a valid number
    const discountValue = Number(discountInfo.value);
    console.log("getDiscountProps: discountValue parsed:", discountValue, "isNaN:", isNaN(discountValue));

    if (isNaN(discountValue) || discountValue <= 0) {
      console.log("getDiscountProps: Returning empty object - invalid discountValue");
      return { hasDiscount: false };
    }

    const props = {
      hasDiscount: true,
      discountType: discountInfo.type === "percent" ? "percentage" : "amount",
      discountValue: discountValue, // Pass as number
    };

    console.log("getDiscountProps: Returning props:", props);
    // Always return a new object to ensure React detects the change
    return { ...props };
  }, [discountInfo]);

  // Check discount code logic
  const checkDiscountCode = async () => {
    setDiscountError("");
    setDiscountInfo(null);
    if (!discountCode.trim()) {
      setDiscountError("يرجى إدخال كود الخصم.");
      return;
    }
    try {
      const docRef = doc(db, "discountCodes", discountCode.trim());
      const docSnap = await getDoc(docRef);
      if (!docSnap.exists()) {
        setDiscountError("كود الخصم غير صحيح أو منتهي.");
        return;
      }
      const data = docSnap.data();
      // Handle both old format (single category string) and new format (array)
      const codeCategories = data.categories && Array.isArray(data.categories)
        ? data.categories
        : data.category
        ? [data.category]
        : [];

      if (!codeCategories.includes("المتجر")) {
        const categoryList = codeCategories.length > 0
          ? codeCategories.join(" و ")
          : "";
        setDiscountError(
          categoryList
            ? `هذا الكود مخصص لـ ${categoryList} فقط ولا يعمل في صفحة المتجر.`
            : "هذا الكود لا يعمل في صفحة المتجر."
        );
        return;
      }
      setDiscountInfo(data);
      console.log("Discount code validated, discountInfo set:", data);
    } catch {
      setDiscountError("حدث خطأ أثناء التحقق من الكود.");
    }
  };

  const initialCategories = [
    {
      id: 1,
      icon: "tshirt",
      title: "ملابس الإحرام",
      description: "ملابس إحرام للرجال والنساء بأفضل الخامات",
      link: "/ihram-clothing",
      products: [
        {
          id: 1,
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
          id: 2,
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
          id: 3,
          image: "/img/islamic/ihram_premium.jpg",
          title: "طقم إحرام فاخر",
          description: "طقم إحرام فاخر يشمل ثوبين وحزام وحقيبة تخزين",
          price: 150,
          rating: 5,
        },
      ],
    },
    {
      id: 2,
      icon: "suitcase",
      title: "إكسسوارات",
      description: "إكسسوارات وأدوات ضرورية لرحلة العمرة",
      link: "/accessories",
      products: [
        {
          id: 1,
          image: "/img/islamic/prayer_rug.jpg",
          title: "سجادة صلاة فاخرة",
          description:
            "سجادة صلاة فاخرة مصنوعة من أجود أنواع القطن، خفيفة الوزن وسهلة الحمل",
          price: 60,
          rating: 4.5,
        },
        {
          id: 2,
          image: "/img/islamic/prayer_beads.jpg",
          title: "مسبحة خشبية فاخرة",
          description: "مسبحة خشبية فاخرة مصنوعة يدوياً من خشب الزيتون",
          price: 45,
          rating: 4,
          badge: "جديد",
          badgeType: "new",
        },
        {
          id: 3,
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
      id: 3,
      icon: "book",
      title: "كتب ومطبوعات",
      description: "كتب ومطبوعات دينية وأدعية للعمرة والحج",
      link: "/books",
      products: [
        {
          id: 1,
          image: "/img/islamic/umrah_guide.jpg",
          title: "دليل العمرة المصور",
          description: "دليل شامل ومصور لمناسك العمرة خطوة بخطوة",
          price: 35,
          rating: 5,
          badge: "الأكثر مبيعاً",
          badgeType: "bestseller",
        },
        {
          id: 2,
          image: "/img/islamic/quran.jpg",
          title: "مصحف مدينة (حجم متوسط)",
          description: "مصحف مدينة بحجم متوسط، طباعة واضحة وجودة عالية",
          price: 25,
          rating: 5,
        },
        {
          id: 3,
          image: "/img/islamic/dua_book.jpg",
          title: "كتاب الأدعية والأذكار",
          description: "كتاب شامل للأدعية والأذكار اليومية وأدعية العمرة والحج",
          price: 30,
          rating: 4.5,
        },
      ],
    },
    {
      id: 4,
      icon: "gift",
      title: "هدايا وتذكارات",
      description: "هدايا وتذكارات من الحرمين الشريفين",
      link: "/gifts",
      products: [],
    },
    {
      id: 5,
      icon: "mobile",
      title: "إلكترونيات",
      description: "أجهزة إلكترونية وملحقاتها لرحلة العمرة",
      link: "/electronics",
      products: [],
    },
    {
      id: 6,
      icon: "tags",
      title: "عروض خاصة",
      description: "منتجات بخصومات خاصة لفترة محدودة",
      link: "/special-offers",
      products: [],
    },
  ];

  const iconOptions = [
    {
      value: "tshirt",
      label: "ملابس الإحرام",
      icon: <FaTshirt className="text-3xl text-[hsl(173,100%,25%)]" />,
    },
    {
      value: "suitcase",
      label: "إكسسوارات",
      icon: <FaSuitcase className="text-3xl text-[hsl(173,100%,25%)]" />,
    },
    {
      value: "book",
      label: "كتب ومطبوعات",
      icon: <FaBook className="text-3xl text-[hsl(173,100%,25%)]" />,
    },
    {
      value: "gift",
      label: "هدايا وتذكارات",
      icon: <FaGift className="text-3xl text-[hsl(173,100%,25%)]" />,
    },
    {
      value: "mobile",
      label: "إلكترونيات",
      icon: <FaMobileAlt className="text-3xl text-[hsl(173,100%,25%)]" />,
    },
    {
      value: "tags",
      label: "عروض خاصة",
      icon: <FaTags className="text-3xl text-[hsl(173,100%,25%)]" />,
    },
  ];

  // Fetch categories from Firestore
  useEffect(() => {
    const fetchCategories = async () => {
      setLoading(true);
      const cats = await getStoreCategories();
      setCategories(cats.length ? cats : initialCategories);
      setLoading(false);
    };
    fetchCategories();
  }, []);

  const handleFilterChange = (e) => {
    setFilters({
      ...filters,
      [e.target.name]: e.target.value,
    });
  };

  const handleSearch = (e) => {
    e.preventDefault();
    let filteredCategories = categories;
    let filteredProducts = [];
    if (filters.category !== "all") {
      filteredCategories = categories.filter(
        (cat) =>
          cat.link.replace("/", "") === filters.category ||
          cat.title.includes(filters.category) ||
          cat.icon === filters.category
      );
    }
    filteredCategories.forEach((cat) => {
      let prods = cat.products || [];
      if (filters.priceRange !== "all") {
        prods = prods.filter((p) => {
          const price = Number(p.price);
          if (filters.priceRange === "0-50") return price >= 0 && price <= 50;
          if (filters.priceRange === "50-100")
            return price > 50 && price <= 100;
          if (filters.priceRange === "100-200")
            return price > 100 && price <= 200;
          if (filters.priceRange === "200+") return price > 200;
          return true;
        });
      }
      filteredProducts.push(...prods.map((p) => ({ ...p, category: cat })));
    });
    // Sorting
    if (filters.sortBy === "price-asc") {
      filteredProducts.sort((a, b) => a.price - b.price);
    } else if (filters.sortBy === "price-desc") {
      filteredProducts.sort((a, b) => b.price - a.price);
    } else if (filters.sortBy === "popularity") {
      filteredProducts.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    } // else newest: keep as is
    setSearchResults({
      categories: filteredCategories,
      products: filteredProducts,
    });
  };

  const displayedCategories = searchResults
    ? searchResults.categories
    : categories;

  const getCategoryProducts = (cat) => {
    if (!searchResults) return cat.products || [];
    return searchResults.products.filter((p) => p.category.id === cat.id);
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 pt-16 md:pt-10">
        <Header />
        <div className="text-center py-20 text-gray-500 text-xl">
          جاري التحميل...
        </div>
      </main>
    );
  }

  return (
    <>
      <Helmet>
        <title>Store | Go Umrah</title>
        <meta
          name="description"
          content="Shop Umrah essentials and gifts at the Go Umrah store."
        />
      </Helmet>
      <Header />
      <main className="min-h-screen bg-gray-50 pt-16 md:pt-10">
        {/* Hero Section */}

        {/* Filter Section */}
        <motion.section
          initial={{ opacity: 0, y: 100, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            duration: 1.5,
            ease: [0.43, 0.13, 0.23, 0.96], // Custom easing curve for smoother motion
            delay: 0.3, // Add a slight delay for better effect
            opacity: { duration: 2 }, // Fade in takes longer
            scale: { duration: 1.8 }, // Scale animation is slower
          }}
          className="py-8 sm:py-12"
        >
          <div className="container mx-auto px-4">
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl sm:text-2xl text-[hsl(173,100%,25%)] font-semibold mb-6">
                ابحث عن المنتجات
              </h2>
              <form onSubmit={handleSearch}>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {/* ...existing code for category, price, sort... */}
                  <div>
                    <label
                      htmlFor="product-category"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      الفئة
                    </label>
                    <select
                      id="product-category"
                      name="category"
                      value={filters.category}
                      onChange={handleFilterChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2"
                    >
                      <option value="all">جميع الفئات</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.link.replace("/", "")}>
                          {cat.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="price-range"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      نطاق السعر
                    </label>
                    <select
                      id="price-range"
                      name="priceRange"
                      value={filters.priceRange}
                      onChange={handleFilterChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2"
                    >
                      <option value="all">جميع الأسعار</option>
                      <option value="0-50">0 - 50 ريال</option>
                      <option value="50-100">50 - 100 ريال</option>
                      <option value="100-200">100 - 200 ريال</option>
                      <option value="200+">أكثر من 200 ريال</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="sort-by"
                      className="block text-sm font-medium text-gray-700 mb-2"
                    >
                      ترتيب حسب
                    </label>
                    <select
                      id="sort-by"
                      name="sortBy"
                      value={filters.sortBy}
                      onChange={handleFilterChange}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2"
                    >
                      <option value="popularity">الأكثر شعبية</option>
                      <option value="price-asc">
                        السعر: من الأقل إلى الأعلى
                      </option>
                      <option value="price-desc">
                        السعر: من الأعلى إلى الأقل
                      </option>
                      <option value="newest">الأحدث</option>
                    </select>
                  </div>
                  {/* Discount code input */}
                  <div className="lg:col-span-1 w-full min-w-[120px] max-w-[300px] flex flex-col justify-end h-full">
                    <label className="text-sm font-medium text-gray-700 block mb-2 text-right lg:mb-0">
                      كود الخصم
                    </label>
                    <div className="relative flex items-center h-full">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="24"
                        height="24"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400"
                      >
                        <line x1="19" x2="5" y1="5" y2="19"></line>
                        <circle cx="6.5" cy="6.5" r="2.5"></circle>
                        <circle cx="17.5" cy="17.5" r="2.5"></circle>
                      </svg>
                      <input
                        type="text"
                        className="flex h-[48px] w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(173,100%,25%)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 pr-10 text-right shadow-sm"
                        placeholder="ادخل كود الخصم..."
                        value={discountCode}
                        onChange={(e) => setDiscountCode(e.target.value)}
                      />
                      <button
                        type="button"
                        className="absolute cursor-pointer left-3 top-1/2 -translate-y-1/2 bg-[hsl(173,100%,25%)] text-white px-3 py-1 rounded text-xs hover:bg-[hsl(173,100%,20%)] shadow"
                        onClick={checkDiscountCode}
                      >
                        تحقق
                      </button>
                    </div>
                    <div style={{ minHeight: "0px" }} className="w-full">
                      {discountError && (
                        <div className="text-red-500 text-sm mt-1 absolute">
                          {discountError}
                        </div>
                      )}
                      {discountInfo && (
                        <div className="text-[hsl(173,100%,25%)] text-sm absolute">
                          تم تطبيق الخصم:{" "}
                          {discountInfo.type === "percent"
                            ? `${discountInfo.value}%`
                            : `${discountInfo.value} ريال`}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full bg-[hsl(173,100%,25%)] cursor-pointer  text-white py-2 px-4 rounded-md hover:bg-[hsl(173,100%,35%)] transition-colors duration-300"
                    >
                      بحث
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        </motion.section>

        {/* Categories Section */}
        <motion.section
          initial={{ opacity: 0, y: 100, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            duration: 1.5,
            ease: [0.43, 0.13, 0.23, 0.96], // Custom easing curve for smoother motion
            delay: 0.3, // Add a slight delay for better effect
            opacity: { duration: 2 }, // Fade in takes longer
            scale: { duration: 1.8 }, // Scale animation is slower
          }}
          className="py-8 sm:py-12"
        >
          <div className="container mx-auto px-4">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl text-[hsl(173,100%,25%)] font-bold mb-5 section-title relative inline-block">
                فئات المنتجات
                <span className="absolute bottom-[-14px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
              </h2>
              <p className="text-gray-500 section-subtitle">
                تصفح منتجاتنا حسب الفئة
              </p>
            </div>
            <div className="row grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedCategories.map((category) => (
                <div key={category.id} className="col-md-4 mb-4">
                  <div className="category-card bg-white rounded-lg shadow-md p-6 text-center hover:shadow-lg transition-shadow duration-300">
                    <div className="category-icon mb-4 flex justify-center">
                      {category.customIcon ? (
                        <i
                          className={`fa ${category.customIcon} text-3xl text-[hsl(173,100%,25%)]`}
                        ></i>
                      ) : category.image ? (
                        <img
                          src={category.image}
                          alt={category.title}
                          className="object-cover w-12 h-12 rounded-md"
                        />
                      ) : iconOptions.find(
                          (opt) => opt.value === category.icon
                        ) ? (
                        iconOptions.find((opt) => opt.value === category.icon)
                          .icon
                      ) : (
                        <FaRegQuestionCircle className="text-3xl text-gray-300" />
                      )}
                    </div>
                    <h3 className="text-xl font-semibold mb-2 text-[hsl(173,100%,25%)]">
                      {category.title}
                    </h3>
                    <p className="text-gray-500 mb-4">{category.description}</p>
                    <Link
                      to={`/store/category/${category.id}`}
                      className="btn btn-outline-primary mt-3 inline-block px-4 py-2 border-2 border-[hsl(173,100%,25%)] text-[hsl(173,100%,25%)] rounded-md hover:bg-[hsl(173,100%,25%)] hover:text-white transition-colors duration-300"
                    >
                      عرض المنتجات
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* Category Products Sections */}
        {displayedCategories.map((category) => (
          <motion.section
            initial={{ opacity: 0, y: 100, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              duration: 1.5,
              ease: [0.43, 0.13, 0.23, 0.96], // Custom easing curve for smoother motion
              delay: 0.3, // Add a slight delay for better effect
              opacity: { duration: 2 }, // Fade in takes longer
              scale: { duration: 1.8 }, // Scale animation is slower
            }}
            key={category.id}
            className="py-10 bg-gray-50 border-b border-gray-200"
            id={category.link?.replace("#", "")}
          >
            <div className="container mx-auto px-4">
              <div className="text-center mb-8">
                <h2 className="text-2xl text-[hsl(173,100%,25%)] sm:text-3xl font-bold mb-5 section-title relative inline-block">
                  {category.title}
                  <span className="absolute bottom-[-14px] left-1/2 transform -translate-x-1/2 w-20 h-[3px] bg-[hsl(45,85%,60%)]"></span>
                </h2>
                {category.sectionSubtitle && (
                  <p className="text-gray-500 section-subtitle">
                    {category.sectionSubtitle}
                  </p>
                )}
              </div>
              <div className="row grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {getCategoryProducts(category).length > 0 ? (
                  getCategoryProducts(category)
                    .slice(0, 3)
                    .map((product) => (
                      <div key={product.id} className="col-md-4 mb-4">
                        <ProductCard
                          key={`${product.id}-${discountInfo?.value || 'no-discount'}`}
                          id={product.id}
                          image={product.image}
                          title={product.title}
                          description={product.description}
                          price={product.price}
                          originalPrice={product.originalPrice}
                          rating={product.rating}
                          badge={product.badge}
                          badgeType={product.badgeType}
                          isStoreProduct={true}
                          hasDiscount={getDiscountProps.hasDiscount}
                          discountType={getDiscountProps.discountType}
                          discountValue={getDiscountProps.discountValue}
                          onClick={() => {
                            setSelectedProduct(product);
                            setSelectedCategory(category);
                            setShowProductModal(true);
                          }}
                        />
                      </div>
                    ))
                ) : (
                  <div className="col-span-3 text-center text-gray-400">
                    لا توجد منتجات بعد
                  </div>
                )}
              </div>
              {getCategoryProducts(category).length > 3 && (
                <div className="text-center mt-6">
                  <Link
                    to={`/store/category/${category.id}`}
                    className="btn btn-outline-primary inline-block px-6 py-2 border-2 border-[hsl(173,100%,25%)] text-[hsl(173,100%,25%)] rounded-md hover:bg-[hsl(173,100%,25%)] hover:text-white transition-colors duration-300"
                  >
                    عرض المزيد من {category.title}
                  </Link>
                </div>
              )}
            </div>
          </motion.section>
        ))}

        {/* Product Modal */}
        {showProductModal && selectedProduct && (
          <StoreProductModal
            product={selectedProduct}
            category={selectedCategory}
            discountInfo={discountInfo}
            onClose={() => {
              setShowProductModal(false);
              setSelectedProduct(null);
              setSelectedCategory(null);
            }}
          />
        )}
      </main>
    </>
  );
};

export default Store;
