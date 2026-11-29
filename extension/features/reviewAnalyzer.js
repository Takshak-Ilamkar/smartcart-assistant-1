/**
 * Review authenticity heuristics -> trust score 0-100 + "adjusted rating" without suspicious reviews.
 * Plug-in point: SC.reviewAnalyzer.registerProvider(async (reviews, heuristicResult, ctx) => partialResult)
 * lets an AI/API-based analysis override or enrich the heuristic result later (see docs/ARCHITECTURE.md).
 */
(function () {
  const SC = (globalThis.SC = globalThis.SC || {});
  const GENERIC = /^(good|nice|great|awesome|excellent|best|superb|perfect|wow|ok|okay)( (product|quality|one|item|buy|job))?[.! ]*$|value for money|highly recommend|must buy|worth every|go for it|love it/i;
  const ANON = /^(amazon|flipkart|ebay|walmart)?\s*customer$|^anonymous$|^$/i;
  const dayKey = (t) => new Date(t).toISOString().slice(0, 10);
  const mean = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);

  SC.reviewAnalyzer = {
    providers: [],
    registerProvider(fn) { this.providers.push(fn); },

    heuristics(reviews) {
      const n = reviews.length;
      if (n < 3) return { ok: false, n, message: 'Too few reviews visible on this page to analyze.' };
      const words = reviews.map((r) => r.text.trim().split(/\s+/).filter(Boolean).length);
      const toks = reviews.map((r) => SC.utils.tokens(r.text));
      const pts = new Array(n).fill(0);

      const short = words.map((w) => w < 5);
      const generic = reviews.map((r) => GENERIC.test(r.text.trim()));
      const shout = reviews.map((r) => /!{3,}/.test(r.text) || (r.text.length > 10 && r.text === r.text.toUpperCase() && /[A-Z]/.test(r.text)));

      const dup = new Set();
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        if (toks[i].length >= 3 && SC.utils.jaccard(toks[i], toks[j]) >= 0.7) { dup.add(i); dup.add(j); }
      }

      const dated = reviews.map((r, i) => [r, i]).filter(([r]) => r.date);
      const perDay = {};
      dated.forEach(([r]) => { perDay[dayKey(r.date)] = (perDay[dayKey(r.date)] || 0) + 1; });
      const burstDays = Object.keys(perDay).filter((d) => perDay[d] >= Math.max(4, 0.35 * dated.length));
      const burst = new Set(dated.filter(([r]) => burstDays.includes(dayKey(r.date))).map(([, i]) => i));

      const authors = {};
      reviews.forEach((r) => { const a = r.author.toLowerCase(); if (!ANON.test(a)) authors[a] = (authors[a] || 0) + 1; });
      const repeatedAuthor = reviews.map((r) => (authors[r.author.toLowerCase()] || 0) >= 2);

      reviews.forEach((r, i) => {
        pts[i] += (short[i] ? 1 : 0) + (generic[i] ? 1 : 0) + (dup.has(i) ? 2 : 0) + (shout[i] ? 1 : 0) + (r.verified === false ? 1 : 0) + (burst.has(i) ? 1 : 0) + (repeatedAuthor[i] ? 1 : 0);
      });
      const suspicious = pts.map((p) => p >= 3);
      const suspCount = suspicious.filter(Boolean).length;

      const flags = []; let penalty = 0;
      const share = (arr) => arr.filter(Boolean).length / n;
      if (burstDays.length) { penalty += 15; flags.push(`${burst.size} reviews were posted on the same ${burstDays.length > 1 ? 'days' : 'day'} (review burst).`); }
      const rated = reviews.filter((r) => r.rating != null);
      const extreme = rated.filter((r) => r.rating >= 5 || r.rating <= 1).length;
      if (rated.length >= 8 && extreme / rated.length >= 0.9) { penalty += 10; flags.push('Almost every rating is 5★ or 1★.'); }
      const known = reviews.filter((r) => r.verified !== null);
      const unverified = known.filter((r) => r.verified === false).length;
      if (known.length >= 5 && unverified / known.length > 0.5) { penalty += 10; flags.push(`${Math.round((unverified / known.length) * 100)}% of reviews are not verified purchases.`); }
      if (share(short) >= 0.4) { penalty += 8; flags.push('Many reviews are only a few words long.'); }
      if (dup.size / n >= 0.15) { penalty += 12; flags.push('Several reviews use near-identical wording.'); }
      if (share(generic) >= 0.35) { penalty += 8; flags.push('Many reviews use generic praise ("good product", "value for money").'); }
      if (repeatedAuthor.some(Boolean)) flags.push('Some reviewers appear more than once.');

      const score = Math.max(0, Math.min(100, Math.round(100 - 45 * (suspCount / n) - penalty)));
      const clean = reviews.filter((_, i) => !suspicious[i]).map((r) => r.rating).filter((x) => x != null);
      const avg = mean(rated.map((r) => r.rating));
      return {
        ok: true, n, score, suspiciousCount: suspCount, flags,
        label: score >= 75 ? 'Looks trustworthy' : score >= 50 ? 'Mixed signals' : 'Suspicious',
        cls: score >= 75 ? 'good' : score >= 50 ? 'avg' : 'bad',
        avgRating: avg, adjustedRating: clean.length ? mean(clean) : avg,
        confidence: n >= 20 ? 'high' : n >= 8 ? 'medium' : 'low',
      };
    },

    async analyze(reviews, ctx) {
      let result = this.heuristics(reviews);
      if (!result.ok) return result;
      for (const p of this.providers) {
        try { const extra = await p(reviews, result, ctx); if (extra) result = { ...result, ...extra }; } catch (e) { console.warn('[SmartCart] review provider failed', e); }
      }
      return result;
    },
  };
})();
