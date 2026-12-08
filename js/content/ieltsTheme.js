/* =========================================================
   IELTS: joining a topic's EXAM to a band's SUPPORT (2026-12-08)

   A topic file (js/content/ielts<Topic>.js) writes the exam once (the
   Part 1 / Part 3 questions and the Part 2 cue cards, which the real
   test asks whatever the band) and, for each band, only what that band
   adds: its aims, vocabulary, tips, game questions and, keyed by each
   exam set's `key`, the support for it. ieltsTheme() returns the
   lessons the pages show (js/stages/ielts.js), keyed by band, each
   with the shape those pages have always read:
   - part1 / part3: [{ title, questions, phrases, words, model: { q, a },
     levelUp, extend }]  (a band writes `model.q` as the index of the
     question its model answer answers);
   - part2: [{ title, topic, points, explain, followUps, plan, phrases,
     words, model }];
   - each vocab item also gets `example` (its first example) and
     `collocations` (its first three `uses` phrases), for the printouts.
   A set the band has no support for still shows its questions, with
   empty help (tests/ielts-content.spec.js reports it).
========================================================= */

function joinSets(examSets, support){
  return examSets.map(set => {
    const extra = (support && support[set.key]) || {};
    const out = { ...set, phrases: [], words: [], levelUp: [], extend: [], ...extra };
    if(extra.model && typeof extra.model === 'object' && typeof extra.model.q === 'number'){
      out.model = { q: set.questions[extra.model.q] || '', a: extra.model.a };
    }
    return out;
  });
}

function buildBand(exam, band){
  return {
    ...band,
    vocab: band.vocab.map(w => ({
      ...w,
      example: w.examples[0],
      collocations: w.uses.slice(0, 3).map(u => u[0])
    })),
    part1: joinSets(exam.part1, band.part1),
    part2: joinSets(exam.part2, band.part2),
    part3: joinSets(exam.part3, band.part3)
  };
}

export function ieltsTheme(exam, bands){
  const out = {};
  for(const [id, band] of Object.entries(bands)) out[id] = buildBand(exam, band);
  return out;
}
