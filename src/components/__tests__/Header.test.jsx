import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "../../test/utils/test-utils";
import Header from "../Header";

// Mock the useAuth hook
vi.mock("../../context/AuthContext", async () => {
  const actual = await vi.importActual("../../context/AuthContext");
  return {
    ...actual,
    useAuth: () => ({
      user: null,
      logout: vi.fn(),
      loading: false,
    }),
  };
});

describe("Header Component", () => {
  it("renders header with logo", () => {
    render(<Header />);
    expect(screen.getByAltText(/logo/i)).toBeInTheDocument();
  });

  it("renders navigation links", () => {
    render(<Header />);
    expect(screen.getByText(/home/i)).toBeInTheDocument();
    expect(screen.getByText(/hotels/i)).toBeInTheDocument();
    expect(screen.getByText(/trips/i)).toBeInTheDocument();
    expect(screen.getByText(/visas/i)).toBeInTheDocument();
  });

  it("shows login button when user is not authenticated", () => {
    render(<Header />);
    expect(screen.getByText(/login/i)).toBeInTheDocument();
  });

  it("shows user menu when user is authenticated", () => {
    // Mock authenticated user
    vi.mocked(
      vi.importMock("../../context/AuthContext")
    ).useAuth.mockReturnValue({
      user: { displayName: "Test User", email: "test@example.com" },
      logout: vi.fn(),
      loading: false,
    });

    render(<Header />);
    expect(screen.getByText(/test user/i)).toBeInTheDocument();
  });

  it("toggles mobile menu when hamburger button is clicked", () => {
    render(<Header />);
    const hamburgerButton = screen.getByLabelText(/menu/i);

    fireEvent.click(hamburgerButton);
    expect(screen.getByRole("navigation")).toHaveClass("mobile-menu-open");
  });
});
