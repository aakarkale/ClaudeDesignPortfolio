// ====================================================================
// Sections: About, Work (swipe deck + grid), Experience, Skills, Contact
// ====================================================================
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { SectionHead } from './chrome.jsx';
import {
  ReadingText, DotArt, WorkAccordion, PlayIcon, STAY, TimeMachine, ExplodedStack, Sunset, Waterline, useVelocityMarquee,
} from './scenes.jsx';

// ─── Stat — count-up animation triggered by hover ────────────────────
const STAT_FORMATTERS = {
  magnitude: (v) => {
    if (v >= 1_000_000) {
      const m = v / 1_000_000;
      const rounded = Math.round(m * 10) / 10;
      return (rounded % 1 === 0 ? rounded.toFixed(0) : rounded.toFixed(1)) + 'M';
    }
    if (v >= 1_000) return Math.round(v / 1000) + 'k';
    return Math.round(v).toString();
  },
};

function Stat({ num, label, tooltip, tooltipBend, animate, i }) {
  const [val, setVal] = useState(num);
  const [hovering, setHovering] = useState(false);
  const animRef = useRef(null);

  const stop = () => {
    if (animRef.current) {
      clearInterval(animRef.current);
      animRef.current = null;
    }
  };

  const onEnter = () => {
    setHovering(true);
    const FRAMES = 34;
    let frame = 0;
    stop();

    let renderFrame;
    if (animate && STAT_FORMATTERS[animate.fmt]) {
      const fmt = STAT_FORMATTERS[animate.fmt];
      const from = animate.from;
      const to = animate.to;
      renderFrame = (ease) => fmt(from + (to - from) * ease);
    } else {
      const m = num.match(/[\d.]+/);
      if (!m) return;
      const target = parseFloat(m[0]);
      const pre = num.slice(0, num.indexOf(m[0]));
      const suf = num.slice(num.indexOf(m[0]) + m[0].length);
      const isFloat = m[0].includes('.');
      renderFrame = (ease) => pre + (isFloat ? (target * ease).toFixed(1) : Math.round(target * ease)) + suf;
    }

    animRef.current = setInterval(() => {
      if (frame >= FRAMES) {
        stop();
        setVal(num);
        return;
      }
      const ease = 1 - Math.pow(1 - frame / FRAMES, 3);
      setVal(renderFrame(ease));
      frame++;
    }, 38);
  };

  const onLeave = () => {
    setHovering(false);
    stop();
    setVal(num);
  };

  useEffect(() => () => stop(), []);

  return (
    <div
      className={`stat ${hovering ? 'stat-hover' : ''}`}
      style={{ '--i': i }}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >
      <div className="stat-num">{val}</div>
      <div className="stat-label">{label}</div>
      {tooltip && (
        <div
          className={`stat-tooltip stat-tooltip--${tooltipBend === 'reverseL' ? 'rL' : 'L'}`}
          role="tooltip"
          aria-hidden={!hovering}
        >
          {tooltipBend === 'reverseL' ? (
            <svg
              className="stat-tooltip-Larrow"
              viewBox="0 0 60 50"
              width="60"
              height="50"
              aria-hidden="true"
            >
              <polygon points="52,10 60,10 56,0" />
              <path
                d="M 56 10 L 56 25 Q 56 40 41 40 L 4 40"
                fill="none"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          ) : (
            <svg
              className="stat-tooltip-Larrow"
              viewBox="0 0 60 50"
              width="60"
              height="50"
              aria-hidden="true"
            >
              <polygon points="0,10 8,10 4,0" />
              <path
                d="M 4 10 L 4 25 Q 4 40 19 40 L 56 40"
                fill="none"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          )}
          <div className="stat-tooltip-card">{tooltip}</div>
        </div>
      )}
    </div>
  );
}

