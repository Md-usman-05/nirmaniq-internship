import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TaskList, type Task } from "./TaskList";

const sampleTasks: Task[] = [
  { id: "1", title: "Pour Floor 1 concrete", completed: false },
  { id: "2", title: "Inspect steel rebar", completed: true },
];

describe("TaskList", () => {
  it("should render empty state when there are no tasks", () => {
    render(<TaskList />);

    expect(screen.getByText(/no tasks found/i)).toBeInTheDocument();
  });

  it("should add a new task and clear the input when user submits the form", async () => {
    const user = userEvent.setup();
    render(<TaskList />);

    const input = screen.getByLabelText(/new task/i);
    await user.type(input, "Install elevator shaft");
    await user.click(screen.getByRole("button", { name: /add task/i }));

    expect(screen.getByText("Install elevator shaft")).toBeInTheDocument();
    expect(screen.queryByText(/no tasks found/i)).not.toBeInTheDocument();
    expect(input).toHaveValue("");
  });

  it("should not add a task when input is empty or whitespace only", async () => {
    const user = userEvent.setup();
    render(<TaskList />);

    const input = screen.getByLabelText(/new task/i);
    await user.type(input, "   ");
    await user.click(screen.getByRole("button", { name: /add task/i }));

    expect(screen.getByText(/no tasks found/i)).toBeInTheDocument();
  });

  it("should toggle task completion when checkbox is clicked", async () => {
    const user = userEvent.setup();
    render(<TaskList initialTasks={sampleTasks} />);

    const checkbox = screen.getByRole("checkbox", {
      name: /pour floor 1 concrete/i,
    });
    expect(checkbox).not.toBeChecked();

    await user.click(checkbox);
    expect(checkbox).toBeChecked();

    await user.click(checkbox);
    expect(checkbox).not.toBeChecked();
  });

  it("should remove a task when its delete button is clicked", async () => {
    const user = userEvent.setup();
    render(<TaskList initialTasks={[sampleTasks[0]]} />);

    await user.click(
      screen.getByRole("button", { name: /delete pour floor 1 concrete/i })
    );

    expect(
      screen.queryByText("Pour Floor 1 concrete")
    ).not.toBeInTheDocument();
    expect(screen.getByText(/no tasks found/i)).toBeInTheDocument();
  });

  it("should filter tasks by Active, Completed, and All", async () => {
    const user = userEvent.setup();
    render(<TaskList initialTasks={sampleTasks} />);

    // Filter: Active
    await user.click(screen.getByRole("button", { name: /^active$/i }));
    expect(screen.getByText("Pour Floor 1 concrete")).toBeInTheDocument();
    expect(screen.queryByText("Inspect steel rebar")).not.toBeInTheDocument();

    // Filter: Completed
    await user.click(screen.getByRole("button", { name: /^completed$/i }));
    expect(screen.getByText("Inspect steel rebar")).toBeInTheDocument();
    expect(
      screen.queryByText("Pour Floor 1 concrete")
    ).not.toBeInTheDocument();

    // Filter: All
    await user.click(screen.getByRole("button", { name: /^all$/i }));
    expect(screen.getByText("Pour Floor 1 concrete")).toBeInTheDocument();
    expect(screen.getByText("Inspect steel rebar")).toBeInTheDocument();
  });

  it("should show empty state when no tasks match the selected filter", async () => {
    const user = userEvent.setup();
    render(<TaskList initialTasks={[sampleTasks[0]]} />);

    await user.click(screen.getByRole("button", { name: /^completed$/i }));

    expect(screen.getByText(/no tasks found/i)).toBeInTheDocument();
  });
});