const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

const audio = $("#audio");
const canvas = $("#sceneCanvas");
const ctx = canvas.getContext("2d");
const state = {
  duration: 30,
  current: 0,
  playing: false,
  zoom: 72,
  scene: "city",
  animation: "rise",
  speed: 52,
  glow: 68,
  accent: "#a8ff35",
  text: "#f7f7f2",
  background: "#11131f",
  lines: [],
};

function formatTime(seconds) {
  const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function setPlaying(playing) {
  state.playing = playing;
  $("#mainPlay").textContent = playing ? "Ⅱ" : "▶";
  $("#trackPlay").textContent = playing ? "Ⅱ" : "▶";
  if (playing) {
    if (audio.src) audio.play().catch(() => {});
  } else {
    if (audio.src) audio.pause();
  }
}

function parseLines() {
  state.lines = $("#lyricsInput").value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (!state.lines.length) state.lines = ["Add a lyric line"];
  renderLines();
  updateCaption();
}

function renderLines() {
  const duration = state.duration || 30;
  const offset = parseFloat($("#offsetInput").value) || 0;
  $("#lineList").innerHTML = state.lines.map((line, index) => {
    const time = offset + (duration - offset) * (index / state.lines.length);
    return `<div class="lyric-line"><b>${String(index + 1).padStart(2, "0")}</b><span>${escapeHtml(line)}</span><em>${formatTime(time)}</em></div>`;
  }).join("");
}

function escapeHtml(value) {
  const node = document.createElement("div");
  node.textContent = value;
  return node.innerHTML;
}

function updateCaption() {
  if (!state.lines.length) return;
  const duration = state.duration || 30;
  const offset = parseFloat($("#offsetInput").value) || 0;
  const usable = Math.max(duration - offset, 1);
  const position = Math.max(0, state.current - offset);
  const index = Math.min(state.lines.length - 1, Math.floor(position / usable * state.lines.length));
  const lineIndex = state.current < offset ? 0 : index;
  const line = state.lines[lineIndex] || state.lines[0];
  const words = line.split(/\s+/).filter(Boolean);
  const segmentStart = offset + (lineIndex / state.lines.length) * usable;
  const segmentLength = usable / state.lines.length;
  const wordProgress = Math.max(0, Math.min(words.length - 1, Math.floor(((state.current - segmentStart) / segmentLength) * words.length)));
  const wordMarkup = words.map((word, wordIndex) =>
    `<span class="${wordIndex < wordProgress ? "active" : wordIndex === wordProgress ? "active" : "pending"}">${escapeHtml(word)}</span>`
  ).join(" ");
  $("#lyricCaption").innerHTML = `<span>${escapeHtml(state.lines[Math.max(0, lineIndex - 1)] || "VOXEL")}</span><strong>${wordMarkup}</strong>`;
}

function updateProgress() {
  if (audio.src && state.playing) state.current = audio.currentTime;
  if (!audio.src && state.playing) {
    state.current += 1 / 60;
    if (state.current >= state.duration) {
      state.current = 0;
      setPlaying(false);
    }
  }
  const percent = Math.min(100, state.current / state.duration * 100);
  $("#progressBar").style.width = `${percent}%`;
  $("#timelineProgress").style.width = `${percent}%`;
  $("#playhead").style.left = `${percent}%`;
  $("#progressTime").textContent = formatTime(state.current);
  $("#transportCurrent").textContent = formatTime(state.current);
  updateCaption();
}

function makeWaveform(seed = 12) {
  const bars = 24;
  $("#waveform").innerHTML = Array.from({ length: bars }, (_, index) => {
    const height = 4 + Math.abs(Math.sin(index * 1.73 + seed) * 15) + (index % 5) * 1.2;
    return `<i style="height:${height}px"></i>`;
  }).join("");
}

function drawVoxelCity(time) {
  const w = canvas.width, h = canvas.height;
  ctx.fillStyle = state.background;
  ctx.fillRect(0, 0, w, h);

  const horizon = h * .43;
  const speed = state.speed / 100;
  const gridOffset = (time * (10 + speed * 24)) % 64;
  ctx.strokeStyle = hexToRgba(state.accent, .22);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let y = horizon; y < h; y += 46) {
    const yy = y + gridOffset * ((y - horizon) / h);
    ctx.moveTo(0, yy);
    ctx.lineTo(w, yy);
  }
  for (let x = -w; x < w * 2; x += 84) {
    ctx.moveTo(w / 2 + (x - w / 2) * .05, horizon);
    ctx.lineTo(w / 2 + (x - w / 2) * 1.7, h);
  }
  ctx.stroke();

  const glow = state.glow / 100;
  ctx.save();
  ctx.shadowBlur = 18 * glow;
  ctx.shadowColor = state.accent;
  for (let i = 0; i < 15; i++) {
    const lane = i - 7;
    const x = w / 2 + lane * 52 + Math.sin(time * .00035 + i) * 8;
    const buildingHeight = 130 + ((i * 67) % 210);
    const buildingWidth = 32 + ((i * 17) % 30);
    ctx.fillStyle = i % 3 === 0 ? hexToRgba(state.accent, .16) : "rgba(26,29,43,.92)";
    ctx.fillRect(x - buildingWidth / 2, horizon - buildingHeight, buildingWidth, buildingHeight);
    ctx.strokeStyle = hexToRgba(state.accent, i % 3 === 0 ? .5 : .12);
    ctx.strokeRect(x - buildingWidth / 2, horizon - buildingHeight, buildingWidth, buildingHeight);
  }
  ctx.restore();

  const sun = ctx.createRadialGradient(w*.5,h*.38,5,w*.5,h*.38,150);
  sun.addColorStop(0, hexToRgba(state.accent, .25));
  sun.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = sun;
  ctx.fillRect(0,0,w,h);
}

