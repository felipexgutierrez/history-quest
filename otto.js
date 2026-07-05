// Sir Otto's offline brain. Answers chat questions using only the facts already
// inside lessons.js — no API calls, no keys, no tokens. It matches the child's
// question against every question/fact in the game and replies with the best fact,
// preferring the lesson they just finished.
(function () {
  'use strict';

  var STOP = {};
  ('the a an of in on at to and or is are was were what which who when where how why did do does ' +
   'el la los las un una unos unas de del en y o es son era eran fue fueron que quien quienes cual cuales ' +
   'cuando donde como por para con sin sobre me te se le lo al su sus mi tu si no más mas muy hay porque ' +
   'about tell dime cuentame explain explica sabes know quiero saber pregunta question puedes can you tú usted')
    .split(' ').forEach(function (w) { STOP[w] = true; });

  function norm(s) {
    return (s || '').toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9ñ\s]/g, ' ');
  }
  function tokens(s) {
    return norm(s).split(/\s+/).filter(function (w) {
      return w.length > 2 && !STOP[w];
    }).map(function (w) { return w.replace(/(es|s)$/, ''); });
  }

  var corpus = null;
  function buildCorpus() {
    if (corpus) return corpus;
    corpus = [];
    var sections = (window.HQ_DATA && window.HQ_DATA.sections) || [];
    sections.forEach(function (sec) {
      sec.lessons.forEach(function (les) {
        les.questions.forEach(function (q) {
          var answerEn = '', answerEs = '';
          if ((q.t === 'mc' || q.t === 'fill') && q.opts) { answerEn = q.opts[q.a].en; answerEs = q.opts[q.a].es; }
          if (q.t === 'tf') { answerEn = q.a ? 'True' : 'False'; answerEs = q.a ? 'Verdadero' : 'Falso'; }
          var searchable = [q.q.en, q.q.es, answerEn, answerEs, q.fact.en, q.fact.es].join(' ');
          corpus.push({ secId: sec.id, lesId: les.id, toks: tokens(searchable), q: q, ansEn: answerEn, ansEs: answerEs });
        });
      });
    });
    // document frequency for rare-word weighting
    var df = {};
    corpus.forEach(function (e) {
      var seen = {};
      e.toks.forEach(function (t) { if (!seen[t]) { seen[t] = true; df[t] = (df[t] || 0) + 1; } });
    });
    corpus.df = df;
    return corpus;
  }

  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

  var PHRASES = {
    en: {
      greet: ['Bula! Greetings, young explorer! Ask me anything about the lessons and I shall answer.',
              'Well met! Ask away — my scrolls are full of history.'],
      thanks: ['You are most welcome! Keep exploring, future history master.',
               'A pleasure, young scholar! On to the next quest!'],
      lead: ['Great question! ', 'Ah, I know this one! ', 'My scrolls say: ', 'Listen well, young scholar: '],
      answer: 'The answer is: ',
      dontKnow: 'Hmm, my scrolls say nothing about that yet. I know the stories of Chile, the World Wars, the Church, Rome, Spain and Fiji — try asking about ',
      lessonHint: 'something from this lesson: '
    },
    es: {
      greet: ['¡Bula! ¡Saludos, joven explorador! Pregúntame lo que quieras sobre las lecciones y te responderé.',
              '¡Bienvenido! Pregunta sin miedo — mis pergaminos están llenos de historia.'],
      thanks: ['¡De nada! Sigue explorando, futuro maestro de la historia.',
               '¡Un placer, joven estudiante! ¡A la siguiente misión!'],
      lead: ['¡Buena pregunta! ', '¡Ah, esa me la sé! ', 'Mis pergaminos dicen: ', 'Escucha bien, joven estudiante: '],
      answer: 'La respuesta es: ',
      dontKnow: 'Mmm, mis pergaminos aún no dicen nada de eso. Conozco las historias de Chile, las Guerras Mundiales, la Iglesia, Roma, España y Fiyi — prueba preguntarme sobre ',
      lessonHint: 'algo de esta lección: '
    }
  };

  function answer(question, lesson, section, lang) {
    var L = PHRASES[lang === 'es' ? 'es' : 'en'];
    var qn = norm(question);

    if (/(^|\s)(hola|hello|hi|hey|bula|buena|saludo)/.test(qn) && qn.trim().split(/\s+/).length <= 3) {
      return pick(L.greet);
    }
    if (/(gracia|thank|vinaka)/.test(qn)) return pick(L.thanks);

    var c = buildCorpus();
    var qToks = tokens(question);
    var best = null, bestScore = 0;
    c.forEach(function (e) {
      var score = 0;
      qToks.forEach(function (t) {
        if (e.toks.indexOf(t) >= 0) score += 1 + 3 / (1 + (c.df[t] || 1));
      });
      if (lesson && e.lesId === lesson.id) score *= 1.5;
      else if (section && e.secId === section.id) score *= 1.2;
      if (score > bestScore) { bestScore = score; best = e; }
    });

    if (best && bestScore >= 1.8) {
      var fact = lang === 'es' ? best.q.fact.es : best.q.fact.en;
      var ans = lang === 'es' ? best.ansEs : best.ansEn;
      var reply = pick(L.lead);
      // don't echo the answer if the child already said it in their question
      var answered = ans && norm(question).indexOf(norm(ans).trim()) >= 0;
      if (ans && best.q.t !== 'tf' && !answered) reply += L.answer + ans + '. ';
      return reply + fact;
    }

    // no good match — point the child back to what this lesson covers
    var hint = lesson ? (lang === 'es' ? lesson.summary.es : lesson.summary.en) : '';
    if (hint) return L.dontKnow + L.lessonHint + hint;
    return L.dontKnow + '...';
  }

  window.HQ_OTTO = { answer: answer };
})();
