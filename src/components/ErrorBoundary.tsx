import React from 'react';

interface Props {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary] Caught error:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            height: '100%',
            minHeight: 320,
            gap: 16,
            padding: 24,
            direction: 'rtl',
            textAlign: 'center',
            backgroundColor: 'var(--dn-background)',
          }}
        >
          <div
            style={{
              width: 88,
              height: 88,
              borderRadius: '50%',
              background: 'var(--gradient-brand)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 10px 32px rgba(112,35,54,0.28)',
              marginBottom: 4,
            }}
          >
            <span
              className="material-symbols-outlined"
              aria-hidden="true"
              style={{
                fontSize: 44,
                color: '#fff',
                fontVariationSettings: "'FILL' 1",
              }}
            >
              error_outline
            </span>
          </div>
          <p
            style={{
              color: 'var(--dn-on-surface)',
              fontFamily: 'var(--font-display)',
              fontSize: 20,
              fontWeight: 700,
              margin: 0,
              lineHeight: 1.4,
              maxWidth: 280,
            }}
          >
            משהו השתבש — נסה/י לטעון מחדש
          </p>
          <p
            style={{
              color: 'var(--dn-on-surface-variant)',
              fontFamily: 'var(--font-body)',
              fontSize: 14,
              margin: 0,
              lineHeight: 1.6,
              maxWidth: 260,
            }}
          >
            אירעה תקלה לא צפויה. רענון של המסך בדרך כלל פותר את הבעיה.
          </p>
          <button
            onClick={() => window.location.reload()}
            style={{
              marginTop: 4,
              padding: '12px 32px',
              borderRadius: 'var(--r-pill, 999px)',
              background: 'var(--dn-primary)',
              color: '#fff',
              border: 'none',
              cursor: 'pointer',
              fontSize: 14,
              fontWeight: 700,
              fontFamily: 'var(--font-body)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              boxShadow: '0 6px 18px rgba(112,35,54,0.32)',
            }}
          >
            <span
              className="material-symbols-outlined"
              aria-hidden="true"
              style={{ fontSize: 18 }}
            >
              refresh
            </span>
            טעינה מחדש
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
