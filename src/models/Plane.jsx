import React, { useRef, useEffect } from "react";
import { useGLTF, useAnimations } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import planeScene from "../assets/3d/plane.glb";
import { departure } from "../lib/reactions";

// departureRef: scroll progress of Home → About (see useScrollProgress).
const Plane = ({ isRotating, departureRef, ...props }) => {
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

      // Home → About: bank and fly off to the upper right.
      const d = departure(departureRef?.current.progress ?? 0);

      // Calculate target position based on base position + cursor offset
      const attractStrength = 0.5;
      const targetX = basePosition.current.x + d.planeX + mouseX.current * attractStrength * d.attract;
      const targetY = basePosition.current.y + d.planeY + mouseY.current * attractStrength * d.attract;

      // Follow the cursor lazily, but keep up with the scroll while departing.
      const follow = d.attract < 1 ? 0.2 : 0.04;
      ref.current.position.x += (targetX - ref.current.position.x) * follow;
      ref.current.position.y += (targetY - ref.current.position.y) * follow;
      ref.current.position.z = basePosition.current.z + d.planeZ;

      // Smoothly tilt the plane based on cursor position
      const targetRotationX = 0.5 - mouseY.current * 0.5 * d.attract + d.planePitch;
      const targetRotationY = 1.5 + mouseX.current * 0.5 * d.attract;
      ref.current.rotation.z = 0.5 + d.planeBank;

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
