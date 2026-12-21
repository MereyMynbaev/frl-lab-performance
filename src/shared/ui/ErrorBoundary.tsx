import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from './StateViews';

interface Props {
  children: ReactNode;
  /** Changing this value resets the boundary (e.g. the current route). */
  resetKey?: unknown;
}
interface State {
  error: Error | null;
}

/** Isolates rendering failures so one broken feature does not take down the whole shell. */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidUpdate(prev: Props) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return <ErrorState message={this.state.error.message} onRetry={() => this.setState({ error: null })} />;
    }
    return this.props.children;
  }
}
