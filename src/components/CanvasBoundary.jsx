import { Component } from "react";

// A 3D canvas throws when the browser has no WebGL (remote desktops, VMs, GPU
// blocked) or a model fails to load. Without this, that error unmounts the
// whole page; with it, only the 3D scene goes missing.
class CanvasBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    // eslint-disable-next-line react/prop-types
    return this.state.failed ? null : this.props.children;
  }
}

export default CanvasBoundary;
