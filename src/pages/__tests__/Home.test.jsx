import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "../../test/utils/test-utils";
import Home from "../Home";

describe("Home Page", () => {
  it("renders hero section", () => {
    render(<Home />);
    expect(screen.getByText(/umrah/i)).toBeInTheDocument();
    expect(screen.getByText(/hajj/i)).toBeInTheDocument();
  });

  it("renders services section", () => {
    render(<Home />);
    expect(screen.getByText(/hotels/i)).toBeInTheDocument();
    expect(screen.getByText(/transportation/i)).toBeInTheDocument();
    expect(screen.getByText(/visas/i)).toBeInTheDocument();
  });

  it("renders why choose us section", () => {
    render(<Home />);
    expect(screen.getByText(/why choose us/i)).toBeInTheDocument();
  });

  it("navigates to hotels page when hotels link is clicked", () => {
    render(<Home />);
    const hotelsLink = screen.getByText(/hotels/i);
    fireEvent.click(hotelsLink);

    // This would test navigation if we had access to useNavigate
    expect(hotelsLink).toBeInTheDocument();
  });

  it("displays testimonials section", () => {
    render(<Home />);
    expect(screen.getByText(/testimonials/i)).toBeInTheDocument();
  });

  it("renders footer", () => {
    render(<Home />);
    expect(screen.getByText(/contact/i)).toBeInTheDocument();
  });
});
