import React, { useRef, useEffect } from "react";
import { useGLTF, useAnimations } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import planeScene from "../assets/3d/plane.glb";
import { departure } from "../lib/reactions";

// departureRef: scroll progress of Home → About (see useScrollProgress);
// departureScene: { plane, earth, earthRadius } world positions for its path.
const Plane = ({ isRotating, departureRef, departureScene, ...props }) => {
  const ref = useRef();
  const mouseX = useRef(0);
  const mouseY = useRef(0);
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
        };
      }

      // Home → About: swing round the side of the globe and fly behind it.
      const scene = departureScene ?? { plane: basePosition.current, earth: { x: 0, y: -6.5, z: -43 }, earthRadius: 16 };
      const d = departure(departureRef?.current.progress ?? 0, scene);
      const away = 1 - d.attract;

      // Calculate target position: the path plus the (fading) cursor offset
      const attractStrength = 0.5;
      const targetX = d.plane.x + mouseX.current * attractStrength * d.attract;
      const targetY = d.plane.y + mouseY.current * attractStrength * d.attract;

      // Follow the cursor lazily, but keep up with the scroll while departing.
      const follow = away > 0 ? 0.2 : 0.04;
      ref.current.position.x += (targetX - ref.current.position.x) * follow;
      ref.current.position.y += (targetY - ref.current.position.y) * follow;
      ref.current.position.z = d.plane.z;

      // Tilt towards the cursor in the Hero; turn to the path's heading as it leaves.
      const targetRotationX = 0.5 - mouseY.current * 0.5 * d.attract;
      const cursorHeading = 1.5 + mouseX.current * 0.5 * d.attract;
      const targetRotationY = cursorHeading + (d.heading - cursorHeading) * Math.min(1, away * 3);
      ref.current.rotation.z = 0.5 + d.bank;

      ref.current.rotation.x = THREE.MathUtils.lerp(ref.current.rotation.x, targetRotationX, 3 * delta);
      ref.current.rotation.y = THREE.MathUtils.lerp(ref.current.rotation.y, targetRotationY, 3 * delta);
    }
  });

  return (
    <mesh ref={ref} {...props}>
      <primitive object={scene} />
    </mesh>
  );
};

export default Plane;
