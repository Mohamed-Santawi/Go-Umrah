import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AdminLayout from "../components/AdminLayout";
import {
  collection,
  getDocs,
  doc,
  deleteDoc,
  query,
  orderBy,
} from "firebase/firestore";
import { db, auth } from "../firebase/config";
import { onAuthStateChanged } from "firebase/auth";
import { getFunctions, httpsCallable } from "firebase/functions";
import { FaPlus, FaUsers, FaHistory, FaTrash, FaEdit } from "react-icons/fa";
import { Link } from "react-router-dom";
import { hasAdminAccess } from "../utils/adminAuth";

const AdminWorkTeam = () => {
  const [activeTab, setActiveTab] = useState("members"); // "members" or "groups"
  const [members, setMembers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        navigate("/admin/login");
        return;
      }

      const hasAccess = await hasAdminAccess(user);
      if (!hasAccess) {
        navigate("/admin/login");
        return;
      }

      // Load data only if user has admin access
      loadMembers();
      loadGroups();
    });

    return () => unsubscribe();
  }, [navigate]);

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
    } finally {
      setLoading(false);
    }
  };

  const loadGroups = async () => {
    try {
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

  const handleDeleteMember = async (memberId) => {
    if (
      window.confirm(
        "هل أنت متأكد من حذف هذا العضو؟ سيتم حذفه من Firestore و Firebase Authentication."
      )
    ) {
      try {
        // Get member data to find authUid before deleting
        const member = members.find((m) => m.id === memberId);
        const authUid = member?.authUid || memberId; // Use authUid if available, otherwise use memberId

        // Delete from Firebase Authentication using Cloud Function
        try {
          const functions = getFunctions();
          const deleteUserFromAuth = httpsCallable(
            functions,
            "deleteUserFromAuth"
          );
          await deleteUserFromAuth({ userId: authUid });
          console.log("✅ User deleted from Firebase Authentication");
        } catch (authError) {
          console.error("Error deleting user from Firebase Auth:", authError);
          // Continue to delete from Firestore even if Auth deletion fails
          alert(
            "تم حذف العضو من Firestore، لكن فشل حذفه من Firebase Authentication. يرجى حذفه يدوياً من Firebase Console."
          );
        }

        // Delete from Firestore
        await deleteDoc(doc(db, "workTeamMembers", memberId));
        setMembers(members.filter((m) => m.id !== memberId));
        alert("تم حذف العضو بنجاح من Firestore و Firebase Authentication");
      } catch (error) {
        console.error("Error deleting member:", error);
        alert(
          "حدث خطأ أثناء حذف العضو: " +
            (error.message || error.code || "خطأ غير معروف")
        );
      }
    }
  };

  const handleDeleteGroup = async (groupId) => {
    if (window.confirm("هل أنت متأكد من حذف هذه المجموعة؟")) {
      try {
        await deleteDoc(doc(db, "workTeamGroups", groupId));
        setGroups(groups.filter((g) => g.id !== groupId));
        alert("تم حذف المجموعة بنجاح");
      } catch (error) {
        console.error("Error deleting group:", error);
        alert("حدث خطأ أثناء حذف المجموعة");
      }
    }
  };

  const getPermissionsCount = (permissions) => {
    if (!permissions) return 0;
    if (permissions.fullAccess) return "كامل";
    let count = 0;
    Object.values(permissions).forEach((value) => {
      if (typeof value === "object" && value !== null) {
        Object.values(value).forEach((subValue) => {
          if (subValue === true) count++;
        });
      } else if (value === true) {
        count++;
      }
    });
    return count;
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[hsl(173,100%,25%)]"></div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div
        className="container mx-auto px-4"
        style={{ fontFamily: "'Cairo', sans-serif" }}
      >
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-[hsl(173,100%,25%)] mb-2">
            فريق العمل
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
            <span>فريق العمل</span>
          </div>
        </div>

        {/* Member Count */}
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-800">
            الأعضاء ({members.length} / {members.length})
          </h2>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3 mb-6">
          <button
            onClick={() => navigate("/admin/work-team/add-member")}
            className="flex items-center gap-2 px-4 py-2 bg-[hsl(173,100%,25%)] text-white rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors cursor-pointer"
          >
            <FaPlus />
            إضافة عضو جديد
          </button>
          <button
            onClick={() => navigate("/admin/work-team/add-group")}
            className="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
          >
            <FaUsers />
            إنشاء مجموعة جديدة
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200 mb-6">
          <div className="flex gap-4">
            <button
              onClick={() => setActiveTab("members")}
              className={`px-4 py-2 font-semibold border-b-2 transition-colors cursor-pointer ${
                activeTab === "members"
                  ? "border-[hsl(173,100%,25%)] text-[hsl(173,100%,25%)]"
                  : "border-transparent text-gray-600 hover:text-gray-800"
              }`}
            >
              الأعضاء
            </button>
            <button
              onClick={() => setActiveTab("groups")}
              className={`px-4 py-2 font-semibold border-b-2 transition-colors cursor-pointer ${
                activeTab === "groups"
                  ? "border-[hsl(173,100%,25%)] text-[hsl(173,100%,25%)]"
                  : "border-transparent text-gray-600 hover:text-gray-800"
              }`}
            >
              المجموعات
            </button>
          </div>
        </div>

        {/* Members Tab */}
        {activeTab === "members" && (
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                      الإسم
                    </th>
                    <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                      البريد الإلكتروني
                    </th>
                    <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                      رقم الجوال
                    </th>
                    <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                      الصلاحيات
                    </th>
                    <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                      المجموعة
                    </th>
                    <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                      الإجراءات
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {members.length === 0 ? (
                    <tr>
                      <td
                        colSpan="6"
                        className="py-8 text-center text-gray-500"
                      >
                        لا يوجد أعضاء
                      </td>
                    </tr>
                  ) : (
                    members.map((member) => (
                      <tr key={member.id} className="hover:bg-gray-50">
                        <td className="py-3 px-4 text-sm">{member.name}</td>
                        <td className="py-3 px-4 text-sm">{member.email}</td>
                        <td className="py-3 px-4 text-sm">
                          {member.countryCode || "+966"}
                          {member.phoneNumber}
                        </td>
                        <td className="py-3 px-4 text-sm">
                          {getPermissionsCount(member.permissions)} صلاحيات
                        </td>
                        <td className="py-3 px-4 text-sm">
                          {member.groupName || "-"}
                        </td>
                        <td className="py-3 px-4 text-sm">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() =>
                                navigate(
                                  `/admin/work-team/edit-member/${member.id}`
                                )
                              }
                              className="text-blue-600 hover:text-blue-800 cursor-pointer"
                              title="تعديل"
                            >
                              <FaEdit />
                            </button>
                            <button
                              onClick={() => handleDeleteMember(member.id)}
                              className="text-red-600 hover:text-red-800 cursor-pointer"
                              title="حذف"
                            >
                              <FaTrash />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Groups Tab */}
        {activeTab === "groups" && (
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                      اسم المجموعة
                    </th>
                    <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                      عدد الأعضاء
                    </th>
                    <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                      الصلاحيات
                    </th>
                    <th className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                      الإجراءات
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {groups.length === 0 ? (
                    <tr>
                      <td
                        colSpan="4"
                        className="py-8 text-center text-gray-500"
                      >
                        لا توجد مجموعات
                      </td>
                    </tr>
                  ) : (
                    groups.map((group) => {
                      const groupMembersCount = members.filter(
                        (m) => m.groupId === group.id
                      ).length;
                      return (
                        <tr key={group.id} className="hover:bg-gray-50">
                          <td className="py-3 px-4 text-sm">{group.name}</td>
                          <td className="py-3 px-4 text-sm">
                            {groupMembersCount}
                          </td>
                          <td className="py-3 px-4 text-sm">
                            {getPermissionsCount(group.permissions)} صلاحيات
                          </td>
                          <td className="py-3 px-4 text-sm">
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() =>
                                  navigate(
                                    `/admin/work-team/edit-group/${group.id}`
                                  )
                                }
                                className="text-blue-600 hover:text-blue-800 cursor-pointer"
                                title="تعديل"
                              >
                                <FaEdit />
                              </button>
                              <button
                                onClick={() => handleDeleteGroup(group.id)}
                                className="text-red-600 hover:text-red-800 cursor-pointer"
                                title="حذف"
                              >
                                <FaTrash />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminWorkTeam;
