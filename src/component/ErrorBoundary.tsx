'use client';

import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends React.Component<
  {children: React.ReactNode},
  ErrorBoundaryState
> {
  constructor(props: {children: React.ReactNode}) {
    super(props);
    this.state = {hasError: false, error: null};
  }

  static getDerivedStateFromError(error: Error) {
    return {hasError: true, error};
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{padding: 40, fontFamily: 'monospace', color: 'red'}}>
          <h2>Client Error Caught:</h2>
          <pre style={{whiteSpace: 'pre-wrap', wordBreak: 'break-all'}}>
            {this.state.error?.message}
          </pre>
          <pre style={{whiteSpace: 'pre-wrap', wordBreak: 'break-all', fontSize: 12, marginTop: 20}}>
            {this.state.error?.stack}
          </pre>
        </div>
      );
    }

    return this.props.children;
  }
}
