/* eslint-disable react/prop-types -- the repo does not use prop-types */
import { useEffect, useRef } from "react";
import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import planeScene from "../assets/3d/plane.glb";
import { LANDED_SIZE, POSES, flightState, mixPose, rectToPose, screenToWorld, visibleSize } from "../lib/flight";

// The plane that flies through the whole page (see FlightLayer).

const FlyingPlane = ({ flight }) => {
  const ref = useRef();
  const mouse = useRef({ x: 0, y: 0 });
  const smoothMouse = useRef({ x: 0, y: 0 });
  const landed = useRef(false);

  const { scene, animations } = useGLTF(planeScene);
  const { actions } = useAnimations(animations, ref);

  useEffect(() => {
    actions?.["Take 001"]?.play();
  }, [actions]);

  useEffect(() => {
    const onMove = (e) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, []);

  useFrame((state, delta) => {
    if (!ref.current) return;
    const P = POSES[flight.bp];
    const s = flightState(flight.progress, P);
    let pose = s.pose;

    // Landing: blend towards a spot beside the fox, read live so the plane
    // stays with the fox while the visitor scrolls inside Contact.
    if (s.land > 0) {
      const anchor = document.querySelector("[data-fox-anchor]");
      const viewport = { width: window.innerWidth, height: window.innerHeight };
      const target = anchor
        ? rectToPose(anchor.getBoundingClientRect(), viewport, LANDED_SIZE[flight.bp])
        : { ...P.park, x: 0.5, y: -0.4 };
      pose = mixPose(pose, target, s.land);
    }
    if (s.land >= 0.999 && !landed.current) {
      landed.current = true;
      window.dispatchEvent(new Event("plane:landed"));
    } else if (s.land < 0.5) {
      landed.current = false;
    }

    // Cursor attraction (Hero only) and a gentle bob while parked.
    const k = Math.min(1, 3 * delta);
    smoothMouse.current.x += (mouse.current.x - smoothMouse.current.x) * k;
    smoothMouse.current.y += (mouse.current.y - smoothMouse.current.y) * k;
    const x = pose.x + smoothMouse.current.x * 0.07 * s.attract;
    const y = pose.y + smoothMouse.current.y * 0.07 * s.attract + Math.sin(state.clock.elapsedTime * 2) * 0.012 * s.park;

    const vs = visibleSize(state.camera.fov, state.camera.position.z, state.size.width / state.size.height);
    const w = screenToWorld(x, y, vs);
    ref.current.position.set(w.x, w.y, 0);
    ref.current.scale.setScalar(pose.size * vs.height);
    ref.current.rotation.set(
      pose.rx - smoothMouse.current.y * 0.5 * s.attract,
      pose.ry + smoothMouse.current.x * 0.5 * s.attract,
      pose.rz,
      "XYZ"
    );

    // Test hook: where the plane is on screen, in px.
    window.__plane = {
      x: ((x + 1) / 2) * window.innerWidth,
      y: ((1 - y) / 2) * window.innerHeight,
    };
  });

  return (
    <group ref={ref}>
      {/* eslint-disable-next-line react/no-unknown-property -- R3F prop */}
      <primitive object={scene} />
    </group>
  );
};

export default FlyingPlane;
