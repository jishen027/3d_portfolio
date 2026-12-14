import React, { useRef, useEffect } from "react";
import { useGLTF, useAnimations } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import planeScene from "../assets/3d/plane.glb";
import { orbitPose, orbitTarget, stepOrbit } from "../lib/reactions";

// Shortest signed angle from a to b, so turning never adds a full spin.
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// departureRef: scroll progress of Home → About (see useScrollProgress);
// departureScene: { plane, earth, earthRadius } world positions for its path.
const Plane = ({ isRotating, departureRef, departureScene, ...props }) => {
  const ref = useRef();
  const mouseX = useRef(0);
  const mouseY = useRef(0);
  // Orbit angle round the globe (only ever increases; see stepOrbit).
  const orbit = useRef(0);
  const cursorOffset = useRef({ x: 0, y: 0 });
  // Base position from props (set once, so the attraction offsets from it)
  const basePosition = useRef(null);

  const { scene, animations } = useGLTF(planeScene);
  const { actions } = useAnimations(animations, ref);

  useEffect(() => {
    if (actions && actions["Take 001"]) {
      actions["Take 001"].play();
    }
    if (ref.current) {
      ref.current.rotation.y = 1.5;
      ref.current.rotation.x = 0.5;
      ref.current.rotation.z = 0.5;
    }
  }, [actions]);

  // Global mouse tracking for cursor-attraction effect
  useEffect(() => {
    const onMouseMove = (e) => {
      mouseX.current = (e.clientX / window.innerWidth) * 2 - 1;   // -1 … +1
      mouseY.current = -(e.clientY / window.innerHeight) * 2 + 1; // -1 … +1
    };
    window.addEventListener("mousemove", onMouseMove);
    return () => window.removeEventListener("mousemove", onMouseMove);
  }, []);

  useFrame((state, delta) => {
    if (ref.current && props.position) {
      // Capture base position on first frame
      if (!basePosition.current) {
        basePosition.current = {
          x: props.position[0],
          y: props.position[1],
          z: props.position[2],
          scale: ref.current.scale.x,
        };
      }

      // Home → About: orbit round the globe. The orbit angle only grows, so
      // the plane goes behind the globe on the way down and carries on round
      // the other side to the front on the way back up — never backwards.
      const progress = departureRef?.current ?? { progress: 0, direction: 1 };
      const scene = departureScene ?? { plane: basePosition.current, earth: { x: 0, y: -6.5, z: -43 }, earthRadius: 16 };
      orbit.current = stepOrbit(orbit.current, orbitTarget(progress.progress, progress.direction), delta);
      const o = orbitPose(orbit.current, scene);

      // Exactly on the path (its clearance from the globe is computed for it),
      // plus a lazily smoothed cursor offset that only applies near the front.
      const attractStrength = 0.5;
      cursorOffset.current.x += (mouseX.current * attractStrength - cursorOffset.current.x) * 0.04;
      cursorOffset.current.y += (mouseY.current * attractStrength - cursorOffset.current.y) * 0.04;
      ref.current.position.set(
        o.x + cursorOffset.current.x * o.attract,
        o.y + cursorOffset.current.y * o.attract,
        o.z
      );
      // Same size on screen wherever it is on the orbit.
      ref.current.scale.setScalar(basePosition.current.scale * o.size);

      // Near the front it tilts towards the cursor; along the orbit it faces
      // the way it flies.
      const targetRotationX = 0.5 - mouseY.current * 0.5 * o.attract;
      const cursorHeading = 1.5 + mouseX.current * 0.5;
      const targetRotationY = o.heading + turn(o.heading, cursorHeading) * o.attract;

      ref.current.rotation.x = THREE.MathUtils.lerp(ref.current.rotation.x, targetRotationX, 3 * delta);
      ref.current.rotation.y += turn(ref.current.rotation.y, targetRotationY) * Math.min(1, 6 * delta);
    }
  });

  return (
    <mesh ref={ref} {...props}>
      <primitive object={scene} />
    </mesh>
  );
};

export default Plane;
