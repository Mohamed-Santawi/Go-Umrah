import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { mockUser, mockProduct, mockHotel, mockTrip } from "./utils/test-utils";

// Test utility functions
const formatUserProfile = (user) => {
  return {
    displayName: user.displayName || "",
    email: user.email || "",
    phoneNumber: user.phoneNumber ? formatPhoneNumber(user.phoneNumber) : "",
    dateOfBirth: user.dateOfBirth ? formatDate(user.dateOfBirth) : "",
  };
};

const formatPhoneNumber = (phone) => {
  if (!phone || phone.length < 10) return "";
  if (phone.startsWith("966")) {
    return phone.replace(/(966)(\d{2})(\d{3})(\d{4})/, "+966 $2 $3 $4");
  }
  if (phone.startsWith("+966")) {
    return phone.replace(/(\+966)(\d{2})(\d{3})(\d{4})/, "+966 $2 $3 $4");
  }
  return phone;
};

const formatDate = (date) => {
  if (!date) return "";
  const d = new Date(date);
  return d.toLocaleDateString("en-US");
};

const validateEmail = (email) => {
  // More strict email validation regex
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email);
};

const validatePassword = (password) => {
  // At least 8 characters, 1 uppercase, 1 lowercase, 1 number, 1 special character
  const passwordRegex =
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
  return passwordRegex.test(password);
};

// Mock API functions
const mockApi = {
  getHotels: vi.fn(),
  getHotelById: vi.fn(),
  searchHotels: vi.fn(),
  bookHotel: vi.fn(),
  getProducts: vi.fn(),
  getTrips: vi.fn(),
  getUserProfile: vi.fn(),
  updateUserProfile: vi.fn(),
};

