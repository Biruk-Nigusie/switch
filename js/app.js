(function () {
  "use strict";

  const STORAGE_KEY = "witch-gates-progress-v1";
  const LEVELS_STORAGE_KEY = "witch-gates-levels-v1";
  const MAX_LEVELS = 100;
  const ATTRIBUTION = "Built with ❤️ by Addis Ababa";
  const defaultProgress = {
    unlocked: 1,
    completed: {},
    music: false
  };

  function loadProgress() {
    try {
      return Object.assign({}, defaultProgress, JSON.parse(localStorage.getItem(STORAGE_KEY)) || {});
    } catch (_) {
      return Object.assign({}, defaultProgress);
    }
  }
  let progress = loadProgress();
  delete progress.stars;
  delete progress.sound;
  delete progress.animations;
  function saveProgress() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  }

  const levels = [
    { id:1, title:"First Light", target:[true], solution:{A:true,B:true}, components:[
      {id:"A",type:"SWITCH",x:90,y:170},{id:"B",type:"SWITCH",x:90,y:260},
      {id:"G1",type:"AND",inputs:["A","B"],x:330,y:215},{id:"Y1",type:"BULB",inputs:["G1"],x:570,y:215}
    ]},
    { id:2, title:"Either Way", target:[true], solution:{A:true,B:false}, components:[
      {id:"A",type:"SWITCH",x:90,y:170},{id:"B",type:"SWITCH",x:90,y:260},
      {id:"G1",type:"OR",inputs:["A","B"],x:330,y:215},{id:"Y1",type:"BULB",inputs:["G1"],x:570,y:215}
    ]},
    { id:3, title:"Opposite Current", target:[false], solution:{A:true}, components:[
      {id:"A",type:"SWITCH",x:90,y:215},{id:"G1",type:"NOT",inputs:["A"],x:330,y:215},{id:"Y1",type:"BULB",inputs:["G1"],x:570,y:215}
    ]},
    { id:4, title:"Different Paths", target:[true], solution:{A:true,B:false}, components:[
      {id:"A",type:"SWITCH",x:90,y:170},{id:"B",type:"SWITCH",x:90,y:260},
      {id:"G1",type:"XOR",inputs:["A","B"],x:330,y:215},{id:"Y1",type:"BULB",inputs:["G1"],x:570,y:215}
    ]},
    { id:5, title:"Not Both", target:[true], solution:{A:false,B:false}, components:[
      {id:"A",type:"SWITCH",x:90,y:170},{id:"B",type:"SWITCH",x:90,y:260},
      {id:"G1",type:"NAND",inputs:["A","B"],x:330,y:215},{id:"Y1",type:"BULB",inputs:["G1"],x:570,y:215}
    ]},
    { id:6, title:"Two Outputs", target:[true,true], solution:{A:true,B:false}, components:[
      {id:"A",type:"SWITCH",x:70,y:155},{id:"B",type:"SWITCH",x:70,y:245},
      {id:"G1",type:"OR",inputs:["A","B"],x:280,y:200},
      {id:"Y1",type:"BULB",inputs:["G1"],x:530,y:155},{id:"Y2",type:"BULB",inputs:["G1"],x:530,y:245}
    ]},
    { id:7, title:"Quiet OR", target:[true], solution:{A:false,B:false}, components:[
      {id:"A",type:"SWITCH",x:90,y:170},{id:"B",type:"SWITCH",x:90,y:260},
      {id:"G1",type:"NOR",inputs:["A","B"],x:330,y:215},{id:"Y1",type:"BULB",inputs:["G1"],x:570,y:215}
    ]},
    { id:8, title:"Double Signal", target:[true,false], solution:{A:true,B:true,C:true}, components:[
      {id:"A",type:"SWITCH",x:55,y:125},{id:"B",type:"SWITCH",x:55,y:220},{id:"C",type:"SWITCH",x:55,y:315},
      {id:"G1",type:"AND",inputs:["A","B"],x:250,y:172},{id:"G2",type:"NOT",inputs:["C"],x:250,y:315},
      {id:"G3",type:"XOR",inputs:["G1","G2"],x:470,y:235},{id:"Y1",type:"BULB",inputs:["G3"],x:650,y:155},{id:"Y2",type:"BULB",inputs:["G2"],x:650,y:315}
    ]},
    { id:9, title:"One of Three", target:[true,true], solution:{A:false,B:true,C:true}, components:[
      {id:"A",type:"SWITCH",x:55,y:125},{id:"B",type:"SWITCH",x:55,y:220},{id:"C",type:"SWITCH",x:55,y:315},
      {id:"G1",type:"AND",inputs:["A","B"],x:250,y:172},{id:"G2",type:"OR",inputs:["G1","C"],x:470,y:220},
      {id:"Y1",type:"BULB",inputs:["G2"],x:650,y:220},{id:"Y2",type:"BULB",inputs:["C"],x:650,y:310}
    ]},
    { id:10, title:"Balanced Gate", target:[true,false,true], solution:{A:true,B:false,C:false}, components:[
      {id:"A",type:"SWITCH",x:55,y:125},{id:"B",type:"SWITCH",x:55,y:220},{id:"C",type:"SWITCH",x:55,y:315},
      {id:"G1",type:"XOR",inputs:["A","B"],x:250,y:172},{id:"G2",type:"NOT",inputs:["C"],x:250,y:315},
      {id:"G3",type:"AND",inputs:["G1","G2"],x:470,y:172},{id:"G4",type:"NOR",inputs:["G1","C"],x:470,y:315},
      {id:"Y1",type:"BULB",inputs:["G3"],x:650,y:125},{id:"Y2",type:"BULB",inputs:["G4"],x:650,y:220},{id:"Y3",type:"BULB",inputs:["G1"],x:650,y:315}
    ]}
  ];

  const app = document.getElementById("app");
  let currentLevel = null;
  let switchStates = {};
  let solved = false;
  let musicDatabase;
  let musicObjectUrl = null;
  const musicPlayer = new Audio();
  musicPlayer.loop = true;
  musicPlayer.volume = 0.25;

  function openMusicDatabase() {
    if (!("indexedDB" in window)) return Promise.reject(new Error("This browser does not support local music storage."));
    return new Promise((resolve, reject) => {
      const request = indexedDB.open("witch-gates-music", 1);
      request.onupgradeneeded = () => request.result.createObjectStore("tracks");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("Could not open music storage."));
    });
  }

  function storeMusicTrack(file) {
    return new Promise((resolve, reject) => {
      const transaction = musicDatabase.transaction("tracks", "readwrite");
      transaction.objectStore("tracks").put(file, "current");
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error("Could not save this audio file."));
      transaction.onabort = () => reject(transaction.error || new Error("Saving the audio file was cancelled."));
    });
  }

  function readMusicTrack() {
    return new Promise((resolve, reject) => {
      const request = musicDatabase.transaction("tracks").objectStore("tracks").get("current");
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error("Could not read the saved audio file."));
    });
  }

  function setMusicStatus(message, isError) {
    const status = document.getElementById("music-status");
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("error", !!isError);
  }

  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return "0:00";
    const minutes = Math.floor(seconds / 60);
    const remaining = Math.floor(seconds % 60).toString().padStart(2, "0");
    return `${minutes}:${remaining}`;
  }

  function updateMusicControls() {
    const button = document.getElementById("music-play");
    const seek = document.getElementById("music-seek");
    const time = document.getElementById("music-time");
    if (!button || !seek || !time) return;

    const hasTrack = !!musicPlayer.src;
    const playing = !musicPlayer.paused && !musicPlayer.ended;
    button.disabled = !hasTrack;
    button.innerHTML = icon(playing ? "pause" : "play");
    button.setAttribute("aria-label", playing ? "Pause music" : "Play music");
    seek.disabled = !hasTrack || !Number.isFinite(musicPlayer.duration) || musicPlayer.duration <= 0;
    seek.value = seek.disabled ? "0" : String(Math.round((musicPlayer.currentTime / musicPlayer.duration) * 1000));
    time.textContent = `${formatTime(musicPlayer.currentTime)} / ${formatTime(musicPlayer.duration)}`;
  }

  ["play", "pause", "timeupdate", "loadedmetadata", "durationchange", "seeked"].forEach(eventName => {
    musicPlayer.addEventListener(eventName, updateMusicControls);
  });

  function useMusicTrack(file) {
    if (musicObjectUrl) URL.revokeObjectURL(musicObjectUrl);
    musicObjectUrl = URL.createObjectURL(file);
    musicPlayer.src = musicObjectUrl;
    updateMusicControls();
    const name = progress.musicTrackName || file.name || "Selected audio";
    setMusicStatus(`Selected: ${name}`);
    if (progress.music) {
      musicPlayer.play().then(() => setMusicStatus(`Playing: ${name}`))
        .catch(error => {
          setMusicStatus(`Could not play audio: ${error.message}`, true);
          console.error("Witch Gates music playback failed.", error);
        });
    }
  }

  async function setMusicEnabled(enabled) {
    progress.music = enabled;
    saveProgress();
    if (!enabled) {
      musicPlayer.pause();
      setMusicStatus(progress.musicTrackName ? `Selected: ${progress.musicTrackName}` : "Music is off.");
      updateMusicControls();
      return;
    }

    try {
      if (!musicDatabase) musicDatabase = await openMusicDatabase();
      if (!musicPlayer.src) {
        const track = await readMusicTrack();
        if (track) useMusicTrack(track);
        else {
          setMusicStatus("Choose an audio file to start music.");
          updateMusicControls();
          return;
        }
      } else {
        await musicPlayer.play();
        setMusicStatus(`Playing: ${progress.musicTrackName || "your audio"}`);
      }
    } catch (error) {
      setMusicStatus(error.message, true);
      console.error("Witch Gates music could not be enabled.", error);
    }
    updateMusicControls();
  }

  async function initializeMusic() {
    if (!progress.musicTrackName) return;
    try {
      musicDatabase = await openMusicDatabase();
      const track = await readMusicTrack();
      if (track) {
        useMusicTrack(track);
      } else {
        progress.musicTrackName = "";
        saveProgress();
      }
    } catch (error) {
      console.error("Witch Gates could not restore the saved music track.", error);
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
  }

  function icon(name) {
    const icons = {
      back:'<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
      reset:'<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.34 5.66M20 4v7h-7"/></svg>',
      play:'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
      pause:'<svg viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg>',
      undo:'<svg viewBox="0 0 24 24"><path d="M9 7l-5 5 5 5M4 12h9a6 6 0 0 1 6 6"/></svg>'
    };
    return icons[name] || "";
  }

  function bulbSvg(on) {
    return `<svg class="bulb-svg ${on?"on":""}" viewBox="0 0 60 60" aria-hidden="true">
      <path d="M23 43h14v7a7 7 0 0 1-14 0z" fill="#30333A" stroke="#7D8189" stroke-width="2"/>
      <path d="M25 50h10M25 54h10" stroke="#70747C" stroke-width="2"/>
      <path d="M30 12c-10 0-17 8-17 18 0 7 4 12 10 16h14c6-4 10-9 10-16 0-10-7-18-17-18z" class="bulb-glass"/>
      <path d="M33 21 24 33h7l-4 9 12-14h-7l3-7z" class="bulb-bolt"/>
    </svg>`;
  }

  function gateSvg(type) {
    const common = 'fill="none" stroke="#B0B3BA" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
    if (type === "AND") return `<svg viewBox="0 0 106 82"><path d="M18 18h28a23 23 0 0 1 0 46H18z" class="gate-body"/><path d="M4 29h14M4 53h14" ${common}/><path d="M69 41h33" ${common}/><circle cx="4" cy="29" r="4" class="connection-point"/><circle cx="4" cy="53" r="4" class="connection-point"/><circle cx="102" cy="41" r="4" class="connection-point"/></svg>`;
    if (type === "OR") return `<svg viewBox="0 0 106 82"><path d="M17 12.5c12 0 16 0 26 4 14 6 22 19 22 24.5S57 59.5 43 65.5c-10 4-14 4-26 4 9-12 12-28.5 12-28.5S26 24.5 17 12.5z" class="gate-body"/><path d="M4 29h19M4 53h19" ${common}/><path d="M65 41h37" ${common}/><circle cx="4" cy="29" r="4" class="connection-point"/><circle cx="4" cy="53" r="4" class="connection-point"/><circle cx="102" cy="41" r="4" class="connection-point"/></svg>`;
    if (type === "NOT") return `<svg viewBox="0 0 106 82"><path d="M20 18l48 23-48 23z" class="gate-body"/><circle cx="73" cy="41" r="6" class="gate-dot"/><path d="M4 41h16M79 41h23" ${common}/><circle cx="4" cy="41" r="4" class="connection-point"/><circle cx="102" cy="41" r="4" class="connection-point"/></svg>`;
    if (type === "XOR") return `<svg viewBox="0 0 106 82"><path d="M25 12.5c12 0 16 0 26 4 14 6 22 19 22 24.5S65 59.5 51 65.5c-10 4-14 4-26 4 9-12 12-28.5 12-28.5S34 24.5 25 12.5z" class="gate-body"/><path d="M15 12.5c9 12 12 28.5 12 28.5S24 57.5 15 69.5" ${common}/><path d="M4 29h25M4 53h25M73 41h29" ${common}/><circle cx="4" cy="29" r="4" class="connection-point"/><circle cx="4" cy="53" r="4" class="connection-point"/><circle cx="102" cy="41" r="4" class="connection-point"/></svg>`;
    if (type === "NAND") return `<svg viewBox="0 0 106 82"><path d="M18 18h28a23 23 0 0 1 0 46H18z" class="gate-body"/><circle cx="74" cy="41" r="6" class="gate-dot"/><path d="M4 29h14M4 53h14M80 41h22" ${common}/><circle cx="4" cy="29" r="4" class="connection-point"/><circle cx="4" cy="53" r="4" class="connection-point"/><circle cx="102" cy="41" r="4" class="connection-point"/></svg>`;
    if (type === "NOR") return `<svg viewBox="0 0 106 82"><path d="M17 12.5c12 0 16 0 26 4 14 6 22 19 22 24.5S57 59.5 43 65.5c-10 4-14 4-26 4 9-12 12-28.5 12-28.5S26 24.5 17 12.5z" class="gate-body"/><circle cx="71" cy="41" r="6" class="gate-dot"/><path d="M4 29h19M4 53h19M77 41h25" ${common}/><circle cx="4" cy="29" r="4" class="connection-point"/><circle cx="4" cy="53" r="4" class="connection-point"/><circle cx="102" cy="41" r="4" class="connection-point"/></svg>`;
    return "";
  }

  function referencePanel() {
    const items = ["SWITCH","AND","OR","NOT","XOR","NAND","NOR","SPLITTER","BULB"];
    return `<section class="component-panel" aria-label="Components"><div class="reference-grid">${items.map(type => {
      let svg = "";
      if (type === "SWITCH") svg = `<svg viewBox="0 0 62 42"><rect x="8" y="12" width="46" height="18" rx="9" fill="none" stroke="#B0B3BA" stroke-width="2"/><circle cx="18" cy="21" r="6" fill="#B0B3BA"/></svg>`;
      else if (type === "BULB") svg = bulbSvg(false);
      else if (type === "SPLITTER") svg = `<svg viewBox="0 0 62 42"><circle cx="10" cy="21" r="4" class="reference-gate"/><circle cx="52" cy="10" r="4" class="reference-gate"/><circle cx="52" cy="32" r="4" class="reference-gate"/><path d="M14 21h10m0 0v-11h24m-24 11v11h24" class="reference-gate"/></svg>`;
      else svg = gateSvg(type).replace('viewBox="0 0 106 82"','viewBox="0 0 106 82"');
      const label = type === "SWITCH" || type === "BULB" || type === "SPLITTER"
        ? type[0] + type.slice(1).toLowerCase()
        : type;
      return `<div class="reference-item">${svg}<span>${label}</span></div>`;
    }).join("")}</div></section>`;
  }

  function siteFooter() {
    return `<footer class="site-footer"><span>${ATTRIBUTION}</span>
      <nav class="footer-links" aria-label="Information">
        <button class="footer-link" type="button" data-info="about">About</button>
        <button class="footer-link" type="button" data-info="terms">Terms of Service</button>
      </nav>
    </footer>`;
  }

  function bindFooterLinks() {
    app.querySelectorAll("[data-info]").forEach(link => {
      link.onclick = () => renderInfo(link.dataset.info);
    });
  }

  function renderMenu() {
    currentLevel = null;
    app.innerHTML = `<main class="screen menu-screen"><section class="menu-card">
      <h1>Witch Gates</h1><p class="subtitle">Guide the current. Solve the circuit.</p>
      <div class="menu-actions">
        <button class="btn primary" id="play">Play</button>
        <button class="btn" id="level-select">Level Select</button>
        <button class="btn" id="settings">Settings</button>
      </div>
    </section>${siteFooter()}</main>`;
    document.getElementById("play").onclick = () => startLevel(Math.min(progress.unlocked, levels.length));
    document.getElementById("level-select").onclick = renderLevelSelect;
    document.getElementById("settings").onclick = renderSettings;
    bindFooterLinks();
  }

  function renderInfo(page) {
    const about = page === "about";
    app.innerHTML = `<main class="screen info-screen"><section class="info-card">
      <button class="btn icon" id="info-back" aria-label="Back">${icon("back")}</button>
      <h1>${about ? "About Witch Gates" : "Terms of Service"}</h1>
      ${about
        ? `<p>Witch Gates is a free logic puzzle game made by Biruk Nigusie. Solve circuits by switching inputs and matching the target bulbs.</p>
           <p>Your progress and optional music stay in this browser. The game does not need an account, a server, or a paid service.</p>`
        : `<p>Witch Gates is provided as a free game. Use it at your own discretion; it is for entertainment and learning, not for safety-critical work.</p>
           <p>Music you select stays on your device. Only choose audio you have permission to use. No music is uploaded to a server.</p>`}
    </section>${siteFooter()}</main>`;
    document.getElementById("info-back").onclick = renderMenu;
    bindFooterLinks();
  }

  function renderLevelSelect() {
    app.innerHTML = `<main class="screen"><section class="level-select">
      <header><h2>Level Select</h2><button class="btn icon" id="menu-back" aria-label="Back">${icon("back")}</button></header>
      <div class="level-grid">${levels.map(level => {
        const locked = level.id > progress.unlocked;
        const completed = progress.completed[level.id];
        return `<button class="level-card ${locked?"locked":""} ${completed?"completed":""}" data-level="${level.id}" ${locked?"disabled":""}>
          <span class="level-card-number">${locked?"":level.id}</span>
          <span class="level-card-title">${locked?"Locked":escapeHtml(level.title)}</span>
          ${completed?'<span class="level-complete-label">Completed</span>':""}
        </button>`;
      }).join("")}</div>
    </section>${siteFooter()}</main>`;
    document.getElementById("menu-back").onclick = renderMenu;
    app.querySelectorAll(".level-card:not(.locked)").forEach(card => card.onclick = () => startLevel(Number(card.dataset.level)));
    bindFooterLinks();
  }

  function renderSettings() {
    app.insertAdjacentHTML("beforeend", `<div class="overlay" id="settings-overlay"><section class="overlay-card">
      <h2>Settings</h2>
      <div class="setting-row"><span>Music</span><button class="toggle ${progress.music?"on":""}" data-setting="music" aria-label="Toggle music"></button></div>
      <label class="music-upload">Choose audio file<input id="music-file" type="file" accept="audio/*"></label>
      <p class="music-status" id="music-status">${progress.musicTrackName?`Selected: ${escapeHtml(progress.musicTrackName)}`:"Upload a track to use as background music."}</p>
      <div class="overlay-actions" style="margin-top:18px"><button class="btn" id="settings-close">Close</button></div>
    </section></div>`);
    app.querySelectorAll(".toggle").forEach(toggle => toggle.onclick = () => {
      const enabled = !progress.music;
      toggle.classList.toggle("on", enabled);
      void setMusicEnabled(enabled);
    });
    document.getElementById("music-file").onchange = async event => {
      const [file] = event.currentTarget.files;
      if (!file) return;
      if (!file.type.startsWith("audio/")) {
        setMusicStatus("Please choose an audio file.", true);
        return;
      }
      try {
        if (!musicDatabase) musicDatabase = await openMusicDatabase();
        await storeMusicTrack(file);
        progress.musicTrackName = file.name;
        saveProgress();
        useMusicTrack(file);
      } catch (error) {
        setMusicStatus(error.message, true);
        console.error("Witch Gates could not save the selected audio file.", error);
      }
    };
    document.getElementById("settings-close").onclick = () => document.getElementById("settings-overlay").remove();
  }

  function evaluate(level, states) {
    const map = Object.fromEntries(level.components.map(c => [c.id,c]));
    const cache = {};
    function getValue(id) {
      if (id in cache) return cache[id];
      const c = map[id];
      if (!c) return false;
      if (c.type === "SWITCH") return !!states[id];
      const ins = (c.inputs || []).map(getValue);
      let value = false;
      switch (c.type) {
        case "AND": value = ins.length > 0 && ins.every(Boolean); break;
        case "OR": value = ins.some(Boolean); break;
        case "NOT": value = !ins[0]; break;
        case "XOR": value = ins.filter(Boolean).length % 2 === 1; break;
        case "NAND": value = !(ins.length > 0 && ins.every(Boolean)); break;
        case "NOR": value = !ins.some(Boolean); break;
        default: value = ins[0] || false;
      }
      cache[id] = value;
      return value;
    }
    level.components.forEach(c => getValue(c.id));
    return cache;
  }

  function appendGeneratedLevels() {
    const gateTypes = ["AND", "OR", "XOR", "NAND", "NOR"];
    const titleWords = [
      "Copper Moon", "Thread the Current", "Quiet Current", "Two Truths", "Silver Circuit",
      "Winding Path", "Hidden Current", "Threefold", "Night Signal", "Crossed Wires",
      "Steady Hand", "Split Decision", "Bright Idea", "Tangled Threads", "Moonlit Logic",
      "Signal Garden", "Deep Pattern", "Flicker Test", "The Long Way", "Dark Matter",
      "Careful Current", "Branching Out", "Glass Lantern", "Pattern Keeper", "Midnight Loop",
      "Witching Hour", "Secret Path", "Silver Thread", "Many Voices", "Last Lantern",
      "Old Spell", "Star Circuit", "Current Keeper", "Final Weave", "The Great Divide",
      "Night Weaver", "Clever Current", "Woven Light", "Lasting Spark", "Master Circuit"
    ];

    for (let id = 11; id <= MAX_LEVELS; id++) {
      const tier = Math.floor((id - 11) / 8);
      const switchCount = Math.min(7, 3 + tier);
      const bonusGates = tier;
      const components = [];
      let signals = [];
      for (let i = 0; i < switchCount; i++) {
        const key = String.fromCharCode(65 + i);
        const centerY = 62 + i * 72;
        components.push({ id: key, type: "SWITCH", x: 38, y: centerY - 41 });
        signals.push({ id: key, x: 38, centerY, depth: 0 });
      }

      let gateIndex = 0;
      while (signals.length > 1) {
        const next = [];
        for (let i = 0; i < signals.length; i += 2) {
          if (!signals[i + 1]) {
            next.push(signals[i]);
            continue;
          }
          const left = signals[i];
          const right = signals[i + 1];
          const depth = Math.max(left.depth, right.depth) + 1;
          const centerY = Math.round((left.centerY + right.centerY) / 2);
          const gateId = `G${++gateIndex}`;
          const type = gateTypes[(id + gateIndex * 3) % gateTypes.length];
          components.push({
            id: gateId, type, inputs: [left.id, right.id],
            x: 38 + depth * 180, y: centerY - 41
          });
          next.push({ id: gateId, x: 38 + depth * 180, centerY, depth });
        }
        signals = next;
      }

      let output = signals[0];
      for (let i = 0; i < bonusGates; i++) {
        const gateId = `G${++gateIndex}`;
        const depth = output.depth + 1;
        const centerY = output.centerY;
        components.push({
          id: gateId, type: "NOT", inputs: [output.id],
          x: 38 + depth * 180, y: centerY - 41
        });
        output = { id: gateId, x: 38 + depth * 180, centerY, depth };
      }

      const targets = [output.id];
      if (tier >= 2 && id % 3 === 0) {
        const intermediate = components.find(c => c.type !== "SWITCH" && c.type !== "NOT");
        if (intermediate) targets.push(intermediate.id);
      }
      if (tier >= 4 && id % 4 === 0) targets.push(String.fromCharCode(65 + switchCount - 1));

      targets.forEach((sourceId, index) => {
        components.push({
          id: `Y${index + 1}`, type: "BULB", inputs: [sourceId],
          x: output.x + 185, y: (output.centerY + (index - (targets.length - 1) / 2) * 82) - 41
        });
      });

      const maxX = Math.max(...components.map(c => c.x));
      const maxY = Math.max(...components.map(c => c.y + (c.type === "SWITCH" ? 68 : 82)));
      const level = {
        id,
        title: `${titleWords[(id - 11) % titleWords.length]}${id > 50 ? ` ${Math.floor((id - 11) / titleWords.length) + 1}` : ""}`,
        target: [],
        solution: {},
        width: Math.max(760, maxX + 120),
        height: Math.max(390, maxY + 28),
        components
      };

      const bulbComponents = components.filter(c => c.type === "BULB");
      const outputPattern = states => {
        const values = evaluate(level, states);
        return bulbComponents.map(c => !!values[c.id]);
      };
      const emptyPattern = outputPattern({});
      const assignmentLimit = 1 << switchCount;
      let selectedMask = (id * 17) % assignmentLimit;
      for (let attempt = 0; attempt < assignmentLimit; attempt++) {
        const mask = (selectedMask + attempt) % assignmentLimit;
        if (mask === 0) continue;
        const candidate = {};
        for (let i = 0; i < switchCount; i++) candidate[String.fromCharCode(65 + i)] = !!(mask & (1 << i));
        const pattern = outputPattern(candidate);
        if (pattern.some((value, index) => value !== emptyPattern[index])) {
          level.solution = candidate;
          level.target = pattern;
          break;
        }
      }
      if (level.target.length !== bulbComponents.length) {
        throw new Error(`Could not create a distinct solvable target for level ${id}.`);
      }
      levels.push(level);
    }
  }

  appendGeneratedLevels();

  function validateLevelCatalog(catalog) {
    if (!Array.isArray(catalog) || catalog.length !== MAX_LEVELS) return false;
    const allowed = new Set(["SWITCH", "AND", "OR", "NOT", "XOR", "NAND", "NOR", "BULB"]);
    for (let index = 0; index < catalog.length; index++) {
      const level = catalog[index];
      if (!level || level.id !== index + 1 || !Array.isArray(level.components) || !Array.isArray(level.target)) return false;
      const map = new Map(level.components.map(component => [component.id, component]));
      if (map.size !== level.components.length) return false;
      if (level.components.some(component => !allowed.has(component.type) || !Number.isFinite(component.x) || !Number.isFinite(component.y))) return false;
      const switches = level.components.filter(component => component.type === "SWITCH");
      const bulbs = level.components.filter(component => component.type === "BULB");
      if (!switches.length || bulbs.length !== level.target.length) return false;
      if (bulbs.some(bulb => !Array.isArray(bulb.inputs) || bulb.inputs.length !== 1)) return false;
      if (level.components.some(component => (component.inputs || []).some(input => !map.has(input)))) return false;

      const visiting = new Set();
      const visited = new Set();
      function hasCycle(id) {
        if (visiting.has(id)) return true;
        if (visited.has(id)) return false;
        visiting.add(id);
        const component = map.get(id);
        if ((component.inputs || []).some(hasCycle)) return true;
        visiting.delete(id);
        visited.add(id);
        return false;
      }
      if ([...map.keys()].some(hasCycle)) return false;
      if (!level.solution || switches.some(component => typeof level.solution[component.id] !== "boolean")) return false;
      const outputs = bulbs.map(bulb => !!evaluate(level, level.solution)[bulb.id]);
      if (outputs.some((value, i) => value !== level.target[i])) return false;
    }
    return true;
  }

  function loadOrStoreLevelCatalog() {
    try {
      const stored = JSON.parse(localStorage.getItem(LEVELS_STORAGE_KEY) || "null");
      if (stored?.version === 2 && validateLevelCatalog(stored.levels)) {
        levels.splice(0, levels.length, ...stored.levels);
        return;
      }
      localStorage.setItem(LEVELS_STORAGE_KEY, JSON.stringify({ version: 2, levels }));
    } catch (error) {
      console.error("Witch Gates could not restore or save its local level catalog.", error);
    }
  }

  loadOrStoreLevelCatalog();

  function startLevel(id) {
    currentLevel = levels[id - 1];
    switchStates = {};
    currentLevel.components.filter(c => c.type === "SWITCH").forEach(c => switchStates[c.id] = false);
    solved = false;
    renderGame();
  }

  function renderGame() {
    const level = currentLevel;
    const targetDescription = level.target.map(on => on ? "on" : "off").join(", ");
    const componentTop = c => c.y + (c.type === "SWITCH" ? 14 : 0);
    const componentBottom = c => c.y + (c.type === "SWITCH" ? 68 : 82);
    const minY = Math.min(...level.components.map(componentTop));
    const maxY = Math.max(...level.components.map(componentBottom));
    const minX = Math.min(...level.components.map(c => c.x));
    const maxX = Math.max(...level.components.map(c => c.x + (
      c.type === "SWITCH" ? 78 : c.type === "BULB" ? 70 : 106
    )));
    const contentHeight = maxY - minY;
    level.height = Math.max(level.height || 390, 390, contentHeight + 48);
    level.yOffset = (level.height - contentHeight) / 2 - minY;
    level.xOffset = ((level.width || 760) - (maxX - minX)) / 2 - minX;
    app.innerHTML = `<main class="screen">
      <nav class="topbar">
        <div class="topbar-left"><button class="btn icon" id="back-menu" aria-label="Back">${icon("back")}</button></div>
        <div class="level-heading"><strong>LEVEL ${level.id}</strong><span class="target-label">TARGET</span><div class="header-target" aria-label="Target: ${targetDescription}">${level.target.map(t=>`<div class="target-bulb">${bulbSvg(t)}</div>`).join("")}</div></div>
        <div class="topbar-right"><span class="level-status ${progress.completed[level.id]?"completed":""}" id="level-status">${progress.completed[level.id]?"Completed":""}</span>
          <div class="music-controls" aria-label="Music playback">
            <button class="btn icon music-play" id="music-play" type="button" aria-label="Play music" disabled>${icon("play")}</button>
            <input id="music-seek" type="range" min="0" max="1000" value="0" aria-label="Seek music" disabled>
            <span id="music-time">0:00 / 0:00</span>
          </div>
          <button class="btn icon" id="game-reset" aria-label="Reset">${icon("reset")}</button>
        </div>
      </nav>
      <div class="game-layout">
        <section class="workspace">
          <div class="circuit-scroll"><div class="circuit" id="circuit"><svg class="wires" id="wires"></svg></div></div>
          ${referencePanel()}
          <div class="success-message" id="success">
            <strong>LEVEL COMPLETE</strong>
            <button class="btn hidden" id="next" type="button">NEXT →</button>
          </div>
        </section>
      </div>
      ${siteFooter()}
    </main>`;

    document.getElementById("back-menu").onclick = renderMenu;
    document.getElementById("game-reset").onclick = resetPuzzle;
    document.getElementById("next").onclick = () => level.id < levels.length ? startLevel(level.id + 1) : renderLevelSelect();
    document.getElementById("music-play").onclick = () => void setMusicEnabled(musicPlayer.paused);
    document.getElementById("music-seek").oninput = event => {
      if (Number.isFinite(musicPlayer.duration) && musicPlayer.duration > 0) {
        musicPlayer.currentTime = (Number(event.currentTarget.value) / 1000) * musicPlayer.duration;
      }
    };
    bindFooterLinks();
    updateMusicControls();
    renderComponents();
    const circuit = document.getElementById("circuit");
    circuit.style.width = `${level.width || 760}px`;
    circuit.style.height = `${level.height || 390}px`;
    const circuitViewport = document.querySelector(".circuit-scroll");
    circuitViewport.scrollLeft = window.innerWidth > 900
      ? Math.max(0, (circuit.offsetWidth - circuitViewport.clientWidth) / 2)
      : 0;
    circuitViewport.scrollTop = Math.max(0, (circuit.offsetHeight - circuitViewport.clientHeight) / 2);
    updateCircuit(true);
  }

  function getConnectionPoint(source, target, index) {
    const y = source.y + currentLevel.yOffset;
    const x = source.x + currentLevel.xOffset;
    if (source.type === "SWITCH") return {x:x+68,y:y+41};
    if (["AND","OR","XOR","NAND","NOR","NOT"].includes(source.type)) return {x:x+102,y:y+41};
    return {x:x+92,y:y+41};
  }

  function renderComponents() {
    const circuit = document.getElementById("circuit");
    currentLevel.components.forEach(c => {
      let el;
      if (c.type === "SWITCH") {
        el = document.createElement("button");
        el.className = "component switch-component";
        el.style.left = (c.x + currentLevel.xOffset)+"px"; el.style.top = (c.y + currentLevel.yOffset + 14)+"px";
        el.setAttribute("aria-label", `Switch ${c.id}, off`);
        el.innerHTML = `<div class="switch-track"><span class="knob"></span></div>`;
        el.onclick = () => toggleSwitch(c.id);
      } else if (["AND","OR","NOT","XOR","NAND","NOR"].includes(c.type)) {
        el = document.createElement("div");
        el.className = "component gate-component";
        el.style.left=(c.x + currentLevel.xOffset)+"px"; el.style.top=(c.y + currentLevel.yOffset)+"px";
        el.innerHTML = gateSvg(c.type);
        el.dataset.gateId=c.id;
      } else if (c.type === "BULB") {
        el = document.createElement("div");
        el.className = "component bulb-component";
        el.style.left=(c.x + currentLevel.xOffset)+"px"; el.style.top=(c.y + currentLevel.yOffset)+"px";
        el.innerHTML = bulbSvg(false);
      }
      if (el) { el.dataset.componentId=c.id; circuit.appendChild(el); }
    });
  }

  function smoothPath(a,b) {
    if (a.y === b.y) return `M ${a.x} ${a.y} H ${b.x}`;
    const mid = Math.round((a.x+b.x)/2);
    return `M ${a.x} ${a.y} H ${mid} V ${b.y} H ${b.x}`;
  }

  function updateCircuit(initial) {
    const level=currentLevel;
    const values=evaluate(level,switchStates);
    level.components.forEach(c=>{
      if(c.type==="SWITCH"){
        const el=document.querySelector(`[data-component-id="${c.id}"]`);
        if(el){
          const on=!!switchStates[c.id];
          el.querySelector(".switch-track").classList.toggle("on",on);
          el.setAttribute("aria-label",`Switch ${c.id}, ${on?"on":"off"}`);
        }
      } else if(c.type==="BULB"){
        const el=document.querySelector(`[data-component-id="${c.id}"]`);
        if(el){el.classList.toggle("on",!!values[c.id]);el.innerHTML=bulbSvg(!!values[c.id]);}
      } else {
        const el=document.querySelector(`[data-gate-id="${c.id}"]`);
        if(el) el.classList.toggle("gate-active",!!values[c.id]);
      }
    });

    const svg=document.getElementById("wires");
    svg.innerHTML="";
    level.components.forEach(target=>{
      (target.inputs||[]).forEach((sourceId,index)=>{
        const source=level.components.find(c=>c.id===sourceId);
        if(!source) return;
        const a=getConnectionPoint(source,target,index);
        let bx=target.x+currentLevel.xOffset+4, by=target.y+currentLevel.yOffset+41;
        if(target.type==="NOT") { bx=target.x+currentLevel.xOffset+4; by=target.y+currentLevel.yOffset+41; }
        else if(["AND","OR","XOR","NAND","NOR"].includes(target.type)){
          bx=target.x+currentLevel.xOffset+4;
          by=target.y+currentLevel.yOffset+(index===0?29:53);
        } else if(target.type==="BULB") { bx=target.x+currentLevel.xOffset+13; by=target.y+currentLevel.yOffset+30; }
        else { bx=target.x+currentLevel.xOffset; by=target.y+currentLevel.yOffset+41; }
        const path=document.createElementNS("http://www.w3.org/2000/svg","path");
        path.setAttribute("d",smoothPath(a,bx===target.x?{x:bx,y:by}:{x:bx,y:by}));
        path.setAttribute("class","wire"+(values[sourceId]? " active":"")+(!initial?" flow":""));
        svg.appendChild(path);
      });
    });

    const bulbs=level.components.filter(c=>c.type==="BULB");
    const pattern=bulbs.map(c=>!!values[c.id]);
    if(!initial) checkSolved(pattern);
  }

  function toggleSwitch(id) {
    if(solved) return;
    switchStates[id]=!switchStates[id];
    updateCircuit(false);
  }

  function resetPuzzle() {
    Object.keys(switchStates).forEach(id=>switchStates[id]=false);
    solved=false;
    document.getElementById("success").classList.remove("visible");
    document.getElementById("next").classList.add("hidden");
    updateCircuit(false);
  }

  function checkSolved(pattern) {
    if(pattern.length!==currentLevel.target.length) return;
    const match=pattern.every((v,i)=>v===currentLevel.target[i]);
    if(match){
      solved=true;
      progress.completed[currentLevel.id]=true;
      if(currentLevel.id<levels.length) progress.unlocked=Math.max(progress.unlocked,currentLevel.id+1);
      saveProgress();
      document.getElementById("level-status").textContent="Completed";
      document.getElementById("level-status").classList.add("completed");
      document.getElementById("success").classList.add("visible");
      document.getElementById("next").classList.remove("hidden");
    }
  }

  renderMenu();
  void initializeMusic();
})();
