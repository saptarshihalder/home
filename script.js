const scenes = 230;
const scene = document.querySelector(".scene");
let seen = [];

try {
  seen = JSON.parse(localStorage.getItem("seen") ?? "[]");
  if (!Array.isArray(seen)) seen = [];
} catch {}

const fresh = [];
for (let i = 0; i < scenes; i++) {
  if (!seen.includes(i)) fresh.push(i);
}

const pick = fresh[Math.floor(Math.random() * fresh.length)];
scene.style.backgroundImage = `url("./scenes/${String(pick + 1).padStart(2, "0")}.svg")`;
scene.style.transform = `scale(${(1 + Math.random() * 0.14).toFixed(3)})`;

try {
  localStorage.setItem("seen", JSON.stringify([pick, ...seen].slice(0, 150)));
  localStorage.removeItem("scene");
} catch {}

const volume = 0.22;
let context;
let track;

function fetchTrack() {
  track ??= fetch("./music.mp3").then((response) => response.arrayBuffer());
  return track;
}

function startMusic() {
  if (context) {
    if (context.state !== "running") context.resume().catch(() => {});
    return;
  }

  if ("audioSession" in navigator) navigator.audioSession.type = "playback";
  context = new AudioContext();
  context.resume().catch(() => {});
  context.addEventListener("statechange", () => {
    if (!document.hidden) startMusic();
  });

  const gain = context.createGain();
  gain.gain.value = 0;
  gain.connect(context.destination);

  fetchTrack()
    .then((data) => context.decodeAudioData(data))
    .then((buffer) => {
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain);
      source.start();
      gain.gain.setValueAtTime(0, context.currentTime);
      gain.gain.linearRampToValueAtTime(volume, context.currentTime + 8);
    })
    .catch(() => {});
}

for (const eventName of ["click", "keydown", "touchend"]) {
  document.addEventListener(eventName, startMusic, true);
}

document.addEventListener("visibilitychange", () => {
  if (context && !document.hidden) startMusic();
});

addEventListener("load", () => {
  fetchTrack().catch(() => {});
});

const drawer = document.querySelector(".drawer");

document.querySelector(".menu").addEventListener("click", () => {
  drawer.showModal();
});

drawer.addEventListener("click", (event) => {
  if (event.target === drawer && event.clientX < drawer.getBoundingClientRect().left) drawer.close();
});

let letters = 0;

function scatter(node) {
  for (const child of [...node.childNodes]) {
    if (child.nodeType === Node.ELEMENT_NODE) {
      scatter(child);
      continue;
    }
    if (child.nodeType !== Node.TEXT_NODE) continue;

    const words = document.createDocumentFragment();
    for (const part of child.textContent.split(/(\s+)/)) {
      if (!part) continue;
      if (!part.trim()) {
        words.append(" ");
        continue;
      }
      const word = document.createElement("span");
      word.className = "word";
      for (const letter of part) {
        const glyph = document.createElement("span");
        glyph.dataset.letter = letter;
        glyph.style.setProperty("--tilt", `${(Math.random() * 3 - 1.5).toFixed(2)}deg`);
        glyph.style.setProperty("--lift", `${(Math.random() * .06 - .03).toFixed(3)}em`);
        glyph.style.setProperty("--fade", (.68 + Math.random() * .32).toFixed(2));
        glyph.style.setProperty("--n", letters++);
        word.append(glyph);
      }
      words.append(word);
    }
    child.replaceWith(words);
  }
}

for (const heading of document.querySelectorAll("h1, h2")) {
  const spoken = document.createElement("span");
  spoken.className = "spoken";
  spoken.append(...heading.childNodes);

  const written = spoken.cloneNode(true);
  written.className = "written";
  written.setAttribute("aria-hidden", "true");
  letters = 0;
  scatter(written);
  heading.append(spoken, written);
}

if (!performance.getEntriesByType("paint").some((entry) => performance.now() - entry.startTime > 300)) {
  document.querySelector("h1").classList.add("typing");
}

const now = document.querySelector(".now");

new IntersectionObserver((entries, observer) => {
  if (!entries.some((entry) => entry.isIntersecting)) return;
  now.classList.add("lit");
  observer.disconnect();
}).observe(now);

const timeline = document.querySelector(".path").parentElement;

document.querySelector(".toggles").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  for (const entry of timeline.querySelectorAll("details")) {
    entry.open = button.value === "open";
  }
});
