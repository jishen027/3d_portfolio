import React, { Suspense, useEffect, useRef, useState } from "react";
import Fox from "../models/Fox";
import { Canvas } from "@react-three/fiber";
import CanvasBoundary from "../components/CanvasBoundary";
import Loader from "../components/Loader";
import useAlert from "../hooks/useAlert";
import Alert from "../components/Alert";
import CTA from "../components/CTA";
import useInView from "../hooks/useInView";
import useScrollProgress from "../hooks/useScrollProgress";

const CONTACT_EMAIL = "jebl@thaumion.com";

const Contact = () => {
  const [form, setForm] = useState({ name: "", email: "", message: "" });
  const [currentAnimation, setCurrentAnimation] = useState("idle");

  const { alert, showAlert, hideAlert } = useAlert();

  // Mount the fox only when Contact is within a screen of the viewport, and
  // pause it again when it scrolls away.
  const foxRef = useRef(null);
  const near = useInView(foxRef, "100% 0px");
  const visible = useInView(foxRef);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    if (near) setMounted(true);
  }, [near]);

  // The fox walks in from the right as its spot scrolls into view.
  const entryRef = useScrollProgress(() => foxRef.current, "top bottom", "center center");

  const handleChange = ({ target: { name, value } }) => {
    setForm({ ...form, [name]: value });
  };

  // No mail service: the form opens the visitor's own email app, addressed to
  // CONTACT_EMAIL, with their message filled in.
  const handleSubmit = (e) => {
    e.preventDefault();
    setCurrentAnimation("hit");
    const subject = `Portfolio enquiry from ${form.name}`;
    const body = `${form.message}\n\n— ${form.name} (${form.email})`;
    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    showAlert(true, "Opening your email app…", "success");
    setTimeout(() => {
      setCurrentAnimation("idle");
      hideAlert();
    }, 3000);
  };

  const handleFocus = () => setCurrentAnimation("walk");
  const handleBlur = () => setCurrentAnimation("idle");

  return (
    <section
      id="contact"
      data-section
      className="stack-section relative w-full min-h-screen pt-40 px-8 md:px-24 pb-24 bg-[#F2F2F2]">
      {alert.show && <Alert {...alert} />}

      <div className="flex lg:flex-row flex-col gap-16">
        {/* Left: Form */}
        <div className="flex-1 min-w-[50%] flex flex-col">
          <p data-reveal className="font-mono text-[10px] uppercase tracking-[0.4em] mb-6 opacity-40 text-black">
            [ Communication Protocol ]
          </p>
          <h1 data-reveal-title className="text-5xl md:text-7xl font-bold tracking-tighter leading-tight mb-12 text-[#1A1A1A]">
            Get in{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-black to-zinc-400">
              Touch.
            </span>
          </h1>

          <p data-reveal className="text-sm text-zinc-500 mb-12 -mt-8">
            Email me at{" "}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="text-[#1A1A1A] underline underline-offset-4 hover:text-zinc-600"
            >
              {CONTACT_EMAIL}
            </a>
            , or use the form below.
          </p>

          <form className="space-y-8 max-w-md" onSubmit={handleSubmit}>
            <div data-reveal className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest opacity-40 text-black block">
                Name
              </label>
              <input
                type="text"
                name="name"
                placeholder="Your Name"
                value={form.name}
                onChange={handleChange}
                onFocus={handleFocus}
                onBlur={handleBlur}
                required
                className="w-full bg-transparent border-b border-zinc-300 py-3 focus:outline-none focus:border-black transition-colors text-[#1A1A1A] placeholder:text-zinc-400 placeholder:text-sm"
              />
            </div>

            <div data-reveal className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest opacity-40 text-black block">
                Email
              </label>
              <input
                type="email"
                name="email"
                placeholder="Your Email"
                value={form.email}
                onChange={handleChange}
                onFocus={handleFocus}
                onBlur={handleBlur}
                required
                className="w-full bg-transparent border-b border-zinc-300 py-3 focus:outline-none focus:border-black transition-colors text-[#1A1A1A] placeholder:text-zinc-400 placeholder:text-sm"
              />
            </div>

            <div data-reveal className="space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-widest opacity-40 text-black block">
                Message
              </label>
              <textarea
                name="message"
                placeholder="Your Message"
                rows={4}
                value={form.message}
                onChange={handleChange}
                onFocus={handleFocus}
                onBlur={handleBlur}
                required
                className="w-full bg-transparent border-b border-zinc-300 py-3 focus:outline-none focus:border-black transition-colors resize-none text-[#1A1A1A] placeholder:text-zinc-400 placeholder:text-sm"
              />
            </div>

            <button
              data-reveal
              type="submit"
              onFocus={handleFocus}
              onBlur={handleBlur}
              className="w-full py-5 bg-black text-white text-[10px] font-bold uppercase tracking-[0.4em] hover:bg-zinc-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Send Message
            </button>
          </form>
        </div>

        {/* Right: 3D Fox */}
        <div ref={foxRef} data-reveal data-fox className="lg:w-1/2 w-full lg:h-auto md:h-[550px] h-[350px]">
          {mounted && (
          <CanvasBoundary>
            <Canvas
              frameloop={visible ? "always" : "never"}
              // offsetWidth/Height ignore the transition transforms (see Hero).
              resize={{ offsetSize: true, scroll: false }}
              camera={{
                position: [0, 0, 5],
                fov: 75,
                near: 0.1,
                far: 1000,
              }}
            >
              <directionalLight intensity={2.5} position={[0, 0, 1]} />
              <ambientLight intensity={0.5} />
              <Suspense fallback={<Loader />}>
                <Fox
                  currentAnimation={currentAnimation}
                  entryRef={entryRef}
                  onAnimChange={(name) => {
                    if (foxRef.current) foxRef.current.dataset.foxAnim = name;
                  }}
                  position={[0.5, 0.35, 0]}
                  rotation={[12.629, -0.6, 0]}
                  scale={[0.5, 0.5, 0.5]}
                />
              </Suspense>
            </Canvas>
          </CanvasBoundary>
          )}
        </div>
      </div>

      {/* CTA Footer */}
      <hr className="border-t border-zinc-200 mt-16 mb-8" />
      <CTA />
    </section>
  );
};

export default Contact;
