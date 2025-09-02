import { describe, it, expect } from "vitest";

const validateEmail = (email) => {
  // More strict email validation regex
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(email);
};

describe("Email Validation Debug", () => {
  it("should test each invalid email individually", () => {
    const invalidEmails = [
      "invalid-email",
      "@example.com",
      "user@",
      "user@.com",
      "user..name@example.com",
      "user@example",
      "user@example.",
      "user name@example.com",
      "user@example..com",
    ];

    invalidEmails.forEach((email, index) => {
      const result = validateEmail(email);
      console.log(`Email ${index + 1}: "${email}" -> ${result}`);
      expect(result).toBe(false);
    });
  });
});
