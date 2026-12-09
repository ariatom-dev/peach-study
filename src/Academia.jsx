import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './icons.jsx';
import { ACADEMIA_AREAS, findArea, findSubcategory } from './academiaData.js';
import AcademiaDiagram, { AreaBadgeArt } from './AcademiaDiagrams.jsx';

/**
 * Academia Hub & mobile-first scrolling reader for verified academic areas.
 * Routes: #/academia, #/academia/<areaId>, #/academia/<areaId>/<subId>
 */
export default function Academia({ areaId, subId, go, onSaveDeck }) {
  const area = findArea(areaId);
  if (!area) {
    return <AcademiaHub go={go} />;
  }
  const sub = findSubcategory(area, subId);
  return <AcademiaReader key={`${area.id}-${sub.id}`} area={area} sub={sub} go={go} onSaveDeck={onSaveDeck} />;
}

function AcademiaHub({ go }) {
  return (
    <section className="page aca-hub">
      <p className="eyebrow">Curated academia</p>
      <h1>Academia</h1>
      <p className="lede">
        Source-verified pages and rounded diagrams across four disciplines—made for calm, unhurried scrolling on mobile.
      </p>

      <div className="aca-grid">
        {ACADEMIA_AREAS.map((area) => (
          <article className="aca-area-card" key={area.id}>
            <button
              className="aca-area-head"
              onClick={() => go(`/academia/${area.id}/${area.subcategories[0].id}`)}
            >
              <div className="aca-area-art">
                <AreaBadgeArt areaId={area.id} />
              </div>
              <div className="aca-area-meta">
                <span className="aca-area-eyebrow">{area.eyebrow}</span>
                <h2 className="aca-area-title">{area.title}</h2>
                <p className="aca-area-summary">{area.summary}</p>
              </div>
              <Icon name="chevron" size={18} className="aca-area-chevron" />
            </button>

            <div className="aca-sub-pills" aria-label={`${area.title} subcategories`}>
              {area.subcategories.map((sub) => (
                <button
                  key={sub.id}
                  className="aca-pill"
                  onClick={() => go(`/academia/${area.id}/${sub.id}`)}
                >
                  <span>{sub.title}</span>
                  <span className="aca-pill-count">{sub.entries.length}</span>
                </button>
              ))}
            </div>

            <div className="aca-area-foot">
              <span className="aca-verified-tag">
                <Icon name="verified" size={14} />
                <span>{area.sourceLabel}</span>
              </span>
              <span className="count">{area.accentTag}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function AcademiaReader({ area, sub, go, onSaveDeck }) {
  const scrollerRef = useRef(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [zoomEntry, setZoomEntry] = useState(null);
  const total = sub.entries.length;

  const subIndex = area.subcategories.findIndex((s) => s.id === sub.id);
  const nextSub = area.subcategories[subIndex + 1] || null;
  const nextArea = useMemo(() => {
    const idx = ACADEMIA_AREAS.findIndex((a) => a.id === area.id);
    return ACADEMIA_AREAS[(idx + 1) % ACADEMIA_AREAS.length];
  }, [area.id]);

  // Track which entry card is most visible while scrolling.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.dataset.index);
            if (!Number.isNaN(idx)) setActiveIdx(idx);
          }
        });
      },
      { root: el, threshold: 0.45 }
    );
    el.querySelectorAll('.aca-card').forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [area.id, sub.id]);

  useEffect(() => {
    if (!zoomEntry) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setZoomEntry(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomEntry]);

  const progress = total ? Math.round(((Math.min(activeIdx, total - 1) + 1) / total) * 100) : 100;

  const saveSubToLibrary = () => {
    if (!onSaveDeck) return;
    const cards = sub.entries.map((entry) => ({
      term: entry.title,
      definition: entry.takeaways[0] || entry.paragraphs[0],
      example: `${entry.source.name}`,
      group: `${area.shortTitle} · ${sub.title}`,
    }));
    onSaveDeck(`${area.shortTitle}: ${sub.title}`, cards);
  };

  return (
    <section className="aca-reader" aria-label={`${area.title}: ${sub.title}`}>
      <header className="study-head aca-head">
        <div className="study-top">
          <button className="icon-btn plain" onClick={() => go('/academia')} aria-label="Back to Academia">
            <Icon name="back" size={20} />
          </button>
          <div className="study-title">
            <span className="study-name">{area.title}</span>
            <span className="study-stats">
              {sub.title} · {Math.min(activeIdx + 1, total)} of {total}
            </span>
          </div>
          <span className="aca-head-badge">
            <Icon name="verified" size={14} />
            <span>Verified</span>
          </span>
        </div>

        <div className="study-progress" role="progressbar" aria-label="Reading progress" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div style={{ width: `${progress}%` }} />
        </div>

        <div className="chips" role="tablist" aria-label="Subcategories">
          {area.subcategories.map((s) => (
            <button
              key={s.id}
              role="tab"
              aria-selected={s.id === sub.id}
              className={`chip ${s.id === sub.id ? 'on' : ''}`}
              onClick={() => go(`/academia/${area.id}/${s.id}`)}
            >
              {s.title}
            </button>
          ))}
        </div>
      </header>

      <div className="aca-scroll" ref={scrollerRef}>
        <div className="aca-stream">
          <div className="aca-sub-intro">
            <p className="eyebrow">{area.shortTitle} · {sub.title}</p>
            <p className="aca-sub-lede">{sub.intro}</p>
          </div>

          {sub.entries.map((entry, idx) => (
            <article className="aca-card" data-index={idx} key={entry.id}>
              <div className="aca-card-meta">
                <span>{String(idx + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span>
                <span className="aca-kicker">{entry.kicker}</span>
              </div>

              <h2 className="aca-title">{entry.title}</h2>
              <span className="slide-rule aca-rule" aria-hidden="true" />

              {entry.diagram && (
                <figure className="aca-figure">
                  <button
                    type="button"
                    className="aca-diagram-frame"
                    onClick={() => setZoomEntry(entry)}
                    aria-label={`Expand diagram: ${entry.title}`}
                  >
                    <AcademiaDiagram id={entry.diagram} />
                    <span className="aca-zoom-chip" aria-hidden="true">
                      <Icon name="expand" size={13} />
                      <span>Expand</span>
                    </span>
                  </button>
                  {entry.diagramCaption && <figcaption className="aca-caption">{entry.diagramCaption}</figcaption>}
                </figure>
              )}

              <div className="aca-prose">
                {entry.paragraphs.map((p, pIdx) => (
                  <p key={pIdx}>{p}</p>
                ))}
              </div>

              {entry.takeaways?.length > 0 && (
                <div className="aca-takeaways">
                  <p className="aca-takeaways-label">Key takeaways</p>
                  <ul>
                    {entry.takeaways.map((item, tIdx) => (
                      <li key={tIdx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="aca-card-foot">
                <a
                  className="aca-source-link"
                  href={entry.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Icon name="verified" size={14} />
                  <span>{entry.source.name}</span>
                  <Icon name="external" size={13} />
                </a>
              </div>
            </article>
          ))}

          <article className="aca-card aca-end-card" data-index={total}>
            <p className="eyebrow">Finished · {sub.title}</p>
            <h2 className="aca-title">Keep exploring</h2>
            <p className="aca-sub-lede">
              {nextSub
                ? `Continue to ${nextSub.title}, or save this topic’s key takeaways to your personal study library.`
                : `You’ve reached the end of ${area.title}. Continue into ${nextArea.title} or review in your library.`}
            </p>
            <div className="aca-end-actions">
              {nextSub ? (
                <button className="btn primary" onClick={() => go(`/academia/${area.id}/${nextSub.id}`)}>
                  Next: {nextSub.title} <Icon name="chevron" size={17} />
                </button>
              ) : (
                <button className="btn primary" onClick={() => go(`/academia/${nextArea.id}/${nextArea.subcategories[0].id}`)}>
                  Explore {nextArea.shortTitle} <Icon name="chevron" size={17} />
                </button>
              )}
              {onSaveDeck && (
                <button className="btn" onClick={saveSubToLibrary}>
                  <Icon name="plus" size={16} /> Save to Library
                </button>
              )}
              <button className="btn" onClick={() => go('/academia')}>
                All disciplines
              </button>
            </div>
          </article>
        </div>
      </div>

      {zoomEntry && (
        <div
          className="aca-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Diagram: ${zoomEntry.title}`}
          onClick={() => setZoomEntry(null)}
        >
          <div className="aca-modal" onClick={(e) => e.stopPropagation()}>
            <div className="aca-modal-head">
              <div>
                <p className="eyebrow">{zoomEntry.kicker}</p>
                <h3 className="aca-modal-title">{zoomEntry.title}</h3>
              </div>
              <button className="icon-btn plain" onClick={() => setZoomEntry(null)} aria-label="Close diagram">
                <Icon name="x" size={20} />
              </button>
            </div>
            <div className="aca-modal-diagram">
              <AcademiaDiagram id={zoomEntry.diagram} />
            </div>
            {zoomEntry.diagramCaption && <p className="aca-modal-caption">{zoomEntry.diagramCaption}</p>}
            <a
              className="aca-source-link"
              href={zoomEntry.source.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Icon name="verified" size={14} />
              <span>{zoomEntry.source.name}</span>
              <Icon name="external" size={13} />
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
