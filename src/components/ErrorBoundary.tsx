import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected error occurred.',
    };
  }

  override render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      if (this.state.message.startsWith('{')) {
        try {
          const parsed = JSON.parse(this.state.message) as {
            error?: string;
            operationType?: string;
          };
          friendly =
            parsed.error ||
            `Could not complete ${parsed.operationType || 'database'} request.`;
        } catch {
          friendly = 'Unable to load student data right now.';
        }
      }

      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center">
            <h1 className="text-xl font-semibold text-slate-900">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              {friendly}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-[#14b89a] hover:bg-[#0fa085] rounded-full transition-colors cursor-pointer"
            >
              Reload SEEKHO AI
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
