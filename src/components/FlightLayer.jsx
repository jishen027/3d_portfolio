/* eslint-disable react/prop-types, react/no-unknown-property -- no prop-types in this repo; R3F light props */
import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import FlyingPlane from "../models/FlyingPlane";

/**
 * A transparent, click-through 3D layer over the whole page that carries the
 * plane between sections. Sits below the mobile menu (z-40) and header (z-50).
 */

const FlightLayer = ({ flight }) => (
  <div data-flight-layer aria-hidden="true" className="fixed inset-0 z-30 pointer-events-none">
    <Canvas
      camera={{ position: [0, 0, 5], fov: 75, near: 0.1, far: 1000 }}
      resize={{ offsetSize: true, scroll: false }}
      style={{ pointerEvents: "none" }}
      gl={{ alpha: true, antialias: true }}
    >
      {/* Same lighting as the Hero canvas, so the plane looks the same. */}
      <directionalLight position={[1, 1, 1]} intensity={2} />
      <ambientLight intensity={1} />
      <hemisphereLight groundColor="#000000" intensity={0.5} />
      <Suspense fallback={null}>
        <FlyingPlane flight={flight} />
      </Suspense>
    </Canvas>
  </div>
);

export default FlightLayer;
