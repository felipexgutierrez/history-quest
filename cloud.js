// History Quest — cloud accounts & saves (Firebase).
// Without a config below, all of this stays dormant: the account button hides
// and the game keeps working exactly as before (guest mode, localStorage only).
(function () {
  'use strict';

  // ====== FIREBASE CONFIG — paste yours between the braces ======
  // From Firebase console: Project settings -> Your apps -> Web app -> Config.
  // Only apiKey, authDomain and projectId are needed. Example:
  //   var CONFIG = { apiKey: 'AIza...', authDomain: 'x.firebaseapp.com', projectId: 'x' };
  var CONFIG = null;
  // ==============================================================

  var SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';
  var state = { user: null, ready: false, cbs: [], initP: null, pending: null, timer: null };

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = reject;
      document.head.appendChild(s);
    });
  }

  // usernames: 3-20 letters/numbers, case-insensitive. Stored as a synthetic
  // email so Firebase Auth handles all password security for us.
  function cleanUsername(raw) {
    var u = String(raw || '').trim().toLowerCase();
    return /^[a-z0-9]{3,20}$/.test(u) ? u : null;
  }
  function emailFor(username) { return username + '@hq.local'; }

  function ensureInit() {
    if (!CONFIG) return Promise.reject({ code: 'hq/disabled' });
    if (!state.initP) {
      state.initP = loadScript(SDK + 'firebase-app-compat.js')
        .then(function () {
          return Promise.all([
            loadScript(SDK + 'firebase-auth-compat.js'),
            loadScript(SDK + 'firebase-firestore-compat.js')
          ]);
        })
        .then(function () {
          firebase.initializeApp(CONFIG);
          firebase.auth().onAuthStateChanged(function (u) {
            state.user = u ? { uid: u.uid, username: (u.email || '').split('@')[0] } : null;
            state.ready = true;
            state.cbs.forEach(function (cb) { try { cb(state.user); } catch (e) {} });
          });
        });
    }
    return state.initP;
  }

  function flushPending() {
    if (!state.user || !state.pending) return;
    var data = state.pending; state.pending = null;
    if (state.timer) { clearTimeout(state.timer); state.timer = null; }
    try {
      firebase.firestore().collection('saves').doc(state.user.uid)
        .set(data).catch(function () { state.pending = data; }); // retry on next save
    } catch (e) { state.pending = data; }
  }

  // don't lose the last save when the tab closes mid-debounce
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') flushPending();
  });

  window.HQ_CLOUD = {
    available: function () { return !!CONFIG; },
    user: function () { return state.user; },
    cleanUsername: cleanUsername,

    onAuth: function (cb) {
      state.cbs.push(cb);
      if (state.ready) { try { cb(state.user); } catch (e) {} }
    },

    init: function () {
      if (!CONFIG) return;
      ensureInit().catch(function (e) { console.warn('[hq-cloud] init failed', e); });
    },

    signUp: function (username, password) {
      var u = cleanUsername(username);
      if (!u) return Promise.reject({ code: 'hq/bad-username' });
      return ensureInit().then(function () {
        return firebase.auth().createUserWithEmailAndPassword(emailFor(u), password);
      });
    },

    signIn: function (username, password) {
      var u = cleanUsername(username);
      if (!u) return Promise.reject({ code: 'hq/bad-username' });
      return ensureInit().then(function () {
        return firebase.auth().signInWithEmailAndPassword(emailFor(u), password);
      });
    },

    signOut: function () {
      flushPending();
      return ensureInit().then(function () { return firebase.auth().signOut(); });
    },

    loadSave: function () {
      if (!state.user) return Promise.resolve(null);
      return firebase.firestore().collection('saves').doc(state.user.uid).get()
        .then(function (doc) { return doc.exists ? doc.data() : null; });
    },

    // debounced so rapid-fire saves (every answered question) become one write
    saveSave: function (data) {
      if (!state.user) return;
      state.pending = data;
      if (state.timer) clearTimeout(state.timer);
      state.timer = setTimeout(flushPending, 2000);
    }
  };
})();
