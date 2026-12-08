import { describe, it, expect, beforeEach } from "vitest";
import { useAuthStore } from "./useAuthStore";

describe("useAuthStore", () => {
  beforeEach(() => {
    localStorage.clear();
    useAuthStore.setState({ token: null, role: null });
  });

  it("should initialize with null token and role", () => {
    const state = useAuthStore.getState();

    expect(state.token).toBeNull();
    expect(state.role).toBeNull();
  });

  it("should set token and role when setAuth is called", () => {
    useAuthStore.getState().setAuth("mock-jwt-token", "PM");

    const state = useAuthStore.getState();
    expect(state.token).toBe("mock-jwt-token");
    expect(state.role).toBe("PM");
  });

  it("should clear token and role when logout is called", () => {
    useAuthStore.getState().setAuth("mock-jwt-token", "SE");
    useAuthStore.getState().logout();

    const state = useAuthStore.getState();
    expect(state.token).toBeNull();
    expect(state.role).toBeNull();
  });

  it("should persist auth state to localStorage under auth-storage", () => {
    useAuthStore.getState().setAuth("persisted-jwt-123", "PM");

    const raw = localStorage.getItem("auth-storage");
    expect(raw).not.toBeNull();

    const parsed = JSON.parse(raw!);
    expect(parsed.state).toEqual({
      token: "persisted-jwt-123",
      role: "PM",
    });
  });

  it("should clear persisted state in localStorage when logout is called", () => {
    useAuthStore.getState().setAuth("persisted-jwt-123", "PM");
    useAuthStore.getState().logout();

    const parsed = JSON.parse(localStorage.getItem("auth-storage")!);
    expect(parsed.state).toEqual({
      token: null,
      role: null,
    });
  });

  it("should rehydrate state from localStorage on reload", async () => {
    localStorage.setItem(
      "auth-storage",
      JSON.stringify({
        state: { token: "rehydrated-token", role: "SE" },
        version: 0,
      })
    );

    await useAuthStore.persist.rehydrate();

    const state = useAuthStore.getState();
    expect(state.token).toBe("rehydrated-token");
    expect(state.role).toBe("SE");
  });
});