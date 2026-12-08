import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useMutation } from "@tanstack/react-query";
import { CreateProjectForm } from "./CreateProjectForm";

vi.mock("@tanstack/react-query", () => ({
  useMutation: vi.fn(),
}));

describe("CreateProjectForm", () => {
  const mockMutate = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useMutation).mockReturnValue({
      mutate: mockMutate,
      isPending: false,
      isError: false,
    } as unknown as ReturnType<typeof useMutation>);
  });

  it("should show validation errors and not call mutate when fields are empty", async () => {
    const user = userEvent.setup();
    render(<CreateProjectForm />);

    await user.click(screen.getByRole("button", { name: /create project/i }));

    expect(screen.getByText(/project name is required/i)).toBeInTheDocument();
    expect(screen.getByText(/location is required/i)).toBeInTheDocument();
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it("should show validation error when project name is shorter than 3 characters", async () => {
    const user = userEvent.setup();
    render(<CreateProjectForm />);

    await user.type(screen.getByLabelText(/project name/i), "AB");
    await user.type(screen.getByLabelText(/location/i), "Bangalore");
    await user.click(screen.getByRole("button", { name: /create project/i }));

    expect(
      screen.getByText(/project name must be at least 3 characters/i)
    ).toBeInTheDocument();
    expect(mockMutate).not.toHaveBeenCalled();
  });

  it("should call mutate with trimmed values and trigger onSuccess when form is valid", async () => {
    const user = userEvent.setup();
    const onSuccess = vi.fn();

    // Capture the options passed to useMutation so we can simulate a successful response
    vi.mocked(useMutation).mockImplementation((options) => {
      return {
        mutate: (variables: unknown) => {
          mockMutate(variables);
          options?.onSuccess?.(
            { id: "1" },
            variables as never,
            undefined as never,
            undefined as never
          );
        },
        isPending: false,
        isError: false,
      } as unknown as ReturnType<typeof useMutation>;
    });

    render(<CreateProjectForm onSuccess={onSuccess} />);

    const nameInput = screen.getByLabelText(/project name/i);
    const locationInput = screen.getByLabelText(/location/i);

    await user.type(nameInput, "  Skyline Heights  ");
    await user.type(locationInput, "  Whitefield  ");
    await user.click(screen.getByRole("button", { name: /create project/i }));

    expect(mockMutate).toHaveBeenCalledWith({
      name: "Skyline Heights",
      location: "Whitefield",
    });
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(nameInput).toHaveValue("");
    expect(locationInput).toHaveValue("");
  });

  it("should disable inputs and show loading label when mutation is pending", () => {
    vi.mocked(useMutation).mockReturnValue({
      mutate: mockMutate,
      isPending: true,
      isError: false,
    } as unknown as ReturnType<typeof useMutation>);

    render(<CreateProjectForm />);

    const submitButton = screen.getByRole("button", { name: /creating\.\.\./i });
    expect(submitButton).toBeDisabled();
    expect(screen.getByLabelText(/project name/i)).toBeDisabled();
    expect(screen.getByLabelText(/location/i)).toBeDisabled();
  });

  it("should display an error alert when mutation fails", () => {
    vi.mocked(useMutation).mockReturnValue({
      mutate: mockMutate,
      isPending: false,
      isError: true,
    } as unknown as ReturnType<typeof useMutation>);

    render(<CreateProjectForm />);

    expect(
      screen.getByText(/failed to create project\. please try again\./i)
    ).toBeInTheDocument();
  });
});