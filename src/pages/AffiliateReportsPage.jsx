import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { collection, query, where, getDocs, orderBy } from "firebase/firestore";
import { db } from "../firebase/config";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { Helmet } from "react-helmet-async";
import { motion } from "framer-motion";
import {
  FaChartLine,
  FaShoppingCart,
  FaDollarSign,
  FaCalendarAlt,
  FaFileAlt,
} from "react-icons/fa";

const AffiliateReportsPage = () => {
  const { code } = useParams();
  const [affiliate, setAffiliate] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [dateRange, setDateRange] = useState({
    fromDate: "",
    toDate: "",
  });

  useEffect(() => {
    if (code) {
      fetchAffiliateData();
    }
  }, [code]);

  useEffect(() => {
    if (affiliate?.id) {
      fetchOrders();
    }
  }, [affiliate, dateRange]);

  const fetchAffiliateData = async () => {
    try {
      setLoading(true);
      setError("");

      // Find affiliate by reportCode
      const affiliatesRef = collection(db, "affiliates");
      const q = query(affiliatesRef, where("reportCode", "==", code));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        setError("رابط التقرير غير صحيح");
        return;
      }

      const affiliateData = snapshot.docs[0].data();
      setAffiliate({
        id: snapshot.docs[0].id,
        ...affiliateData,
      });
    } catch (err) {
      console.error("Error fetching affiliate:", err);
      setError("حدث خطأ في تحميل بيانات المسوق");
    } finally {
      setLoading(false);
    }
  };

  const fetchOrders = async () => {
    try {
      const ordersRef = collection(db, "bookings");
      let q = query(
        ordersRef,
        where("affiliateId", "==", affiliate.id),
        orderBy("createdAt", "desc")
      );

      const snapshot = await getDocs(q);
      let ordersData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));

      // Apply date filter
      if (dateRange.fromDate || dateRange.toDate) {
        ordersData = ordersData.filter((order) => {
          const orderDate = order.createdAt?.toDate
            ? order.createdAt.toDate()
            : new Date(order.createdAt);

          if (dateRange.fromDate) {
            const fromDate = new Date(dateRange.fromDate);
            if (orderDate < fromDate) return false;
          }
          if (dateRange.toDate) {
            const toDate = new Date(dateRange.toDate);
            toDate.setHours(23, 59, 59, 999);
            if (orderDate > toDate) return false;
          }
          return true;
        });
      }

      setOrders(ordersData);
    } catch (err) {
      console.error("Error fetching orders:", err);
    }
  };

  const calculateStats = () => {
    const totalSales = orders.reduce((sum, order) => {
      return sum + (parseFloat(order.totalPrice) || 0);
    }, 0);

    const totalOrders = orders.length;

    // Calculate commission
    const commissionRate = affiliate?.commissionValue || affiliate?.commissionRate || 0;
    let totalCommission = 0;

    if (affiliate?.commissionType === "percentage") {
      totalCommission = totalSales * (commissionRate / 100);
    } else {
      totalCommission = totalOrders * commissionRate;
    }

    return { totalSales, totalOrders, totalCommission };
  };

  const formatDate = (dateString) => {
    if (!dateString) return "غير محدد";
    const date = dateString?.toDate ? dateString.toDate() : new Date(dateString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const formatPrice = (price) => {
    if (!price) return "0.00";
    return parseFloat(price).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const stats = calculateStats();

  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-screen bg-gray-50 pt-24 flex justify-center items-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[hsl(173,100%,25%)]"></div>
        </div>
      </>
    );
  }

  if (error || !affiliate) {
    return (
      <>
        <Header />
        <div className="min-h-screen bg-gray-50 pt-24 flex flex-col justify-center items-center px-4">
          <div className="text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">
              {error || "رابط غير صحيح"}
            </h1>
            <p className="text-gray-600 mb-6">
              يرجى التحقق من الرابط أو الاتصال بالدعم
            </p>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>تقرير التسويق - {affiliate.name}</title>
        <meta
          name="description"
          content={`تقرير أداء المسوق ${affiliate.name}`}
        />
      </Helmet>
      <Header />
      <div className="min-h-screen bg-gray-50 pt-24">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="bg-gradient-to-r from-[hsl(173,100%,25%)] to-[hsl(173,100%,35%)] text-white py-12"
        >
          <div className="container mx-auto px-4">
            <h1 className="text-3xl md:text-4xl font-bold mb-2">
              تقرير أداء التسويق
            </h1>
            <p className="text-xl text-gray-100">
              {affiliate.name}
            </p>
          </div>
        </motion.div>

        <div className="container mx-auto px-4 py-8">
          {/* Date Range Filter */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="bg-white rounded-lg shadow-md p-6 mb-6"
          >
            <h2 className="text-xl font-bold text-gray-800 mb-4">
              فلترة حسب التاريخ
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  من تاريخ
                </label>
                <div className="relative">
                  <FaCalendarAlt className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="date"
                    value={dateRange.fromDate}
                    onChange={(e) =>
                      setDateRange({ ...dateRange, fromDate: e.target.value })
                    }
                    className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent cursor-pointer"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  إلى تاريخ
                </label>
                <div className="relative">
                  <FaCalendarAlt className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
                  <input
                    type="date"
                    value={dateRange.toDate}
                    onChange={(e) =>
                      setDateRange({ ...dateRange, toDate: e.target.value })
                    }
                    className="w-full pr-10 pl-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[hsl(173,100%,25%)] focus:border-transparent cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </motion.div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="bg-white rounded-lg shadow-md p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm text-gray-600">إجمالي العمولة</h3>
                <FaDollarSign className="text-2xl text-[hsl(173,100%,25%)]" />
              </div>
              <p className="text-3xl font-bold text-[hsl(173,100%,25%)]">
                {formatPrice(stats.totalCommission)} SAR
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="bg-white rounded-lg shadow-md p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm text-gray-600">إجمالي المبيعات</h3>
                <FaChartLine className="text-2xl text-[hsl(173,100%,25%)]" />
              </div>
              <p className="text-3xl font-bold text-[hsl(173,100%,25%)]">
                {formatPrice(stats.totalSales)} SAR
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="bg-white rounded-lg shadow-md p-6"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm text-gray-600">عدد الطلبات</h3>
                <FaShoppingCart className="text-2xl text-[hsl(173,100%,25%)]" />
              </div>
              <p className="text-3xl font-bold text-[hsl(173,100%,25%)]">
                {stats.totalOrders}
              </p>
            </motion.div>
          </div>

          {/* Orders Table */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="bg-white rounded-lg shadow-md overflow-hidden"
          >
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <FaFileAlt className="text-[hsl(173,100%,25%)]" />
                الطلبات
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      رقم الطلب
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      التاريخ
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      المبلغ
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      العمولة
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      الحالة
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {orders.length > 0 ? (
                    orders.map((order) => {
                      const orderCommission =
                        affiliate.commissionType === "percentage"
                          ? (parseFloat(order.totalPrice) || 0) *
                            ((affiliate.commissionValue || 0) / 100)
                          : affiliate.commissionValue || 0;

                      return (
                        <tr key={order.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {order.id}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {formatDate(order.createdAt)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {formatPrice(order.totalPrice || 0)} SAR
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-[hsl(173,100%,25%)]">
                            {formatPrice(orderCommission)} SAR
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span
                              className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                                order.status === "completed" ||
                                order.status === "paid"
                                  ? "bg-green-100 text-green-800"
                                  : order.status === "pending"
                                  ? "bg-yellow-100 text-yellow-800"
                                  : "bg-gray-100 text-gray-800"
                              }`}
                            >
                              {order.status === "completed"
                                ? "مكتمل"
                                : order.status === "paid"
                                ? "مدفوع"
                                : order.status === "pending"
                                ? "قيد الانتظار"
                                : order.status || "غير محدد"}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan="5"
                        className="px-6 py-8 text-center text-gray-500"
                      >
                        لا توجد طلبات
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </motion.div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default AffiliateReportsPage;

