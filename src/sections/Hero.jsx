import { Canvas } from "@react-three/fiber";
import { Suspense, useRef } from "react";
import { scrollToSection } from "../lib/scroll";
import CanvasBoundary from "../components/CanvasBoundary";
import Loader from "../components/Loader";
import Plane from "../models/Plane";
import { useState } from "react";
import Earth from "../models/Eearth";
import useInView from "../hooks/useInView";
import useScrollProgress from "../hooks/useScrollProgress";

const Hero = () => {
  const sectionRef = useRef(null);
  // Stop rendering the 3D scene once the hero has scrolled out of view.
  const inView = useInView(sectionRef);
  // Home → About: the models react while About slides in.
  // Runs from the start of the hold (the Hero holding still) until About
  // reaches the top.
  const departureRef = useScrollProgress(
    () => document.querySelector("[data-hold]"),
    "top bottom",
    "top top",
    () => document.getElementById("about")?.closest("[data-panel]")
  );
  const [isRotating, setIsRotating] = useState(false);
  const [currentStage, setCurrentStage] = useState(1);

  const adjustPlaneForScreenSize = () => {
    let screenScale, screenPosition;

    if (window.innerWidth < 768) {
      screenScale = [1, 1, 1];
      screenPosition = [0, -1, -2];
    } else {
      screenScale = [2, 2, 2];
      screenPosition = [0, -2, -4];
    }

    return [screenScale, screenPosition];
  };

  const adjustEarthForScreenSize = () => {
    let screenScale, screenPosition;
    let rotation = [0.1, 4.7, 0];

    if (window.innerWidth < 768) {
      screenScale = [2, 2, 2];
      screenPosition = [0, -6.5, -43];
    } else {
      screenScale = [2.5, 2.5, 2.5];
      screenPosition = [0, -6.5, -43];
    }
    return [screenScale, screenPosition, rotation];
  };

  const [planeScale, planePosition] = adjustPlaneForScreenSize();

  const [earthScale, earthPosition, earthRotation] = adjustEarthForScreenSize();

  return (
    <section
      ref={sectionRef}
      id="home"
      data-section
      className="stack-section w-full h-screen relative overflow-hidden bg-surface text-foreground"
    >
        {/* Subtle background grid overlay */}
        <div
          className="absolute inset-0 z-0 pointer-events-none"
          style={{
            backgroundImage: `linear-gradient(rgba(26,26,26,1) 1px, transparent 1px), linear-gradient(90deg, rgba(26,26,26,1) 1px, transparent 1px)`,
            backgroundSize: "60px 60px",
            opacity: 0.03,
          }}
        />


        {/* Frame layout — edge-pinned content, center clear for 3D */}
        <div className="absolute inset-0 z-10 pointer-events-none p-4 sm:p-6 md:p-10 flex flex-col justify-between">
          {/* Top row: heading left, metadata right */}
          <div className="flex justify-between items-start pt-20 md:pt-20">
            <div className="max-w-xs">
              <h1 data-reveal-title className="text-2xl sm:text-3xl md:text-5xl font-bold tracking-tighter leading-none">
                CRAFTING
                <br />
                NEW
                <br />
                WORLDS.
              </h1>
            </div>
            <div data-reveal className="hidden md:block text-right">
              <p
                className="text-[10px] uppercase tracking-widest opacity-40 mb-1"
                style={{ fontFamily: "'IBM Plex Mono', monospace" }}
              >
                Current Location
              </p>
              <p className="text-xs font-medium">Sheffield, UK / 53.3811° N</p>
            </div>
          </div>

          {/* Bottom row: description + CTA left, timestamp right */}
          <div className="flex flex-col md:flex-row justify-between items-end pb-4 md:pb-6">
            <div data-reveal className="max-w-sm pointer-events-auto">
              <p className="text-xs md:text-sm font-light leading-relaxed mb-4 md:mb-5 opacity-60 hidden sm:block">
                A Cloud Application Developer building IoT ecosystems and
                cloud-native infrastructure on AWS. Refactoring legacy systems
                into modern, scalable microservices.
              </p>
              <a
                href="#projects"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection("projects");
                }}
                className="inline-block px-5 py-2.5 md:px-6 md:py-3 bg-foreground text-surface text-[10px] uppercase tracking-widest font-bold hover:bg-zinc-800 transition-all"
              >
                See Projects
              </a>
            </div>
            <div data-reveal className="mt-6 md:mt-0 text-right">
              <div
                className="text-[9px] uppercase tracking-[0.5em] opacity-20"
                style={{ fontFamily: "'IBM Plex Mono', monospace" }}
              >
                EST. 2024 — PERSISTENT
              </div>
            </div>
          </div>
        </div>

        {/* 3D Canvas — full screen, behind frame content */}
        <CanvasBoundary>
          <Canvas
            className={`absolute inset-0 w-full h-full bg-transparent ${
              isRotating ? "cursor-grabbing" : "cursor-grab"
            }`}
            camera={{ near: 0.1, far: 1000 }}
            frameloop={inView ? "always" : "never"}
            // Measure with offsetWidth/Height: the section is scaled and skewed
            // during transitions, and getBoundingClientRect would resize the
            // canvas (and shift the camera) every frame.
            resize={{ offsetSize: true, scroll: false }}
            // Vertical swipes scroll the page; horizontal drags spin the globe.
            style={{ position: "absolute", touchAction: "pan-y" }}
          >
            <Suspense fallback={<Loader />}>
              <directionalLight position={[1, 1, 1]} intensity={2} />
              <ambientLight intensity={1} />
              <hemisphereLight
                sktyColor="#b1e1ff"
                groundColor="#000000"
                intensity={0.5}
              />
              <Earth
                position={earthPosition}
                scale={earthScale}
                rotation={earthRotation}
                isRotating={isRotating}
                setIsRotating={setIsRotating}
                setCurrentStage={setCurrentStage}
                departureRef={departureRef}
              />
              <Plane
                position={planePosition}
                scale={planeScale}
                isRotating={isRotating}
                setIsRotating={setIsRotating}
                rotation={[0, 20, 0]}
                departureRef={departureRef}
                departureScene={{
                  plane: { x: planePosition[0], y: planePosition[1], z: planePosition[2] },
                  earth: { x: earthPosition[0], y: earthPosition[1], z: earthPosition[2] },
                  // measured from the models' vertices: globe radius 9.25 and
                  // plane (outermost point, spinning propeller included) ≈1.2 per unit of scale
                  earthRadius: 9.25 * earthScale[0],
                  planeRadius: 1.2 * planeScale[0],
                }}
              />
            </Suspense>
          </Canvas>
        </CanvasBoundary>

        {/* Decorative left side element */}
        <div className="absolute top-1/2 left-6 -translate-y-1/2 hidden lg:flex flex-col items-center opacity-20 pointer-events-none z-20">
          <div className="h-24 w-px bg-foreground mb-3" />
          <span
            className="text-[8px] uppercase tracking-widest"
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              writingMode: "vertical-lr",
              transform: "rotate(180deg)",
            }}
          >
            Navigation Node
          </span>
        </div>

        {/* Decorative right side element */}
        <div className="absolute top-1/2 right-6 -translate-y-1/2 hidden lg:flex flex-col items-center opacity-20 pointer-events-none z-20">
          <span
            className="text-[8px] uppercase tracking-widest mb-3"
            style={{
              fontFamily: "'IBM Plex Mono', monospace",
              writingMode: "vertical-lr",
            }}
          >
            System Protocol
          </span>
          <div className="h-24 w-px bg-foreground" />
        </div>
    </section>
  );
};

export default Hero;
