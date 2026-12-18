import { Component } from 'react'
import ErrorFallback from '@/shared/ui/ErrorFallback'

// Application-level React Error Boundary. A class component is required:
// React's boundary lifecycle (getDerivedStateFromError) has no hook equivalent.
//
// It catches errors thrown while rendering, in lifecycle methods, and in
// constructors of its descendants. It does NOT catch event handler errors,
// asynchronous callbacks, rejected promises, errors in the boundary itself, or
// anything that fails before it mounts.
//
// Only a boolean is stored; the error object is neither kept nor displayed.
// componentDidCatch is deliberately not used: React already reports caught
// errors to the console, and there is no reporting service to send them to.
//
// Recovery is manual: "Try again" clears the flag and re-renders the children.
// That remounts the subtree, so component-local state may be lost, and the
// error can simply occur again, which shows the fallback again.
class ErrorBoundary extends Component {
  state = { hasError: false }

  static getDerivedStateFromError() {
    return { hasError: true }
  }

  handleReset = () => {
    this.setState({ hasError: false })
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback onReset={this.handleReset} />
    }
    return this.props.children
  }
}

export default ErrorBoundary
