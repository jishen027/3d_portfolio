import { useEffect, useRef, useState } from "react";
import Navbar from "./components/Navbar";
import useReveal from "./hooks/useReveal";
import useStackedSections from "./hooks/useStackedSections";
import { initSmoothScroll } from "./lib/scroll";
import { About, Contact, Hero, Projects } from "./sections";

const App = () => {
  const [active, setActive] = useState("home");
  const containerRef = useRef(null);

  useEffect(() => initSmoothScroll(), []);
  useStackedSections(containerRef, setActive);
  useReveal(containerRef);

  return (
    <>
      <Navbar active={active} />
      <main ref={containerRef}>
        {/* Each panel wraps one section so the pin and the scale/dim tween
            act on different elements. */}
        <div data-panel className="stack-panel"><Hero /></div>
        <div data-panel className="stack-panel"><About /></div>
        <div data-panel className="stack-panel"><Projects /></div>
        <div data-panel className="stack-panel"><Contact /></div>
      </main>
    </>
  );
};

export default App;
