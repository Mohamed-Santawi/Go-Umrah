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
  where,
} from "firebase/firestore";
import { db, auth } from "../firebase/config";
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
} from "firebase/auth";
import { getFunctions, httpsCallable } from "firebase/functions";
import { FaChevronDown, FaChevronUp, FaInfoCircle } from "react-icons/fa";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";
import { hasAdminAccess, hasFullAdminAccess } from "../utils/adminAuth";

const AdminAddTeamMember = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    countryCode: "+966",
    phoneNumber: "",
    groupId: "",
    groupName: "",
  });
  const [showPassword, setShowPassword] = useState(false);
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
    storefront: {
      view: false,
      edit: false,
      themes: false,
    },
    marketing: {
      view: false,
      campaigns: false,
      affiliate: false,
      loyalty: false,
    },
    analytics: {
      view: false,
      export: false,
    },
    payments: {
      view: false,
      edit: false,
      status: false,
    },
    wallet: {
      view: false,
      transactions: false,
    },
    shipping: {
      view: false,
      edit: false,
    },
    apps: {
      view: false,
      install: false,
      uninstall: false,
    },
  });
  const [expandedSections, setExpandedSections] = useState({});
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // Check if user is admin before allowing access
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/admin/login");
        return;
      }

      // Log current user for debugging
      console.log("AdminAddTeamMember - Current user:", user.email);
      console.log(
        "AdminAddTeamMember - Is main admin?",
        user.email === "taw3iaaa@gmail.com"
      );

      const hasAccess = await hasAdminAccess(user);
      console.log("AdminAddTeamMember - Has admin access?", hasAccess);

      if (!hasAccess) {
        console.log("AdminAddTeamMember - No access, redirecting to login");
        navigate("/admin/login");
        return;
      }

      // Load groups only if user has admin access
      loadGroups();
    });

    return () => unsubscribe();
  }, [navigate]);

  const loadGroups = async () => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) {
        return;
      }

      // Check if user has fullAccess (main admin or fullAccess team member)
      const hasFullAccess = await hasFullAdminAccess(currentUser);
      if (!hasFullAccess) {
        console.log("Skipping groups load - user does not have fullAccess");
        return;
      }

      const groupsQuery = query(
        collection(db, "workTeamGroups"),
        orderBy("createdAt", "desc")
      );
      const snapshot = await getDocs(groupsQuery);
      const groupsData = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      }));
      setGroups(groupsData);
    } catch (error) {
      console.error("Error loading groups:", error);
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      // Check if current user is admin or has fullAccess before proceeding
      const currentUser = auth.currentUser;
      if (!currentUser) {
        setError("يجب تسجيل الدخول لإضافة أعضاء");
        setLoading(false);
        return;
      }

      // Check if user is main admin or has fullAccess
      const hasFullAccess = await hasFullAdminAccess(currentUser);
      if (!hasFullAccess) {
        setError(
          `يجب تسجيل الدخول كـ admin الرئيسي أو عضو لديه صلاحيات كاملة لإضافة أعضاء. البريد الإلكتروني الحالي: ${
            currentUser?.email || "غير محدد"
          }`
        );
        setLoading(false);
        return;
      }

      // IMPORTANT: After createUserWithEmailAndPassword, Firebase will automatically
      // sign in as the new user. We need to write to Firestore BEFORE that happens
      // OR we need to use Admin SDK (requires backend) OR Cloud Functions

      // For now, we'll write to Firestore immediately after creating the user
      // but before the auth state changes. However, the auth state might change
      // synchronously, so we need a different approach.

      // Best solution: Use a Cloud Function with Admin SDK
      // But for now, we'll try to write immediately and handle errors

      // Validate form
      if (
        !formData.name ||
        !formData.email ||
        !formData.phoneNumber ||
        !formData.password
      ) {
        setError("يرجى ملء جميع الحقول المطلوبة");
        setLoading(false);
        return;
      }

      // Validate password length
      if (formData.password.length < 6) {
        setError("كلمة المرور يجب أن تكون 6 أحرف على الأقل");
        setLoading(false);
        return;
      }

      // Check if email already exists in workTeamMembers
      try {
        const membersRef = collection(db, "workTeamMembers");
        const emailQuery = query(
          membersRef,
          where("email", "==", formData.email)
        );
        const emailSnapshot = await getDocs(emailQuery);

        if (!emailSnapshot.empty) {
          setError("البريد الإلكتروني مستخدم بالفعل في فريق العمل");
          setLoading(false);
          return;
        }
      } catch (checkError) {
        console.error("Error checking email:", checkError);
        // Continue anyway, Firebase Auth will catch it
      }

      // Create Firebase Auth user using Cloud Function to avoid auto sign-in
      let authUser;
      let useCloudFunction = true;

      try {
        // Try to use Cloud Function first (this won't auto sign-in)
        const functions = getFunctions();
        const createTeamMember = httpsCallable(functions, "createTeamMember");
        const result = await createTeamMember({
          email: formData.email,
          password: formData.password,
          name: formData.name,
          countryCode: formData.countryCode,
          phoneNumber: formData.phoneNumber,
          groupId: formData.groupId,
          groupName: formData.groupName,
          permissions: permissions,
        });

        console.log(
          "✅ User created via Cloud Function, admin remains logged in"
        );
        console.log("User UID:", result.data.uid);

        // Member data is already saved in Firestore by Cloud Function
        // So we can skip the setDoc step
        alert(
          "تم إضافة العضو بنجاح! يمكن للعضو الآن تسجيل الدخول باستخدام البريد الإلكتروني وكلمة المرور."
        );
        navigate("/admin/work-team");
        setLoading(false);
        return;
      } catch (cloudFunctionError) {
        console.error("Cloud Function error:", cloudFunctionError);

        // If Cloud Function is not available, fallback to direct method
        if (
          cloudFunctionError.code === "functions/not-found" ||
          cloudFunctionError.code === "functions/unavailable" ||
          cloudFunctionError.message?.includes("timeout")
        ) {
          console.log("Cloud Function not available, using direct method");
          useCloudFunction = false;
          // Continue to direct method below
        } else {
          // Handle other Cloud Function errors
          if (cloudFunctionError.code === "functions/permission-denied") {
            setError("ليس لديك صلاحية لإنشاء أعضاء فريق العمل.");
          } else if (
            cloudFunctionError.message &&
            cloudFunctionError.message.includes("email-already-in-use")
          ) {
            setError(
              "البريد الإلكتروني مستخدم بالفعل في Firebase Authentication. يرجى استخدام بريد إلكتروني آخر."
            );
          } else if (
            cloudFunctionError.message &&
            cloudFunctionError.message.includes("invalid-email")
          ) {
            setError("البريد الإلكتروني غير صحيح");
          } else if (
            cloudFunctionError.message &&
            cloudFunctionError.message.includes("weak-password")
          ) {
            setError("كلمة المرور ضعيفة جداً. يجب أن تكون 6 أحرف على الأقل");
          } else {
            setError(
              "حدث خطأ أثناء إنشاء حساب المستخدم: " +
                (cloudFunctionError.message ||
                  cloudFunctionError.code ||
                  "خطأ غير معروف")
            );
          }
          setLoading(false);
          return;
        }
      }

      // Fallback: Use direct method if Cloud Function is not available
      if (!useCloudFunction) {
        try {
          const userCredential = await createUserWithEmailAndPassword(
            auth,
            formData.email,
            formData.password
          );
          authUser = userCredential.user;

          // Create member document in Firestore
          const memberData = {
            name: formData.name,
            email: formData.email,
            countryCode: formData.countryCode,
            phoneNumber: formData.phoneNumber,
            groupId: formData.groupId,
            groupName: formData.groupName,
            authUid: authUser.uid,
            permissions,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          const docRef = doc(db, "workTeamMembers", authUser.uid);
          await setDoc(docRef, memberData);

          alert(
            "تم إضافة العضو بنجاح!\n\nملاحظة: تم تسجيل الدخول تلقائياً كالمستخدم الجديد. يرجى تسجيل الخروج وتسجيل الدخول مرة أخرى كـ admin للاستمرار."
          );
          navigate("/admin/work-team");
          setLoading(false);
          return;
        } catch (authError) {
          console.error("Direct method error:", authError);
          if (authError.code === "auth/email-already-in-use") {
            setError(
              "البريد الإلكتروني مستخدم بالفعل في Firebase Authentication. يرجى استخدام بريد إلكتروني آخر."
            );
          } else if (authError.code === "auth/invalid-email") {
            setError("البريد الإلكتروني غير صحيح");
          } else if (authError.code === "auth/weak-password") {
            setError("كلمة المرور ضعيفة جداً. يجب أن تكون 6 أحرف على الأقل");
          } else {
            setError(
              "حدث خطأ أثناء إنشاء حساب المستخدم: " +
                (authError.message || authError.code || "خطأ غير معروف")
            );
          }
          setLoading(false);
          return;
        }
      }
    } catch (error) {
      console.error("Error adding member:", error);
      console.error("Error code:", error.code);
      console.error("Error message:", error.message);

      // Log current user for debugging (re-get it in case it changed)
      const errorUser = auth.currentUser;
      console.log("Current user when error occurred:", errorUser);
      console.log("Current user email:", errorUser?.email);

      // Handle specific Firestore errors
      if (error.code === "permission-denied") {
        const currentEmail = errorUser?.email || "غير محدد";
        const hasFullAccess = await hasFullAdminAccess(errorUser);
        if (!hasFullAccess) {
          setError(
            `ليس لديك صلاحية لإضافة أعضاء. يجب تسجيل الدخول كـ admin الرئيسي أو عضو لديه صلاحيات كاملة لإضافة أعضاء جدد. البريد الإلكتروني الحالي: ${currentEmail}`
          );
        } else {
          setError(
            `ليس لديك صلاحية لإضافة أعضاء. يرجى التحقق من قواعد Firestore. البريد الإلكتروني الحالي: ${currentEmail}`
          );
        }
      } else if (error.code === "unavailable") {
        setError("الخدمة غير متاحة حالياً. يرجى المحاولة مرة أخرى.");
      } else {
        setError(
          "حدث خطأ أثناء إضافة العضو: " +
            (error.message || error.code || "خطأ غير معروف")
        );
      }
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
            إضافة عضو جديد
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
              الأعضاء
            </Link>
            <span className="mx-2">/</span>
            <span>إضافة عضو جديد</span>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 text-red-600 rounded-lg">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Right Panel - Team Member Data */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h2 className="text-xl font-semibold text-[hsl(173,100%,25%)] mb-6">
                بيانات عضو فريق العمل
              </h2>

              <div className="space-y-4">
                {/* Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    الإسم
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                    placeholder="مثال: اسامه خالد"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                    required
                  />
                </div>

                {/* Email */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    البريد الإلكتروني
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData({ ...formData, email: e.target.value })
                    }
                    placeholder="مثال: sample@gmail.com"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                    required
                  />
                </div>

                {/* Password */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    كلمة المرور
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={formData.password}
                      onChange={(e) =>
                        setFormData({ ...formData, password: e.target.value })
                      }
                      placeholder="6 أحرف على الأقل"
                      className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                      required
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                      tabIndex={-1}
                    >
                      {showPassword ? (
                        <EyeSlashIcon className="h-5 w-5" />
                      ) : (
                        <EyeIcon className="h-5 w-5" />
                      )}
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    يجب أن تكون كلمة المرور 6 أحرف على الأقل
                  </p>
                </div>

                {/* Phone Number */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    رقم الجوال
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={formData.countryCode}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          countryCode: e.target.value,
                        })
                      }
                      className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                    >
                      <option value="+966">966+</option>
                      <option value="+20">20+</option>
                      <option value="+971">971+</option>
                      <option value="+1">1+</option>
                      <option value="+44">44+</option>
                      <option value="+33">33+</option>
                      <option value="+49">49+</option>
                      <option value="+39">39+</option>
                      <option value="+34">34+</option>
                      <option value="+90">90+</option>
                      <option value="+61">61+</option>
                      <option value="+27">27+</option>
                      <option value="+86">86+</option>
                      <option value="+81">81+</option>
                      <option value="+82">82+</option>
                      <option value="+65">65+</option>
                      <option value="+60">60+</option>
                      <option value="+62">62+</option>
                      <option value="+66">66+</option>
                      <option value="+84">84+</option>
                      <option value="+91">91+</option>
                      <option value="+92">92+</option>
                      <option value="+880">880+</option>
                      <option value="+880">880+</option>
                      <option value="+974">974+</option>
                      <option value="+965">965+</option>
                      <option value="+973">973+</option>
                      <option value="+968">968+</option>
                      <option value="+961">961+</option>
                      <option value="+962">962+</option>
                      <option value="+970">970+</option>
                      <option value="+212">212+</option>
                      <option value="+213">213+</option>
                      <option value="+216">216+</option>
                      <option value="+218">218+</option>
                    </select>
                    <input
                      type="tel"
                      value={formData.phoneNumber}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          phoneNumber: e.target.value,
                        })
                      }
                      placeholder="مثال: 50000000"
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                      required
                    />
                  </div>
                </div>

                {/* Group */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    المجموعة <span className="text-gray-500">(اختياري)</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      list="groups-list"
                      value={formData.groupName}
                      onChange={(e) => {
                        const inputValue = e.target.value;
                        const selectedGroup = groups.find(
                          (g) => g.name === inputValue
                        );
                        setFormData({
                          ...formData,
                          groupName: inputValue,
                          groupId: selectedGroup?.id || "",
                        });
                        if (selectedGroup?.permissions) {
                          setPermissions(selectedGroup.permissions);
                        }
                      }}
                      onInput={(e) => {
                        // Handle datalist selection
                        const inputValue = e.target.value;
                        const selectedGroup = groups.find(
                          (g) => g.name === inputValue
                        );
                        if (selectedGroup) {
                          setFormData({
                            ...formData,
                            groupName: inputValue,
                            groupId: selectedGroup.id,
                          });
                          if (selectedGroup.permissions) {
                            setPermissions(selectedGroup.permissions);
                          }
                        }
                      }}
                      placeholder="اختر أو اكتب اسم المجموعة"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                    />
                    <datalist id="groups-list">
                      {groups.map((group) => (
                        <option key={group.id} value={group.name} />
                      ))}
                    </datalist>
                  </div>
                  <p className="mt-2 text-sm text-gray-500 flex items-center gap-1">
                    <FaInfoCircle />
                    اضف فريق العمل لمجموعة بصلاحيات مشابهه
                  </p>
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

export default AdminAddTeamMember;
