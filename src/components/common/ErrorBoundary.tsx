import { Component, type ReactNode } from "react";

/** 렌더나 effect에서 오류가 나면 안의 그림만 뺀다. requestAnimationFrame 안의 오류는 잡지 못한다 */
export class ErrorBoundary extends Component<{ children: ReactNode }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    return this.state.hasError ? null : this.props.children;
  }
}
