import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import {
  collection,
  getDocs,
  doc,
  setDoc,
  query,
  orderBy,
} from "firebase/firestore";
import { db } from "../firebase/config";
import { FaChevronDown, FaChevronUp } from "react-icons/fa";

const AdminAddTeamGroup = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    memberIds: [],
  });
  const [permissions, setPermissions] = useState({
    fullAccess: false,
    home: {
      home: false,
    },
    orders: {
      orders: false,
      abandoned_carts: false,
      market_customer_data: false,
    },
    products: {
      view_products: false,
      add_products: false,
      edit_delete_products: false,
      view_quantity_log: false,
      import_products: false,
      export_products: false,
      manage_categories: false,
      manage_filter_settings: false,
      manage_recycle_bin: false,
    },
    customers: {
      view_customers: false,
      add_customers: false,
      edit_customers: false,
      import_customers: false,
      export_customers: false,
      delete_customers: false,
    },
    marketing: {
      view: false,
      campaigns: false,
      affiliate: false,
      loyalty: false,
    },
  });
  const [expandedSections, setExpandedSections] = useState({});
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadMembers();
  }, []);

  const loadMembers = async () => {
    try {
      const membersQuery = query(
        collection(db, "workTeamMembers"),
        orderBy("createdAt", "desc")
      );
      const snapshot = await getDocs(membersQuery);
      const membersData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setMembers(membersData);
    } catch (error) {
      console.error("Error loading members:", error);
    }
  };

  const toggleSection = (section) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const handleFullAccessChange = (checked) => {
    // Build new permissions object with all permissions set to checked value
    const newPermissions = {
      fullAccess: checked,
      home: {
        home: checked,
      },
      orders: {
        orders: checked,
        abandoned_carts: checked,
        market_customer_data: checked,
      },
      products: {
        view_products: checked,
        add_products: checked,
        edit_delete_products: checked,
        view_quantity_log: checked,
        import_products: checked,
        export_products: checked,
        manage_categories: checked,
        manage_filter_settings: checked,
        manage_recycle_bin: checked,
      },
      customers: {
        view_customers: checked,
        add_customers: checked,
        edit_customers: checked,
        import_customers: checked,
        export_customers: checked,
        delete_customers: checked,
      },
      marketing: {
        view: checked,
        campaigns: checked,
        affiliate: checked,
        loyalty: checked,
      },
    };
    setPermissions(newPermissions);
  };

  const handlePermissionChange = (category, permission, checked) => {
    setPermissions((prev) => ({
      ...prev,
      [category]: {
        ...prev[category],
        [permission]: checked,
      },
    }));
  };

  const handleMemberChange = (memberId, checked) => {
    setFormData((prev) => {
      if (checked) {
        return {
          ...prev,
          memberIds: [...prev.memberIds, memberId],
        };
      } else {
        return {
          ...prev,
          memberIds: prev.memberIds.filter((id) => id !== memberId),
        };
      }
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Validate form
      if (!formData.name) {
        setError("يرجى إدخال اسم المجموعة");
        setLoading(false);
        return;
      }

      // Create group document
      const groupData = {
        name: formData.name,
        memberIds: formData.memberIds,
        permissions,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const docRef = doc(collection(db, "workTeamGroups"));
      await setDoc(docRef, groupData);

      // Update members to include groupId
      if (formData.memberIds.length > 0) {
        const updatePromises = formData.memberIds.map(async (memberId) => {
          const memberRef = doc(db, "workTeamMembers", memberId);
          const member = members.find((m) => m.id === memberId);
          if (member) {
            await setDoc(
              memberRef,
              {
                ...member,
                groupId: docRef.id,
                groupName: formData.name,
                updatedAt: new Date().toISOString(),
              },
              { merge: true }
            );
          }
        });
        await Promise.all(updatePromises);
      }

      alert("تم إضافة المجموعة بنجاح");
      navigate("/admin/work-team");
    } catch (error) {
      console.error("Error adding group:", error);
      setError("حدث خطأ أثناء إضافة المجموعة");
    } finally {
      setLoading(false);
    }
  };

  const permissionCategories = [
    {
      id: "home",
      label: "الرئيسية",
      permissions: [{ id: "home", label: "الرئيسية" }],
    },
    {
      id: "orders",
      label: "الطلبات",
      permissions: [
        { id: "orders", label: "الطلبات" },
        { id: "abandoned_carts", label: "السلات المتروكة" },
        { id: "market_customer_data", label: "عرض بيانات عملاء السوق" },
      ],
    },
    {
      id: "products",
      label: "المنتجات",
      permissions: [
        { id: "view_products", label: "عرض المنتجات" },
        { id: "add_products", label: "إضافة المنتجات" },
        { id: "edit_delete_products", label: "تعديل / حذف معلومات المنتجات" },
        { id: "view_quantity_log", label: "عرض سجل تعديل كميات المنتجات" },
        { id: "import_products", label: "استيراد" },
        { id: "export_products", label: "تصدير" },
        { id: "manage_categories", label: "إدارة تصنيفات المنتجات" },
        {
          id: "manage_filter_settings",
          label: "إدارة إعدادات معايير تصفية المنتجات",
        },
        { id: "manage_recycle_bin", label: "إدارة سلة المحذوفات" },
      ],
    },
    {
      id: "customers",
      label: "العملاء",
      permissions: [
        { id: "view_customers", label: "عرض العملاء" },
        { id: "add_customers", label: "إضافة العملاء" },
        { id: "edit_customers", label: "تعديل على العملاء" },
        { id: "import_customers", label: "استيراد" },
        { id: "export_customers", label: "تصدير" },
        { id: "delete_customers", label: "حذف العملاء" },
      ],
    },
    {
      id: "marketing",
      label: "التسويق",
      permissions: [
        { id: "view", label: "عرض" },
        { id: "campaigns", label: "إدارة الحملات" },
        { id: "affiliate", label: "التسويق بالعمولة" },
        { id: "loyalty", label: "برنامج الولاء" },
      ],
    },
  ];

  return (
    <AdminLayout>
      <div
        className="container mx-auto px-4 py-6"
        style={{ fontFamily: "'Cairo', sans-serif" }}
      >
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-2">
            إنشاء مجموعة جديدة
          </h1>
          <div className="flex items-center text-sm text-gray-600">
            <Link
              to="/admin/dashboard"
              className="hover:text-[hsl(173,100%,25%)]"
            >
              <svg
                className="w-4 h-4 inline-block ml-1"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                />
              </svg>
              الإعدادات
            </Link>
            <span className="mx-2">/</span>
            <Link
              to="/admin/work-team"
              className="hover:text-[hsl(173,100%,25%)]"
            >
              فريق العمل
            </Link>
            <span className="mx-2">/</span>
            <span>إنشاء مجموعة جديدة</span>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 text-red-600 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Right Panel - Group Data */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-[hsl(173,100%,25%)] mb-6 text-center">
                بيانات المجموعة
              </h2>

              <div className="space-y-4">
                {/* Group Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    اسم المجموعة
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="مثال: اسم المجموعة"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                    required
                  />
                </div>

                {/* Members */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    الأعضاء
                  </label>
                  <div className="border border-gray-300 rounded-lg p-3 max-h-64 overflow-y-auto">
                    {members.length === 0 ? (
                      <p className="text-sm text-gray-500 text-center py-4">
                        لا يوجد أعضاء متاحين
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {members.map((member) => (
                          <label
                            key={member.id}
                            className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 p-2 rounded"
                          >
                            <input
                              type="checkbox"
                              checked={formData.memberIds.includes(member.id)}
                              onChange={(e) =>
                                handleMemberChange(member.id, e.target.checked)
                              }
                              className="w-4 h-4 text-[hsl(173,100%,25%)] border-gray-300 rounded focus:ring-[hsl(173,100%,25%)]"
                            />
                            <span className="text-sm text-gray-700">
                              {member.name} ({member.email})
                            </span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                  {formData.memberIds.length > 0 && (
                    <p className="mt-2 text-sm text-gray-500">
                      تم اختيار {formData.memberIds.length} عضو
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Left Panel - Permissions */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-[hsl(173,100%,25%)] mb-2">
                الصلاحيات
              </h2>
              <p className="text-sm text-gray-600 mb-6">
                تحكم بصلاحيات فريق العمل وقم بتخصيصها
              </p>

              {/* Full Access Checkbox */}
              <div className="mb-6 pb-6 border-b border-gray-200">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={permissions.fullAccess}
                    onChange={(e) => handleFullAccessChange(e.target.checked)}
                    className="w-5 h-5 text-[hsl(173,100%,25%)] border-gray-300 rounded focus:ring-[hsl(173,100%,25%)]"
                  />
                  <span className="text-sm font-medium text-gray-700">
                    إعطاء صلاحيات كاملة
                  </span>
                </label>
              </div>

              {/* Permission Categories */}
              <div className="space-y-2 max-h-[600px] overflow-y-auto">
                {permissionCategories.map((category) => {
                  const isExpanded = expandedSections[category.id];
                  const categoryPermissions = permissions[category.id] || {};
                  const checkedCount = Object.values(
                    categoryPermissions
                  ).filter((v) => v === true).length;
                  const allChecked =
                    category.permissions.length > 0 &&
                    checkedCount === category.permissions.length;

                  return (
                    <div
                      key={category.id}
                      className="border border-gray-200 rounded-lg p-3"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3 flex-1">
                          <button
                            type="button"
                            onClick={() => toggleSection(category.id)}
                            className="text-[hsl(173,100%,25%)] hover:text-[hsl(173,100%,20%)]"
                          >
                            {isExpanded ? <FaChevronUp /> : <FaChevronDown />}
                          </button>
                          <label className="flex items-center gap-3 cursor-pointer flex-1">
                            <input
                              type="checkbox"
                              checked={allChecked}
                              onChange={(e) => {
                                category.permissions.forEach((perm) => {
                                  handlePermissionChange(
                                    category.id,
                                    perm.id,
                                    e.target.checked
                                  );
                                });
                              }}
                              className="w-5 h-5 text-[hsl(173,100%,25%)] border-gray-300 rounded focus:ring-[hsl(173,100%,25%)]"
                            />
                            <span className="text-sm font-medium text-gray-700">
                              {category.label}
                            </span>
                            {checkedCount > 0 && (
                              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                                {checkedCount} صلاحيات
                              </span>
                            )}
                          </label>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="mt-3 pr-8 space-y-2">
                          {category.permissions.map((permission) => (
                            <label
                              key={permission.id}
                              className="flex items-center gap-3 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={
                                  categoryPermissions[permission.id] || false
                                }
                                onChange={(e) =>
                                  handlePermissionChange(
                                    category.id,
                                    permission.id,
                                    e.target.checked
                                  )
                                }
                                className="w-4 h-4 text-[hsl(173,100%,25%)] border-gray-300 rounded focus:ring-[hsl(173,100%,25%)]"
                              />
                              <span className="text-sm text-gray-600">
                                {permission.label}
                              </span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="mt-6 flex justify-end gap-4">
            <button
              type="button"
              onClick={() => navigate("/admin/work-team")}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-[hsl(173,100%,25%)] text-white rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? "جاري الحفظ..." : "حفظ"}
            </button>
          </div>
        </form>
      </div>
    </AdminLayout>
  );
};

export default AdminAddTeamGroup;
