import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Icon from './icons.jsx';
import { ACADEMIA_AREAS, ACADEMIA_CARDS, DIAGRAMS, findArea, findSubcategory } from './academiaData.js';
import { sequenceAcademiaFeed, topInterests, useAcademiaState } from './academiaEngine.js';

const KIND_LABELS = {
  diagram: 'Diagram',
  hook: 'Big idea',
  myth: 'Myth vs. reality',
  mechanism: 'Mechanism',
  bridge: 'Cross-field',
};

const FEED_MODES = [
  { key: 'smart', label: 'Smart flow' },
  { key: 'visuals', label: 'Diagrams' },
  { key: 'mix', label: 'Cross-mix' },
];

/**
 * Mobile-first Academia Hub & bite-sized adaptive scrolling reader.
 * Routes: #/academia, #/academia/discover, #/academia/<areaId>/<subId>
 */
export default function Academia({ areaId, subId, go, onSaveDeck }) {
  const engine = useAcademiaState();

  if (areaId === 'discover') {
    return (
      <AcademiaReader
        key={`discover-${engine.state.mode}`}
        area={null}
        sub={null}
        discover
        engine={engine}
        go={go}
        onSaveDeck={onSaveDeck}
      />
    );
  }

  const area = findArea(areaId);
  if (!area) {
    return <AcademiaHub engine={engine} go={go} />;
  }

  const sub = findSubcategory(area, subId || 'all');
  return (
    <AcademiaReader
      key={`${area.id}-${sub.id}-${engine.state.mode}`}
      area={area}
      sub={sub}
      discover={false}
      engine={engine}
      go={go}
      onSaveDeck={onSaveDeck}
    />
  );
}