function drawMountains(time) {
  const w = canvas.width, h = canvas.height;
  ctx.fillStyle = state.background;
  ctx.fillRect(0,0,w,h);
  for (let layer = 0; layer < 4; layer++) {
    const base = h * (.48 + layer * .13);
    ctx.beginPath();
    ctx.moveTo(0,h);
    ctx.lineTo(0,base);
    for (let x = 0; x <= w; x += 30) {
      const y = base - (35 + layer * 18) * (0.55 + Math.abs(Math.sin(x*.013 + time*.00008*(layer+1)+layer)));
      ctx.lineTo(x,y);
    }
    ctx.lineTo(w,h);
    ctx.closePath();
    ctx.fillStyle = layer % 2 ? hexToRgba(state.accent,.12) : "rgba(24,27,38,.92)";
    ctx.fill();
  }
  ctx.strokeStyle = hexToRgba(state.accent,.3);
  ctx.stroke();
}

function drawTunnel(time) {
  const w = canvas.width, h = canvas.height;
  ctx.fillStyle = "#090a10";
  ctx.fillRect(0,0,w,h);
  const cx = w/2, cy = h*.48;
  ctx.save();
  ctx.translate(cx,cy);
  ctx.rotate(Math.sin(time*.00018)*.04);
  ctx.translate(-cx,-cy);
  const rings = 18;
  for (let i=0;i<rings;i++) {
    const progress = ((i/rings + (time*.00012*(.5+state.speed/100))) % 1);
    const radius = 30 + progress*520;
    ctx.strokeStyle = hexToRgba(state.accent,1-progress*.72);
    ctx.lineWidth = 2 + progress*8;
    ctx.beginPath();
    ctx.ellipse(cx,cy,radius,radius*.62,0,0,Math.PI*2);
    ctx.stroke();
  }
  ctx.restore();
}

function hexToRgba(hex, alpha) {
  const value = hex.replace("#","");
  const r = parseInt(value.slice(0,2),16);
  const g = parseInt(value.slice(2,4),16);
  const b = parseInt(value.slice(4,6),16);
  return `rgba(${r},${g},${b},${alpha})`;
}

function animate(time) {
  if (state.scene === "city") drawVoxelCity(time);
  if (state.scene === "mountains") drawMountains(time);
  if (state.scene === "tunnel") drawTunnel(time);
  updateProgress();
  requestAnimationFrame(animate);
}

$("#lyricsInput").addEventListener("input", parseLines);
$("#offsetInput").addEventListener("input", renderLines);
$("#audioInput").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  audio.src = URL.createObjectURL(file);
  $("#trackName").textContent = file.name;
  $("#projectName").textContent = file.name.replace(/\.[^.]+$/, "");
  makeWaveform(file.size % 20);
  audio.onloadedmetadata = () => {
    state.duration = Number.isFinite(audio.duration) ? audio.duration : 30;
    $("#trackTime").textContent = formatTime(state.duration);
    $("#transportDuration").textContent = formatTime(state.duration);
    $("#progressDuration").textContent = formatTime(state.duration);
    renderLines();
  };
});

$("#imageInput").addEventListener("change", (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const image = new Image();
  image.onload = () => {
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  };
  image.src = URL.createObjectURL(file);
  $("#toast").textContent = "Artwork added";
  $("#toast").classList.add("show");
  setTimeout(() => $("#toast").classList.remove("show"), 1800);
});

$("#mainPlay").addEventListener("click", () => setPlaying(!state.playing));
$("#trackPlay").addEventListener("click", () => setPlaying(!state.playing));
$("#restartButton").addEventListener("click", () => {
  state.current = 0;
  if (audio.src) audio.currentTime = 0;
});
$("#forwardButton").addEventListener("click", () => {
  state.current = Math.min(state.duration, state.current + 5);
  if (audio.src) audio.currentTime = state.current;
});
$("#volumeButton").addEventListener("click", () => {
  audio.muted = !audio.muted;
  $("#volumeButton").textContent = audio.muted ? "◗" : "◖";
});

