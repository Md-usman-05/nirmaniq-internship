"use client";

import React, { Component, type ErrorInfo, type ReactNode } from "react";
import { ErrorFallback } from "./ErrorFallback";

interface WidgetErrorBoundaryProps {
  children: ReactNode;
  widgetName?: string;
  resetKeys?: unknown[]; // Auto-recover when context (e.g. selectedTowerId) changes
  onReset?: () => void;  // Optional hook to clear parent state or React Query cache
}

interface WidgetErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class WidgetErrorBoundary extends Component<
  WidgetErrorBoundaryProps,
  WidgetErrorBoundaryState
> {
  state: WidgetErrorBoundaryState = {
    hasError: false,
    error: null,
  };

  // Phase 1 (Render): Flip boundary into fallback mode synchronously
  static getDerivedStateFromError(error: Error): WidgetErrorBoundaryState {
    return { hasError: true, error };
  }

  // Phase 2 (Commit): Log crash details + React component stack to monitoring
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error(`[WidgetErrorBoundary: ${this.props.widgetName ?? "Widget"}]`, {
      message: error.message,
      componentStack: errorInfo.componentStack,
    });
  }

  // Auto-Recovery: Clear error automatically if any tracked resetKey changes
  componentDidUpdate(prevProps: WidgetErrorBoundaryProps) {
    if (!this.state.hasError) return;

    const prevKeys = prevProps.resetKeys ?? [];
    const nextKeys = this.props.resetKeys ?? [];

    const hasChanged =
      prevKeys.length !== nextKeys.length ||
      prevKeys.some((key, idx) => !Object.is(key, nextKeys[idx]));

    if (hasChanged) {
      this.handleReset();
    }
  }

  // Manual Recovery: Triggered when the user clicks "Try Again"
  handleReset = () => {
    this.props.onReset?.();
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <ErrorFallback
          variant="widget"
          title={`${this.props.widgetName ?? "This widget"} failed to load`}
          description="Other sections on this page are still working normally."
          errorMessage={this.state.error?.message}
          onRetry={this.handleReset}
        />
      );
    }

    return this.props.children;
  }
}