import { useCallback, useState } from 'react';
import { readJSON, writeJSON } from './store.js';

const STORAGE_KEY = 'peach-study-academia-v1';

const EMPTY_STATE = {
  seen: {},
  saved: [],
  liked: [],
  mastered: [],
  tagWeights: {},
  mode: 'smart',
};

function loadState() {
  const raw = readJSON(STORAGE_KEY, EMPTY_STATE);
  return {
    seen: raw?.seen && typeof raw.seen === 'object' ? raw.seen : {},
    saved: Array.isArray(raw?.saved) ? raw.saved : [],
    liked: Array.isArray(raw?.liked) ? raw.liked : [],
    mastered: Array.isArray(raw?.mastered) ? raw.mastered : [],
    tagWeights: raw?.tagWeights && typeof raw.tagWeights === 'object' ? raw.tagWeights : {},
    mode: ['smart', 'visuals', 'mix'].includes(raw?.mode) ? raw.mode : 'smart',
  };
}

function adjustTags(weights, tags = [], delta) {
  const next = { ...weights };
  for (const t of tags) {
    const updated = Math.max(0, Math.min(12, (next[t] || 0) + delta));
    if (updated === 0) delete next[t];
    else next[t] = Number(updated.toFixed(2));
  }
  return next;
}

/** Persistent engagement state & interest weights for the Academia feed engine. */
export function useAcademiaState() {
  const [state, setState] = useState(loadState);

  const commit = useCallback((updater) => {
    setState((prev) => {
      const next = updater(prev);
      writeJSON(STORAGE_KEY, next);
      return next;
    });
  }, []);

  const setMode = useCallback((mode) => {
    commit((s) => ({ ...s, mode }));
  }, [commit]);

  const markSeen = useCallback((card) => {
    if (!card) return;
    commit((s) => {
      if (s.seen[card.id]) return s;
      return {
        ...s,
        seen: { ...s.seen, [card.id]: Date.now() },
        tagWeights: adjustTags(s.tagWeights, card.tags, 0.35),
      };
    });
  }, [commit]);

  const toggleSaved = useCallback((card) => {
    commit((s) => {
      const exists = s.saved.includes(card.id);
      const saved = exists ? s.saved.filter((id) => id !== card.id) : [card.id, ...s.saved];
      return {
        ...s,
        saved,
        tagWeights: adjustTags(s.tagWeights, card.tags, exists ? -1.5 : 1.5),
      };
    });
  }, [commit]);

  const toggleLiked = useCallback((card) => {
    commit((s) => {
      const exists = s.liked.includes(card.id);
      const liked = exists ? s.liked.filter((id) => id !== card.id) : [card.id, ...s.liked];
      return {
        ...s,
        liked,
        tagWeights: adjustTags(s.tagWeights, card.tags, exists ? -2.5 : 2.5),
      };
    });
  }, [commit]);

  const toggleMastered = useCallback((card) => {
    commit((s) => {
      const exists = s.mastered.includes(card.id);
      const mastered = exists ? s.mastered.filter((id) => id !== card.id) : [card.id, ...s.mastered];
      return { ...s, mastered };
    });
  }, [commit]);

  const resetProgress = useCallback(() => {
    const fresh = { ...EMPTY_STATE, mode: state.mode };
    writeJSON(STORAGE_KEY, fresh);
    setState(fresh);
  }, [state.mode]);

  return { state, setMode, markSeen, toggleSaved, toggleLiked, toggleMastered, resetProgress };
}

/**
 * Multi-factor adaptive sequencing engine.
 * Balances prerequisite scaffolding, visual/myth pacing, user tag affinity, and cross-topic variety.
 */