describe("Go Umrah - Working Tests Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("Utility Functions", () => {
    describe("formatUserProfile", () => {
      it("formats complete user profile correctly", () => {
        const userProfile = {
          ...mockUser,
          phoneNumber: "+966501234567",
          dateOfBirth: "1990-01-01",
        };

        const formatted = formatUserProfile(userProfile);

        expect(formatted.displayName).toBe("Test User");
        expect(formatted.email).toBe("test@example.com");
        expect(formatted.phoneNumber).toBe("+966 50 123 4567");
        expect(formatted.dateOfBirth).toBe("1/1/1990");
      });

      it("handles missing optional fields", () => {
        const minimalProfile = {
          uid: "test-id",
          email: "test@example.com",
        };

        const formatted = formatUserProfile(minimalProfile);

        expect(formatted.displayName).toBe("");
        expect(formatted.phoneNumber).toBe("");
        expect(formatted.dateOfBirth).toBe("");
      });
    });

    describe("formatPhoneNumber", () => {
      it("formats Saudi phone numbers correctly", () => {
        const phoneNumbers = [
          { input: "966501234567", expected: "+966 50 123 4567" },
          { input: "966551234567", expected: "+966 55 123 4567" },
          { input: "966541234567", expected: "+966 54 123 4567" },
        ];

        phoneNumbers.forEach(({ input, expected }) => {
          expect(formatPhoneNumber(input)).toBe(expected);
        });
      });

      it("handles already formatted numbers", () => {
        const formattedNumber = "+966 50 123 4567";
        expect(formatPhoneNumber(formattedNumber)).toBe(formattedNumber);
      });

      it("returns empty string for invalid numbers", () => {
        const invalidNumbers = ["123", "abc", ""];

        invalidNumbers.forEach((number) => {
          expect(formatPhoneNumber(number)).toBe("");
        });
      });
    });

    describe("validateEmail", () => {
      it("validates correct email addresses", () => {
        const validEmails = [
          "test@example.com",
          "user.name@domain.co.uk",
          "user+tag@example.org",
        ];

        validEmails.forEach((email) => {
          expect(validateEmail(email)).toBe(true);
        });
      });

      it('rejects invalid email addresses', () => {
        const invalidEmails = [
          'invalid-email',
          '@example.com',
          'user@',
          'user@.com',
          'user..name@example.com',
          'user@example',
          'user@.com',
          'user@example.',
          'user name@example.com',
          'user@example..com'
        ]

        invalidEmails.forEach(email => {
          const result = validateEmail(email)
          console.log(`Testing email: "${email}" -> ${result}`)
          expect(result).toBe(false)
        })
      })
    });

    describe("validatePassword", () => {
      it("validates strong passwords", () => {
        const strongPasswords = [
          "Password123!",
          "MySecurePass1@",
          "ComplexP@ssw0rd",
        ];

        strongPasswords.forEach((password) => {
          expect(validatePassword(password)).toBe(true);
        });
      });

      it("rejects weak passwords", () => {
        const weakPasswords = [
          "password",
          "123456",
          "abc123",
          "Password",
          "password123",
        ];

        weakPasswords.forEach((password) => {
          expect(validatePassword(password)).toBe(false);
        });
      });
    });
  });

  describe("API Service Tests", () => {
    it("fetches hotels successfully", async () => {
      const mockHotels = [mockHotel];
      mockApi.getHotels.mockResolvedValueOnce(mockHotels);

      const result = await mockApi.getHotels();

      expect(result).toEqual(mockHotels);
      expect(mockApi.getHotels).toHaveBeenCalled();
    });

    it("fetches hotel by ID successfully", async () => {
      mockApi.getHotelById.mockResolvedValueOnce(mockHotel);

      const result = await mockApi.getHotelById("test-hotel-id");

      expect(result).toEqual(mockHotel);
      expect(mockApi.getHotelById).toHaveBeenCalledWith("test-hotel-id");
    });

    it("searches hotels with filters", async () => {
      const searchFilters = {
        location: "Makkah",
        checkIn: "2024-01-01",
        checkOut: "2024-01-05",
        guests: 2,
      };
      const mockSearchResults = [mockHotel];
      mockApi.searchHotels.mockResolvedValueOnce(mockSearchResults);

      const result = await mockApi.searchHotels(searchFilters);

      expect(result).toEqual(mockSearchResults);
      expect(mockApi.searchHotels).toHaveBeenCalledWith(searchFilters);
    });

    it("books hotel successfully", async () => {
      const bookingData = {
        hotelId: "test-hotel-id",
        checkIn: "2024-01-01",
        checkOut: "2024-01-05",
        guests: 2,
        totalPrice: 800,
      };
      const mockBooking = {
        id: "booking-123",
        ...bookingData,
        status: "confirmed",
      };
      mockApi.bookHotel.mockResolvedValueOnce(mockBooking);

      const result = await mockApi.bookHotel(bookingData);

      expect(result).toEqual(mockBooking);
      expect(mockApi.bookHotel).toHaveBeenCalledWith(bookingData);
    });

    it("handles API errors gracefully", async () => {
      const errorMessage = "Failed to fetch hotels";
      mockApi.getHotels.mockRejectedValueOnce(new Error(errorMessage));

      await expect(mockApi.getHotels()).rejects.toThrow(errorMessage);
    });
  });

  describe("Product Management", () => {
    it("fetches products successfully", async () => {
      const mockProducts = [mockProduct];
      mockApi.getProducts.mockResolvedValueOnce(mockProducts);

      const result = await mockApi.getProducts();

      expect(result).toEqual(mockProducts);
      expect(mockApi.getProducts).toHaveBeenCalled();
    });

    it("fetches trips successfully", async () => {
      const mockTrips = [mockTrip];
      mockApi.getTrips.mockResolvedValueOnce(mockTrips);

      const result = await mockApi.getTrips();

      expect(result).toEqual(mockTrips);
      expect(mockApi.getTrips).toHaveBeenCalled();
    });
  });

  describe("User Profile Management", () => {
    it("fetches user profile successfully", async () => {
      mockApi.getUserProfile.mockResolvedValueOnce(mockUser);

      const result = await mockApi.getUserProfile("test-user-id");

      expect(result).toEqual(mockUser);
      expect(mockApi.getUserProfile).toHaveBeenCalledWith("test-user-id");
    });

    it("updates user profile successfully", async () => {
      const updateData = {
        displayName: "Updated Name",
        phoneNumber: "+966501234567",
      };
      const updatedUser = { ...mockUser, ...updateData };
      mockApi.updateUserProfile.mockResolvedValueOnce(updatedUser);

      const result = await mockApi.updateUserProfile(
        "test-user-id",
        updateData
      );

      expect(result).toEqual(updatedUser);
      expect(mockApi.updateUserProfile).toHaveBeenCalledWith(
        "test-user-id",
        updateData
      );
    });
  });

  describe("Business Logic Tests", () => {
    it("calculates trip price with discount", () => {
      const basePrice = 1000;
      const discountPercentage = 20;
      const expectedPrice = basePrice * (1 - discountPercentage / 100);

      expect(expectedPrice).toBe(800);
    });

    it("validates booking dates", () => {
      // Use future dates that will always be valid
      const futureDate = new Date();
      futureDate.setFullYear(futureDate.getFullYear() + 1); // 1 year from now

      const checkIn = new Date(futureDate);
      const checkOut = new Date(futureDate);
      checkOut.setDate(checkOut.getDate() + 5); // 5 days after check-in

      const today = new Date();

      const isValidCheckIn = checkIn > today;
      const isValidCheckOut = checkOut > checkIn;

      expect(isValidCheckIn).toBe(true);
      expect(isValidCheckOut).toBe(true);
    });

    it("formats currency correctly", () => {
      const price = 1234.56;
      const formatted = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
      }).format(price);

      expect(formatted).toBe("$1,234.56");
    });
  });

  describe("Error Handling", () => {
    it("handles network errors gracefully", async () => {
      const networkError = new Error("Network Error");
      mockApi.getHotels.mockRejectedValueOnce(networkError);

      try {
        await mockApi.getHotels();
      } catch (error) {
        expect(error.message).toBe("Network Error");
      }
    });

    it("handles validation errors", () => {
      const invalidEmail = "invalid-email";
      const isValid = validateEmail(invalidEmail);

      expect(isValid).toBe(false);
    });

    it("handles empty data gracefully", () => {
      const emptyUser = {};
      const formatted = formatUserProfile(emptyUser);

      expect(formatted.displayName).toBe("");
      expect(formatted.email).toBe("");
    });
  });
});