$("#timeline").addEventListener("click", (event) => {
  const rect = event.currentTarget.getBoundingClientRect();
  state.current = ((event.clientX - rect.left) / rect.width) * state.duration;
  if (audio.src) audio.currentTime = state.current;
});

$("#rightTabs").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  $$("#rightTabs button").forEach((tab) => tab.classList.toggle("active", tab === button));
  $$(".tab-content").forEach((tab) => tab.classList.remove("active"));
  $(`#${button.dataset.tab}Tab`).classList.add("active");
});

$("#timingMode").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  $$("#timingMode button").forEach((tab) => tab.classList.toggle("active", tab === button));
  if (button.dataset.mode === "auto") renderLines();
});

$("#animationMode").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  $$("#animationMode button").forEach((tab) => tab.classList.toggle("active", tab === button));
  state.animation = button.dataset.animation;
});

$("#sceneOptions").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  $$("#sceneOptions button").forEach((tab) => tab.classList.toggle("active", tab === button));
  state.scene = button.dataset.scene;
});

$("#fontSize").addEventListener("input", (event) => {
  $("#fontSizeValue").textContent = event.target.value;
  $(".lyric-caption strong").style.fontSize = `${event.target.value}px`;
});
$("#fontSelect").addEventListener("change", (event) => {
  $(".lyric-caption").style.fontFamily = event.target.value;
});
["accent","text","background"].forEach((name) => {
  $(`#${name}Color`).addEventListener("input", (event) => {
    state[name] = event.target.value;
    $("#phone").style.setProperty(`--preview-${name}`, event.target.value);
  });
});
$("#speedInput").addEventListener("input", (event) => {
  state.speed = Number(event.target.value);
  $("#speedValue").textContent = event.target.value;
});
$("#glowInput").addEventListener("input", (event) => {
  state.glow = Number(event.target.value);
  $("#glowValue").textContent = event.target.value;
});

$("#zoomIn").addEventListener("click", () => setZoom(Math.min(100, state.zoom + 8)));
$("#zoomOut").addEventListener("click", () => setZoom(Math.max(40, state.zoom - 8)));
function setZoom(value) {
  state.zoom = value;
  $("#zoomValue").textContent = `${value}%`;
  $("#phone").style.transform = `scale(${value / 72})`;
}

$("#themeButton").addEventListener("click", () => document.body.classList.toggle("light"));
$("#undoButton").addEventListener("click", () => {
  $("#lyricsInput").value = "Neon in the rain\nWe found a way to feel again\nStatic in the skyline\nI remember every light\nStay with me tonight\nBefore the morning arrives";
  parseLines();
});
$("#clearMedia").addEventListener("click", () => {
  audio.pause();
  audio.removeAttribute("src");
  state.current = 0;
  $("#trackName").textContent = "No track loaded";
  $("#trackTime").textContent = "0:00";
});

$("#autoGenerate").addEventListener("click", () => {
  const samples = [
    "Kinna sona",
    "A moment in the rain",
    "Every beat feels alive",
    "The city turns to light",
    "Stay close tonight",
    "Let the feeling remain",
  ];
  $("#lyricsInput").value = samples.join("\n");
  parseLines();
  $("#toast").textContent = "Lyrics generated";
  $("#toast").classList.add("show");
  setTimeout(() => $("#toast").classList.remove("show"), 1800);
});

$("#exportButton").addEventListener("click", async () => {
  const button = $("#exportButton");
  button.queryState = "exporting";
  button.querySelector("span").textContent = "Preparing...";
  await new Promise((resolve) => setTimeout(resolve, 600));
  const link = document.createElement("a");
  link.download = "voxel-lyric-reel.txt";
  link.href = URL.createObjectURL(new Blob([$("#lyricsInput").value], { type: "text/plain" }));
  link.click();
  URL.revokeObjectURL(link.href);
  button.querySelector("span").textContent = "Export reel";
  $("#toast").textContent = "Reel project exported";
  $("#toast").classList.add("show");
  setTimeout(() => $("#toast").classList.remove("show"), 2200);
});

audio.addEventListener("timeupdate", () => {
  state.current = audio.currentTime;
  state.duration = Number.isFinite(audio.duration) ? audio.duration : state.duration;
});
audio.addEventListener("ended", () => setPlaying(false));

makeWaveform();
parseLines();

audio.src = "./assets/kinna-sona-30-sec.mp3";
$("#trackName").textContent = "Kinna Sona · 30 sec sample";
$("#projectName").textContent = "Kinna Sona — 30 sec reel";
makeWaveform(9);
audio.addEventListener("loadedmetadata", () => {
  state.duration = Number.isFinite(audio.duration) ? audio.duration : 30;
  $("#trackTime").textContent = formatTime(state.duration);
  $("#transportDuration").textContent = formatTime(state.duration);
  $("#progressDuration").textContent = formatTime(state.duration);
  renderLines();
}, { once: true });
state.accent = "#ffb35c";
$("#phone").style.setProperty("--preview-accent", state.accent);

requestAnimationFrame(animate);
