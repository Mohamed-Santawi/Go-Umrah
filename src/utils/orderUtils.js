// Utility functions for order management

// Generate sequential order ID with specific prefixes based on creation order
export const generateOrderId = (order, creationOrder) => {
  const number = creationOrder.toString().padStart(2, "0");

  switch (order.productType) {
    case "flight_search":
      return `GF${number}`;
    case "hotel":
      return `GH${number}`;
    case "trip":
      // Check if it's a Hajj or Umrah trip
      if (order.isHajjProduct) {
        return `GJ${number}`; // GJ for Hajj
      } else if (order.isUmrahProduct) {
        return `GU${number}`; // GU for Umrah
      }
      return `GU${number}`; // Default to Umrah for trip type
    case "visa":
      return `GV${number}`;
    case "transportation":
      return `GT${number}`;
    case "attraction":
      return `GA${number}`;
    case "store":
      return `GS${number}`;
    default:
      return `GO${number}`; // General orders
  }
};

// Calculate creation order for a specific order among all orders of the same type
export const calculateCreationOrder = (targetOrderId, allOrdersOfSameType) => {
  const sortedOrders = allOrdersOfSameType.sort(
    (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
  );
  return sortedOrders.findIndex((order) => order.id === targetOrderId) + 1;
};

// Format price based on selected bank
export const formatPrice = (order) => {
  if (!order.totalPrice) return "-";

  if (order.selectedBank === "egyptian") {
    const exchangeRate = order.exchangeRate || 20;
    const egyptianPrice = (order.totalPrice * exchangeRate).toLocaleString(
      "ar-EG"
    );
    return `${egyptianPrice} جنيه`;
  }

  return `${order.totalPrice} ر.س`;
};

// Format date in Arabic (date only, no time)
export const formatDateArabic = (timestamp) => {
  if (!timestamp) return "غير محدد";
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  return date.toLocaleDateString("ar-SA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
};

// Format phone number with country code
export const formatPhoneNumber = (phoneNumber) => {
  if (!phoneNumber || phoneNumber === "-") return "-";

  // If phone number already has country code, return as is
  if (phoneNumber.startsWith("+")) return phoneNumber;

  // If phone number starts with country code without +, add +
  if (phoneNumber.startsWith("966") || phoneNumber.startsWith("962")) {
    return `+${phoneNumber}`;
  }

  // If phone number doesn't have country code, assume Saudi (+966)
  if (phoneNumber.length >= 9) {
    return `+966${phoneNumber}`;
  }

  return phoneNumber;
};
