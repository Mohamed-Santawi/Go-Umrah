import React, { useEffect, useState } from "react";
import {
  getTransportationOptions,
  setTransportationOptions,
} from "../services/transportationOptionsApi";
import AdminLayout from "../components/AdminLayout";
import { Link } from "react-router-dom";

const AdminTransportationOptions = () => {
  const [locations, setLocations] = useState([]);
  const [carTypes, setCarTypes] = useState([]);
  const [loading, setLoading] = useState(true);

  // For new entries
  const [newLocation, setNewLocation] = useState("");
  const [newCarType, setNewCarType] = useState({ label: "", capacity: "" });

  useEffect(() => {
    getTransportationOptions().then((data) => {
      setLocations(data.locations || []);
      setCarTypes(data.carTypes || []);
      setLoading(false);
    });
  }, []);

  const saveOptions = async () => {
    setLoading(true);
    await setTransportationOptions({ locations, carTypes });
    setLoading(false);
    alert("تم الحفظ بنجاح");
  };

  // Location handlers
  const addLocation = () => {
    if (newLocation && !locations.includes(newLocation)) {
      setLocations([...locations, newLocation]);
      setNewLocation("");
    }
  };
  const removeLocation = (loc) =>
    setLocations(locations.filter((l) => l !== loc));

  // Car type handlers
  const addCarType = () => {
    if (newCarType.label && newCarType.capacity) {
      setCarTypes([
        ...carTypes,
        { ...newCarType, capacity: Number(newCarType.capacity) },
      ]);
      setNewCarType({ label: "", capacity: "" });
    }
  };
  const removeCarType = (idx) =>
    setCarTypes(carTypes.filter((_, i) => i !== idx));

  return (
    <AdminLayout>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">إدارة خيارات النقل</h1>
        <Link
          to="/admin/transportation-bookings"
          className="bg-[hsl(173,100%,25%)] text-white px-4 py-2 rounded cursor-pointer hover:bg-green-800 transition-colors"
        >
          عرض جميع الحجوزات
        </Link>
      </div>
      {loading ? (
        <div>جاري التحميل...</div>
      ) : (
        <>
          {/* Locations */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-2">المدن/الوجهات</h2>
            <div className="flex gap-2 mb-2">
              <input
                className="border px-2 py-1 rounded"
                value={newLocation}
                onChange={(e) => setNewLocation(e.target.value)}
                placeholder="أضف وجهة جديدة"
              />
              <button
                className="bg-[hsl(173,100%,25%)] text-white px-4 py-1 rounded cursor-pointer"
                onClick={addLocation}
              >
                إضافة
              </button>
            </div>
            <ul className="list-disc pl-5">
              {locations.map((loc, idx) => (
                <li key={idx} className="flex items-center gap-2">
                  {loc}
                  <button
                    className="text-red-500 cursor-pointer"
                    onClick={() => removeLocation(loc)}
                  >
                    حذف
                  </button>
                </li>
              ))}
            </ul>
          </div>
          {/* Car Types */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-2">أنواع السيارات</h2>
            <div className="flex gap-2 mb-2">
              <input
                className="border px-2 py-1 rounded"
                value={newCarType.label}
                onChange={(e) =>
                  setNewCarType({ ...newCarType, label: e.target.value })
                }
                placeholder="اسم النوع"
              />
              <input
                className="border px-2 py-1 rounded"
                type="number"
                value={newCarType.capacity}
                onChange={(e) =>
                  setNewCarType({ ...newCarType, capacity: e.target.value })
                }
                placeholder="السعة"
                min={1}
              />
              <button
                className="bg-[hsl(173,100%,25%)] text-white px-4 py-1 rounded cursor-pointer"
                onClick={addCarType}
              >
                إضافة
              </button>
            </div>
            <ul className="list-disc pl-5">
              {carTypes.map((car, idx) => (
                <li key={idx} className="flex items-center gap-2">
                  {car.label} ({car.capacity} أفراد)
                  <button
                    className="text-red-500 cursor-pointer"
                    onClick={() => removeCarType(idx)}
                  >
                    حذف
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <button
            className="bg-[hsl(173,100%,25%)] text-white px-6 py-2 rounded cursor-pointer"
            onClick={saveOptions}
            disabled={loading}
          >
            حفظ التغييرات
          </button>
        </>
      )}
    </AdminLayout>
  );
};

export default AdminTransportationOptions;
