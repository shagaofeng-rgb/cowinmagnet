"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

export function HeroDemonstration({ children, illustration, pause, resume }: {
  children: ReactNode; illustration: string; pause: string; resume: string;
}) {
  const [paused, setPaused] = useState(false);
  const label = paused ? resume : pause;
  const Icon = paused ? Play : Pause;
  return (
    <div className="cowin-home-hero-equipment" data-motion-paused={paused}>
      {children}
      <div className="cowin-home-demo-caption">
        <span className="cowin-home-illustration-tag">{illustration}</span>
        <button className="cowin-home-demo-playback" type="button" aria-controls="cowin-separation-demo"
          aria-label={label} title={label} onClick={() => setPaused(value => !value)}>
          <Icon size={15} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

type Section = { id: string; label: string };
type SiteTracker = Window & { __cowinTrackEvent?: (type: string, extra: { targetText: string }) => void };

export function HomeSectionNavigation({ sections, label }: { sections: Section[]; label: string }) {
  const [active, setActive] = useState(sections[0].id);
  const navigation = useRef<HTMLElement>(null);

  useEffect(() => {
    const home = navigation.current?.closest(".cowin-home");
    if (!home) return;
    const regions = Array.from(home.querySelectorAll<HTMLElement>("[data-home-section]"));
    const tracks = (element: HTMLElement) => {
      const event = element.dataset.homeEvent;
      if (event) (window as SiteTracker).__cowinTrackEvent?.(event, { targetText: element.dataset.homeValue || "" });
    };
    const onClick = (event: Event) => {
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-home-event]") : null;
      if (target && !(target instanceof HTMLFormElement)) tracks(target);
    };
    const onSubmit = (event: Event) => {
      if (event.target instanceof HTMLFormElement) tracks(event.target);
    };
    const current = new IntersectionObserver(() => {
      const readingLine = window.innerHeight * 0.28;
      const currentRegion = [...regions].reverse().find((region) => region.getBoundingClientRect().top < readingLine);
      if (currentRegion) setActive(currentRegion.id);
    }, { rootMargin: "-27% 0px -72% 0px" });
    const motion = new IntersectionObserver((entries) => {
      for (const entry of entries) (entry.target as HTMLElement).dataset.visible = entry.isIntersecting ? "true" : "false";
    });
    const syncVisibility = () => home.setAttribute("data-page-active", String(!document.hidden));
    syncVisibility();
    document.addEventListener("visibilitychange", syncVisibility);
    regions.forEach((region) => { current.observe(region); motion.observe(region); });
    home.addEventListener("click", onClick);
    home.addEventListener("submit", onSubmit);
    return () => {
      current.disconnect();
      motion.disconnect();
      document.removeEventListener("visibilitychange", syncVisibility);
      home.removeAttribute("data-page-active");
      home.removeEventListener("click", onClick);
      home.removeEventListener("submit", onSubmit);
    };
  }, []);

  return (
    <nav ref={navigation} className="cowin-home-section-nav" aria-label={label}>
      {sections.map(({ id, label: name }, index) => (
        <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined} onClick={() => setActive(id)}>
          <span className="cowin-home-section-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <span className="cowin-home-section-name">{name}</span>
        </a>
      ))}
    </nav>
  );
}
