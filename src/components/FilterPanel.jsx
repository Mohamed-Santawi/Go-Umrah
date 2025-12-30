import React, { useState, useEffect } from "react";
import { collection, query, where, getDocs } from "firebase/firestore";
import { db } from "../firebase/config";
import { FaFilter, FaTimes, FaRedo } from "react-icons/fa";

const FilterPanel = ({ category, onFilterChange, isOpen, onToggle }) => {
  const [filters, setFilters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFilters, setSelectedFilters] = useState({});

  useEffect(() => {
    fetchFilters();
  }, [category]);

  const fetchFilters = async () => {
    try {
      setLoading(true);
      const q = query(
        collection(db, "productFilters"),
        where("category", "==", category),
        where("isActive", "==", true)
      );
      const querySnapshot = await getDocs(q);
      const filtersData = querySnapshot.docs
        .map((doc) => ({
          id: doc.id,
          ...doc.data(),
        }))
        .sort((a, b) => (a.order || 0) - (b.order || 0));

      setFilters(filtersData);
      // Initialize selected filters
      const initialFilters = {};
      filtersData.forEach((filter) => {
        // For price filter, initialize min and max
        const isPriceFilter = filter.name === "price" || filter.name === "السعر";
        if (isPriceFilter || filter.type === "range") {
          initialFilters[`${filter.name}_min`] = "";
          initialFilters[`${filter.name}_max`] = "";
        } else {
          initialFilters[filter.name] = "";
        }
      });
      setSelectedFilters(initialFilters);
    } catch (err) {
      console.error("Error fetching filters:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (filterName, value) => {
    const newFilters = { ...selectedFilters, [filterName]: value };
    setSelectedFilters(newFilters);
    onFilterChange(newFilters);
  };

  const handleClearFilters = () => {
    const clearedFilters = {};
    filters.forEach((filter) => {
      // For price filter, clear min and max
      const isPriceFilter = filter.name === "price" || filter.name === "السعر";
      if (isPriceFilter || filter.type === "range") {
        clearedFilters[`${filter.name}_min`] = "";
        clearedFilters[`${filter.name}_max`] = "";
      } else {
        clearedFilters[filter.name] = "";
      }
    });
    setSelectedFilters(clearedFilters);
    onFilterChange(clearedFilters);
  };

  const handleResetFilters = () => {
    const initialFilters = {};
    filters.forEach((filter) => {
      // For price filter, initialize min and max
      const isPriceFilter = filter.name === "price" || filter.name === "السعر";
      if (isPriceFilter || filter.type === "range") {
        initialFilters[`${filter.name}_min`] = "";
        initialFilters[`${filter.name}_max`] = "";
      } else {
        initialFilters[filter.name] = "";
      }
    });
    setSelectedFilters(initialFilters);
    onFilterChange(initialFilters);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6 sticky top-4">
        <div className="text-center text-gray-500 py-4">جاري تحميل الفلاتر...</div>
      </div>
    );
  }

  if (filters.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 sticky top-4">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-bold text-[hsl(173,100%,25%)] flex items-center gap-2">
          <FaFilter />
          الفلاتر
        </h3>
      </div>

      <div className="space-y-4">
        {filters.map((filter) => {
          // Special handling for price filter - always show as range
          const isPriceFilter = filter.name === "price" || filter.name === "السعر";

          return (
            <div key={filter.id}>
              <label className="block mb-2 font-medium text-gray-700">
                {filter.label}
              </label>
              {(filter.type === "range" || isPriceFilter) && (
                <div className="flex flex-col gap-2">
                  <input
                    type="number"
                    placeholder="من"
                    value={selectedFilters[`${filter.name}_min`] || ""}
                    onChange={(e) =>
                      handleFilterChange(`${filter.name}_min`, e.target.value)
                    }
                    className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                  />
                  <input
                    type="number"
                    placeholder="إلى"
                    value={selectedFilters[`${filter.name}_max`] || ""}
                    onChange={(e) =>
                      handleFilterChange(`${filter.name}_max`, e.target.value)
                    }
                    className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                  />
                </div>
              )}
              {filter.type === "select" && !isPriceFilter && (
                <select
                  value={selectedFilters[filter.name] || ""}
                  onChange={(e) => handleFilterChange(filter.name, e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[hsl(173,100%,25%)]"
                >
                  <option value="">جميع {filter.label}</option>
                  {filter.options?.map((option, idx) => (
                    <option key={idx} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              )}
              {filter.type === "checkbox" && (
                <div className="space-y-2">
                  {filter.options?.map((option, idx) => (
                    <label
                      key={idx}
                      className="flex items-center gap-2 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={
                          selectedFilters[filter.name]?.includes(option.value) || false
                        }
                        onChange={(e) => {
                          const currentValues =
                            selectedFilters[filter.name]?.split(",").filter(Boolean) || [];
                          let newValues;
                          if (e.target.checked) {
                            newValues = [...currentValues, option.value];
                          } else {
                            newValues = currentValues.filter((v) => v !== option.value);
                          }
                          handleFilterChange(filter.name, newValues.join(","));
                        }}
                        className="w-4 h-4 text-[hsl(173,100%,25%)] border-gray-300 rounded focus:ring-[hsl(173,100%,25%)]"
                      />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-6 space-y-3">
        <button
          onClick={handleClearFilters}
          className="w-full px-4 py-2 bg-[hsl(173,100%,25%)] text-white rounded-lg hover:bg-[hsl(173,100%,20%)] transition-colors cursor-pointer font-medium"
        >
          تطبيق الفلاتر
        </button>
        <button
          onClick={handleResetFilters}
          className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors cursor-pointer font-medium flex items-center justify-center gap-2"
        >
          <FaRedo />
          <span>إعادة تعيين</span>
        </button>
      </div>
    </div>
  );
};

export default FilterPanel;