export function sequenceAcademiaFeed({ cards, state, mode = state.mode }) {
  if (!cards.length) return [];

  const remaining = [...cards];
  const remainingIds = new Set(remaining.map((c) => c.id));
  const picked = [];
  const pickedIds = new Set();
  const seenSet = new Set(Object.keys(state.seen));
  const masteredSet = new Set(state.mastered);
  const titleById = new Map(cards.map((c) => [c.id, c.title]));

  while (remaining.length > 0) {
    const step = picked.length;
    const prev1 = picked[step - 1] || null;
    const prev2 = picked[step - 2] || null;

    let bestIdx = 0;
    let bestScore = -Infinity;
    let bestReason = 'Curated pick';

    for (let i = 0; i < remaining.length; i += 1) {
      const c = remaining[i];
      let score = 0;
      let reason = '';

      // 1. Freshness & mastery
      if (masteredSet.has(c.id)) {
        score -= 55;
      } else if (seenSet.has(c.id)) {
        score -= 16;
      } else {
        score += 22;
      }

      // 2. Prerequisite scaffolding (only enforce prerequisites present in this candidate pool)
      const reqs = (c.requires || []).filter((id) => remainingIds.has(id) || pickedIds.has(id) || seenSet.has(id));
      const unmetInPool = reqs.some((id) => !pickedIds.has(id) && !seenSet.has(id));
      const builtFromPicked = reqs.find((id) => pickedIds.has(id));
      if (unmetInPool) {
        score -= 36;
      } else if (builtFromPicked) {
        score += 20;
        reason = `Builds on ${titleById.get(builtFromPicked) || 'earlier card'}`;
      }

      // 3. Difficulty arc
      if (step < 3) {
        if (c.level === 1) score += 16;
        else if (c.level === 3) score -= 14;
      } else if (step > 5 && c.level >= 2) {
        score += 6;
      }

      // 4. Mode-specific & pacing rhythm
      if (mode === 'visuals') {
        if (c.diagram) {
          score += 42;
          if (!reason) reason = 'Verified diagram';
        }
      } else if (mode === 'mix') {
        const recentAreas = picked.slice(-3).map((p) => p.areaId);
        if (prev1 && c.areaId === prev1.areaId) score -= 40;
        else if (recentAreas.includes(c.areaId)) score -= 22;
        else if (picked.length > 0) score += 16;

        if (prev1 && c.subId === prev1.subId) score -= 24;
        if (prev1 && c.areaId !== prev1.areaId && c.tags?.some((t) => prev1.tags?.includes(t))) {
          score += 18;
          reason = 'Cross-field link';
        }
      } else {
        // 'smart' curated rhythm: alternate visual diagrams, hooks, myths, mechanisms, bridges
        const lastTwoNoDiagram = prev1 && !prev1.diagram && (!prev2 || !prev2.diagram);
        if (lastTwoNoDiagram && c.diagram) {
          score += 28;
          if (!reason) reason = 'Visual break';
        } else if (prev1?.diagram && c.diagram && remaining.some((r) => !r.diagram)) {
          score -= 10;
        }
        if (prev1?.kind === 'myth' && c.kind === 'myth') score -= 30;
        if (prev1?.kind === 'bridge' && c.kind === 'bridge') score -= 18;
        if (prev1 && c.subId !== prev1.subId && remaining.length > 6) score += 6;
      }

      // 5. User interest & tag affinity
      const affinity = (c.tags || []).reduce((sum, t) => sum + (state.tagWeights[t] || 0), 0);
      if (affinity > 0) {
        const boost = Math.min(34, affinity * 4.5);
        score += boost;
        if (boost >= 10 && !reason) reason = 'Matches your interests';
      }

      // 6. Continuity on shared tags in smart mode
      if (mode === 'smart' && prev1 && c.tags?.some((t) => prev1.tags?.includes(t))) {
        score += 9;
        if (!reason && c.kind === 'bridge') reason = 'Cross-field bridge';
      }

      // Default clear reason label
      if (!reason) {
        if (c.diagram && c.level === 1) reason = 'Foundational diagram';
        else if (c.diagram) reason = 'Sourced diagram';
        else if (c.kind === 'myth') reason = 'Myth vs. reality';
        else if (c.kind === 'bridge') reason = 'Cross-field bridge';
        else if (c.kind === 'hook') reason = 'Big idea';
        else reason = 'Core mechanism';
      }

      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
        bestReason = reason;
      }
    }

    const [chosen] = remaining.splice(bestIdx, 1);
    picked.push({ ...chosen, _reason: bestReason });
    pickedIds.add(chosen.id);
    remainingIds.delete(chosen.id);
  }

  return picked;
}

export function topInterests(state, limit = 4) {
  return Object.entries(state.tagWeights || {})
    .filter(([, w]) => w >= 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([tag]) => tag);
}
