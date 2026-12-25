import { Component, type ErrorInfo, type ReactNode } from "react";

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || "Something unexpected happened.",
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("CloudVerse UI Error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#070914] text-[#F1F5F9] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-[#0E1326] border border-[#242E52] p-6 space-y-4 text-center">
            <h1 className="font-display text-xl font-bold text-white">CloudVerse AI ran into a hiccup</h1>
            <p className="text-[13px] text-[#94A3B8] leading-relaxed break-words">
              {this.state.message.slice(0, 260)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white text-[13.5px] font-semibold"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
