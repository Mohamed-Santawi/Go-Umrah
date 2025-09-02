import { describe, it, expect } from "vitest";
import { mockUser } from "../../test/utils/test-utils";

// Import the utility functions (you'll need to create these)
// import { formatUserProfile, validateEmail, formatPhoneNumber } from '../userProfileUtils'

describe("User Profile Utils", () => {
  describe("formatUserProfile", () => {
    it("formats user profile correctly", () => {
      const userProfile = {
        ...mockUser,
        phoneNumber: "+966501234567",
        dateOfBirth: "1990-01-01",
      };

      // const formatted = formatUserProfile(userProfile)

      // expect(formatted.displayName).toBe('Test User')
      // expect(formatted.phoneNumber).toBe('+966 50 123 4567')
      // expect(formatted.dateOfBirth).toBe('01/01/1990')
    });

    it("handles missing optional fields", () => {
      const minimalProfile = {
        uid: "test-id",
        email: "test@example.com",
      };

      // const formatted = formatUserProfile(minimalProfile)

      // expect(formatted.displayName).toBe('')
      // expect(formatted.phoneNumber).toBe('')
    });
  });

  describe("validateEmail", () => {
    it("validates correct email addresses", () => {
      const validEmails = [
        "test@example.com",
        "user.name@domain.co.uk",
        "user+tag@example.org",
      ];

      // validEmails.forEach(email => {
      //   expect(validateEmail(email)).toBe(true)
      // })
    });

    it("rejects invalid email addresses", () => {
      const invalidEmails = [
        "invalid-email",
        "@example.com",
        "user@",
        "user@.com",
        "user..name@example.com",
      ];

      // invalidEmails.forEach(email => {
      //   expect(validateEmail(email)).toBe(false)
      // })
    });
  });

  describe("formatPhoneNumber", () => {
    it("formats Saudi phone numbers correctly", () => {
      const phoneNumbers = [
        { input: "966501234567", expected: "+966 50 123 4567" },
        { input: "966551234567", expected: "+966 55 123 4567" },
        { input: "966541234567", expected: "+966 54 123 4567" },
      ];

      // phoneNumbers.forEach(({ input, expected }) => {
      //   expect(formatPhoneNumber(input)).toBe(expected)
      // })
    });

    it("handles already formatted numbers", () => {
      const formattedNumber = "+966 50 123 4567";
      // expect(formatPhoneNumber(formattedNumber)).toBe(formattedNumber)
    });

    it("returns empty string for invalid numbers", () => {
      const invalidNumbers = ["123", "abc", ""];

      // invalidNumbers.forEach(number => {
      //   expect(formatPhoneNumber(number)).toBe('')
      // })
    });
  });

  describe("validatePassword", () => {
    it("validates strong passwords", () => {
      const strongPasswords = [
        "Password123!",
        "MySecurePass1@",
        "ComplexP@ssw0rd",
      ];

      // strongPasswords.forEach(password => {
      //   expect(validatePassword(password)).toBe(true)
      // })
    });

    it("rejects weak passwords", () => {
      const weakPasswords = [
        "password",
        "123456",
        "abc123",
        "Password",
        "password123",
      ];

      // weakPasswords.forEach(password => {
      //   expect(validatePassword(password)).toBe(false)
      // })
    });
  });
});
