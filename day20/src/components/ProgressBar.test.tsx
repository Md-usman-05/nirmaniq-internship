import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ProgressBar } from "./ProgressBar";

describe("ProgressBar", () => {
  it("should display the formatted percentage and ARIA attributes when given a standard value", () => {
    render(<ProgressBar value={65} label="Tower A Progress" />);

    expect(screen.getByText("65%")).toBeInTheDocument();

    const progressbar = screen.getByRole("progressbar", {
      name: "Tower A Progress",
    });
    expect(progressbar).toHaveAttribute("aria-valuenow", "65");
    expect(progressbar).toHaveAttribute("aria-valuemin", "0");
    expect(progressbar).toHaveAttribute("aria-valuemax", "100");
    expect(screen.getByTestId("progress-fill")).toHaveStyle({ width: "65%" });
  });

  it("should render emerald color when riskLevel is low", () => {
    render(<ProgressBar value={80} riskLevel="low" />);

    const fill = screen.getByTestId("progress-fill");
    expect(fill).toHaveClass("bg-emerald-600");
  });

  it("should render amber color when riskLevel is medium", () => {
    render(<ProgressBar value={50} riskLevel="medium" />);

    const fill = screen.getByTestId("progress-fill");
    expect(fill).toHaveClass("bg-amber-500");
  });

  it("should render red color when riskLevel is high", () => {
    render(<ProgressBar value={25} riskLevel="high" />);

    const fill = screen.getByTestId("progress-fill");
    expect(fill).toHaveClass("bg-red-600");
  });

  it("should handle 0% edge case correctly", () => {
    render(<ProgressBar value={0} />);

    expect(screen.getByText("0%")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "0"
    );
    expect(screen.getByTestId("progress-fill")).toHaveStyle({ width: "0%" });
  });

  it("should handle 100% edge case correctly", () => {
    render(<ProgressBar value={100} />);

    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "100"
    );
    expect(screen.getByTestId("progress-fill")).toHaveStyle({ width: "100%" });
  });

  it("should clamp values below 0 to 0% and above 100 to 100%", () => {
    const { rerender } = render(<ProgressBar value={-15} />);
    expect(screen.getByText("0%")).toBeInTheDocument();
    expect(screen.getByTestId("progress-fill")).toHaveStyle({ width: "0%" });

    rerender(<ProgressBar value={140} />);
    expect(screen.getByText("100%")).toBeInTheDocument();
    expect(screen.getByTestId("progress-fill")).toHaveStyle({ width: "100%" });
  });
});