// ─── About ───────────────────────────────────────────────────────────
export function About({ data, full }) {
  return (
    <section id="about" data-section="about" data-screen-label="02 About">
      <div className="container">
        <SectionHead index="01" title="About" />

        <div className="about-hero reveal">
          <h2 className="about-hero-text">
            Building the future,
            <span className="about-hero-accent"> one product at a time.</span>
          </h2>
          <div className="about-location reveal">
            <span className="about-location-dot" />
            <span>San Francisco, CA · Originally from Mumbai</span>
          </div>
        </div>

        {full ? <ReadingText paras={data.about} /> : (
          <div className="about-grid">
            <div className="about-body reveal">
              {data.about.slice(0,2).map((p, i) => <p key={i} className="about-para">{p}</p>)}
            </div>
            <div className="about-body reveal">
              {data.about.slice(2).map((p, i) => <p key={i} className="about-para">{p}</p>)}
            </div>
          </div>
        )}

        <div className="about-stats-grid reveal">
          {data.stats.map((s, i) => (
            <Stat
              key={i}
              num={s.num}
              label={s.label}
              tooltip={s.tooltip}
              tooltipBend={s.tooltipBend}
              animate={s.animate}
              i={i}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Work — Swipe deck (mobile) + Grid (desktop) ─────────────────────
export function Work({ data, projects, unlocked, full }) {
  const isMobile = useMediaQuery('(max-width: 768px)');
  // The accordion needs room for twelve spines plus one open panel.
  const roomy = useMediaQuery('(min-width: 1000px) and (min-height: 600px)');
  const head = <SectionHead index="02" title="Selected Work" sub="Things I've shipped, prototyped, and patent-filed." />;
  if (full && roomy) {
    return (
      <section id="work" data-section="work" data-screen-label="03 Work" className="is-scene">
        <WorkAccordion projects={projects} head={head} Face={ProjectCardFace} />
      </section>
    );
  }
  return (
    <section id="work" data-section="work" data-screen-label="03 Work">
      <div className="container">
        {head}

        {isMobile ? (
          <WorkCarousel projects={projects} art={full} />
        ) : (
          <WorkGrid projects={projects} unlocked={unlocked} />
        )}
      </div>
    </section>
  );
}

export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return matches;
}

// Mobile work carousel — horizontal scroll-snap deck, App Store style.
// Native momentum scrolling does the physics; a scroll-driven rAF adds
// the immersion: the centred card inflates while neighbours shrink,
// tilt away (coverflow-lite) and dim, card content parallaxes against
// the scroll, and each project's accent colour glows behind the deck,
// cross-fading as you browse. A haptic detent ticks on every snap
// (Android — iOS Safari has no vibration API), the progress bar is a
// live scrubber you can drag, and fast flicks stop at every card
// (scroll-snap-stop) so the detents land one by one.
// In the full view it also plays by itself, a card every few seconds. A
// finger anywhere on the deck takes over at once, and the card it leaves
// behind gets longer before the deck moves on.
const LINGER = 6000;

function WorkCarousel({ projects, art }) {
  const trackRef = useRef(null);
  const glowsRef = useRef(null);
  const fillRef = useRef(null);
  const scrubRef = useRef(null);
  const activeRef = useRef(0);
  const selfRef = useRef(false); // the deck is moving itself
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState(false);
  const [held, setHeld] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [turn, setTurn] = useState({ wait: STAY }); // a new object restarts the wait
  const n = projects.length;

  useEffect(() => {
    if (!art) return undefined;
    const io = new IntersectionObserver(([e]) => setSeen(e.intersectionRatio >= 0.6), { threshold: [0, 0.6] });
    io.observe(trackRef.current);
    return () => io.disconnect();
  }, [art]);

  useEffect(() => {
    if (!art || !playing || !seen || held) return undefined;
    const t = setTimeout(() => {
      // Only the track moves. scrollIntoView could nudge the page as well.
      const track = trackRef.current, item = track.children[(activeRef.current + 1) % n];
      selfRef.current = true;
      track.scrollTo({ left: item.offsetLeft - (track.clientWidth - item.offsetWidth) / 2, behavior: 'smooth' });
      setTurn({ wait: STAY });
    }, turn.wait);
    return () => clearTimeout(t);
  }, [art, playing, seen, held, turn, n]);

  const hold = () => { selfRef.current = false; setHeld(true); };
  const release = () => { setHeld(false); setTurn({ wait: LINGER }); };

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, scheduled = false;

    const frame = () => {
      scheduled = false;
      const items = track.children;
      if (!items.length) return;
      const tr = track.getBoundingClientRect();
      const mid = tr.left + tr.width / 2;
      const glows = glowsRef.current ? glowsRef.current.children : [];
      let best = 0, bestD = Infinity;

      for (let i = 0; i < items.length; i++) {
        const r = items[i].getBoundingClientRect();
        const d = (r.left + r.width / 2 - mid) / Math.max(1, r.width); // signed, card-widths from centre
        const ad = Math.min(1, Math.abs(d));
        if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = i; }
        if (!reduced) {
          const card = items[i].firstElementChild;
          if (card) {
            card.style.transform =
              `perspective(900px) rotateY(${(-d * 9).toFixed(2)}deg) scale(${(1 - ad * 0.09).toFixed(3)})`;
            card.style.opacity = (1 - ad * 0.45).toFixed(3);
            const face = card.querySelector('.proj-face');
            if (face) face.style.transform = `translateX(${(d * 14).toFixed(1)}px)`;
          }
          if (glows[i]) glows[i].style.opacity = ((1 - ad) * 0.5).toFixed(3);
        }
      }

      // Continuous scrubber fill (no React state — runs every frame)
      if (fillRef.current) {
        const range = track.scrollWidth - track.clientWidth;
        const p = range > 0 ? track.scrollLeft / range : 0;
        fillRef.current.style.width = `${(p * 100).toFixed(2)}%`;
      }

      // Haptic detent + counter on snap-target change
      if (best !== activeRef.current) {
        activeRef.current = best;
        setActive(best);
        if (!selfRef.current && typeof window.__buzz === 'function') window.__buzz('snap');
      }
    };

    const onScroll = () => { if (!scheduled) { scheduled = true; raf = requestAnimationFrame(frame); } };
    track.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    frame();
    return () => {
      track.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [n]);

  // Scrubber: drag anywhere on the bar to fly through the deck. Snap is
  // suspended during the drag (it would fight direct scrollLeft writes)
  // and restored on release, when the browser re-snaps to the nearest
  // card. The detent haptics fire from the scroll handler as indices fly
  // past — dragging fast feels like running a thumb over a comb.
  const onScrubDown = (e) => {
    const el = scrubRef.current, track = trackRef.current;
    if (!el || !track) return;
    e.preventDefault();
    el.setPointerCapture(e.pointerId);
    track.style.scrollSnapType = 'none';
    const seek = (ev) => {
      const r = el.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (ev.clientX - r.left) / Math.max(1, r.width)));
      track.scrollLeft = p * (track.scrollWidth - track.clientWidth);
    };
    seek(e);
    const move = (ev) => seek(ev);
    const up = () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      track.style.scrollSnapType = '';
      // settle onto the nearest card
      const item = track.children[activeRef.current];
      if (item) item.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  };

  const go = (dir) => {
    const track = trackRef.current;
    if (!track) return;
    selfRef.current = false;
    setTurn({ wait: LINGER });
    const i = Math.max(0, Math.min(n - 1, activeRef.current + dir));
    const item = track.children[i];
    if (item) item.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  };

  return (
    <div
      className="wc-stage reveal"
      onTouchStart={hold}
      onTouchEnd={(e) => { if (!e.touches.length) release(); }}
      onTouchCancel={release}
    >
      <div className="wc-glows" ref={glowsRef} aria-hidden="true">
        {projects.map((p) => (
          <div key={p.id} className="wc-glow"
               style={{ background: `radial-gradient(closest-side, ${p.accent}, transparent 72%)` }} />
        ))}
      </div>

      <div
        className="wc-track"
        ref={trackRef}
        onPointerEnter={(e) => { if (e.pointerType === 'mouse') hold(); }}
        onPointerLeave={(e) => { if (e.pointerType === 'mouse') release(); }}
        onFocus={(e) => { if (e.target.matches(':focus-visible')) hold(); }}
        onBlur={(e) => { if (document.hasFocus() && !e.currentTarget.contains(e.relatedTarget)) release(); }}
      >
        {projects.map((p, i) => (
          <div className="wc-item" key={p.id} style={{ '--i': i }}>
            <a
              className={`wc-card ${art ? 'has-art' : ''} ${p.id === 'secret' ? 'proj-secret' : ''}`}
              href={p.url || '#'}
              target={p.url ? '_blank' : undefined}
              rel={p.url ? 'noreferrer' : undefined}
              style={{ '--accent': p.accent }}
              draggable="false"
            >
              {art && <DotArt id={p.id} color={p.accent} active={i === active} />}
              <ProjectCardFace p={p} />
            </a>
          </div>
        ))}
      </div>

      <div className="wc-meta">
        <div className="wc-counter">
          {String(active + 1).padStart(2, '0')} / {String(n).padStart(2, '0')}
        </div>
        <div className="wc-hint">swipe · scrub to browse</div>
      </div>

      <div className="wc-scrub" ref={scrubRef} onPointerDown={onScrubDown}
           role="slider" aria-label="Browse projects"
           aria-valuemin={1} aria-valuemax={n} aria-valuenow={active + 1}>
        <div className="wc-scrub-line">
          <div className="wc-scrub-fill" ref={fillRef} />
        </div>
        {projects.map((_, i) => (
          <span key={i} className={`wc-tick ${i <= active ? 'on' : ''}`} />
        ))}
      </div>

      <div className="wc-controls">
        <button className="wc-btn" onClick={() => go(-1)} aria-label="Previous project">←</button>
        {art && (
          <button
            className="wc-btn"
            aria-label={playing ? 'Pause the projects' : 'Play the projects'}
            onClick={() => { setPlaying(!playing); setTurn({ wait: STAY }); }}
          >
            <PlayIcon playing={playing} />
          </button>
        )}
        <button className="wc-btn" onClick={() => go(1)} aria-label="Next project">→</button>
      </div>
    </div>
  );
}

function WorkGrid({ projects, unlocked }) {
  const [hov, setHov] = useState(null);
  return (
    <div className="work-grid reveal">
      {projects.map((p, i) => (
        <ProjectCard key={p.id} p={p} big={i === 0} onHover={setHov} hov={hov === p.id} />
      ))}
    </div>
  );
}

function ProjectCard({ p, big, wide, onHover, hov }) {
  return (
    <a
      href={p.url || '#'}
      target={p.url ? '_blank' : undefined}
      rel={p.url ? 'noreferrer' : undefined}
      className={`proj-card ${big ? 'proj-big' : ''} ${wide ? 'proj-wide' : ''} ${p.id === 'secret' ? 'proj-secret' : ''}`}
      style={{ '--accent': p.accent }}
      onMouseEnter={() => onHover && onHover(p.id)}
      onMouseLeave={() => onHover && onHover(null)}
      data-cursor="on"
    >
      <ProjectCardFace p={p} big={big || wide} />
      <div className="proj-glow" aria-hidden />
    </a>
  );
}

function ProjectCardFace({ p, big }) {
  return (
    <div className="proj-face">
      <div className="proj-top">
        <span className="proj-index">{p.index}</span>
        {/* A brand logo replaces the accent dot rather than joining it —
            the mark already carries the tile's identity and colour, so
            showing both reads as clutter. Tiles without a logo are
            untouched. Shared by the desktop grid and the mobile
            carousel, which both render this face. */}
        {p.logo
          ? <img className="proj-logo" src={p.logo} alt="" aria-hidden="true"
                 loading="lazy" decoding="async" draggable="false" />
          : <span className="proj-dot" style={{ background: p.accent }} />}
      </div>
      <div className="proj-body">
        <h3 className="proj-title">{p.title}</h3>
        <p className="proj-one">{p.oneLiner}</p>
      </div>
      <div className="proj-tags">
        {p.tags.map(t => <span key={t} className="chip">{t}</span>)}
      </div>
    </div>
  );
}

// ─── Experience ──────────────────────────────────────────────────────
// A bullet is either a plain string or { text, link:{label, href} } — the
// latter wraps the first occurrence of `label` in the text as a link
// (used to link product names like AcquireCars / DealerCloud out).
function ExpBullet({ b }) {
  if (typeof b === 'string') return <li>{b}</li>;
  const { text = '', link } = b || {};
  const i = link && link.label ? text.indexOf(link.label) : -1;
  if (i < 0) return <li>{text}</li>;
  return (
    <li>
      {text.slice(0, i)}
      <a href={link.href} target="_blank" rel="noreferrer" className="exp-link" data-cursor="on">
        {link.label}
      </a>
      {text.slice(i + link.label.length)}
    </li>
  );
}

export function Experience({ data, full }) {
  return (
    <section id="experience" data-section="experience" data-screen-label="04 Experience">
      <div className="container">
        <SectionHead index="03" title="Experience" sub="A decade across engineering, consulting, and product." />

        {full ? <TimeMachine items={data.experience} Bullet={ExpBullet} /> : (
          <div className="exp-list">
            {data.experience.map((e, i) => (
              <article key={i} className="exp-item reveal" style={{ '--i': i }}>
                <div className="exp-period">
                  <span className="exp-dot" />
                  <span>{e.period}</span>
                </div>
                <div className="exp-content">
                  <h3 className="exp-role">{e.role}</h3>
                  <div className="exp-company">
                    <span>{e.company}</span>
                    <span className="exp-place">{e.place}</span>
                  </div>
                  <ul className="exp-bullets">
                    {e.bullets.map((b, j) => <ExpBullet key={j} b={b} />)}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        )}

        <div className="exp-meta-stack reveal">
          <EducationPanel data={data} />
          <CertsPanel data={data} />
          <PapersPanel data={data} />
        </div>
      </div>
    </section>
  );
}

// A small logo tile for an institution / certifying body. Prefers a
// locally-bundled, optimized logo (assets/logos/*.png); if absent or it
// fails, it tries real remote logos (Clearbit → unavatar → favicon);
// each failure advances to the next source, and if all fail it falls
// back to a clean monogram in the institution's accent colour — so it
// never shows a broken image. The light tile keeps colored/dark marks
// legible on the dark panels (the LinkedIn-style convention) and stays
// consistent whether a real logo or the monogram is showing.
function InstitutionLogo({ logo }) {
  const [step, setStep] = useState(0);
  if (!logo) return null;
  const { file, domain, mono = '', accent } = logo;
  const srcs = [
    file,
    domain && `https://logo.clearbit.com/${domain}`,
    domain && `https://unavatar.io/${domain}?fallback=false`,
    domain && `https://icons.duckduckgo.com/ip3/${domain}.ico`,
  ].filter(Boolean);
  const exhausted = step >= srcs.length;
  return (
    <span className="panel-logo" style={accent ? { '--logo-accent': accent } : undefined} aria-hidden="true">
      {!exhausted ? (
        <img
          className="panel-logo-img"
          src={srcs[step]}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          draggable="false"
          onError={() => setStep((s) => s + 1)}
        />
      ) : (
        <span className="panel-logo-mono">{mono}</span>
      )}
    </span>
  );
}

function EducationPanel({ data }) {
  return (
    <div className="panel panel-static">
      <div className="panel-title">Education</div>
      <ul className="panel-list">
        {data.education.map((e, i) => (
          <li key={i}>
            <a
              href={e.url || '#'}
              target={e.url ? '_blank' : undefined}
              rel={e.url ? 'noreferrer' : undefined}
              className="panel-row panel-row-logo"
              data-cursor="on"
            >
              <InstitutionLogo logo={e.logo} />
              <div className="panel-row-body">
                <div className="panel-line-a">{e.degree}</div>
                <div className="panel-line-b">{e.school} · {e.period}</div>
              </div>
              <span className="panel-row-arrow">↗</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CertsPanel({ data }) {
  return (
    <div className="panel panel-static">
      <div className="panel-title">Certifications</div>
      <ul className="panel-list">
        {data.certifications.map((c, i) => (
          <li key={i}>
            <a
              href={c.url || '#'}
              target={c.url ? '_blank' : undefined}
              rel={c.url ? 'noreferrer' : undefined}
              className="panel-row panel-row-logo"
              data-cursor="on"
              onClick={c.url ? undefined : (e) => e.preventDefault()}
            >
              <InstitutionLogo logo={c.logo} />
              <div className="panel-row-body">
                <div className="panel-line-a">{c.name}</div>
                <div className="panel-line-b">{c.year}{c.note ? ` · ${c.note}` : ''}</div>
              </div>
              <span className="panel-row-arrow">↗</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PapersPanel({ data }) {
  return (
    <div className="papers-row">
      {data.papers.map((p, i) => (
        <a
          key={i}
          href={p.url || '#'}
          target={p.url ? '_blank' : undefined}
          rel={p.url ? 'noreferrer' : undefined}
          className="panel panel-link-card"
          data-cursor="on"
        >
          <div className="panel-title">Research Paper · {String(i+1).padStart(2,'0')}</div>
          <div className="panel-row-arrow panel-row-arrow-tr">↗</div>
          <ul className="panel-list">
            <li>
              <div className="panel-line-a">{p.title}</div>
              <div className="panel-line-b">{p.pub} · {p.year}</div>
            </li>
          </ul>
        </a>
      ))}
    </div>
  );
}

// ─── Skills ──────────────────────────────────────────────────────────
export function Skills({ data, full }) {
  const head = <SectionHead index="04" title="Technical Arsenal" sub="Tools I reach for, daily." />;
  if (full) {
    return (
      <section id="skills" data-section="skills" data-screen-label="05 Skills" className="is-scene">
        <ExplodedStack skills={data.skills} head={head} />
      </section>
    );
  }
  return (
    <section id="skills" data-section="skills" data-screen-label="05 Skills">
      <div className="container">
        {head}

        <div className="skills-grid">
          {data.skills.map((s, i) => (
            <div key={s.group} className="skill-block reveal" style={{ '--i': i }}>
              <div className="skill-head">{s.group}</div>
              <div className="skill-chips">
                {s.items.map(it => <span key={it} className="chip skill-chip">{it}</span>)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ─── Tech Reel (marquee under Skills) ────────────────────────────────
function TechReelEntry({ name, slug }) {
  const [errored, setErrored] = useState(false);
  const showLogo = slug && !errored;
  return (
    <span className={`tech-reel-entry ${showLogo ? 'has-logo' : 'no-logo'}`}>
      {showLogo && (
        <img
          className="tech-reel-logo"
          src={`https://cdn.simpleicons.org/${slug}`}
          alt=""
          draggable="false"
          onError={() => setErrored(true)}
        />
      )}
      <span className="tech-reel-name">{name}</span>
    </span>
  );
}

export function TechReel({ data, full }) {
  const items = data.techReel || [];
  const trackRef = useRef(null);
  useVelocityMarquee(trackRef, full);
  const [tip, setTip] = useState({ show: false, x: 0, y: 0 });
  if (!items.length) return null;
  const loop = [...items, ...items];
  return (
    <div
      className="tech-reel"
      aria-hidden="true"
      onMouseEnter={(e) => setTip({ show: true, x: e.clientX, y: e.clientY })}
      onMouseMove={(e) => setTip({ show: true, x: e.clientX, y: e.clientY })}
      onMouseLeave={() => setTip((t) => ({ ...t, show: false }))}
    >
      <div className="tech-reel-track" ref={trackRef}>
        {loop.map((item, i) => (
          <span key={i} className="tech-reel-item">
            <TechReelEntry name={item.name} slug={item.slug} />
            <span className="tech-reel-sep">◆</span>
          </span>
        ))}
      </div>
      {typeof document !== 'undefined' && createPortal(
        <div
          className={`tech-reel-tip ${tip.show ? 'on' : ''}`}
          style={{ left: tip.x, top: tip.y + 32 }}
        >
          <span className="tech-reel-tip-dot" />
          <span className="tech-reel-tip-text">
            The Stack behind my products, prototypes, and everyday PM work
          </span>
        </div>,
        document.body
      )}
    </div>
  );
}

// ─── Contact icons ───────────────────────────────────────────────────
const IconEmail = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="4" width="20" height="16" rx="3"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
  </svg>
);
const IconLinkedIn = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/>
  </svg>
);
const IconX = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.737-8.835L2.25 2.25h6.844l4.262 5.633 5.888-5.633Zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);
const IconYouTube = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46a2.78 2.78 0 0 0-1.95 1.96A29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58A2.78 2.78 0 0 0 3.41 19.6C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.95-1.95A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58z"/><polygon points="9.75 15.02 15.5 12 9.75 8.98 9.75 15.02" fill="white"/>
  </svg>
);
const IconGitHub = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z"/>
  </svg>
);
const IconPeerlist = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4-4h-2v4h-2v-4H9v-2h6v2z"/>
  </svg>
);
const IconHuggingFace = () => (
  <svg viewBox="0 0 24 24" fill="currentColor">
    <circle cx="12" cy="11" r="9"/><circle cx="9" cy="10" r="1.2" fill="white"/><circle cx="15" cy="10" r="1.2" fill="white"/><path d="M8.5 14c.5 1.5 6.5 1.5 7 0" stroke="white" strokeWidth="1.2" strokeLinecap="round" fill="none"/>
    <path d="M7 6.5c-.5-1 .5-2 1.5-1.5M17 6.5c.5-1-.5-2-1.5-1.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" fill="none" opacity="0.6"/>
  </svg>
);
const IconResume = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
  </svg>
);

// ─── Contact ─────────────────────────────────────────────────────────
export function Contact({ data, full }) {
  return (
    <section id="contact" data-section="contact" data-screen-label="06 Contact" className={full ? 'has-sunset' : undefined}>
      {full && <Sunset />}
      <div className="container">
        <SectionHead index="05" title="Contact" />

        <div className="contact-hero reveal">
          <h2 className="contact-big">
            Let's build<br />
            <span className="contact-accent">something great.</span>
          </h2>
          <p className="contact-sub">
            Always open to new opportunities, product challenges, and how AI can transform your business.
          </p>
        </div>

        {full && <Waterline />}

        <div className="contact-grid reveal">
          {[
            { label:'Email', value:data.contact.email, href:`mailto:${data.contact.email}`, icon: <IconEmail /> },
            { label:'LinkedIn', value:'/in/aakarkale', href:data.contact.linkedin, icon: <IconLinkedIn /> },
            { label:'X / Twitter', value:'@aakarkale', href:data.contact.x, icon: <IconX /> },
            { label:'YouTube', value:'@aakarkale', href:'https://www.youtube.com/channel/UCi_Gt1HFpBS5p3TSLlkP6Kw', icon: <IconYouTube /> },
            { label:'GitHub', value:'aakarkale', href:'https://github.com/aakarkale', icon: <IconGitHub /> },
            { label:'Peerlist', value:'aakarkale', href:'https://peerlist.io/aakarkale', icon: <IconPeerlist /> },
            { label:'Hugging Face', value:'aakarkale', href:'https://huggingface.co/aakarkale', icon: <IconHuggingFace /> },
            { label:'Download', value:'Resume · PDF', href:'#', icon: <IconResume />, primary: true },
          ].map((c, i) => (
            <a key={i}
              className={`contact-card contact-card-icon ${c.primary ? 'contact-card-primary' : ''}`}
              href={c.href} target={c.href.startsWith('mailto') || c.href === '#' ? undefined : '_blank'}
              rel={c.href.startsWith('http') ? 'noreferrer' : undefined}
              data-cursor="on"
              onClick={c.href === '#' ? (e) => e.preventDefault() : undefined}
            >
              <div className="ccard-top">
                <div className="contact-card-label">{c.label}</div>
                <div className="ccard-logo">{c.icon}</div>
              </div>
              <div className="contact-card-value">{c.value}</div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