function AcademiaHub({ engine, go }) {
  const { state, resetProgress } = engine;
  const totalCards = ACADEMIA_CARDS.length;
  const seenCount = Object.keys(state.seen).length;
  const interests = topInterests(state, 4);

  return (
    <section className="page aca-hub">
      <p className="eyebrow">Curated academia</p>
      <h1>Academia</h1>
      <p className="lede">
        Bite-sized, source-verified cards and real textbook &amp; NASA diagrams—sequenced for effortless mobile scrolling.
      </p>

      {/* Adaptive Smart Discovery Banner */}
      <div className="aca-discover-banner">
        <div className="aca-discover-copy">
          <span className="aca-discover-kicker">
            <Icon name="spark" size={14} />
            <span>Adaptive discovery stream</span>
          </span>
          <h2 className="aca-discover-title">For You · Cross-Field Scroll</h2>
          <p className="aca-discover-sub">
            {totalCards} cards · {seenCount} explored · {state.saved.length} saved. Balances visuals, myth-busters, and topic bridges based on what you tap.
          </p>
          {interests.length > 0 && (
            <div className="aca-interest-row">
              <span className="count">Tuned to:</span>
              {interests.map((tag) => (
                <span className="aca-tag-chip" key={tag}>#{tag}</span>
              ))}
            </div>
          )}
        </div>
        <div className="aca-discover-actions">
          <button className="btn primary" onClick={() => go('/academia/discover')}>
            Start scrolling <Icon name="chevron" size={17} />
          </button>
          {seenCount > 0 && (
            <button className="link-btn" type="button" onClick={resetProgress}>
              Reset reading history
            </button>
          )}
        </div>
      </div>

      <div className="aca-grid">
        {ACADEMIA_AREAS.map((area) => {
          const areaCards = ACADEMIA_CARDS.filter((c) => c.areaId === area.id);
          const cover = DIAGRAMS[area.coverDiagram];
          const areaSeen = areaCards.filter((c) => state.seen[c.id]).length;

          return (
            <article className="aca-area-card" key={area.id}>
              <button
                className="aca-area-head"
                onClick={() => go(`/academia/${area.id}/all`)}
              >
                {cover && (
                  <div className={`aca-area-thumb ${cover.plate === 'dark' ? 'is-dark' : 'is-light'}`}>
                    <img src={cover.src} alt="" loading="lazy" />
                  </div>
                )}
                <div className="aca-area-meta">
                  <span className="aca-area-eyebrow">{area.eyebrow}</span>
                  <h2 className="aca-area-title">{area.title}</h2>
                  <p className="aca-area-summary">{area.summary}</p>
                </div>
                <Icon name="chevron" size={18} className="aca-area-chevron" />
              </button>

              <div className="aca-sub-pills" aria-label={`${area.title} subcategories`}>
                <button className="aca-pill is-all" onClick={() => go(`/academia/${area.id}/all`)}>
                  <span>All</span>
                  <span className="aca-pill-count">{areaCards.length}</span>
                </button>
                {area.subcategories.map((sub) => {
                  const subCount = areaCards.filter((c) => c.subId === sub.id).length;
                  return (
                    <button
                      key={sub.id}
                      className="aca-pill"
                      onClick={() => go(`/academia/${area.id}/${sub.id}`)}
                    >
                      <span>{sub.title}</span>
                      <span className="aca-pill-count">{subCount}</span>
                    </button>
                  );
                })}
              </div>

              <div className="aca-area-foot">
                <span className="aca-verified-tag">
                  <Icon name="verified" size={14} />
                  <span>{area.sourceLabel}</span>
                </span>
                <span className="count">{areaSeen}/{areaCards.length} read</span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function AcademiaReader({ area, sub, discover, engine, go, onSaveDeck }) {
  const { state, setMode, markSeen, toggleSaved, toggleLiked, toggleMastered } = engine;
  const scrollerRef = useRef(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [zoomCard, setZoomCard] = useState(null);
  const [filterSavedOnly, setFilterSavedOnly] = useState(false);
  const [refreshSeed, setRefreshSeed] = useState(0);

  // Build candidate pool for this route
  const pool = useMemo(() => {
    let base = ACADEMIA_CARDS;
    if (!discover && area) {
      base = base.filter((c) => c.areaId === area.id && (sub.id === 'all' || c.subId === sub.id));
    }
    if (filterSavedOnly) {
      const savedSet = new Set(state.saved);
      base = base.filter((c) => savedSet.has(c.id));
    }
    return base;
  }, [discover, area, sub, filterSavedOnly, state.saved]);

  // Snapshot the sequenced order so tapping "Got it" or "Interesting" doesn't jump cards mid-scroll.
  const [orderedIds, setOrderedIds] = useState(() =>
    sequenceAcademiaFeed({ cards: pool, state, mode: state.mode })
  );

  // Re-sequence when route, mode, saved filter, or explicit refresh changes.
  useEffect(() => {
    setOrderedIds(sequenceAcademiaFeed({ cards: pool, state, mode: state.mode }));
    setActiveIdx(0);
    scrollerRef.current?.scrollTo({ top: 0, behavior: 'auto' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area?.id, sub?.id, discover, state.mode, filterSavedOnly, refreshSeed]);

  const cardById = useMemo(() => new Map(ACADEMIA_CARDS.map((c) => [c.id, c])), []);
  const items = useMemo(
    () => orderedIds.map((entry) => {
      const fresh = cardById.get(entry.id);
      return fresh ? { ...fresh, _reason: entry._reason } : null;
    }).filter(Boolean),
    [orderedIds, cardById]
  );

  const total = items.length;
  const savedSet = useMemo(() => new Set(state.saved), [state.saved]);
  const likedSet = useMemo(() => new Set(state.liked), [state.liked]);
  const masteredSet = useMemo(() => new Set(state.mastered), [state.mastered]);

  // Track visible card & automatically feed reading history to the engine.
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || !items.length) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.dataset.index);
            if (!Number.isNaN(idx)) {
              setActiveIdx(idx);
              if (items[idx]) markSeen(items[idx]);
            }
          }
        });
      },
      { root: el, threshold: 0.5 }
    );
    el.querySelectorAll('.aca-card').forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, [items, markSeen]);

  useEffect(() => {
    if (!zoomCard) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setZoomCard(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomCard]);

  const progress = total ? Math.round(((Math.min(activeIdx, total - 1) + 1) / total) * 100) : 100;

  const saveToLibrary = useCallback(() => {
    if (!onSaveDeck || !items.length) return;
    const label = discover ? 'Academia: Discovery Mix' : `${area.shortTitle}: ${sub.title}`;
    const cards = items.slice(0, 20).map((c) => ({
      term: c.title,
      definition: c.keyPoint || c.body,
      example: c.source.name,
      group: areaLookup(c.areaId, c.subId),
    }));
    onSaveDeck(label, cards);
  }, [onSaveDeck, items, discover, area, sub]);

  const headerTitle = discover ? 'For You' : area.title;
  const headerSub = discover
    ? `Cross-field flow · ${Math.min(activeIdx + 1, Math.max(total, 1))} of ${total}`
    : `${sub.title} · ${Math.min(activeIdx + 1, Math.max(total, 1))} of ${total}`;

  return (
    <section className="aca-reader" aria-label={headerTitle}>
      <header className="study-head aca-head">
        <div className="study-top">
          <button className="icon-btn plain" onClick={() => go('/academia')} aria-label="Back to Academia">
            <Icon name="back" size={20} />
          </button>
          <div className="study-title">
            <span className="study-name">{headerTitle}</span>
            <span className="study-stats">{headerSub}</span>
          </div>
          <div className="mode-switch" role="tablist" aria-label="Feed sequencing">
            {FEED_MODES.map((m) => (
              <button
                key={m.key}
                role="tab"
                aria-selected={state.mode === m.key}
                className={state.mode === m.key ? 'on' : ''}
                onClick={() => setMode(m.key)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="study-progress" role="progressbar" aria-label="Reading progress" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div style={{ width: `${progress}%` }} />
        </div>

        <div className="chips" role="toolbar" aria-label="Topics and filters">
          {!discover && area && (
            <>
              <button
                className={`chip ${sub.id === 'all' ? 'on' : ''}`}
                aria-pressed={sub.id === 'all'}
                onClick={() => go(`/academia/${area.id}/all`)}
              >
                All
              </button>
              {area.subcategories.map((s) => (
                <button
                  key={s.id}
                  className={`chip ${s.id === sub.id ? 'on' : ''}`}
                  aria-pressed={s.id === sub.id}
                  onClick={() => go(`/academia/${area.id}/${s.id}`)}
                >
                  {s.title}
                </button>
              ))}
              <span className="chip-sep" aria-hidden="true" />
            </>
          )}
          {discover && (
            <>
              {ACADEMIA_AREAS.map((a) => (
                <button key={a.id} className="chip" onClick={() => go(`/academia/${a.id}/all`)}>
                  {a.shortTitle}
                </button>
              ))}
              <span className="chip-sep" aria-hidden="true" />
            </>
          )}
          <button
            className={`chip ${filterSavedOnly ? 'on' : ''}`}
            aria-pressed={filterSavedOnly}
            onClick={() => setFilterSavedOnly((v) => !v)}
          >
            <Icon name="bookmark" size={14} /> Saved
          </button>
          <button
            className="chip"
            onClick={() => setRefreshSeed((n) => n + 1)}
            title="Re-run adaptive feed sequence"
          >
            <Icon name="refresh" size={14} /> Re-order
          </button>
        </div>
      </header>

      <div className="aca-scroll" ref={scrollerRef}>
        <div className="aca-stream">
          {total === 0 ? (
            <article className="aca-card aca-end-card">
              <p className="eyebrow">Nothing saved here</p>
              <h2 className="aca-title">No saved cards in this view yet.</h2>
              <p className="aca-sub-lede">Tap Save on any card while scrolling to build your collection.</p>
              <div className="aca-end-actions">
                <button className="btn primary" onClick={() => setFilterSavedOnly(false)}>Show all cards</button>
              </div>
            </article>
          ) : (
            <>
              {items.map((card, idx) => {
                const diagramMeta = card.diagram ? DIAGRAMS[card.diagram] : null;
                const isSaved = savedSet.has(card.id);
                const isLiked = likedSet.has(card.id);
                const isMastered = masteredSet.has(card.id);

                return (
                  <article className="aca-card" data-index={idx} key={card.id}>
                    <div className="aca-card-meta">
                      <span>{String(idx + 1).padStart(2, '0')} / {String(total).padStart(2, '0')} · {areaLookup(card.areaId, card.subId)}</span>
                      <span className="aca-reason-pill">{card._reason || KIND_LABELS[card.kind]}</span>
                    </div>

                    <h2 className="aca-title">{card.title}</h2>
                    {card.hook && <p className="aca-hook">{card.hook}</p>}

                    {diagramMeta && (
                      <figure className="aca-figure">
                        <button
                          type="button"
                          className={`aca-diagram-frame ${diagramMeta.plate === 'dark' ? 'is-dark' : 'is-light'}`}
                          onClick={() => setZoomCard(card)}
                          aria-label={`Enlarge diagram: ${card.title}`}
                        >
                          <img src={diagramMeta.src} alt={card.diagramCaption || card.title} loading="lazy" />
                          <span className="aca-zoom-chip" aria-hidden="true">
                            <Icon name="expand" size={13} />
                            <span>Zoom</span>
                          </span>
                        </button>
                        <figcaption className="aca-caption">
                          <span>{card.diagramCaption}</span>
                          <a
                            className="aca-diagram-credit"
                            href={diagramMeta.commonsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Diagram: {diagramMeta.credit} · {diagramMeta.license} <Icon name="external" size={11} />
                          </a>
                        </figcaption>
                      </figure>
                    )}

                    {card.myth && (
                      <div className="aca-myth-box">
                        <div className="aca-myth-row wrong">
                          <span className="aca-myth-tag">Common myth</span>
                          <p>{card.myth.wrong}</p>
                        </div>
                        <div className="aca-myth-row right">
                          <span className="aca-myth-tag">Verified reality</span>
                          <p>{card.myth.right}</p>
                        </div>
                      </div>
                    )}

                    <p className="aca-bite-body">{card.body}</p>

                    {card.keyPoint && (
                      <div className="aca-keypoint">
                        <span className="aca-keypoint-dot" aria-hidden="true" />
                        <span>{card.keyPoint}</span>
                      </div>
                    )}

                    <div className="aca-card-actions">
                      <button
                        className={`act small ${isLiked ? 'on' : ''}`}
                        aria-pressed={isLiked}
                        onClick={() => toggleLiked(card)}
                        title="Boost similar topics in Smart Flow"
                      >
                        <Icon name="spark" size={16} />
                        <span>{isLiked ? 'Boosted' : 'More like this'}</span>
                      </button>
                      <button
                        className={`act small ${isSaved ? 'on' : ''}`}
                        aria-pressed={isSaved}
                        onClick={() => toggleSaved(card)}
                      >
                        <Icon name="bookmark" size={16} />
                        <span>{isSaved ? 'Saved' : 'Save'}</span>
                      </button>
                      <button
                        className={`act small ${isMastered ? 'on' : ''}`}
                        aria-pressed={isMastered}
                        onClick={() => toggleMastered(card)}
                      >
                        <Icon name="check" size={16} />
                        <span>{isMastered ? 'Got it' : 'Got it'}</span>
                      </button>
                    </div>

                    <div className="aca-card-foot">
                      <a
                        className="aca-source-link"
                        href={card.source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Icon name="verified" size={14} />
                        <span>{card.source.name}</span>
                        <Icon name="external" size={12} />
                      </a>
                    </div>
                  </article>
                );
              })}

              <article className="aca-card aca-end-card" data-index={total}>
                <p className="eyebrow">Stream complete</p>
                <h2 className="aca-title">Re-sequence or keep exploring</h2>
                <p className="aca-sub-lede">
                  Smart Flow updates based on cards you’ve boosted, saved, or marked Got it.
                </p>
                <div className="aca-end-actions">
                  <button className="btn primary" onClick={() => setRefreshSeed((n) => n + 1)}>
                    <Icon name="refresh" size={16} /> Refresh smart sequence
                  </button>
                  {onSaveDeck && (
                    <button className="btn" onClick={saveToLibrary}>
                      <Icon name="plus" size={16} /> Save set to Library
                    </button>
                  )}
                  <button className="btn" onClick={() => go('/academia')}>
                    All disciplines
                  </button>
                </div>
              </article>
            </>
          )}
        </div>
      </div>

      {zoomCard && zoomCard.diagram && DIAGRAMS[zoomCard.diagram] && (
        <div
          className="aca-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`Diagram: ${zoomCard.title}`}
          onClick={() => setZoomCard(null)}
        >
          <div className="aca-modal" onClick={(e) => e.stopPropagation()}>
            <div className="aca-modal-head">
              <div>
                <p className="eyebrow">{areaLookup(zoomCard.areaId, zoomCard.subId)}</p>
                <h3 className="aca-modal-title">{zoomCard.title}</h3>
              </div>
              <button className="icon-btn plain" onClick={() => setZoomCard(null)} aria-label="Close diagram">
                <Icon name="x" size={20} />
              </button>
            </div>
            <div className={`aca-modal-diagram ${DIAGRAMS[zoomCard.diagram].plate === 'dark' ? 'is-dark' : 'is-light'}`}>
              <img src={DIAGRAMS[zoomCard.diagram].src} alt={zoomCard.diagramCaption || zoomCard.title} />
            </div>
            {zoomCard.diagramCaption && <p className="aca-modal-caption">{zoomCard.diagramCaption}</p>}
            <div className="aca-modal-credits">
              <a
                className="aca-source-link"
                href={DIAGRAMS[zoomCard.diagram].commonsUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name="verified" size={14} />
                <span>Diagram: {DIAGRAMS[zoomCard.diagram].credit} ({DIAGRAMS[zoomCard.diagram].license})</span>
                <Icon name="external" size={12} />
              </a>
              <a
                className="aca-source-link"
                href={zoomCard.source.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <span>{zoomCard.source.name}</span>
                <Icon name="external" size={12} />
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function areaLookup(areaId, subId) {
  const area = ACADEMIA_AREAS.find((a) => a.id === areaId);
  if (!area) return '';
  const sub = area.subcategories.find((s) => s.id === subId);
  return sub ? `${area.shortTitle} · ${sub.title}` : area.shortTitle;
}
