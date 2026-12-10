"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Mountain, Pause, Play, Recycle, Truck, Wheat } from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";

const industryIcons = [Truck, Recycle, Mountain, Wheat];
type Industry = { id: string; name: string; description: string; image: string; href: string };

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

export function IndustrySwitcher({ industries, title, action, illustration }: {
  industries: Industry[];
  title: string;
  action: string;
  illustration: string;
}) {
  const [scene, setScene] = useState<{ selected: number; shown: number | null; loaded: number[] }>({
    selected: 0, shown: 0, loaded: []
  });
  const { selected, shown, loaded } = scene;
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function selectIndustry(index: number) {
    setScene(current => ({
      ...current, selected: index, shown: current.loaded.includes(index) ? index : current.shown
    }));
  }

  function imageReady(index: number) {
    setScene(current => {
      if (current.loaded.includes(index)) return current;
      return { ...current, loaded: [...current.loaded, index], shown: current.selected === index ? index : current.shown };
    });
  }

  function imageFailed(index: number) {
    setScene(current => ({
      ...current,
      loaded: current.loaded.filter(item => item !== index),
      shown: current.selected === index || current.shown === index ? null : current.shown
    }));
  }

  function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const moves: Record<string, number> = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 };
    let next = selected;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = industries.length - 1;
    else if (event.key in moves) next = (selected + moves[event.key] + industries.length) % industries.length;
    else return;
    event.preventDefault();
    tabs.current[next]?.focus();
    tabs.current[next]?.click();
  }

  return (
    <>
      <figure className="cowin-home-industry-art" aria-busy={shown !== null && selected !== shown}>
        {industries.map((item, index) => (index === selected || index === shown || loaded.includes(index)) && (
          <Image key={item.id} className="cowin-home-industry-photo" data-shown={shown === index}
            src={item.image} alt={shown === index ? item.name : ""} fill sizes="(max-width: 720px) 100vw, 62vw"
            loading={index === 0 ? "lazy" : "eager"} onLoad={() => imageReady(index)}
            onError={() => imageFailed(index)} />
        ))}
        {shown !== null && <figcaption>{illustration}</figcaption>}
      </figure>
      <div className="cowin-home-container cowin-home-industry-layout">
        <div className="cowin-home-industry-copy">
          <h2 id="cowin-home-industry-title" className="cowin-home-heading">{title}</h2>
          <div className="cowin-home-industry-tabs" role="tablist" aria-labelledby="cowin-home-industry-title"
            style={{ "--tab-index": selected, "--tab-count": industries.length } as CSSProperties}>
            {industries.map((item, index) => {
              const Icon = industryIcons[index];
              return (
                <button key={item.id} type="button" id={`cowin-home-tab-${item.id}`} role="tab" aria-selected={selected === index}
                  aria-controls={`cowin-home-panel-${item.id}`} tabIndex={selected === index ? 0 : -1}
                  ref={(button) => { tabs.current[index] = button; }} onKeyDown={handleKeyDown}
                  onClick={() => selectIndustry(index)} data-home-event="industry_select" data-home-value={item.id}>
                  <Icon size={28} strokeWidth={1.55} aria-hidden="true" />
                  <span>{item.name}</span>
                </button>
              );
            })}
          </div>
          <div className="cowin-home-industry-panels">
            {industries.map((item, index) => (
              <div key={item.id} className="cowin-home-industry-panel" role="tabpanel" id={`cowin-home-panel-${item.id}`}
                aria-labelledby={`cowin-home-tab-${item.id}`} hidden={selected !== index} inert={selected !== index}>
                <p>{item.description}</p>
                <Link href={item.href} className="cowin-home-text-link">{action} <ArrowRight size={17} aria-hidden="true" /></Link>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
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
      if (target) tracks(target);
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
    <nav ref={navigation} className="cowin-home-section-nav" aria-label={label} data-compact={active !== sections[0].id}>
      {sections.map(({ id, label: name }, index) => (
        <a key={id} href={`#${id}`} aria-current={active === id ? "location" : undefined} onClick={() => setActive(id)}>
          <span className="cowin-home-section-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          <span className="cowin-home-section-name">{name}</span>
        </a>
      ))}
    </nav>
  );
}
