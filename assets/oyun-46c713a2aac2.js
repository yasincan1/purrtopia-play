"use strict";

const $ = id => document.getElementById(id);
const app = document.querySelector(".app");
const board = $("board");
const baskets = [$("spawn"), $("dogSpawn"), $("mouseSpawn"), $("rabbitSpawn")];
const key = "purrtopia.tahta.v2";
const names = ["", "Uykucu", "Meraklı Tekir", "Şapşik Sarman", "Siyam",
  "Somurtkan British", "Pamuk", "Kral", "Melek", "Galaksi", "Şafak", "Ejder", "Prizma"];
const short = ["", "Uykucu", "Tekir", "Sarman", "Siyam", "British", "Pamuk", "Kral", "Melek", "Galaksi", "Şafak", "Ejder", "Prizma"];
const dogs = ["", "Labrador", "Beagle", "Corgi", "Dachshund", "Bulldog", "Samoyed", "Şövalye", "Buz Kurdu", "Anka", "Fırtına", "Mercan", "Astral"];
const mice = ["", "Uykucu Fare", "Başak", "Peynirci", "Fularlı", "Gözlüklü", "Kurdele", "Peynir Kral", "Melek Fare", "Galaksi Fare", "Sakura", "Krono", "Aurora"];
const rabbits = ["", "Uykucu", "Minik Pamuk", "Tarçın", "Sarkık Kulak", "Somurtkan", "Pofuduk", "Kral Tavşan", "Melek Tavşan", "Galaksi Tavşanı", "Buz Tavşanı", "Anka Tavşanı", "İlahi Tavşan"];
const catItems = ["", "Yün Yumağı", "Süt Kasesi", "Mama Kabı", "Tüylü Olta", "Pofuduk Minder", "Tırmalama Direği", "Kedi Kulesi", "Kedi Evi", "Kraliyet Şatosu"];
const dogItems = ["", "Kemik Bisküvi", "Tenis Topu", "Örgü Halat", "Köpek Maması", "Künyeli Tasma", "Köpek Yatağı", "Köpek Kulübesi", "Oyun Parkı", "Kraliyet Köşkü"];
const mouseItems = ["", "Peynir Dilimi", "Tohum Kasesi", "Çilekli Kurabiye", "Koşu Tekerleği", "Papatyalı Yuva", "Peynir Tüneli", "Çaydanlık Ev", "Peynir Fırını", "Kraliyet Sarayı"];
const rabbitItems = ["", "Havuç", "Yonca Kasesi", "Söğüt Halkası", "Havuç Minderi", "Saman Tüneli", "Çiçek Hamağı", "Havuç Ev", "Yel Değirmeni", "Ayışığı Sarayı"];
const petName = (n, brief = false) => n < 0 ? dogs[-n] : Tahta.isRabbitItem(n) ? rabbitItems[n - 120] : Tahta.isRabbit(n) ? rabbits[Tahta.levelOf(n)] : Tahta.isMouseItem(n) ? mouseItems[n - 40] : Tahta.isDogItem(n) ? dogItems[n - 30] : Tahta.isCatItem(n) ? catItems[n - 20] : Tahta.isCat(n) ? (brief ? short : names)[Tahta.levelOf(n)] : Tahta.isMouse(n) ? mice[Tahta.levelOf(n)] : (brief ? short : names)[n];
// Görseller eşit karelere oturmuyor. Kuyruk ve kulak payları dahil kaynak sınırları.
const boxes = [null, [51,187,326,180], [450,12,329,360], [838,41,373,330],
  [48,397,332,372], [424,471,359,294], [805,386,420,383],
  [24,783,399,415], [424,789,355,425], [810,799,431,415]];
const catExtBoxes = [[35,9,348,400], [467,9,320,400], [879,9,331,400]];
const dogExtBoxes = [[9,10,400,399], [481,10,292,399], [865,9,359,400]];
const mouseExtBoxes = [[26,9,366,400], [449,9,357,400], [860,9,370,400]];
const mouseBoxes = [null, [11,88,384,253], [468,10,314,372], [879,13,336,368],
  [36,417,333,365], [457,433,341,341], [866,418,344,363],
  [18,817,400,407], [418,810,384,405], [844,830,388,388]];
// Samoyed ile alt sıradaki pelerin, kuyruk ve kanatlar aynı dikdörtgenlere giriyor.
const dogBoxes = [null, [8,92,399,262], [464,7,308,354], [850,39,383,313],
  [0,431,401,281], [418,394,391,330], [841,366,413,369,"0 0, 100% 0, 100% 90%, 61% 100%, 0 100%"],
  [11,760,385,461,"0 0, 95% 0, 95% 59%, 100% 63%, 100% 100%, 0 100%"],
  [379,741,412,478,"0 0, 96.5% 0, 96.5% 39%, 100% 42%, 100% 100%, 6% 100%, 6% 64%, 0 60%"],
  [779,726,463,511,"0 3%, 70% 3%, 75% 0, 100% 0, 100% 100%, 3.2% 100%, 3.2% 41%, 0 38%"]];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let saved;
try { saved = Tahta.load(localStorage, key); }
catch { saved = { state: Tahta.initial(), offline: true }; }
let state = Tahta.fillOrders(saved.state), sound, timer, selected = null, drag, panel, previousFocus;
const counterRafs = new WeakMap(), counterVals = new WeakMap(), pillPulseAt = new WeakMap();
const activeSparks = [], activeFlies = [];
const MAX_SPARKS = 24, MAX_FLY = 18;
function syncCounter(el, val, isPlain = false) {
  if (!el) return;
  const raf = counterRafs.get(el);
  if (raf) { cancelAnimationFrame(raf); counterRafs.delete(el); }
  el.textContent = isPlain ? String(val) : fmtNum(val);
  counterVals.set(el, val);
}
function pulsePill(targetEl) {
  const pill = targetEl?.closest("span, button") || targetEl;
  if (!pill) return;
  const now = performance.now();
  if (now - (pillPulseAt.get(pill) || 0) < 140) return;
  pillPulseAt.set(pill, now);
  pill.classList.remove("hudPop");
  void pill.offsetWidth;
  pill.classList.add("hudPop");
}
let firstLayout = state.discovered === 1 && !state.delivered.some(Boolean) && state.cells[30] === 1 && state.cells[31] === 1
  && state.cells.filter(Boolean).length === 2;

function pet(n, unknown = false) {
  if (n === Tahta.energyChest) {
    const outer = document.createElement("span");
    outer.className = "pet energyChestArt";
    outer.setAttribute("aria-hidden", "true");
    return outer;
  }
  if (Tahta.isEnergy(n)) {
    const lv = Tahta.levelOf(n);
    const val = Tahta.energyValues[n] ?? 5;
    const outer = document.createElement("span");
    outer.className = "pet energyOrb lv" + lv;
    outer.setAttribute("aria-hidden", "true");
    const tag = document.createElement("span");
    tag.className = "eOrbVal";
    tag.textContent = "+" + val;
    outer.append(tag);
    return outer;
  }
  if (n === Tahta.gemChest) {
    const outer = document.createElement("span");
    outer.className = "pet gemChestArt";
    outer.setAttribute("aria-hidden", "true");
    return outer;
  }
  if (Tahta.isGem(n)) {
    const lv = Tahta.levelOf(n);
    const val = Tahta.gemValues[n] ?? 2;
    const outer = document.createElement("span");
    outer.className = "pet gemOrb lv" + lv;
    outer.setAttribute("aria-hidden", "true");
    const tag = document.createElement("span");
    tag.className = "gOrbVal";
    tag.textContent = "+" + val;
    outer.append(tag);
    return outer;
  }
  if (n === Tahta.townHall) {
    const outer = document.createElement("span");
    outer.className = "pet townArt";
    outer.setAttribute("aria-hidden", "true");
    const town = state.town ?? [];
    const canBuy = Tahta.townBuildings.some((b, i) => Tahta.buildingUnlocked(state, i) && (town[i] ?? 0) === 0 && state.coins >= b.costs[0]);
    if (canBuy) {
      const dot = document.createElement("span");
      dot.className = "townDot";
      outer.append(dot);
    }
    return outer;
  }
  if (n === Tahta.storageBox) {
    const outer = document.createElement("span");
    outer.className = "pet storageArt";
    outer.setAttribute("aria-hidden", "true");
    const tag = document.createElement("span");
    tag.className = "chestCount";
    tag.textContent = (state.storage?.length ?? 0) + "/" + (state.storageCap ?? 3);
    outer.append(tag);
    return outer;
  }
  if (n === Tahta.basketUpgrader) {
    const outer = document.createElement("span");
    outer.className = "pet upgraderArt";
    outer.setAttribute("aria-hidden", "true");
    return outer;
  }
  return n < 0 ? (-n <= Tahta.max
      ? portrait(dogBoxes[-n], " dog", unknown)
      : portrait(dogExtBoxes[-n - Tahta.max - 1], " dogExt", unknown, 1254, 418))
    : Tahta.isRabbitItem(n) ? gridPortrait(3, n - 121, " rabbitItem", unknown, null, 3)
    : Tahta.isRabbit(n) ? gridPortrait(4, Tahta.levelOf(n) - 1, " rabbit", unknown, null, 3)
    : Tahta.isMouseItem(n) ? gridPortrait(3, n - 41, " mouseItem", unknown, "pet:" + n)
    : Tahta.isDogItem(n) ? gridPortrait(3, n - 31, " dogItem", unknown)
    : Tahta.isCatItem(n) ? gridPortrait(3, n - 21, " catItem", unknown)
    : Tahta.isCat(n) ? (Tahta.levelOf(n) <= Tahta.max
      ? portrait(boxes[Tahta.levelOf(n)], "", unknown)
      : portrait(catExtBoxes[Tahta.levelOf(n) - Tahta.max - 1], " catExt", unknown, 1254, 418))
    : Tahta.isMouse(n) ? (Tahta.levelOf(n) <= Tahta.max
      ? portrait(mouseBoxes[Tahta.levelOf(n)], " mouse", unknown)
      : portrait(mouseExtBoxes[Tahta.levelOf(n) - Tahta.max - 1], " mouseExt", unknown, 1254, 418))
    : portrait(boxes[n], "", unknown);
}

function hybridPet(recipe, unknown = false) {
  if (recipe.sheet === "ri") {
    return recipe.index < 81
      ? gridPortrait(9, recipe.index, " hybrid ri", unknown, null, 9)
      : gridPortrait(9, recipe.index - 81, " hybrid riExt", unknown, null, 3);
  }
  if (["cr", "dr", "mr", "cdr", "cmr", "dmr", "cdmr"].includes(recipe.sheet)) {
    return recipe.index < 81
      ? gridPortrait(9, recipe.index, " hybrid " + recipe.sheet, unknown, null, 9)
      : gridPortrait(9, recipe.index - 81, " hybrid " + recipe.sheet + "Ext", unknown, null, 7);
  }
  return recipe.sheet === "tr"
    ? (recipe.index < 81
      ? portrait(tripleBoxes[recipe.index], " hybrid tr", unknown)
      : recipe.index < 108
      ? gridPortrait(9, recipe.index - 81, " hybrid trExt", unknown, null, 3)
      : recipe.index < 135
      ? gridPortrait(9, recipe.index - 108, " hybrid trExt2", unknown, null, 3)
      : gridPortrait(3, recipe.index - 135, " hybrid trExt3", unknown, null, 3))
    : recipe.sheet === "mi"
    ? (recipe.index < 81
      ? gridPortrait(9, recipe.index, " hybrid mi", unknown, "recipe:" + recipe.id)
      : gridPortrait(9, recipe.index - 81, " hybrid miExt", unknown, null, 3))
    : recipe.sheet === "di"
    ? (recipe.index < 81
      ? gridPortrait(9, recipe.index, " hybrid di", unknown, "recipe:" + recipe.id)
      : gridPortrait(9, recipe.index - 81, " hybrid diExt", unknown, null, 3))
    : recipe.sheet === "ci"
    ? (recipe.index < 81
      ? gridPortrait(9, recipe.index, " hybrid ci", unknown, "recipe:" + recipe.id)
      : gridPortrait(9, recipe.index - 81, " hybrid ciExt", unknown, null, 3))
    : recipe.sheet === "dm"
    ? (recipe.index < 81
      ? portrait(dogMouseBoxes[recipe.index], " hybrid dm", unknown)
      : recipe.index < 108
      ? gridPortrait(9, recipe.index - 81, " hybrid dmExt", unknown, null, 3)
      : recipe.index < 135
      ? gridPortrait(9, recipe.index - 108, " hybrid dmExt2", unknown, null, 3)
      : gridPortrait(3, recipe.index - 135, " hybrid dmExt3", unknown, null, 3))
    : recipe.sheet === "cm"
    ? (recipe.index < 81
      ? portrait(catMouseBoxes[recipe.index], " hybrid cm", unknown)
      : recipe.index < 108
      ? gridPortrait(9, recipe.index - 81, " hybrid cmExt", unknown, null, 3)
      : recipe.index < 135
      ? gridPortrait(9, recipe.index - 108, " hybrid cmExt2", unknown, null, 3)
      : gridPortrait(3, recipe.index - 135, " hybrid cmExt3", unknown, null, 3))
    : recipe.index < 81
    ? portrait(hybridBoxes[recipe.index], " hybrid", unknown)
    : recipe.index < 108
    ? gridPortrait(9, recipe.index - 81, " hybrid cdExt", unknown, null, 3)
    : recipe.index < 135
    ? gridPortrait(9, recipe.index - 108, " hybrid cdExt2", unknown, null, 3)
    : gridPortrait(3, recipe.index - 135, " hybrid cdExt3", unknown, null, 3);
}

function gridPortrait(cols, idx, style, unknown, clipId, rows = cols) {
  const outer = document.createElement("span");
  outer.className = "pet" + style + (unknown ? " unknown" : "");
  outer.setAttribute("aria-hidden", "true");
  const image = document.createElement("span");
  image.className = "art";
  const clip = globalThis.purrtopiaGridClips?.[clipId];
  if (clip) image.style.clipPath = clip;
  const scale = globalThis.purrtopiaGridScales?.[clipId];
  if (scale) image.style.transform = `scale(${scale})`;
  const r = Math.floor(idx / cols), c = idx % cols;
  image.style.setProperty("--w", "100%");
  image.style.setProperty("--h", "100%");
  image.style.setProperty("--size", cols * 100 + "% " + rows * 100 + "%");
  image.style.setProperty("--pos", (c * 100 / (cols - 1)) + "% " + (rows > 1 ? r * 100 / (rows - 1) : 0) + "%");
  outer.append(image);
  return outer;
}

function portrait(box, style, unknown, atlasW = 1254, atlasH = 1254) {
  const outer = document.createElement("span");
  outer.className = "pet" + style + (unknown ? " unknown" : "");
  outer.setAttribute("aria-hidden", "true");
  const image = document.createElement("span");
  image.className = "art";
  let [x, y, w, h, outline] = box;
  if (Array.isArray(outline)) {
    const points = [];
    for (let i=0; i<outline.length; i+=2) points.push(100*outline[i]/w + "% " + 100*outline[i+1]/h + "%");
    outline = points.join(",");
  }
  if (outline) image.style.clipPath = "polygon(" + outline + ")";
  const scale = 100 / Math.max(w, h);
  image.style.setProperty("--w", w * scale + "%");
  image.style.setProperty("--h", h * scale + "%");
  image.style.setProperty("--size", atlasW * 100 / w + "% " + atlasH * 100 / h + "%");
  image.style.setProperty("--pos", 100 * x / (atlasW - w) + "% " + 100 * y / (atlasH - h) + "%");
  outer.append(image);
  return outer;
}

function toast(message, ms = 1900) {
  clearTimeout(timer);
  const el = $("toast");
  if (!message) { el.hidden = true; return; }
  const text = String(message);
  const isWarn = /dolu|yok|gerekiyor|açılır|depolanamaz|Önce|Kilidi|sürüyor|bulunamadı|En az|En fazla|Gönderilemedi|bağlanılamadı|kaydedilemiyor|kayıt|sıfırlandı/i.test(text);
  const isReward = /\+\d|altın|enerji|elmas|ödül|Sandık/i.test(text);
  const tone = isWarn ? "warn" : isReward ? "reward" : "magic";
  const parts = [];
  if (tone === "reward") {
    const cls = /elmas/i.test(text) ? "gem" : /enerji/i.test(text) ? "energy" : /altın/i.test(text) ? "coin" : null;
    if (cls) {
      const ico = document.createElement("i");
      ico.className = "colRico " + cls;
      ico.setAttribute("aria-hidden", "true");
      parts.push(ico);
    }
  }
  const body = document.createElement("span");
  body.className = "toastText";
  body.textContent = text;
  parts.push(body);
  el.dataset.tone = tone;
  el.replaceChildren(...parts);
  el.hidden = false;
  el.classList.remove("pop");
  void el.offsetWidth;
  el.classList.add("pop");
  timer = setTimeout(() => el.hidden = true, ms);
}

const sfxBuffers = {};
function playSfx(id, level = 2) {
  if (!state.sound) return;
  try {
    const src = $(id)?.src;
    if (!src) return;
    const rate = 1.28 - Math.max(0, Math.min(1, (level - 1) / 8)) * 0.56;
    if (window.AudioContext) {
      sound ??= new AudioContext();
      if (sound.state === "suspended") sound.resume().catch(() => {});
      const playBuf = buf => {
        const node = sound.createBufferSource();
        const gain = sound.createGain();
        node.buffer = buf;
        node.playbackRate.value = rate;
        gain.gain.value = 0.55;
        node.connect(gain);
        gain.connect(sound.destination);
        node.start(0);
      };
      if (sfxBuffers[id]) return playBuf(sfxBuffers[id]);
      const b64 = src.split(",")[1];
      if (b64) {
        const bin = atob(b64);
        const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        sound.decodeAudioData(arr.buffer).then(buf => {
          sfxBuffers[id] = buf;
          playBuf(buf);
        }).catch(() => {});
        return;
      }
    }
    const a = new Audio(src);
    a.preservesPitch = false;
    a.playbackRate = rate;
    a.volume = 0.55;
    a.play().catch(() => {});
  } catch {}
}
function syncMusic() {
  const bgm = $("bgm");
  if (!bgm) return;
  bgm.volume = 0.08;
  if (state.music === false || document.hidden) { bgm.pause(); return; }
  bgm.play().catch(() => {});
}
document.addEventListener("pointerdown", () => syncMusic(), { once: true });
document.addEventListener("keydown", () => syncMusic(), { once: true });
document.addEventListener("visibilitychange", () => syncMusic());

function meow(level = 2) { playSfx("sfxMeow", level); }
function woof(level = 2) { playSfx("sfxWoof", level); }
function squeak(level = 2) { playSfx("sfxSqueak", level); }

function chime(...notes) {
  if (!state.sound || !window.AudioContext) return;
  try {
    sound ??= new AudioContext();
    if (sound.state === "suspended") sound.resume().catch(() => {});
    notes.forEach((frequency, i) => {
      const osc = sound.createOscillator(), gain = sound.createGain();
      const start = sound.currentTime + i * .09;
      osc.frequency.value = frequency;
      gain.gain.setValueAtTime(.001, start);
      gain.gain.exponentialRampToValueAtTime(.068, start + .014);
      gain.gain.exponentialRampToValueAtTime(.001, start + .32);
      osc.connect(gain).connect(sound.destination);
      osc.start(start);
      osc.stop(start + .35);
    });
  } catch { /* Ses kullanılamadığında oyun devam eder. */ }
}

function commit(next, action) {
  const base=state.daily?.day===next.daily?.day ? state.daily?.merges??0 : 0;
  const dMerges=Math.max(0,(next.daily?.merges??0)-base);
  const tracked=(dMerges || !next.stats) ? {...next,stats:Tahta.bumpStats(next,{merges:dMerges})} : next;
  state=recordGuides(state,Tahta.fillOrders(tracked),action);
  scheduleGuide();
  resetIdleHint();
  if (saved.offline || saved.blocked) return;
  try { Tahta.save(localStorage, key, state); }
  catch {
    saved.offline = true;
    toast("Tarayıcıya kaydedilemiyor. İlerleme bu oturumda kalacak.", 4800);
  }
  scheduleCloudSave();
}

let energyTimer;
const EMPTY_ENERGY_ICON = '<img class="emptyBolt" src="gorseller/ui-e1.webp" alt="" aria-hidden="true">';
let lastEnergyState = null;

function refreshEnergy() {
  clearTimeout(energyTimer);
  const now = Date.now();
  // Kayıttaki dolum zamanı yeterli. Saniye başına kayıt yazma veya tahtayı yeniden çizme.
  state = Tahta.recharge(state, now);
  const { energy, nextEnergyAt } = state;
  const seconds = Math.ceil((nextEnergyAt - now) / 1000);
  const time = nextEnergyAt === null ? "Dolu" : duration(seconds);
  syncCounter($("energyCount"), energy, true);
  $("energy").classList.toggle("empty", energy === 0);
  $("energy").classList.toggle("full", nextEnergyAt === null);
  $("rechargeTime").hidden = nextEnergyAt === null;
  $("rechargeTime").textContent = time;

  const fullBoard = Tahta.freeSlot(state) < 0;
  const exhausted = !fullBoard && energy === 0;
  const wokeUp = lastEnergyState === 0 && energy > 0 && !fullBoard;
  $("emptyBoard").hidden = state.cells.some(Boolean) || Tahta.jobs(state).some(j=>j.endsAt);
  $("emptyBoard").textContent = exhausted ? "Yeni yavruya " + time : "Yeni bir yavru için sepete dokun";
  for (const button of baskets) {
    const dog = button === $("dogSpawn"), mouse = button === $("mouseSpawn"), rabbit = button === $("rabbitSpawn");
    button.classList.toggle("tired", exhausted);
    button.classList.toggle("space", fullBoard);
    button.querySelector(".cost").hidden = fullBoard || exhausted;
    const act = button.querySelector(".action");
    const mode = fullBoard ? "space" : exhausted ? "tired" : "ready";
    if (act.dataset.mode !== mode) {
      act.dataset.mode = mode;
      if (mode === "space") act.textContent = "Yer aç";
      else if (mode === "tired") act.innerHTML = EMPTY_ENERGY_ICON;
      else act.textContent = "";
    }
    if (wokeUp && !button.hidden && button.parentElement === board) {
      button.classList.remove("waking");
      void button.offsetWidth;
      button.classList.add("waking");
      setTimeout(() => button.classList.remove("waking"), 580);
    }
    const label = fullBoard ? "Yer aç" : exhausted ? "Enerji yok. Sonraki enerjiye " + seconds + " saniye kaldı." :
      petName(rabbit ? 101 : mouse ? 11 : dog ? -1 : 1) + " getir, 1 enerji";
    button.setAttribute("aria-label", (rabbit ? "Tavşan sepeti, " : mouse ? "Fare sepeti, " : dog ? "Köpek sepeti, " : "Kedi sepeti, ") + label);
  }
  if (selected !== null && isBasket(selected)) updateGuide();
  lastEnergyState = energy;

  if (nextEnergyAt !== null && !document.hidden) {
    energyTimer = setTimeout(refreshEnergy, nextEnergyAt - now - (seconds - 1) * 1000);
  }
}

const tiles = Array.from({ length: Tahta.size + 1 }, (_, i) => {
  const tile = document.createElement("button");
  tile.type = "button";
  tile.dataset.i = i;
  tile.addEventListener("click", e => {
    if (e.detail === 0 && !drag && !panel) tap(i);
  });
  board.append(tile);
  return tile;
});

// Mobil tarayıcılar sürüklemeden hemen sonraki sentetik tıklamayı atlayabilir.
// Tek bir tamamlanmış dokunuşu işle, klavye ve erişilebilirlik tıklamalarını koru.
function onTapButton(button, action) {
  let pointer = null;
  const enabled = () => !drag && !button.disabled && !button.closest("[inert], [hidden]");
  button.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0 || !enabled()) return;
    pointer = e.pointerId;
    button.setPointerCapture(pointer);
  });
  button.addEventListener("pointerup", e => {
    if (pointer !== e.pointerId) return;
    pointer = null;
    if (enabled() && button.contains(document.elementFromPoint(e.clientX, e.clientY))) {
      // Dokunma sırasında kapanan panelin altına sentetik tıklama geçmesin.
      if (e.pointerType==="touch" && button.closest("#layer,.tutLayer")) {
        const consume=event=>{
          if (!event.detail || Math.abs(event.clientX-e.clientX)>8 || Math.abs(event.clientY-e.clientY)>8) return;
          event.preventDefault();
          event.stopImmediatePropagation();
          clear();
        };
        const clear=()=>document.removeEventListener("click",consume,true);
        document.addEventListener("click",consume,true);
        setTimeout(clear,350);
      }
      action();
    }
  });
  button.addEventListener("lostpointercapture", e => {
    if (pointer === e.pointerId) pointer = null;
  });
  button.addEventListener("click", e => { if (e.detail === 0 && enabled()) action(); });
}

const compact = new Intl.NumberFormat("tr-TR", { notation: "compact", maximumFractionDigits: 1 });
const fmtNum = n => n >= 1_000_000 ? compact.format(n) : Number(n || 0).toLocaleString("tr-TR");
$("guide").addEventListener("click", () => openPanel("hybridOrder",Number($("guide").dataset.slot)));
const rail = $("orders");
let swipe, scrolled = false;
rail.addEventListener("pointerdown", e => {
  scrolled = false;
  swipe = {x:e.clientX, left:rail.scrollLeft};
});
rail.addEventListener("pointermove", e => {
  if (!swipe || !e.buttons) return;
  const dx = e.clientX - swipe.x;
  if (Math.abs(dx) > 6) scrolled = true;
  if (scrolled && e.pointerType === "mouse") {
    rail.setPointerCapture(e.pointerId);
    rail.scrollLeft = swipe.left - dx;
  }
});
for (const event of ["pointerup","pointercancel"]) window.addEventListener(event,()=>{swipe=null});
rail.addEventListener("wheel",e=>{
  if (Math.abs(e.deltaY)>Math.abs(e.deltaX)) {e.preventDefault();rail.scrollLeft+=e.deltaY}
},{passive:false});
const rankCard = document.createElement("button");
rankCard.id = "rankSlot";
rankCard.className = "order rankOrder";
rankCard.setAttribute("aria-label", "Sıralama tablosu");
rankCard.innerHTML = '<span class="prize">Sıralama</span>' +
  '<span class="rankIcon" aria-hidden="true"></span>' +
  '<span class="ticket">Liderlik</span>';
rankCard.addEventListener("click", e => {
  if (!panel && !drag && (!scrolled || !e.detail)) openPanel("leaderboard", "level");
});
const loginCard = document.createElement("button");
loginCard.id = "loginSlot";
loginCard.className = "order loginOrder";
loginCard.addEventListener("click", e => {
  if (!panel && !drag && (!scrolled || !e.detail)) openPanel("login");
});
const dailyCard = document.createElement("button");
dailyCard.id = "dailySlot";
dailyCard.className = "order dailyOrder";
dailyCard.addEventListener("click", e => {
  if (!panel && !drag && (!scrolled || !e.detail)) openPanel("daily");
});
const giftCard = document.createElement("button");
giftCard.id = "giftSlot";
giftCard.className = "order giftOrder";
giftCard.hidden = true;
giftCard.addEventListener("click", e => {
  if (!panel && !drag && (!scrolled || !e.detail)) {
    const head = state.gifts?.[0];
    const slot = Tahta.freeSlot(state);
    const next = Tahta.claimGift(state);
    if (!next) return toast("Tahta dolu. Önce yer aç.");
    commit(next);
    draw();
    if (head !== "dogBasket" && head !== "mouseBasket" && head !== "rabbitBasket" && tiles[slot]) tiles[slot].classList.add("new");
    chime(659, 880, 1046);
  }
});
$("orders").append(giftCard);
const orderCards = Array.from({length:Tahta.orderCount+3}, (_, slot) => {
  const card = document.createElement("button");
  card.innerHTML = '<svg class="cushion" aria-hidden="true" viewBox="0 0 120 38"><use href="#cushion"/></svg>';
  card.addEventListener("click", e => {
    if (!panel && !drag && (!scrolled || !e.detail)) selectOrder(slot);
  });
  $("orders").append(card);
  return card;
});

function rewardIcons(order, style) {
  const box = document.createElement("span");
  box.className = style;
  box.innerHTML = '<span><i class="ordIcon coin" aria-hidden="true"></i>+' + order.coins + '</span>' +
    (order.gems ? '<span><i class="ordIcon gem" aria-hidden="true"></i>×1</span>' : '') +
    (order.countsForLevel ? '<span class="xp"><svg aria-hidden="true" viewBox="0 0 48 46"><use href="#pati"/></svg>+' + (order.xp ?? 1) + '</span>' : '');
  box.setAttribute("aria-label", order.coins + " altın" + (order.gems ? ", 1 elmas sandığı" : "") + (order.countsForLevel ? ", +" + (order.xp ?? 1) + " pati" : ""));
  return box;
}

function giftLabel(g) {
  if (g === "dogBasket") return "Köpek Sepeti";
  if (g === "mouseBasket") return "Fare Sepeti";
  if (g === "rabbitBasket") return "Tavşan Sepeti";
  if (g === Tahta.storageBox) return "Depo Sandığı";
  if (g === Tahta.basketUpgrader) return "Sepet Yükseltici";
  if (g === Tahta.energyChest) return "Enerji Sandığı";
  if (g === Tahta.gemChest) return "Elmas Sandığı";
  if (Tahta.isEnergy(g)) return "+" + Tahta.energyValues[g] + " Enerji";
  if (Tahta.isGem(g)) return "+" + Tahta.gemValues[g] + " Elmas";
  return petName(g);
}

function giftArt(g) {
  if (g !== "dogBasket" && g !== "mouseBasket" && g !== "rabbitBasket") return pet(g);
  const img = document.createElement("img");
  img.src = $(g === "dogBasket" ? "dogSpawn" : g === "mouseBasket" ? "mouseSpawn" : "rabbitSpawn").querySelector("img").src;
  img.alt = "";
  return img;
}

function showLevelUp(previous, completed) {
  if (state.level <= previous.level) return false;
  const newGifts = Tahta.levelGiftsSince(previous.gifts, state.gifts, !!completed?.gems);
  openPanel("levelUp", { before: previous.level, after: state.level, newGifts });
  return true;
}

function selectOrder(slot) {
  const order = Tahta.order(state, slot);
  if (!order) return;
  if (order.kind === "hybrid") {
    if (hybridReady(order)) return collect(slot);
    if (!order.producing && order.hasCat && order.hasDog && (!(order.triple || order.prismatic) || order.hasC) && (!order.prismatic || order.hasD)) {
      if (order.prismatic) {
        const allP = [order.parentA, order.parentB, order.parentC, order.parentD];
        if (order.merged) {
          let cur = state;
          const pos = order.pos;
          for (const p of allP.filter(x => !order.merged.includes(x))) {
            const from = cur.cells.indexOf(p);
            const to = cur.cells.findIndex((_, i) => Tahta.position(cur, i) === pos);
            if (from < 0 || to < 0) return;
            const nxt = Tahta.move(cur, from, to);
            if (!nxt) return;
            cur = nxt;
          }
          commit(cur); draw();
          const endIdx = cur.cells.findIndex((_, i) => Tahta.position(cur, i) === pos);
          if (endIdx >= 0) burst(endIdx, "prismatic", Boolean(order.first));
          chime(523, 659, 784, 1046);
          return;
        } else {
          const iA = state.cells.indexOf(order.parentA), iB = state.cells.indexOf(order.parentB);
          if (iA >= 0 && iB >= 0) {
            const pos = Tahta.position(state, iB);
            let cur = Tahta.move(state, iA, iB);
            if (cur) {
              for (const p of [order.parentC, order.parentD]) {
                const from = cur.cells.indexOf(p);
                const to = cur.cells.findIndex((_, i) => Tahta.position(cur, i) === pos);
                if (from < 0 || to < 0) { cur = null; break; }
                cur = Tahta.move(cur, from, to);
                if (!cur) break;
              }
              if (cur) {
                commit(cur); draw();
                const endIdx = cur.cells.findIndex((_, i) => Tahta.position(cur, i) === pos);
                if (endIdx >= 0) burst(endIdx, "prismatic", Boolean(order.first));
                chime(523, 659, 784, 1046);
                return;
              }
            }
          }
        }
        return;
      }
      if (order.triple) {
        if (order.merged) {
          const missing = [order.parentA, order.parentB, order.parentC].find(p => !order.merged.includes(p));
          const from = state.cells.indexOf(missing);
          const to = state.cells.findIndex((_, i) => Tahta.position(state, i) === order.pos);
          if (from >= 0 && to >= 0) return drop(from, to);
        } else {
          const iA = state.cells.indexOf(order.parentA), iB = state.cells.indexOf(order.parentB), iC = state.cells.indexOf(order.parentC);
          if (iA >= 0 && iB >= 0 && iC >= 0) {
            const step1 = Tahta.move(state, iA, iB);
            if (step1) {
              const step2 = Tahta.move(step1, step1.cells.indexOf(order.parentC), iB);
              if (step2) { commit(step2); draw(); burst(iB); chime(523,784,988); return; }
            }
          }
        }
        return;
      }
      const from = state.cells.indexOf(order.parentA), to = state.cells.indexOf(order.parentB);
      if (from >= 0 && to >= 0) return drop(from, to);
    }
    return openPanel("hybridOrder",slot);
  }
  if (!order.ready) return openPanel("order",slot);
  const next = Tahta.deliver(state, slot, order.serial);
  if (!next) return;
  const previous = state;
  const prevCoins = state.coins;
  firstLayout = false;
  commit(next, order.animal===2?"deliver":null);
  draw();
  flyReward(orderCards[slot], $("coins"), "coin", 6);
  if (order.countsForLevel) flyReward(orderCards[slot], $("level"), "paw", 1);
  animateCounter($("coins"), prevCoins, state.coins);
  if (showLevelUp(previous)) {
    chime(523,659,784,1046,1318);
    $("rank").animate([{transform:"scale(1)"},{transform:"scale(1.12)"},{transform:"scale(1)"}],500);
    return;
  }
  chime(659, 880, 1046);
}

function duration(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  if (s >= 3600) {
    const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
    return h + "sa" + (m ? " " + m + "dk" : "");
  }
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}

function parents(order) {
  const pair = document.createElement("span");
  pair.className = "parents" + (order.prismatic ? " prismatic" : order.triple ? " triple" : "");
  const a = pet(order.parentA), b = pet(order.parentB);
  if (order.kind === "hybrid") {
    a.classList.add(order.hasCat || order.producing ? "collected" : "needed");
    b.classList.add(order.hasDog || order.producing ? "collected" : "needed");
  }
  pair.append(a, "+", b);
  if (order.triple || order.prismatic) {
    const c = pet(order.parentC);
    if (order.kind === "hybrid") c.classList.add(order.hasC || order.producing ? "collected" : "needed");
    pair.append("+", c);
  }
  if (order.prismatic) {
    const d = pet(order.parentD);
    if (order.kind === "hybrid") d.classList.add(order.hasD || order.producing ? "collected" : "needed");
    pair.append("+", d);
  }
  return pair;
}

function labeledParents(order) {
  const wrap = document.createElement("div");
  wrap.className = "recipeParts" + (order.prismatic ? " prismatic" : order.triple ? " triple" : "");
  const items = [
    { id: order.parentA, has: order.hasCat || order.producing },
    { id: order.parentB, has: order.hasDog || order.producing }
  ];
  if (order.triple || order.prismatic) items.push({ id: order.parentC, has: order.hasC || order.producing });
  if (order.prismatic) items.push({ id: order.parentD, has: order.hasD || order.producing });
  items.forEach((item, idx) => {
    if (idx > 0) {
      const plus = document.createElement("span");
      plus.className = "partPlus";
      plus.textContent = "+";
      wrap.append(plus);
    }
    const card = document.createElement("div");
    card.className = "recipePart";
    const sprite = pet(item.id);
    if (order.kind === "hybrid") sprite.classList.add(item.has ? "collected" : "needed");
    const name = document.createElement("span");
    name.className = "partName";
    name.textContent = petName(item.id, true);
    card.append(sprite, name);
    wrap.append(card);
  });
  return wrap;
}

function recipeLabel(r) {
  return petName(r.parentA, true) + " + " + petName(r.parentB) +
    (r.triple || r.prismatic ? " + " + petName(r.parentC) : "") +
    (r.prismatic ? " + " + petName(r.parentD) : "");
}

function hybridReady(order) { return order.producing && Date.now() >= order.endsAt; }

const AVATAR_COUNT = 30;
const LB_CACHE_KEY = "purrtopia.lb.v1";
const LB_TTL_MS = 30_000;
let lbCache = null;
let lbFetchedAt = 0;
let lbInFlight = null;
try {
  const savedLb = JSON.parse(localStorage.getItem(LB_CACHE_KEY) || "null");
  if (savedLb && Array.isArray(savedLb.rows)) {
    lbCache = savedLb.rows;
    lbFetchedAt = Number(savedLb.at) || 0;
  }
} catch {}
function fetchLeaderboard(force = false) {
  const now = Date.now();
  if (!force && lbCache && now - lbFetchedAt < LB_TTL_MS) return Promise.resolve(lbCache);
  if (lbInFlight) return lbInFlight;
  lbInFlight = sbRpc("get_leaderboard", {}).then(rows => {
    if (Array.isArray(rows)) {
      lbCache = rows;
      lbFetchedAt = Date.now();
      try { localStorage.setItem(LB_CACHE_KEY, JSON.stringify({ at: lbFetchedAt, rows })); } catch {}
    }
    return lbCache;
  }).finally(() => { lbInFlight = null; });
  return lbInFlight;
}
function custPos(idx) {
  const i = Math.abs(Math.floor(Number(idx) || 0)) % AVATAR_COUNT;
  return ((i % 6) * 20) + "% " + (Math.floor(i / 6) * 25) + "%";
}

function customerAvatar(seed, hybrid = false) {
  const idx = hybrid ? 18 + (Math.abs(seed * 7 + 5) % 12) : Math.abs(seed * 11 + 3) % AVATAR_COUNT;
  const span = document.createElement("span");
  span.className = "custAvatar" + (hybrid ? " hybridCust" : "");
  span.setAttribute("aria-hidden", "true");
  const img = document.createElement("span");
  img.className = "custImg";
  img.style.backgroundPosition = custPos(idx);
  span.append(img);
  return span;
}

// Aynı siparişin görsel düğümünü koru; diğer alanlar güncellenirken animasyon sıfırlanmaz.
function updateOrderContent(card, customer, art, prize, action, artKey, extra = null) {
  const previousArt = card.children[2];
  if (card.dataset.artKey === artKey && card.children.length >= 5 && previousArt) {
    const oldPets = previousArt.querySelectorAll(".pet");
    const newPets = art.querySelectorAll(".pet");
    if (oldPets.length === newPets.length) {
      oldPets.forEach((pet, i) => { pet.className = newPets[i].className; });
      card.children[1].replaceWith(customer);
      card.children[3].replaceWith(prize);
      card.children[4].replaceWith(action);
      if (extra) {
        if (card.children[5]) card.children[5].replaceWith(extra);
        else card.append(extra);
      } else if (card.children[5]) {
        card.children[5].remove();
      }
      return;
    }
  }
  card.replaceChildren(card.firstElementChild, customer, art, prize, action, ...(extra ? [extra] : []));
  card.dataset.artKey = artKey;
}

function drawHybrid(card, order) {
  const done = hybridReady(order);
  const ready = !order.producing && order.hasCat && order.hasDog && (!(order.triple || order.prismatic) || order.hasC) && (!order.prismatic || order.hasD);
  card.className = "order special" + (order.prismatic ? " prismaticOrder" : order.triple ? " tripleOrder" : (order.sheet === "ci" || order.sheet === "di" || order.sheet === "mi" || order.sheet === "ri") ? " comboOrder" : "") + (order.producing ? " producing" : "") + (done ? " done" : ready ? " ready" : "");
  card.setAttribute("aria-label", "Melez siparişi, " + order.name + ". " + recipeLabel(order) +
    ". " + (done ? "Hazır, teslim et" : order.producing ? "Hazırlanıyor" : duration(order.seconds)) +
    ". " + order.coins + " altın.");
  const art = document.createElement("span");
  art.className = "hybridFace";
  art.append(hybridPet(order));
  const strip = document.createElement("span");
  strip.className = "recipeStrip";
  const clock = document.createElement("span");
  clock.className = "hybridTime";
  clock.dataset.slot = order.slot;
  clock.textContent = duration(order.seconds);
  if (done) strip.append("Teslim et");
  else if (ready) strip.append("Birleştir");
  else strip.append(order.producing ? "Hazırlanıyor" : parents(order));
  if (order.producing && !done) {
    const bar = document.createElement("span");
    bar.className = "productionBar";
    bar.append(document.createElement("span"));
    strip.append(bar);
  }
  updateOrderContent(card, customerAvatar(order.index ?? order.slot, true), art, rewardIcons(order, "prize large"), strip, "hybrid:" + order.id + ":" + (order.orderId ?? ""), (!done && order.seconds > 0) ? clock : null);
}

let productionTimer, discoveryTimer;
function celebrate(order) {
  clearTimeout(discoveryTimer);
  const banner = $("discovery");
  const label = document.createElement("strong");
  label.textContent = (order.first ? "Yeni keşif · " : "Teslim edildi · ") + order.name;
  const payout = rewardIcons(order, "payout");
  banner.dataset.mode = "order";
  banner.replaceChildren(hybridPet(order), label, payout);
  banner.hidden = false;
  discoveryTimer = setTimeout(() => banner.hidden = true, 3300);
  chime(659, 784, 988, 1318);
}

function celebrateAnimal(animal) {
  clearTimeout(discoveryTimer);
  const banner = $("discovery");
  const body = document.createElement("div");
  body.className = "discBody";
  const kicker = document.createElement("span");
  kicker.className = "discKicker";
  kicker.textContent = "Yeni Keşif";
  const title = document.createElement("strong");
  title.textContent = petName(animal);
  const sub = document.createElement("span");
  sub.className = "discSub";
  sub.textContent = "Bahçene katıldı!";
  body.append(kicker, title, sub);
  banner.dataset.mode = "animal";
  banner.replaceChildren(pet(animal), body);
  banner.hidden = false;
  banner.style.animation = "none";
  void banner.offsetWidth;
  banner.style.animation = "";
  discoveryTimer = setTimeout(() => banner.hidden = true, 2600);
}

function collect(slot) {
  const next = Tahta.finishHybrid(state, Date.now(), slot);
  if (!next) return;
  {
    cancelDrag();
    const previous = state;
    const prevCoins = state.coins;
    const completed = Tahta.hybridOrder(state,Tahta.jobs(state).find(j=>j.slot===slot));
    commit(next);
    draw();
    flyReward(orderCards[slot], $("coins"), "coin", 7);
    if (completed?.countsForLevel) flyReward(orderCards[slot], $("level"), "paw", 1);
    animateCounter($("coins"), prevCoins, state.coins);
    if (panel === "hybridOrder") closePanel();
    else if (panel === "wallet") openPanel("wallet");
    else if (panel === "album") {
      const scroll = $("hybridGrid")?.scrollTop;
      openPanel("album", albumTab);
      if (scroll !== undefined) $("hybridGrid").scrollTop = scroll;
    }
    celebrate(completed);
    if (showLevelUp(previous, completed)) chime(523,659,784,1046,1318);
  }
}

function settleBubble(action) {
  const next=Tahta.resolveBubble(state,action);
  if (!next) return;
  if (panel==="bubble") closePanel();
  const i=state.cells.findIndex((_,i)=>Tahta.bubbleAt(state,i));
  commit(next);
  draw();
  if (action!=="expire") {
    burst(i);
    chime(659,988);
  }
  toast(action==="buy"?"Kopya tahtaya eklendi!":"Baloncuk patladı! +"+Tahta.economy.bubble.coins+" altın");
}

function refreshProduction() {
  clearTimeout(productionTimer);
  const now = Date.now();
  const left=state.bubble?.endsAt-now;
  if (left<=0) return settleBubble("expire");
  if (state.bubble) {
    for (const el of document.querySelectorAll(".bubbleClock")) el.textContent=duration(Math.ceil(left/1000));
  }
  const active = Tahta.jobs(state).filter(j=>j.startedAt !== null && j.endsAt > now);
  // Süresi yeni biten kartı Teslim et düğmesiyle yeniden çiz.
  if (Tahta.jobs(state).some(j=>j.startedAt !== null && j.endsAt <= now && !orderCards[j.slot].classList.contains("done"))) {
    if (panel === "hybridOrder") closePanel();
    return draw();
  }
  if ((!active.length && !state.bubble) || document.hidden) return;
  let delay = state.bubble ? (left%1000 || 1000) : 1000;
  for (const job of active) {
  const remaining = job.endsAt - now;
  const seconds = Math.ceil(remaining / 1000);
  const progress = Math.max(0, (now - job.startedAt) / (job.endsAt - job.startedAt));
  for (const timer of document.querySelectorAll(".hybridTime[data-slot='"+job.slot+"']")) timer.textContent = duration(seconds);
  orderCards[job.slot].querySelector(".productionBar span").style.transform = "scaleX(" + progress + ")";
  delay = Math.min(delay, remaining - (seconds - 1) * 1000);
  }
  productionTimer=setTimeout(refreshProduction,delay);
}

function scrollRailHome() {
  rail.scrollLeft = 0;
}
let readyKeys = new Set(), hybridKeys = "";
function sortOrders() {
  const ranked = orderCards.map((card, slot) => {
    const o = Tahta.order(state, slot);
    card.hidden = !o;
    if (!o) return null;
    const hybrid = o.kind === "hybrid";
    const ready = hybrid ? hybridReady(o) || (!o.producing && o.hasA && o.hasB && (!(o.triple || o.prismatic) || o.hasC) && (!o.prismatic || o.hasD)) : o.ready;
    const waiting = hybrid && o.producing && !hybridReady(o);
    const starred = Boolean(o.countsForLevel);
    const cost = hybrid ? [o.parentA,o.parentB,o.parentC,o.parentD].filter(Boolean)
      .reduce((v,n)=>v+2**(Tahta.levelOf(n)-1),0) : o.amount * 2 ** (o.level-1);
    return {card, hybrid, ready, waiting, starred, cost, key: hybrid ? o.orderId : slot + ":" + o.serial};
  }).filter(Boolean);
  ranked.sort((a,b) =>
    Number(b.ready) - Number(a.ready) ||
    Number(b.waiting) - Number(a.waiting) ||
    Number(b.hybrid) - Number(a.hybrid) ||
    Number(b.starred) - Number(a.starred) ||
    b.cost - a.cost
  );
  const keys = new Set();
  ranked.forEach(({card,ready,key},i) => {
    card.style.order = i;
    if (ready) keys.add(key);
  });
  hybridKeys = Tahta.jobs(state).map(j=>j.id).join(",");
  readyKeys = keys;
}

function drawOrders() {
  const {level,current,goal} = Tahta.waveProgress(state);
  const total = Tahta.totalDiscoveries(state);
  $("count").textContent = total + "/" + Tahta.maxDiscoveries;
  const roadReady = Tahta.collectionRoad.filter(r => total >= r.goal && !(state.claimedRoad ?? []).includes(r.goal)).length;
  const albumBadge = (state.unclaimed?.length ?? 0) + roadReady;
  $("album").dataset.badge = albumBadge > 99 ? "99+" : (albumBadge || "");
  $("album").setAttribute("aria-label", "Bahçem, " + total + " keşif. Albümü aç");
  $("level").textContent = level;
  const prevWave = drawOrders.prevWave ?? { level, current };
  const pawsEl = $("xpPaws");
  if (pawsEl) {
    pawsEl.replaceChildren();
    for (let i = 0; i < goal; i++) {
      const filled = i < current;
      const isNew = filled && level === prevWave.level && i >= prevWave.current;
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 48 46");
      svg.setAttribute("class", "xpPaw" + (filled ? " filled" : "") + (isNew ? " pop" : ""));
      svg.innerHTML = '<use href="#pati"/>';
      pawsEl.append(svg);
    }
  }
  drawOrders.prevWave = { level, current };
  $("rank").setAttribute("aria-label", "Seviye " + level + ", sonraki seviyeye " + (goal-current) + " sipariş");
  syncCounter($("coins"), state.coins);
  syncCounter($("gems"), state.gems);
  if (!$("townView").hidden) drawTown();
  $("wallet").setAttribute("aria-label", state.coins + " altın, " + state.gems + " elmas");
  const daily = Tahta.ensureDaily(state);
  if (state.daily?.day !== daily.day || !Array.isArray(state.daily?.quests)) state = { ...state, daily };
  const dailyList = daily.quests ?? [];
  const dailyDone = daily.claimed.length;
  const msReady = Tahta.dailyMilestones.filter(m => dailyDone >= m.goal && !(daily.claimedMilestones ?? []).includes(m.goal)).length;
  const dailyReady = dailyList.filter(q => (daily[q.field ?? q.id] ?? 0) >= q.goal && !daily.claimed.includes(q.id)).length + msReady;
  const login = Tahta.loginStatus(state);
  const loginReady = login.canClaim;
  loginCard.className = "order loginOrder" + (loginReady ? " ready" : "");
  loginCard.setAttribute("aria-label", "7 günlük giriş ödülleri");
  const lBadge = document.createElement("span");
  lBadge.className = "prize";
  lBadge.textContent = loginReady ? "Ödül hazır!" : "Ödüller";
  const lIcon = document.createElement("span");
  lIcon.className = "loginIcon";
  lIcon.setAttribute("aria-hidden", "true");
  const lTicket = document.createElement("span");
  lTicket.className = "ticket" + (loginReady ? "" : " barTicket");
  if (loginReady) {
    lTicket.textContent = "✓ Ödül al";
  } else {
    const doneDays = login.day === 0 && login.lastDay ? 7 : login.day;
    lTicket.innerHTML = '<span class="cardBar"><span class="cardBarFill" style="width:' + Math.round(doneDays * 100 / 7) + '%"></span></span>';
  }
  loginCard.replaceChildren(lBadge, lIcon, lTicket);
  const shop = Tahta.ensureDailyShop(state);
  if (state.dailyShop?.day !== shop.day) state = { ...state, dailyShop: shop };
  const shopFreeReady = (shop.items ?? []).some((it, idx) => it.costType === "free" && !(shop.bought ?? []).includes(idx));
  if ($("navShop")) $("navShop").dataset.badge = shopFreeReady ? "!" : "";
  if ($("navTown")) {
    const townTask=Tahta.townJobStatus(state);
    $("navTown").dataset.badge = townTask ? (townTask.ready ? "!" : townTask.count+"/"+townTask.goal) : "";
  }
  if ($("toolLogin")) $("toolLogin").dataset.badge = loginReady ? "!" : "";
  if ($("navQuests")) $("navQuests").dataset.badge = dailyReady > 99 ? "99+" : (dailyReady || "");
  dailyCard.className = "order dailyOrder" + (dailyReady > 0 ? " ready" : "");
  dailyCard.setAttribute("aria-label", "Günlük görevler, " + dailyDone + "/" + dailyList.length + " tamamlandı");
  const dBadge = document.createElement("span");
  dBadge.className = "prize";
  dBadge.textContent = dailyReady > 0 ? "Ödül hazır!" : "Günlük";
  const dIcon = document.createElement("span");
  dIcon.className = "dailyIcon";
  const dTicket = document.createElement("span");
  dTicket.className = "ticket";
  dTicket.textContent = dailyReady > 0 ? "✓ Ödül al" : dailyDone + "/" + dailyList.length + " Görev";
  dailyCard.replaceChildren(dBadge, dIcon, dTicket);
  const gifts = state.gifts ?? [];
  giftCard.hidden = !gifts.length;
  if (gifts.length) {
    const head = gifts[0];
    giftCard.setAttribute("aria-label", gifts.length + " hediye. " + giftLabel(head) + " için dokun.");
    const badge = document.createElement("span");
    badge.className = "prize";
    badge.textContent = gifts.length > 1 ? "Hediye ×" + gifts.length : "Hediye";
    const group = document.createElement("span");
    group.className = "orderPets";
    group.append(giftArt(head));
    const ticket = document.createElement("span");
    ticket.className = "ticket";
    ticket.textContent = "Tahtaya al";
    giftCard.replaceChildren(badge, group, ticket);
  }
  sortOrders();
  orderCards.forEach((card, slot) => {
    const order = Tahta.order(state, slot);
    if (!order) return;
    if (order.kind === "hybrid") return drawHybrid(card, order);
    const { animal, available, amount, ready } = order;
    const progress = Math.min(available, amount) + "/" + amount;
    const ticket = document.createElement("span");
    if (ready) {
      ticket.className = "ticket";
      ticket.textContent = "Teslim et";
    } else {
      ticket.className = "ticket singleRecipe";
      const lv = Tahta.levelOf(animal);
      if (lv === 1) {
        const bBtn = (animal < 0 || Tahta.isDogItem(animal)) ? $("dogSpawn")
          : (Tahta.isMouse(animal) || Tahta.isMouseItem(animal)) ? $("mouseSpawn")
          : (Tahta.isRabbit(animal) || Tahta.isRabbitItem(animal)) ? $("rabbitSpawn") : $("spawn");
        const img = document.createElement("img");
        img.className = "basketMini";
        img.src = bBtn.querySelector("img").src;
        img.alt = "";
        ticket.append(img);
      } else {
        const prev = Tahta.prevPiece(animal);
        const havePrev = state.cells.filter((v, i) => v === prev && !Tahta.lockedAt(state, i) && !Tahta.working(state, i)).length;
        const a = pet(prev), b = pet(prev);
        a.classList.add(havePrev >= 1 ? "collected" : "needed");
        b.classList.add(havePrev >= 2 ? "collected" : "needed");
        ticket.append(a, "+", b);
      }
      if (amount > 1) {
        const prog = document.createElement("span");
        prog.className = "ticketProg";
        prog.textContent = progress;
        ticket.append(prog);
      }
    }
    card.className = "order" + (animal < 0 ? " dogOrder" : Tahta.isMouse(animal) ? " mouseOrder" : Tahta.isRabbit(animal) ? " rabbitOrder" : "") + (ready ? " ready" : "");
    card.setAttribute("aria-label", "Sipariş " + (slot + 1) + ", " + petName(animal) + " " + progress +
      ", " + order.coins + " altın. " + (ready ? "Teslim et" : "Nasıl hazırlanır?"));
    const group = document.createElement("span");
    group.className = "orderPets";
    for (let i = 0; i < amount; i++) {
      const portrait = pet(animal);
      if (amount > 1) portrait.classList.add(i < available ? "collected" : "needed");
      group.append(portrait);
    }
    updateOrderContent(card, customerAvatar(slot * 7 + (order.serial ?? 0)), group,
      rewardIcons(order, order.coins >= 100 ? "prize large" : "prize"), ticket,
      "animal:" + animal + ":" + amount + ":" + (order.serial ?? 0));
  });
  refreshProduction();
  const sBtn = $("storage");
  if (sBtn) {
    const unlocked = Tahta.storageUnlocked(state);
    sBtn.classList.toggle("lockedBtn", !unlocked);
    $("storageCount").textContent = unlocked ? ((state.storage?.length ?? 0) + "/" + (state.storageCap ?? 3)) : "Lv." + Tahta.storageLevel;
  }
}

function tileClass(pos) {
  return "tile" + ((Math.floor(pos / Tahta.columns) + pos % Tahta.columns) % 2 ? " alt" : "");
}

function drawBasket(button, index, pos) {
  const holder = pos === null ? document.querySelector(".controls") : board;
  if (button.parentElement !== holder) holder.append(button);
  button.dataset.i = index;
  button.style.order = pos ?? 0;
  const kind = basketKind(button);
  const lv = state.basketLevels?.[kind] ?? 1;
  button.className = (pos === null ? "basket" : "basket " + tileClass(pos)) + (lv >= 10 ? " lv10" : "");
  let art = button.querySelector("span.basketArt");
  if (!art) {
    art = document.createElement("span");
    art.className = "basketArt";
    art.setAttribute("aria-hidden", "true");
    button.prepend(art);
  }
  const stageKey = kind + "-" + Tahta.basketStage(lv);
  if (art.dataset.stage !== stageKey) {
    art.dataset.stage = stageKey;
    art.className = "basketArt " + stageKey;
  }
  let lvTag = button.querySelector(".basketLv");
  if (!lvTag) {
    lvTag = document.createElement("span");
    lvTag.className = "basketLv";
    button.append(lvTag);
  }
  lvTag.textContent = "Lv." + lv;
}

function animateBasketUpgrade(btn, evolved) {
  if (!btn) return;
  const cls = evolved ? "basketEvolve" : "basketBump";
  btn.classList.remove("basketEvolve", "basketBump");
  void btn.offsetWidth;
  btn.classList.add(cls);
  setTimeout(() => btn.classList.remove(cls), evolved ? 720 : 340);
  if (!evolved) return;
  const r = btn.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const flash = document.createElement("div");
  flash.className = "chestFlash energy";
  flash.style.left = cx + "px";
  flash.style.top = cy + "px";
  document.body.append(flash);
  setTimeout(() => flash.remove(), 420);
  for (let k = 0; k < 8; k++) {
    const sp = document.createElement("span");
    sp.className = "chestStar energy";
    sp.textContent = "✦";
    sp.style.left = cx + "px";
    sp.style.top = cy + "px";
    const ang = (Math.PI * 2 * k) / 8;
    const dist = 28 + Math.random() * 16;
    sp.style.setProperty("--sx", Math.round(Math.cos(ang) * dist) + "px");
    sp.style.setProperty("--sy", Math.round(Math.sin(ang) * dist) + "px");
    document.body.append(sp);
    setTimeout(() => sp.remove(), 420);
  }
}

let sortArmed = false;
let toolPreview = null;
const SORT_MINI_SVG = '<img class="sortMini" src="gorseller/ui/ui-sort.webp" alt="" aria-hidden="true">';
function clearToolState() {
  sortArmed = false;
  toolPreview = null;
  const sortBtn = $("toolSort");
  if (sortBtn) {
    sortBtn.classList.remove("armed");
    sortBtn.setAttribute("aria-pressed", "false");
  }
}

function updateGuide() {
  const guide = $("infoStrip") || $("guide");
  delete guide.dataset.basket;
  delete guide.dataset.action;
  delete guide.dataset.slot;
  if (sortArmed || toolPreview) {
    const label = document.createElement("span");
    label.className = "infoText";
    if (sortArmed || toolPreview === "sort") {
      if (sortArmed) guide.dataset.action = "sort";
      const sub = sortArmed
        ? (Tahta.sortBoard(state) ? "Sıralamak için tekrar dokun" : "Tahta zaten düzenli")
        : "Aynı türleri yan yana sıralar";
      label.innerHTML = '<b>Tahtayı Düzenle</b><small>' + sub + '</small>';
      const mini = document.createElement("span");
      mini.style.display = "contents";
      mini.innerHTML = SORT_MINI_SVG;
      guide.replaceChildren(mini.firstChild, label);
      return;
    }
    if (toolPreview === "rank") {
      label.innerHTML = '<b>Sıralama</b><small>Seviye ve başarı tablosu</small>';
      guide.replaceChildren(label);
      return;
    }
    if (toolPreview === "login") {
      const loginMsg = $("toolLogin")?.dataset.badge === "!" ? "Bugünkü ödül hazır!" : "7 günlük giriş ödülleri";
      label.innerHTML = '<b>Günlük Giriş</b><small>' + loginMsg + '</small>';
      guide.replaceChildren(label);
      return;
    }
  }
  const jobs = Tahta.jobs(state).map(j => Tahta.hybridOrder(state, j)).filter(Boolean);
  if (selected !== null) {
    if (isBasket(selected)) {
      const k = basketKind(piece(selected));
      const lv = state.basketLevels?.[k] ?? 1;
      const names = { cat: "Kedi Sepeti", dog: "Köpek Sepeti", mouse: "Fare Sepeti", rabbit: "Tavşan Sepeti" };
      guide.dataset.basket = k;
      const label = document.createElement("span");
      label.className = "infoText";
      const fullBoard = Tahta.freeSlot(state) < 0;
      const hasGift = (state.gifts?.length ?? 0) > 0;
      const shop = Tahta.ensureDailyShop(state);
      const hasFreeShop = (shop.items ?? []).some((it, idx) => it.costType === "free" && !(shop.bought ?? []).includes(idx));
      const hasLogin = $("toolLogin")?.dataset.badge === "!";
      const giftHint = hasGift ? " · Hediye hazır" : (hasFreeShop || hasLogin) ? " · Ücretsiz hediye" : "";
      let hint;
      if (state.energy === 0) {
        const secs = state.nextEnergyAt ? Math.max(0, Math.ceil((state.nextEnergyAt - Date.now()) / 1000)) : 0;
        hint = "+1 enerjiye " + duration(secs) + giftHint;
      } else if (fullBoard) {
        hint = "Tahta dolu · Önce yer aç";
      } else {
        hint = "Üretmek için dokun" + giftHint;
      }
      label.innerHTML = '<b>' + names[k] + ' · Lv.' + lv + '</b><small>' + hint + '</small>';
      guide.replaceChildren(label);
      return;
    }
    const cellVal = state.cells[selected];
    if (cellVal) {
      const ico = pet(cellVal);
      const label = document.createElement("span");
      label.className = "infoText";
      if (cellVal === Tahta.energyChest) {
        label.innerHTML = '<b>Enerji Sandığı</b><small>Ödül için tekrar dokun</small>';
      } else if (Tahta.isEnergy(cellVal)) {
        const lv = Tahta.levelOf(cellVal);
        const nxt = cellVal < Tahta.energyMax ? "Almak için tekrar dokun · Birleştir → +" + Tahta.energyValues[cellVal + 1] : "Almak için tekrar dokun";
        label.innerHTML = '<b>Enerji Lv.' + lv + ' (+' + Tahta.energyValues[cellVal] + ')</b><small>' + nxt + '</small>';
      } else if (cellVal === Tahta.gemChest) {
        label.innerHTML = '<b>Elmas Sandığı</b><small>Ödül için tekrar dokun</small>';
      } else if (Tahta.isGem(cellVal)) {
        const lv = Tahta.levelOf(cellVal);
        const nxt = cellVal < Tahta.gemMax ? "Almak için tekrar dokun · Birleştir → +" + Tahta.gemValues[cellVal + 1] : "Almak için tekrar dokun";
        label.innerHTML = '<b>Elmas Lv.' + lv + ' (+' + Tahta.gemValues[cellVal] + ')</b><small>' + nxt + '</small>';
      } else if (cellVal === Tahta.storageBox) {
        guide.dataset.action = "storage";
        const used = state.storage?.length ?? 0, cap = state.storageCap ?? 3, full = used >= cap;
        label.innerHTML = '<b>' + (full ? 'Depo dolu · ' : 'Depo · ') + used + '/' + cap + '</b><small>' + (full ? 'Açmak için dokun' : 'Açmak için dokun · Hayvan sürükle') + '</small>';
      } else if (cellVal === Tahta.townHall) {
        guide.dataset.action = "town";
        label.innerHTML = '<b>Purrtopia Kasabası</b><small>Girmek için dokun</small>';
      } else if (cellVal === Tahta.basketUpgrader) {
        const names = { cat: "kedi", dog: "köpek", mouse: "fare", rabbit: "tavşan" };
        const eligible = ["cat", "dog", "mouse", "rabbit"].filter(k => Tahta.useBasketUpgrader(state, selected, k)).map(k => names[k]);
        let msg = "Uygun sepet yok";
        if (eligible.length === 1) msg = eligible[0][0].toUpperCase() + eligible[0].slice(1) + " sepetine sürükle";
        else if (eligible.length === 2) msg = eligible[0][0].toUpperCase() + eligible[0].slice(1) + " veya " + eligible[1] + " sepetine sürükle";
        else if (eligible.length >= 3) msg = eligible.slice(0, -1).map((x, idx) => idx === 0 ? x[0].toUpperCase() + x.slice(1) : x).join(", ") + " veya " + eligible[eligible.length - 1] + " sepetine sürükle";
        else if (["cat", ...(Tahta.dogsUnlocked(state) ? ["dog"] : []), ...(Tahta.miceUnlocked(state) ? ["mouse"] : []), ...(Tahta.rabbitsUnlocked(state) ? ["rabbit"] : [])].every(k => (state.basketLevels?.[k] ?? 1) >= 10)) {
          msg = "Tüm sepetler maksimum seviyede";
        }
        label.innerHTML = '<b>Sepet Yükseltici</b><small>' + msg + '</small>';
      } else {
        const lv = Tahta.levelOf(cellVal);
        const nextVal = lv < Tahta.maxLevelOf(cellVal) ? Tahta.nextPiece(cellVal) : null;
        const evo = nextVal ? "→ " + petName(nextVal, true) : "MAX";
        label.innerHTML = '<b>' + petName(cellVal, true) + ' · Lv.' + lv + '</b><small>' + evo + '</small>';
        const usedJob = jobs.find(j => !j.producing && [j.parentA, j.parentB, j.parentC, j.parentD].includes(cellVal));
        if (usedJob) {
          const others = [usedJob.parentA, usedJob.parentB, usedJob.parentC, usedJob.parentD].filter(p => p && p !== cellVal);
          const pairBox = document.createElement("span");
          pairBox.className = "infoNeed";
          for (const op of others) {
            const plus = document.createElement("em");
            plus.textContent = "+";
            pairBox.append(plus, pet(op));
          }
          guide.replaceChildren(ico, label, pairBox);
          return;
        }
      }
      guide.replaceChildren(ico, label);
      return;
    }
  }
  const scoreJob = j => {
    const need = j.prismatic ? 4 : j.triple ? 3 : 2;
    const have = Number(j.hasA) + Number(j.hasB) + (j.triple || j.prismatic ? Number(j.hasC) : 0) + (j.prismatic ? Number(j.hasD) : 0);
    return (j.producing ? -1 : have / need);
  };
  const job = jobs.slice().sort((a, b) => scoreJob(b) - scoreJob(a))[0];
  if (job) {
    guide.dataset.slot = job.slot;
    const label = document.createElement("span");
    label.className = "infoText";
    label.innerHTML = '<b>' + job.name + '</b><small>' + (job.producing ? "Hazırlanıyor" : "Özel tarif") + '</small>';
    guide.replaceChildren(parents(job), label);
  } else {
    const label = document.createElement("span");
    label.className = "infoText";
    label.innerHTML = '<b>Purrtopia</b><small>Birleştir ve keşfet</small>';
    guide.replaceChildren(label);
  }
}

const tileKeys = [];
function draw() {
  deselect();
  // Son bir veya iki düğme kimliği, o kareler ayrıldıktan sonra sepetlere geçer.
  drawBasket($("spawn"), Tahta.size, state.cells.length > Tahta.size ? null : state.basket ?? Tahta.size);
  $("dogSpawn").hidden = state.dogBasket === null;
  if (state.dogBasket !== null) drawBasket($("dogSpawn"), Tahta.size - 1, state.dogBasket);
  $("mouseSpawn").hidden = state.mouseBasket === null || state.mouseBasket === undefined;
  if (state.mouseBasket !== null && state.mouseBasket !== undefined) drawBasket($("mouseSpawn"), Tahta.size - 2, state.mouseBasket);
  $("rabbitSpawn").hidden = state.rabbitBasket === null || state.rabbitBasket === undefined;
  if (state.rabbitBasket !== null && state.rabbitBasket !== undefined) drawBasket($("rabbitSpawn"), Tahta.size - 3, state.rabbitBasket);
  const jobs = Tahta.jobs(state).map(j=>Tahta.hybridOrder(state,j));
  const partners = new Set();
  for (const j of jobs) {
    if (j.producing) continue;
    for (const n of [j.parentA,j.parentB,j.parentC,j.parentD]) {
      if (n && !j.merged?.includes(n)) partners.add(state.cells.indexOf(n));
    }
  }
  updateGuide();
  for (const [i, tile] of tiles.entries()) {
    tile.hidden = i >= state.cells.length;
    if (tile.hidden) continue;
    const pos = Tahta.position(state,i);
    const lockValue = Tahta.lockedAt(state, i);
    const partner = partners.has(i);
    // Sayaçlı kareleri her çizimde yenile, diğerlerinde aynı DOM düğümünü koru.
    const key = Tahta.working(state,i) || state.cells[i] === Tahta.storageBox || state.cells[i] === Tahta.townHall ? null :
      [pos,state.cells[i],lockValue,lockValue && Tahta.lockedVisible(state,i),!!partner].join("/");
    if (key !== null && key === tileKeys[i]) continue;
    tileKeys[i] = key;
    tile.style.order = pos;
    const row = Math.floor(pos / Tahta.columns), col = pos % Tahta.columns;
    const n = state.cells[i];
    tile.className = tileClass(pos);
    tile.setAttribute("aria-label", (row + 1) + ". satır, " + (col + 1) + ". sütun, " + (petName(n) || "boş"));
    tile.replaceChildren();
    if (Tahta.bubbleAt(state,i)) {
      const b=state.bubble;
      tile.classList.add("bubbleTile");
      tile.setAttribute("aria-label",petName(b.animal,true)+" baloncuğu, "+Tahta.bubblePrice(b.animal)+" elmas");
      const orb=document.createElement("span"), clock=document.createElement("span");
      orb.className="copyOrb";
      orb.append(pet(b.animal));
      clock.className="bubbleClock";
      tile.append(orb,clock);
    } else if (Tahta.working(state,i)) {
      const job = jobs.find(j=>j.pos===pos && (j.producing || j.merged));
      tile.classList.add("incubator");
      if (job.prismatic) tile.classList.add("prismaticInc");
      else if (job.triple) tile.classList.add("tripleInc");
      const clock = document.createElement("span");
      clock.className = "hybridTime";
      clock.dataset.slot = job.slot;
      let doneRays = null;
      if (job.merged && !job.producing) {
        const need = job.prismatic ? 4 : 3;
        tile.classList.add("waiting");
        tile.setAttribute("aria-label", job.name + " ara ürün, sıradaki hayvanı sürükle");
        clock.textContent = job.merged.length + "/" + need;
      } else {
        tile.setAttribute("aria-label", job.name + " hazırlanıyor");
        if (hybridReady(job)) {
          tile.classList.add("done");
          clock.textContent = "Teslim et";
          doneRays = document.createElement("span");
          doneRays.className = "doneRays";
          doneRays.setAttribute("aria-hidden", "true");
        }
      }
      tile.append(hybridPet(job, Boolean(job.merged && !job.producing)), clock, ...(doneRays ? [doneRays] : []));
    } else if (Tahta.lockedAt(state, i)) {
      const lock = Tahta.lockedAt(state, i);
      const visible = Tahta.lockedVisible(state, i);
      tile.classList.add("lockedTile");
      if (visible) {
        tile.setAttribute("aria-label", petName(lock) + ", kilitli. Açmak için eşini sürükle.");
        tile.append(pet(lock));
        const lockDot = document.createElement("span");
        lockDot.className = "tileLockDot";
        lockDot.setAttribute("aria-hidden", "true");
        lockDot.innerHTML = SVG_LOCK;
        tile.append(lockDot);
      } else {
        tile.classList.add("hiddenTile");
        tile.setAttribute("aria-label", "Kapalı kare. Önce yanındaki kilitli kareyi aç.");
        const paw = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        paw.setAttribute("class", "hiddenPaw");
        paw.setAttribute("aria-hidden", "true");
        paw.setAttribute("viewBox", "0 0 48 46");
        const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
        use.setAttribute("href", "#pati");
        paw.append(use);
        tile.append(paw);
      }
    } else if (n) {
      if (partner) tile.classList.add("partner");
      tile.classList.add("occupied");
      if (Tahta.isCatItem(n) || Tahta.isDogItem(n) || Tahta.isMouseItem(n) || Tahta.isRabbitItem(n) || Tahta.isEnergy(n) || Tahta.isGem(n) ||
          n === Tahta.energyChest || n === Tahta.gemChest || n === Tahta.storageBox || n === Tahta.basketUpgrader) {
        tile.classList.add("itemTile");
      }
      if (Tahta.levelOf(n) === 1) tile.classList.add("sleepy");
      tile.append(pet(n));
      if (n === Tahta.basketUpgrader) {
        tile.classList.add("toolDrag");
        addToolHint(tile, "drag", SVG_DRAG);
      } else if (n === Tahta.storageBox) {
        tile.classList.add("toolTap");
        addToolHint(tile, "store", SVG_STORE);
      } else if (n === Tahta.energyChest || n === Tahta.gemChest || Tahta.isEnergy(n) || Tahta.isGem(n)) {
        tile.classList.add("toolTap");
        addToolHint(tile, "tap", SVG_TAP);
      }
      const isMaxed = n === Tahta.energyMax || Tahta.gemMax === n ||
        (!Tahta.isEnergy(n) && !Tahta.isGem(n) && Tahta.levelOf(n) === Tahta.maxLevelOf(n));
      if (isMaxed) {
        const tag = document.createElement("span");
        tag.className = "maxTag";
        tag.textContent = "MAX";
        tile.append(tag);
      }
    } else if ([10, 18, 25, 33, 40, 45, 52].includes(pos)) {
      tile.innerHTML = '<svg class="print" aria-hidden="true" viewBox="0 0 48 46"><use href="#pati"/></svg>';
    }
  }
  $("hint").hidden = !firstLayout;
  drawOrders();
  refreshEnergy();
}

function burst(i, theme = "gold", ring = false) {
  const tile = tiles[i];
  if (!tile) return;
  const isSpecial = ring || theme !== "gold";
  const x = tile.offsetLeft + tile.offsetWidth * .5, y = tile.offsetTop + tile.offsetHeight * .5;
  const flash = document.createElement("span");
  flash.className = "mergeFlash";
  flash.setAttribute("aria-hidden", "true");
  flash.style.left = x + "px";
  flash.style.top = y + "px";
  board.append(flash);
  const fAnim = flash.animate([
    { transform: "translate(-50%,-50%) scale(.48)", opacity: isSpecial ? .8 : .56 },
    { transform: "translate(-50%,-50%) scale(" + (isSpecial ? 1.35 : 1.15) + ")", opacity: 0 }
  ], { duration: isSpecial ? 280 : 190, easing: "ease-out" });
  fAnim.onfinish = fAnim.oncancel = () => flash.remove();
  if (ring) {
    const r = document.createElement("span");
    r.className = "mergeRing " + theme;
    r.setAttribute("aria-hidden", "true");
    r.style.left = x + "px";
    r.style.top = y + "px";
    board.append(r);
    const rAnim = r.animate([
      { transform: "translate(-50%,-50%) scale(.42)", opacity: .92 },
      { transform: "translate(-50%,-50%) scale(1.75)", opacity: 0 }
    ], { duration: 300, easing: "ease-out" });
    rAnim.onfinish = rAnim.oncancel = () => r.remove();
  }
  const glyph = theme === "combo" ? "♥" : "✦";
  const count = isSpecial ? (theme === "prismatic" ? 9 : theme === "triple" ? 8 : 7) : 5;
  const dist = isSpecial ? 11.5 : 8.8;
  const dur = isSpecial ? 300 : 220;
  for (let j = 0; j < count; j++) {
    while (activeSparks.length >= MAX_SPARKS) activeSparks.shift()?.remove();
    const a = j * Math.PI * 2 / count + (isSpecial ? 0 : .3);
    const star = document.createElement("span");
    star.className = "spark " + theme;
    star.textContent = glyph;
    star.setAttribute("aria-hidden", "true");
    star.style.left = x + "px";
    star.style.top = y + "px";
    board.append(star);
    activeSparks.push(star);
    const sAnim = star.animate([
      { transform: "translate(-50%,-50%) scale(.45)", opacity: .95 },
      { transform: "translate(" + (Math.cos(a) * dist * .72 - 2).toFixed(2) + "cqw," + (Math.sin(a) * dist * .72 - 2).toFixed(2) + "cqw) scale(1.02)", opacity: 1, offset: .55 },
      { transform: "translate(" + (Math.cos(a) * dist - 2).toFixed(2) + "cqw," + (Math.sin(a) * dist - 2).toFixed(2) + "cqw) scale(.25)", opacity: 0 }
    ], { duration: dur, easing: "ease-out" });
    const clean = () => {
      star.remove();
      const idx = activeSparks.indexOf(star);
      if (idx >= 0) activeSparks.splice(idx, 1);
    };
    sAnim.onfinish = sAnim.oncancel = clean;
  }
}

const SVG_UP = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M8 13V3M3.5 7.5 8 3l4.5 4.5"/></svg>';
const SVG_STAR = '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 1.5l1.95 4.1 4.55.62-3.32 3.18.81 4.52L8 11.75l-3.99 2.17.81-4.52L1.5 6.22l4.55-.62L8 1.5z"/></svg>';
const SVG_LOCK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="7.5" width="9" height="6.2" rx="1.4" fill="currentColor" fill-opacity=".22"/><path d="M5.5 7.5V5.5a2.5 2.5 0 0 1 5 0v2"/></svg>';
const SVG_UNLOCK = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="7.5" width="9" height="6" rx="1.4"/><path d="M5.5 7.5V5.2a2.5 2.5 0 0 1 4.8-.9"/></svg>';
const SVG_DRAG = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 11.5L11.5 4.5M6.5 4.5h5v5"/></svg>';
const SVG_TAP = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="2.2" fill="currentColor"/><path d="M8 2.2v1.6M8 12.2v1.6M2.2 8h1.6M12.2 8h1.6"/></svg>';
const SVG_STORE = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.8" y="5" width="10.4" height="8" rx="1.6"/><path d="M2.8 8h10.4M6.5 10.4h3"/></svg>';
const allRecipeMap = new Map(Tahta.recipes.map(r => [r.id, r]));

function addTileBadge(el, cls, svg) {
  const b = document.createElement("span");
  b.className = "tileStateBadge " + cls;
  b.setAttribute("aria-hidden", "true");
  b.innerHTML = svg;
  el.append(b);
}

function addToolHint(el, cls, svg) {
  const b = document.createElement("span");
  b.className = "toolHint " + cls;
  b.setAttribute("aria-hidden", "true");
  b.innerHTML = svg;
  el.append(b);
}

function clearMatchMarkers() {
  board.classList.remove("hasSelection");
  for (const t of [...tiles, ...baskets]) {
    t.classList.remove("compatible", "mark", "target", "source", "bad", "mergeMate", "recipeMate", "recipePink", "recipePurple", "recipeGold", "recipePrismatic");
    for (const b of t.querySelectorAll(".tileStateBadge")) b.remove();
  }
  for (const b of board.querySelectorAll(".tileStateBadge")) b.remove();
}

function showMatches(from) {
  for (const t of [...tiles, ...baskets]) {
    t.classList.remove("compatible", "mergeMate", "recipeMate", "recipePink", "recipePurple", "recipeGold", "recipePrismatic");
    for (const b of t.querySelectorAll(".tileStateBadge")) b.remove();
  }
  for (const b of board.querySelectorAll(".tileStateBadge")) b.remove();
  if (isBasket(from) || Tahta.bubbleAt(state, from)) { board.classList.remove("hasSelection"); return; }
  board.classList.add("hasSelection");
  const src = state.cells[from];
  if (src === Tahta.basketUpgrader) {
    for (const b of baskets) {
      if (!b.hidden && Tahta.useBasketUpgrader(state, from, basketKind(b))) {
        b.classList.add("compatible", "mergeMate");
        addTileBadge(b, "merge", SVG_UP);
      }
    }
    return;
  }
  const activeJobs = Tahta.jobs(state);
  state.cells.forEach((n, i) => {
    const lock = Tahta.lockedAt(state, i);
    const isWorking = Tahta.working(state, i);
    if ((!n && !lock && !isWorking) || !Tahta.move(state, from, i)) return;
    const tile = tiles[i];
    tile.classList.add("compatible");
    if (lock && Tahta.lockedVisible(state, i)) {
      addTileBadge(tile, "unlock", SVG_UNLOCK);
      return;
    }
    if (n && n === src) {
      tile.classList.add("mergeMate");
      addTileBadge(tile, "merge", SVG_UP);
      return;
    }
    const targetPos = Tahta.position(state, i);
    const matchJob = activeJobs.find(j => {
      const r = allRecipeMap.get(j.id);
      if (!r) return false;
      const ps = Tahta.parents(r);
      if (isWorking && j.merged && j.pos === targetPos && (r.triple || r.prismatic)) {
        return ps.includes(src) && !j.merged.includes(src);
      }
      if (!n) return false;
      return ps.includes(src) && ps.includes(n);
    });
    if (matchJob) {
      const r = allRecipeMap.get(matchJob.id);
      const cls = r.prismatic ? "recipePrismatic" : r.triple ? "recipeGold" : r.item ? "recipePink" : "recipePurple";
      const bCls = r.prismatic ? "prismatic" : r.triple ? "gold" : r.item ? "pink" : "purple";
      tile.classList.add("recipeMate", cls);
      addTileBadge(tile, bCls, SVG_STAR);
      return;
    }
    tile.classList.add("mergeMate");
    addTileBadge(tile, "merge", SVG_UP);
  });
}

let hintTimer = null, hintStopTimer = null, hintPair = [], lastHintAt = 0;
function stopHint() {
  clearTimeout(hintStopTimer);
  for (const el of hintPair) {
    el.classList.remove("hintPulse");
    el.style.removeProperty("--hx");
    el.style.removeProperty("--hy");
    el.style.removeProperty("--hrot");
  }
  hintPair = [];
}

function findSmartHintPair() {
  if (panel || drag || state.hints === false) return null;
  const cells = state.cells;
  const isSpecialFixed = n => !n || n === Tahta.townHall || n === Tahta.storageBox ||
    n === Tahta.basketUpgrader || n === Tahta.energyChest || n === Tahta.gemChest;
  const isMaxed = n => n === Tahta.energyMax || n === Tahta.gemMax ||
    (!Tahta.isEnergy(n) && !Tahta.isGem(n) && Tahta.levelOf(n) >= Tahta.maxLevelOf(n));
  const nextOf = n => Tahta.nextPiece(n);
  const speciesOf = n => Tahta.isEnergy(n) ? "e" : Tahta.isGem(n) ? "g" :
    Tahta.isRabbitItem(n) ? "ri" : Tahta.isMouseItem(n) ? "mi" : Tahta.isDogItem(n) ? "di" : Tahta.isCatItem(n) ? "ci" :
    Tahta.isRabbit(n) ? "r" : Tahta.isMouse(n) ? "m" : n < 0 ? "d" : "c";

  // Aktif siparişlerde doğrudan hazır gereken malzemeleri koru
  const protectedNeed = new Map();
  const addProtect = (val, cnt = 1) => protectedNeed.set(val, (protectedNeed.get(val) ?? 0) + cnt);
  const normalOrders = [];
  for (let s = 0; s < Tahta.orderCount; s++) {
    const o = Tahta.order(state, s);
    if (o && o.kind !== "hybrid") {
      normalOrders.push(o);
      addProtect(o.animal, o.amount ?? 1);
    }
  }
  const activeJobs = Tahta.jobs(state).map(j => Tahta.hybridOrder(state, j)).filter(Boolean);
  for (const j of activeJobs) {
    if (j.producing) continue;
    for (const p of [j.parentA, j.parentB, j.parentC, j.parentD].filter(Boolean)) {
      if (!j.merged || !j.merged.includes(p)) addProtect(p, 1);
    }
  }

  // Öncelik 1: Aktif özel siparişi tamamlayabilecek parçalar
  for (const j of activeJobs) {
    if (j.producing) continue;
    if ((j.triple || j.prismatic) && j.merged) {
      const missing = [j.parentA, j.parentB, j.parentC, j.parentD].filter(Boolean).find(p => !j.merged.includes(p));
      const a = cells.indexOf(missing);
      const b = cells.findIndex((_, idx) => Tahta.position(state, idx) === j.pos);
      if (a >= 0 && b >= 0 && Tahta.move(state, a, b)) return [a, b];
    } else {
      const a = cells.indexOf(j.parentA), b = cells.indexOf(j.parentB);
      if (a >= 0 && b >= 0 && (!(j.triple || j.prismatic) || cells.includes(j.parentC)) && (!j.prismatic || cells.includes(j.parentD)) && Tahta.move(state, a, b)) return [a, b];
    }
  }

  // Eş parça gruplarını topla (geçersiz ve korunanları ele)
  const groups = new Map();
  for (let i = 0; i < cells.length; i++) {
    const n = cells[i];
    if (isSpecialFixed(n) || isMaxed(n) || Tahta.working(state, i) || Tahta.lockedAt(state, i)) continue;
    if (!groups.has(n)) groups.set(n, []);
    groups.get(n).push(i);
  }
  const safePairs = [];
  for (const [n, idxs] of groups.entries()) {
    if (idxs.length < 2) continue;
    const keep = protectedNeed.get(n) ?? 0;
    if (idxs.length - 2 < keep) continue;
    if (!Tahta.move(state, idxs[0], idxs[1])) continue;
    safePairs.push({ n, a: idxs[0], b: idxs[1], count: idxs.length });
  }
  if (!safePairs.length) return null;

  // Öncelik 2: Normal siparişte gereken ürünü doğrudan oluşturabilecek eş parçalar
  const normalTargets = new Set(normalOrders.filter(o => !o.ready).map(o => o.animal));
  const p2 = safePairs.find(p => normalTargets.has(nextOf(p.n)));
  if (p2) return [p2.a, p2.b];

  // Öncelik 3: Aktif siparişlerin (normal veya özel) üretimine katkı sağlayacak eş parçalar
  const neededSpecs = [];
  for (const o of normalOrders) if (!o.ready) neededSpecs.push({ sp: speciesOf(o.animal), lv: Tahta.levelOf(o.animal) });
  for (const j of activeJobs) {
    if (j.producing) continue;
    for (const p of [j.parentA, j.parentB, j.parentC, j.parentD].filter(Boolean)) {
      if (!cells.includes(p)) neededSpecs.push({ sp: speciesOf(p), lv: Tahta.levelOf(p) });
    }
  }
  const p3 = safePairs.find(p => {
    const sp = speciesOf(p.n), lv = Tahta.levelOf(p.n);
    return neededSpecs.some(t => t.sp === sp && lv < t.lv);
  });
  if (p3) return [p3.a, p3.b];

  // Öncelik 4: Tahtada en fazla birikmiş aynı seviyedeki iki parça
  safePairs.sort((x, y) => y.count - x.count || Tahta.levelOf(x.n) - Tahta.levelOf(y.n));
  return [safePairs[0].a, safePairs[0].b];
}

function triggerSmartHint() {
  stopHint();
  if (panel || drag || state.hints === false || document.hidden || (guideLayer && !guideLayer.hidden)) return;
  const pair = findSmartHintPair();
  if (!pair) return;
  const [i, j] = pair;
  const t1 = tiles[i], t2 = tiles[j];
  if (!t1 || !t2) return;
  const p1 = Tahta.position(state, i), p2 = Tahta.position(state, j);
  const dx = (p2 % Tahta.columns) - (p1 % Tahta.columns);
  const dy = Math.floor(p2 / Tahta.columns) - Math.floor(p1 / Tahta.columns);
  const dist = Math.hypot(dx, dy) || 1;
  const ux = (dx / dist) * 9, uy = (dy / dist) * 9;
  t1.style.setProperty("--hx", ux.toFixed(1) + "%");
  t1.style.setProperty("--hy", uy.toFixed(1) + "%");
  t1.style.setProperty("--hrot", (dx >= 0 ? 5 : -5) + "deg");
  t2.style.setProperty("--hx", (-ux).toFixed(1) + "%");
  t2.style.setProperty("--hy", (-uy).toFixed(1) + "%");
  t2.style.setProperty("--hrot", (dx >= 0 ? -5 : 5) + "deg");
  t1.classList.add("hintPulse");
  t2.classList.add("hintPulse");
  hintPair = [t1, t2];
  lastHintAt = Date.now();
  hintStopTimer = setTimeout(() => {
    stopHint();
    resetIdleHint(8000);
  }, 1050);
}

function resetIdleHint(delay = 6000) {
  stopHint();
  clearTimeout(hintTimer);
  if (panel || drag || state.hints === false) return;
  const wait = Math.max(delay, lastHintAt ? 8000 - (Date.now() - lastHintAt) : delay);
  hintTimer = setTimeout(triggerSmartHint, wait);
}
window.addEventListener("pointerdown", () => resetIdleHint(6000), { passive: true });

// Tahtadaki hayvanlar için hafif, senkronize olmayan idle animasyonları (en fazla 3 aynı anda)
const activeIdles = new Set();
function tickAnimalIdle() {
  if (!panel && !drag && !document.hidden && activeIdles.size < 3) {
    const candidates = [];
    for (let i = 0; i < state.cells.length; i++) {
      const n = state.cells[i];
      if (!n || Tahta.levelOf(n) <= 1 || Tahta.isCatItem(n) || Tahta.isDogItem(n) || Tahta.isMouseItem(n) || Tahta.isRabbitItem(n) ||
          Tahta.isEnergy(n) || Tahta.isGem(n) || n === Tahta.townHall || n === Tahta.storageBox ||
          n === Tahta.basketUpgrader || n === Tahta.energyChest || n === Tahta.gemChest) continue;
      const t = tiles[i];
      if (!t || activeIdles.has(t) || t.classList.contains("mark") || t.classList.contains("source") ||
          t.classList.contains("hintPulse") || t.classList.contains("match")) continue;
      candidates.push(t);
    }
    if (candidates.length) {
      const t = candidates[Math.floor(Math.random() * candidates.length)];
      const cls = Math.random() < 0.25 ? "idleHop" : (Math.random() < 0.5 ? "idleTiltL" : "idleTiltR");
      const dur = cls === "idleHop" ? 560 : 1200;
      activeIdles.add(t);
      t.classList.add(cls);
      setTimeout(() => { t.classList.remove(cls); activeIdles.delete(t); }, dur);
    }
  }
  setTimeout(tickAnimalIdle, 1300 + Math.floor(Math.random() * 1400));
}
setTimeout(tickAnimalIdle, 1800);

function flyReward(fromEl, targetEl, type, count = 6) {
  if (!fromEl || !targetEl) return;
  const ar = app.getBoundingClientRect();
  const fr = fromEl.getBoundingClientRect();
  const tr = targetEl.getBoundingClientRect();
  if (!fr.width || !tr.width) return;
  const sx = fr.left + fr.width * .5 - ar.left;
  const sy = fr.top + fr.height * .5 - ar.top;
  const ex = tr.left + tr.width * .5 - ar.left;
  const ey = tr.top + tr.height * .5 - ar.top;
  const actualCount = type === "coin" ? Math.min(5, count) : count;
  const baseArc = type === "paw" ? -52 : (type === "coin" ? -18 : -26);
  const laneOffset = type === "paw" ? -26 : (type === "coin" ? 12 : 0);
  const flightDur = type === "paw" ? 480 : 360;
  const sc0 = type === "paw" ? .7 : .62;
  const sc1 = type === "paw" ? 1.22 : 1.08;
  const sc2 = type === "paw" ? .85 : .78;
  for (let k = 0; k < actualCount; k++) {
    while (activeFlies.length >= MAX_FLY) activeFlies.shift()?.remove();
    const el = document.createElement("span");
    el.className = "flyIco " + type;
    el.setAttribute("aria-hidden", "true");
    if (type === "paw") el.innerHTML = '<svg viewBox="0 0 48 46"><use href="#pati"/></svg>';
    const fan = actualCount > 1 ? (k / (actualCount - 1) - .5) * 14 : 0;
    const ox = sx + fan, oy = sy + (k % 2 === 0 ? -4 : 4);
    const cx = (ox + ex) * .5 + laneOffset + fan * .35;
    const cy = Math.min(oy, ey) + baseArc;
    const mx = .25 * ox + .5 * cx + .25 * ex;
    const my = .25 * oy + .5 * cy + .25 * ey;
    app.append(el);
    activeFlies.push(el);
    const anim = el.animate([
      { transform: "translate3d(" + ox.toFixed(1) + "px," + oy.toFixed(1) + "px,0) scale(" + sc0 + ")", opacity: .96 },
      { transform: "translate3d(" + mx.toFixed(1) + "px," + my.toFixed(1) + "px,0) scale(" + sc1 + ")", opacity: 1, offset: .5 },
      { transform: "translate3d(" + ex.toFixed(1) + "px," + ey.toFixed(1) + "px,0) scale(" + sc2 + ")", opacity: .92 }
    ], { duration: flightDur, delay: k * 28, easing: "cubic-bezier(.25,.7,.35,1)", fill: "both" });
    const clean = (finished) => {
      el.remove();
      const idx = activeFlies.indexOf(el);
      if (idx >= 0) activeFlies.splice(idx, 1);
      if (finished) pulsePill(targetEl);
    };
    anim.onfinish = () => clean(true);
    anim.oncancel = () => clean(false);
  }
}

function animateCounter(el, fromVal, toVal, isPlain = false) {
  if (!el || toVal <= fromVal) return;
  const prevRaf = counterRafs.get(el);
  if (prevRaf) { cancelAnimationFrame(prevRaf); counterRafs.delete(el); }
  const startVal = fromVal;
  const start = performance.now(), dur = 320;
  const step = now => {
    const live = el === $("coins") ? state.coins : el === $("gems") ? state.gems : el === $("energyCount") ? state.energy : toVal;
    if (live !== toVal) { syncCounter(el, live, isPlain); return; }
    const t = Math.min(1, (now - start) / dur);
    const cur = Math.round(startVal + (toVal - startVal) * (1 - (1 - t) * (1 - t)));
    el.textContent = isPlain ? String(cur) : fmtNum(cur);
    counterVals.set(el, cur);
    if (t < 1) counterRafs.set(el, requestAnimationFrame(step));
    else counterRafs.delete(el);
  };
  counterRafs.set(el, requestAnimationFrame(step));
}

let skipPop = null;
function closeSkipPop() { if (skipPop) { skipPop.remove(); skipPop = null; } }
function showSkipPop(i, order) {
  closeSkipPop();
  if (!order?.producing || order.endsAt <= Date.now()) return;
  const cost = Tahta.skipCost(order);
  const tile = tiles[i];
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "skipPop" + (state.gems < cost ? " poor" : "");
  btn.innerHTML = '<i class="colRico gem" aria-hidden="true"></i><b>' + cost + '</b><span>Atla</span>';
  const cx = tile.offsetLeft + tile.offsetWidth * 0.5;
  const bottom = tile.offsetTop + tile.offsetHeight + 4;
  const placeAbove = bottom + 40 > board.offsetHeight;
  btn.style.left = Math.max(48, Math.min(board.offsetWidth - 48, cx)) + "px";
  btn.style.top = (placeAbove ? tile.offsetTop - 4 : bottom) + "px";
  if (placeAbove) btn.classList.add("above");
  btn.addEventListener("pointerdown", e => e.stopPropagation());
  btn.addEventListener("click", e => {
    e.stopPropagation();
    const cur = Tahta.jobs(state).find(j => j.slot === order.slot);
    if (!cur || cur.endsAt <= Date.now()) { closeSkipPop(); return draw(); }
    const c = Tahta.skipCost(cur);
    if (state.gems < c) return toast(c + " elmas gerekiyor.");
    const next = Tahta.skipHybrid(state, order.slot);
    if (!next) return;
    closeSkipPop();
    commit(next);
    draw();
    chime(523, 659, 784, 1046);
    toast(order.name + " hazır!");
  });
  board.append(btn);
  skipPop = btn;
}

function deselect() {
  selected = null;
  clearToolState();
  closeSkipPop();
  clearMatchMarkers();
  updateGuide();
}

function isBasket(i) { return i >= state.cells.length && i <= Tahta.size; }
function piece(i) { return isBasket(i) ? baskets[Tahta.size - i] : tiles[i]; }
function basketKind(btn) { return btn === $("rabbitSpawn") ? "rabbit" : btn === $("mouseSpawn") ? "mouse" : btn === $("dogSpawn") ? "dog" : "cat"; }
function tryMove(from,to) {
  if (!isBasket(from) && state.cells[from] === Tahta.basketUpgrader && isBasket(to)) {
    return Tahta.useBasketUpgrader(state, from, basketKind(piece(to)));
  }
  return isBasket(from) ? Tahta.moveBasket(state, to, basketKind(piece(from))) : Tahta.move(state, from, to);
}

function tap(i) {
  if (Tahta.bubbleAt(state,i)) return openPanel("bubble");
  if (Tahta.working(state,i)) {
    const order = Tahta.hybridOrder(state,Tahta.jobs(state).find(j=>j.pos===Tahta.position(state,i)));
    if (hybridReady(order)) return collect(order.slot);
    if (order?.producing) return showSkipPop(i, order);
    return;
  }
  if (Tahta.lockedAt(state, i)) {
    if (!Tahta.lockedVisible(state, i)) return toast("Önce yanındaki kilitli kareyi aç.");
    if (selected !== null) return drop(selected, i);
    return toast("Kilidi açmak için " + petName(Tahta.lockedAt(state, i), true) + " sürükle.");
  }
  if (isBasket(i)) {
    if (!state.tutorial.done && state.tutorial.step===6 && piece(i)===$("spawn")) return bringPet(piece(i),i);
    if (selected !== null && !isBasket(selected) && state.cells[selected] === Tahta.basketUpgrader) return drop(selected, i);
    if (selected === i) return bringPet(piece(i), i);
    deselect();
    selected = i;
    piece(i).classList.add("mark");
    updateGuide();
    return;
  }
  function animateChestOpen(fromIdx, toIdx, itemVal, kind, isLast) {
    const fromTile = tiles[fromIdx], toTile = tiles[toIdx];
    if (!fromTile || !toTile) return;
    const fr = fromTile.getBoundingClientRect(), tr = toTile.getBoundingClientRect();
    if (!isLast) {
      fromTile.classList.remove("chestShake");
      void fromTile.offsetWidth;
      fromTile.classList.add("chestShake");
      setTimeout(() => fromTile.classList.remove("chestShake"), 210);
    }
    const cx = fr.left + fr.width / 2, cy = fr.top + fr.height / 2;
    const tx = tr.left + tr.width / 2, ty = tr.top + tr.height / 2;
    const targetPet = toTile.querySelector(".pet");
    if (targetPet) targetPet.style.opacity = "0";
    const fly = document.createElement("div");
    fly.className = "chestDrop";
    fly.style.width = tr.width + "px";
    fly.style.height = tr.height + "px";
    fly.style.left = (cx - tr.width / 2) + "px";
    fly.style.top = (cy - tr.height / 2) + "px";
    fly.append(pet(itemVal));
    document.body.append(fly);
    const dx = tx - cx, dy = ty - cy;
    const anim = fly.animate([
      { transform: "translate(0, 0) scale(.55)", opacity: .9 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 38}px) scale(1.16)`, opacity: 1, offset: .52 },
      { transform: `translate(${dx}px, ${dy}px) scale(1)`, opacity: 1 }
    ], { duration: 240, easing: "cubic-bezier(.22,.68,.36,1)" });
    anim.onfinish = () => {
      fly.remove();
      if (targetPet) targetPet.style.opacity = "";
      toTile.classList.remove("settled");
      void toTile.offsetWidth;
      toTile.classList.add("settled");
    };
    const count = isLast ? 10 : 5;
    if (isLast) {
      const flash = document.createElement("div");
      flash.className = "chestFlash " + kind;
      flash.style.left = cx + "px";
      flash.style.top = cy + "px";
      document.body.append(flash);
      setTimeout(() => flash.remove(), 380);
    }
    for (let k = 0; k < count; k++) {
      const sp = document.createElement("span");
      sp.className = "chestStar " + kind;
      sp.textContent = "✦";
      sp.style.left = cx + "px";
      sp.style.top = cy + "px";
      const ang = (Math.PI * 2 * k) / count + (Math.random() - .5) * .35;
      const dist = (isLast ? 34 : 20) + Math.random() * 18;
      sp.style.setProperty("--sx", Math.round(Math.cos(ang) * dist) + "px");
      sp.style.setProperty("--sy", Math.round(Math.sin(ang) * dist) + "px");
      document.body.append(sp);
      setTimeout(() => sp.remove(), 390);
    }
  }
  if (state.cells[i] === Tahta.energyChest) {
    if (selected === i) {
      const res = Tahta.openEnergyChest(state, i);
      if (!res || !res.placed.length) return toast("Tahtada boş yer yok.");
      const keep = res.left > 0 ? i : null;
      const dropIdx = res.placed[0];
      const dropVal = res.state.cells[dropIdx];
      deselect();
      commit(res.state);
      draw();
      if (keep !== null) {
        selected = keep;
        tiles[keep]?.classList.add("mark");
        updateGuide();
      }
      animateChestOpen(i, dropIdx, dropVal, "energy", res.left <= 0);
      if (res.left <= 0) chime(523, 659, 784, 1046);
      else chime(587, 880);
      return;
    }
    deselect();
    selected = i;
    tiles[i].classList.add("mark");
    updateGuide();
    return;
  }
  if (Tahta.isEnergy(state.cells[i])) {
    if (selected === i) {
      const prevE = state.energy;
      const res = Tahta.collectEnergyItem(state, i);
      if (!res) return;
      deselect();
      commit(res.state);
      draw();
      burst(i);
      flyReward(tiles[i], $("energyCount"), "energy", 5);
      animateCounter($("energyCount"), prevE, state.energy, true);
      chime(659, 880, 1046);
      return;
    }
    if (selected !== null && !isBasket(selected) && state.cells[selected] === state.cells[i] && state.cells[i] < Tahta.energyMax) {
      return drop(selected, i);
    }
    deselect();
    selected = i;
    showMatches(i);
    tiles[i].classList.add("mark");
    updateGuide();
    return;
  }
  if (state.cells[i] === Tahta.gemChest) {
    if (selected === i) {
      const res = Tahta.openGemChest(state, i);
      if (!res || !res.placed.length) return toast("Tahtada boş yer yok.");
      const keep = res.left > 0 ? i : null;
      const dropIdx = res.placed[0];
      const dropVal = res.state.cells[dropIdx];
      deselect();
      commit(res.state);
      draw();
      if (keep !== null) {
        selected = keep;
        tiles[keep]?.classList.add("mark");
        updateGuide();
      }
      animateChestOpen(i, dropIdx, dropVal, "gem", res.left <= 0);
      if (res.left <= 0) chime(659, 880, 1175, 1568);
      else chime(784, 1175);
      return;
    }
    deselect();
    selected = i;
    tiles[i].classList.add("mark");
    updateGuide();
    return;
  }
  if (Tahta.isGem(state.cells[i])) {
    if (selected === i) {
      const prevG = state.gems;
      const res = Tahta.collectGemItem(state, i);
      if (!res) return;
      deselect();
      commit(res.state);
      draw();
      burst(i);
      flyReward(tiles[i], $("gems"), "gem", 5);
      animateCounter($("gems"), prevG, state.gems);
      chime(659, 880, 1046);
      return;
    }
    if (selected !== null && !isBasket(selected) && state.cells[selected] === state.cells[i] && state.cells[i] < Tahta.gemMax) {
      return drop(selected, i);
    }
    deselect();
    selected = i;
    showMatches(i);
    tiles[i].classList.add("mark");
    updateGuide();
    return;
  }
  if (state.cells[i] === Tahta.townHall) {
    if (selected === i) {
      cancelDrag();
      deselect();
      openTown();
      return;
    }
    deselect();
    selected = i;
    tiles[i].classList.add("mark");
    updateGuide();
    return;
  }
  if (state.cells[i] === Tahta.storageBox) {
    if (selected === i) {
      deselect();
      return openPanel("storage");
    }
    if (selected !== null && !isBasket(selected) && selected !== i && state.cells[selected] !== Tahta.townHall && state.cells[selected] !== Tahta.basketUpgrader) return drop(selected, i);
    deselect();
    selected = i;
    tiles[i].classList.add("mark");
    updateGuide();
    return;
  }
  if (selected === null) {
    if (!state.cells[i]) return;
    deselect();
    selected = i;
    showMatches(i);
    tiles[i].classList.add("mark");
    updateGuide();
  } else drop(selected, i);
}

function drop(from, to) {
  deselect();
  const isUpgrading = !isBasket(from) && state.cells[from] === Tahta.basketUpgrader && isBasket(to);
  const upgKind = isUpgrading ? basketKind(piece(to)) : null;
  const prevLv = isUpgrading ? (state.basketLevels?.[upgKind] ?? 1) : 0;
  const next = tryMove(from, to);
  if (!next) {
    if (isUpgrading) {
      const reason = Tahta.basketUpgradeBlockReason(state, upgKind);
      if (reason) toast(reason, 3600);
    }
    return;
  }
  if (isUpgrading) {
    const newLv = next.basketLevels?.[upgKind] ?? (prevLv + 1);
    const evolved = Tahta.basketStage(newLv) > Tahta.basketStage(prevLv);
    commit(next);
    draw();
    animateBasketUpgrade(piece(to), evolved);
    if (evolved) {
      chime(523, 659, 784, 1046);
      toast("Sepetin gelişti! (Lv." + newLv + ")", 2800);
    } else {
      chime(587, 880);
      toast("Sepet Lv." + newLv + " oldu!", 2000);
    }
    return;
  }
  const target = state.cells[to] || Tahta.lockedAt(state, to);
  const previous = state;
  const instant = Tahta.jobs(state).find(j=>!state.collection[j.id] && next.collection[j.id]);
  const completed = instant && Tahta.hybridOrder(state,instant);
  const discovery = next.discovered > state.discovered || next.dogDiscovered > state.dogDiscovered || (next.mouseDiscovered ?? 0) > (state.mouseDiscovered ?? 0) || (next.rabbitDiscovered ?? 0) > (state.rabbitDiscovered ?? 0);
  // Dolu eski tahtada ilk birleşim, sepet için ayrılan kareyi diziden çıkarabilir.
  const pos = Tahta.position(state, to);
  const basketAdded = next.dogBasket !== null && state.dogBasket === null;
  firstLayout = false;
  toast("");
  commit(Tahta.offerBubble(state,next,from,to),state.cells[from]===1 && target===1?"merge":null);
  draw();
  if (completed) {
    const cTheme = completed.prismatic ? "prismatic" : completed.triple ? "triple" : (completed.sheet === "ci" || completed.sheet === "di" || completed.sheet === "mi" || completed.sheet === "ri") ? "combo" : "hybrid";
    burst(to, cTheme, Boolean(completed.first));
    flyReward(tiles[to], $("coins"), "coin", 7);
    if (completed.countsForLevel) flyReward(tiles[to], $("level"), "paw", 1);
    celebrate(completed);
    showLevelUp(previous, completed);
    return;
  }
  const started = Tahta.jobs(state).find(j=>j.pos===pos && (j.merged || j.startedAt!==null));
  if (started && !isBasket(from) && (target || started.startedAt!==null)) {
    const startedOrd = Tahta.hybridOrder(state, started);
    const sTheme = startedOrd?.prismatic ? "prismatic" : startedOrd?.triple ? "triple" : (startedOrd?.sheet === "ci" || startedOrd?.sheet === "di" || startedOrd?.sheet === "mi" || startedOrd?.sheet === "ri") ? "combo" : "hybrid";
    burst(to, sTheme, Boolean(startedOrd?.first));
    chime(523,784,988);
    if (started.merged) toast(startedOrd?.prismatic && started.merged.length === 3 ? "Dördüncü hayvanı ekle." : "Üçüncü hayvanı ekle.");
    return;
  }
  if (!target) {
    const destIdx = state.cells.findIndex((_, i) => Tahta.position(state, i) === pos);
    if (destIdx >= 0 && tiles[destIdx]) tiles[destIdx].classList.add("settled");
    return;
  }
  const index = state.cells.findIndex((_, i) => Tahta.position(state, i) === pos);
  const dest = index < 0 ? from : index;
  tiles[dest].classList.add("match");
  burst(dest, "gold", discovery);
  const merged = state.cells[dest];
  if (Tahta.isCat(merged)) {
    meow(Tahta.levelOf(merged));
    if (discovery) chime(523, 659, 784, 1046);
  } else if (merged < 0) {
    woof(-merged);
    if (discovery) chime(523, 659, 784, 1046);
  } else if (Tahta.isMouse(merged)) {
    squeak(Tahta.levelOf(merged));
    if (discovery) chime(523, 659, 784, 1046);
  } else {
    chime(...(discovery ? [523, 659, 784, 1046] : [587, 784]));
  }
  if (discovery) {
    const animal = state.cells[dest];
    if (Tahta.levelOf(animal) === Tahta.maxLevelOf(animal)) openPanel("complete", animal);
    else celebrateAnimal(animal);
  } else if (basketAdded) toast("Mavi köpek sepeti bahçene geldi!");
}

function locate(x, y) {
  const cell = document.elementFromPoint(x, y)?.closest(".tile");
  return cell ? Number(cell.dataset.i) : -1;
}

function cancelDrag() {
  if (!drag) return;
  const { id, ghost } = drag;
  drag = null;
  if (board.hasPointerCapture(id)) board.releasePointerCapture(id);
  ghost?.remove();
  deselect();
}

board.addEventListener("pointerdown", e => {
  if (drag || panel || !e.isPrimary || e.button !== 0) return;
  const from = locate(e.clientX, e.clientY);
  if (from < 0) return;
  board.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, from, x: e.clientX, y: e.clientY };
});

board.addEventListener("pointermove", e => {
  if (!drag || drag.id !== e.pointerId || (!isBasket(drag.from) && !state.cells[drag.from] && !Tahta.working(state,drag.from))) return;
  const { from, x, y } = drag;
  if (!drag.ghost && Math.hypot(e.clientX - x, e.clientY - y) < 5) return;
  if (!drag.ghost) {
    // Ölçüleri DOM değişmeden bir kez al. Bırakırken gerçek hedef tekrar okunur.
    drag.rect = app.getBoundingClientRect();
    drag.bounds = Array.from(board.querySelectorAll(".tile:not([hidden])"), el =>
      ({i:Number(el.dataset.i), box:el.getBoundingClientRect()}));
    drag.width = piece(from).getBoundingClientRect().width * 1.12;
    deselect();
    showMatches(from);
    const ghost = drag.ghost = isBasket(from) ? piece(from).querySelector(".basketArt").cloneNode(true)
      : Tahta.working(state,from) ? piece(from).firstElementChild.cloneNode(true) : pet(state.cells[from]);
    ghost.classList.add("ghost");
    ghost.style.width = ghost.style.height = drag.width + "px";
    app.append(ghost);
    piece(from).classList.add("source");
    $("hint").hidden = true;
  }
  drag.cx = e.clientX;
  drag.cy = e.clientY;
  if (drag.frame) return;
  const current = drag;
  current.frame = requestAnimationFrame(() => {
    if (drag !== current) return;
    current.frame = null;
    const {rect, width, cx, cy, bounds, ghost} = current;
    ghost.style.transform = "translate3d(" + (cx-rect.left-width/2) + "px," + (cy-rect.top-width*.78) + "px,0)";
    const to = bounds.find(({box:r}) => cx>=r.left && cx<r.right && cy>=r.top && cy<r.bottom)?.i ?? -1;
    const sBtn = $("storage");
    if (sBtn) {
      const sr = sBtn.getBoundingClientRect();
      const overStorage = !isBasket(from) && !Tahta.working(state, from) && Tahta.storageUnlocked(state) &&
        cx >= sr.left && cx <= sr.right && cy >= sr.top && cy <= sr.bottom;
      sBtn.classList.toggle("target", overStorage);
    }
    if (current.target === to) return;
    if (current.target >= 0) piece(current.target).classList.remove("target", "bad");
    current.target = to;
    if (to >= 0 && to !== from) piece(to).classList.add(tryMove(from,to) ? "target" : "bad");
  });
});

board.addEventListener("pointerup", e => {
  if (drag?.id !== e.pointerId) return;
  const { from, ghost } = drag;
  const to = locate(e.clientX, e.clientY);
  const sBtn = $("storage");
  let overStorage = false;
  if (sBtn) {
    sBtn.classList.remove("target");
    const sr = sBtn.getBoundingClientRect();
    overStorage = !!ghost && !isBasket(from) && !Tahta.working(state, from) &&
      e.clientX >= sr.left && e.clientX <= sr.right && e.clientY >= sr.top && e.clientY <= sr.bottom;
  }
  drag = null;
  ghost?.remove();
  $("hint").hidden = !firstLayout;
  if (overStorage) {
    deselect();
    if (!Tahta.storageUnlocked(state)) return toast("Depo " + Tahta.storageLevel + ". seviyede açılır.");
    const next = Tahta.storeAnimal(state, from);
    if (!next) return toast((state.storage?.length ?? 0) >= (state.storageCap ?? 3) ? "Depo dolu! Kapasiteyi artırabilirsin." : "Bu öğe depolanamaz.");
    commit(next);
    draw();
    chime(587, 784);
    return;
  }
  if (ghost || (state.cells[from] && from !== to)) drop(from, to);
  else if (from === to) tap(to);
});

for (const event of ["pointercancel", "lostpointercapture"]) {
  board.addEventListener(event, e => {
    if (drag?.id === e.pointerId) {
      cancelDrag();
      $("hint").hidden = !firstLayout;
    }
  });
}
for (const event of ["blur", "resize", "pagehide"]) {
  window.addEventListener(event, () => {
    cancelDrag();
    $("hint").hidden = !firstLayout;
  });
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) { cancelDrag(); deselect(); }
  $("hint").hidden = !firstLayout;
  refreshEnergy();
  refreshProduction();
  const sBtn = $("storage");
  if (sBtn) {
    const unlocked = Tahta.storageUnlocked(state);
    sBtn.classList.toggle("lockedBtn", !unlocked);
    $("storageCount").textContent = unlocked ? ((state.storage?.length ?? 0) + "/" + (state.storageCap ?? 3)) : "Lv." + Tahta.storageLevel;
  }
});
window.addEventListener("pageshow", () => { scrollRailHome(); refreshEnergy(); });
window.addEventListener("pageshow", refreshProduction);

function animateBasketSpawn(basketEl, targetTile, born) {
  if (!basketEl || !targetTile || !born) return;
  const fr = basketEl.getBoundingClientRect();
  const tr = targetTile.getBoundingClientRect();
  if (!fr.width || !tr.width) { targetTile.classList.add("new"); return; }
  const sx = fr.left + fr.width * .5, sy = fr.top + fr.height * .45;
  const ex = tr.left + tr.width * .5, ey = tr.top + tr.height * .5;
  const peakY = Math.min(sy, ey) - Math.max(24, Math.hypot(ex - sx, ey - sy) * .28);
  const mx = (sx + ex) * .5;
  const fly = document.createElement("div");
  fly.className = "chestDrop";
  fly.style.width = tr.width + "px";
  fly.style.height = tr.height + "px";
  fly.style.left = "0px";
  fly.style.top = "0px";
  fly.style.marginLeft = (-tr.width * .5) + "px";
  fly.style.marginTop = (-tr.height * .5) + "px";
  fly.append(pet(born));
  document.body.append(fly);
  const petEl = targetTile.querySelector(".pet");
  if (petEl) petEl.style.opacity = "0";
  const anim = fly.animate([
    { transform: `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0) scale(.38)`, opacity: .9 },
    { transform: `translate3d(${mx.toFixed(1)}px,${peakY.toFixed(1)}px,0) scale(1.12)`, opacity: 1, offset: .52 },
    { transform: `translate3d(${ex.toFixed(1)}px,${ey.toFixed(1)}px,0) scale(1)`, opacity: 1 }
  ], { duration: 240, easing: "cubic-bezier(.22,.82,.32,1)", fill: "forwards" });
  const finish = () => {
    fly.remove();
    if (petEl) petEl.style.opacity = "";
    targetTile.classList.add("settled");
  };
  anim.onfinish = anim.oncancel = finish;
}

function bringPet(button, keepSelected = null) {
  if (panel || drag) return;
  deselect();
  const k = basketKind(button);
  const slot = Tahta.freeSlot(state, k);
  const next = Tahta.spawn(state, Date.now(), k);
  if (!next) {
    if (slot !== -1) return refreshEnergy();
    const pair = Tahta.pair(state);
    if (!pair) return openPanel("space");
    pair.forEach(i => tiles[i].classList.add("mark"));
    toast("Tahta dolu. İşaretli hayvanları birleştir.");
    return;
  }
  const born = next.cells[slot];
  toast("");
  firstLayout = false;
  commit(next,button===$("spawn")?"spawn":button===$("dogSpawn")?"dog":null);
  draw();
  if (keepSelected !== null) {
    selected = keepSelected;
    piece(keepSelected).classList.add("mark");
  }
  animateBasketSpawn(button, tiles[slot], born);
  button.classList.add("busy");
  if (k === "cat") meow(1);
  else if (k === "dog") woof(1);
  else if (k === "mouse") squeak(1);
  else chime(659, 880);
}

for (const button of baskets) {
  button.addEventListener("click", e => {
    if (!button.hidden && (e.detail === 0 || button.parentElement !== board)) bringPet(button);
  });
  button.addEventListener("animationend", () => button.classList.remove("busy"));
}

let shopTimer = null;
function closePanel() {
  clearTimeout(shopTimer);
  shopTimer = null;
  if (!panel) return;
  panel = null;
  const layer = $("layer");
  const returnFocus = previousFocus;
  previousFocus = null;
  layer.classList.add("closing");
  setTimeout(() => {
    if (!panel) {
      layer.classList.remove("closing");
      layer.hidden = true;
      app.querySelector("header").inert = false;
      app.querySelector(".play").inert = false;
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
    }
  }, 160);
  hideGuide();
  scheduleGuide(180);
}

let albumTab = "cats", albumScroll = 0;
function showCollection(add) {
  const hybrids = albumTab === "hybrids", legendary = albumTab === "legendary", prismatic = albumTab === "prismatic", combos = albumTab === "combos", dog = albumTab === "dogs", mouse = albumTab === "mice", rabbit = albumTab === "rabbits", catItem = albumTab === "catItems";
  const unlocked = Tahta.dogsUnlocked(state), miceOpen = Tahta.miceUnlocked(state), rabbitsOpen = Tahta.rabbitsUnlocked(state);
  const unclaimed = new Set(state.unclaimed ?? []);
  const normalHybrids = Tahta.recipes.filter(r => !r.triple && !r.prismatic && !r.item);
  const allCombos = [...Tahta.catItemRecipes, ...Tahta.dogItemRecipes, ...Tahta.mouseItemRecipes, ...Tahta.rabbitItemRecipes];
  const comboCount = allCombos.filter(r => state.collection[r.id]).length;
  const legendCount = Tahta.tripleRecipes.filter(r => state.collection[r.id]).length;
  const prismaticCount = Tahta.prismaticRecipes.filter(r => state.collection[r.id]).length;
  const normalHybridCount = normalHybrids.filter(r => state.collection[r.id]).length;
  const claim = (k, scroll) => {
    const next = Tahta.claimDiscovery(state, k);
    if (!next) return;
    commit(next);
    draw();
    chime(659, 880, 1046);
    const pending = next.unclaimed.map(Tahta.discoveryTab);
    openPanel("album", pending.includes(albumTab) || !pending.length ? albumTab : pending[0]);
    if (!pending.length && scroll !== undefined && $("hybridGrid")) $("hybridGrid").scrollTop = scroll;
  };
  const totalDisc = Tahta.totalDiscoveries(state);
  const claimedRoad = new Set(state.claimedRoad ?? []);
  const roadWrap = add("div", "", "roadWrap");
  const roadHead = document.createElement("div");
  roadHead.className = "roadHead";
  roadHead.innerHTML = '<span>Koleksiyon Yolu' + (state.masterTitle ? ' · 👑 ' + state.masterTitle : '') + '</span><b>' + totalDisc + '/' + Tahta.maxDiscoveries + '</b>';
  const roadBar = document.createElement("div");
  roadBar.className = "roadBar";
  roadBar.innerHTML = '<span style="width:' + Math.min(100, Math.round(totalDisc * 100 / Tahta.maxDiscoveries)) + '%"></span>';
  const roadTrack = document.createElement("div");
  roadTrack.className = "roadTrack";
  for (const step of Tahta.collectionRoad) {
    const done = claimedRoad.has(step.goal);
    const ready = !done && totalDisc >= step.goal;
    const node = document.createElement(ready ? "button" : "div");
    if (ready) node.type = "button";
    node.className = "roadNode" + (done ? " done" : ready ? " ready" : " locked") + (step.goal === Tahta.maxDiscoveries ? " master" : "");
    node.innerHTML = '<span class="rnGoal">' + step.goal + '</span>' +
      '<span class="rnIco ' + step.ico + '" aria-hidden="true"></span>' +
      '<span class="rnLbl">' + step.label + '</span>' +
      '<span class="rnState">' + (done ? "Alındı ✓" : ready ? "Al" : "Kilitli") + '</span>';
    if (ready) {
      onTapButton(node, () => {
        const next = Tahta.claimRoadReward(state, step.goal);
        if (!next) return;
        commit(next);
        draw();
        chime(523, 659, 784, 1046);
        toast("Koleksiyon Yolu (" + step.goal + "): " + step.label);
        openPanel("album", albumTab);
      });
    }
    roadTrack.append(node);
  }
  roadWrap.append(roadHead, roadBar, roadTrack);
  requestAnimationFrame(() => {
    const target = roadTrack.querySelector(".roadNode.ready") || roadTrack.querySelector(".roadNode.locked");
    if (target) target.scrollIntoView({ inline: "center", block: "nearest", behavior: "instant" });
  });

  const tabs = add("div", "", "albumTabs bahceTabs");
  const colReady = k => { const p = Tahta.collectionProgress(state, k); return p && p.complete && !p.claimed; };
  for (const [key, label, progress, dot] of [
    ["cats", "Kediler", state.discovered + "/" + Tahta.catMax, colReady("cats") || [...unclaimed].some(k => Tahta.discoveryTab(k) === "cats")],
    ["catItems", "Eşyalar", ((state.catItemDiscovered ?? 0) + (state.dogItemDiscovered ?? 0) + (state.mouseItemDiscovered ?? 0) + (state.rabbitItemDiscovered ?? 0)) + "/36", colReady("catItems") || [...unclaimed].some(k => Tahta.discoveryTab(k) === "catItems")],
    ["dogs", "Köpekler", state.dogDiscovered + "/" + Tahta.dogMax, colReady("dogs") || [...unclaimed].some(k => Tahta.discoveryTab(k) === "dogs")],
    ["mice", "Fareler", (state.mouseDiscovered ?? 0) + "/" + Tahta.mouseMax, colReady("mice") || [...unclaimed].some(k => Tahta.discoveryTab(k) === "mice")],
    ["rabbits", "Tavşanlar", (state.rabbitDiscovered ?? 0) + "/" + Tahta.rabbitMax, colReady("rabbits") || [...unclaimed].some(k => Tahta.discoveryTab(k) === "rabbits")],
    ["hybrids", "Melezler", normalHybridCount + "/" + normalHybrids.length, colReady("hybrids") || [...unclaimed].some(k => Tahta.discoveryTab(k) === "hybrids")],
    ["combos", "Kombinler", comboCount + "/" + allCombos.length, colReady("combos") || [...unclaimed].some(k => Tahta.discoveryTab(k) === "combos")],
    ["legendary", "Efsanevi", legendCount + "/" + Tahta.tripleRecipes.length, colReady("legendary") || [...unclaimed].some(k => Tahta.discoveryTab(k) === "legendary")],
    ["prismatic", "Prizmatik", prismaticCount + "/" + Tahta.prismaticRecipes.length, colReady("prismatic") || [...unclaimed].some(k => Tahta.discoveryTab(k) === "prismatic")]
  ]) {
    const tab = document.createElement("button");
    tab.className = "bahceTab" + (dot ? " hasDot" : "");
    tab.setAttribute("aria-pressed", key === albumTab);
    const ico = document.createElement("span");
    ico.className = "bTabIco " + key;
    ico.setAttribute("aria-hidden", "true");
    const lbl = document.createElement("span");
    lbl.className = "bTabLbl";
    lbl.textContent = label;
    const prg = document.createElement("span");
    prg.className = "bTabPrg";
    prg.textContent = progress;
    tab.append(ico, lbl, prg);
    onTapButton(tab, () => openPanel("album", key));
    tabs.append(tab);
  }
  const prog = Tahta.collectionProgress(state, albumTab);
  if (prog) {
    const box = add("div", "", "colProgress bahceProg");
    const chest = document.createElement("span");
    chest.className = "colChestIco";
    chest.setAttribute("aria-hidden", "true");
    const main = document.createElement("div");
    main.className = "colMain";
    const top = document.createElement("div");
    top.className = "colTop";
    const pct = Math.min(100, Math.round((prog.current / prog.total) * 100));
    top.innerHTML = '<span class="colCount">' + prog.current + '/' + prog.total + '</span>';
    const bar = document.createElement("div");
    bar.className = "colBar";
    const fill = document.createElement("div");
    fill.className = "colFill";
    fill.style.width = pct + "%";
    bar.append(fill);
    const foot = document.createElement("div");
    foot.className = "colFoot";
    const rw = document.createElement("span");
    rw.className = "colReward";
    rw.innerHTML = '<span><i class="colRico coin"></i>+' + prog.reward.coins + '</span>' +
      '<span><i class="colRico gem"></i>+' + prog.reward.gems + '</span>' +
      '<span><i class="colRico energy"></i>+' + prog.reward.energy + '</span>';
    const claimBtn = document.createElement("button");
    claimBtn.type = "button";
    claimBtn.className = "colClaim" + (prog.claimed ? " done" : prog.complete ? " ready" : "");
    claimBtn.textContent = prog.claimed ? "Alındı ✓" : prog.complete ? "Ödülü Al" : "Kilitli";
    claimBtn.disabled = !prog.complete || prog.claimed;
    if (prog.complete && !prog.claimed) {
      onTapButton(claimBtn, () => {
        const next = Tahta.claimCollectionReward(state, albumTab);
        if (!next) return;
        commit(next);
        draw();
        chime(523, 659, 784, 1046);
        toast("Koleksiyon ödülü alındı!");
        openPanel("album", albumTab);
      });
    }
    foot.append(rw, claimBtn);
    main.append(top, bar, foot);
    box.append(chest, main);
  }
  if (hybrids || legendary || prismatic || combos) {
    const grid = add("div", "", "collection hybrids bahceGrid" + (prismatic ? " prismaticGrid" : ""));
    grid.id = "hybridGrid";
    grid.setAttribute("aria-label", prismatic ? "Prizmatik Tarifler" : legendary ? "Efsanevi Melezler" : combos ? "Kombinler" : "Melezler");
    const renderCards = list => {
      for (const r of list) {
        const locked = !state.collection[r.id];
        const fresh = !locked && unclaimed.has(r.id);
        const entry = document.createElement("button");
        entry.className = "entry bahceCard" + (locked ? " locked" : fresh ? " claimable" : " owned") + (r.prismatic ? " prismCard" : "");
        entry.disabled = locked;
        entry.setAttribute("aria-label", locked ? "Kilitli melez " + (r.index+1) : fresh ? "Yeni keşfi aç, +" + Tahta.discoveryEnergy(r.id) + " enerji" : r.name);
        const pill = document.createElement("span");
        pill.className = "cardPill";
        if (fresh) pill.innerHTML = 'Aç · <i class="colRico energy"></i>+' + Tahta.discoveryEnergy(r.id);
        else pill.textContent = locked ? "№ " + String(r.index + 1).padStart(2, "0") : r.name;
        entry.append(hybridPet(r, locked || fresh), pill);
        if (fresh) onTapButton(entry, () => claim(r.id, grid.scrollTop));
        else if (!locked) onTapButton(entry, () => {
          albumScroll = grid.scrollTop;
          openPanel("hybridDetail", r);
        });
        grid.append(entry);
      }
    };
    if (combos) {
      for (const [title, list] of [
        ["Kedi Kombinleri", Tahta.catItemRecipes],
        ["Köpek Kombinleri", Tahta.dogItemRecipes],
        ["Fare Kombinleri", Tahta.mouseItemRecipes],
        ["Tavşan Kombinleri", Tahta.rabbitItemRecipes]
      ]) {
        const done = list.filter(r => state.collection[r.id]).length;
        const hdr = document.createElement("div");
        hdr.className = "itemSecHdr";
        hdr.innerHTML = '<span>' + title + '</span><span>' + done + '/' + list.length + '</span>';
        grid.append(hdr);
        renderCards(list);
      }
    } else {
      renderCards(prismatic ? Tahta.prismaticRecipes : legendary ? Tahta.tripleRecipes : normalHybrids);
    }
    return;
  }
  if (catItem) {
    const grid = add("div", "", "collection bahceGrid catItems");
    for (const [title, base, disc, pref, open] of [
      ["Kedi Eşyaları", 20, state.catItemDiscovered ?? 0, "i", true],
      ["Köpek Eşyaları", 30, state.dogItemDiscovered ?? 0, "k", Tahta.dogItemsUnlocked(state)],
      ["Fare Eşyaları", 40, state.mouseItemDiscovered ?? 0, "f", Tahta.miceUnlocked(state)],
      ["Tavşan Eşyaları", 120, state.rabbitItemDiscovered ?? 0, "v", Tahta.rabbitsUnlocked(state)]
    ]) {
      const hdr = document.createElement("div");
      hdr.className = "itemSecHdr";
      hdr.innerHTML = '<span>' + title + '</span><span>' + disc + '/9</span>';
      grid.append(hdr);
      for (let n = 1; n <= Tahta.max; n++) {
        const animal = base + n;
        const locked = n > disc;
        const k = pref + n;
        const fresh = !locked && unclaimed.has(k);
        const upcoming = n === disc + 1 && open;
        const entry = document.createElement(fresh ? "button" : "div");
        entry.className = "entry bahceCard" + (locked ? " locked" : fresh ? " claimable" : " owned") + (upcoming ? " upcoming" : "");
        const pill = document.createElement("span");
        pill.className = "cardPill";
        if (fresh) pill.innerHTML = 'Aç · <i class="colRico energy"></i>+' + Tahta.discoveryEnergy(k);
        else pill.textContent = locked ? (upcoming ? "Sıradaki" : "?") : petName(animal, true);
        entry.append(pet(animal, locked || fresh), pill);
        if (fresh) onTapButton(entry, () => claim(k));
        grid.append(entry);
      }
    }
    return;
  }
  const discovered = rabbit ? (state.rabbitDiscovered ?? 0) : mouse ? (state.mouseDiscovered ?? 0) : dog ? state.dogDiscovered : state.discovered;
  const grid = add("div", "", "collection bahceGrid" + (rabbit ? " rabbits" : mouse ? " mice" : dog ? " dogs" : ""));
  const catLimit = rabbit ? Tahta.rabbitMax : mouse ? Tahta.mouseMax : dog ? Tahta.dogMax : Tahta.catMax;
  for (let n = 1; n <= catLimit; n++) {
    const animal = rabbit ? Tahta.rabbitCode(n) : mouse ? Tahta.mouseCode(n) : dog ? -n : Tahta.catCode(n);
    const locked = n > discovered;
    const k = (rabbit ? "r" : mouse ? "m" : dog ? "d" : "c") + n;
    const fresh = !locked && unclaimed.has(k);
    const upcoming = n === discovered + 1 && (rabbit ? rabbitsOpen : mouse ? miceOpen : !dog || unlocked);
    const entry = document.createElement(fresh ? "button" : "div");
    entry.className = "entry bahceCard" + (locked ? " locked" : fresh ? " claimable" : " owned") + (upcoming ? " upcoming" : "");
    const pill = document.createElement("span");
    pill.className = "cardPill";
    if (fresh) pill.innerHTML = 'Aç · <i class="colRico energy"></i>+' + Tahta.discoveryEnergy(k);
    else pill.textContent = locked ? (upcoming ? "Sıradaki" : "?") : petName(animal, true);
    entry.append(pet(animal, locked || fresh), pill);
    if (fresh) onTapButton(entry, () => claim(k));
    grid.append(entry);
  }
}

function openPanel(type, slot) {
  if (drag) return;
  clearToolState();
  if (!panel) previousFocus = document.activeElement;
  panel = type;
  deselect();
  toast("");
  const wasHidden = $("layer").hidden;
  $("layer").classList.remove("closing");
  $("layer").hidden = false;
  if (wasHidden) {
    const sec = $("layer").querySelector("section");
    if (sec) { sec.style.animation = "none"; void sec.offsetWidth; sec.style.animation = ""; }
  }
  app.querySelector("header").inert = true;
  app.querySelector(".play").inert = true;
  const content = $("content");
  content.replaceChildren();
  content.dataset.view = type;
  $("title").hidden = false;
  const add = (tag, text, className = "") => {
    const elem = document.createElement(tag);
    elem.className = className;
    elem.textContent = text;
    content.append(elem);
    return elem;
  };
  const button = (text, action, style = "") => {
    const btn = add("button", text, "choice " + style);
    onTapButton(btn, action);
    return btn;
  };
  guidePanel(type);
  if (type === "bubble") {
    const b=state.bubble;
    if (!b) return closePanel();
    const price=Tahta.bubblePrice(b.animal);
    $("title").textContent="Sürpriz Baloncuk";
    add("div","","copyOrb").append(pet(b.animal));
    add("strong",petName(b.animal,true)+" · Lv."+Tahta.levelOf(b.animal));
    add("div",duration(Math.max(0,Math.ceil((b.endsAt-Date.now())/1000))),"bubbleClock");
    add("p","Süre dolunca baloncuk patlar ve "+Tahta.economy.bubble.coins+" altın kazanırsın.");
    const act=action=>{if (panel==="bubble" && state.bubble?.endsAt===b.endsAt) settleBubble(action);};
    const buy=button("Kopyayı al · "+price+" elmas",()=>act("buy"),"main");
    const gemIco=document.createElement("span");
    gemIco.className="bbGemIco";
    gemIco.setAttribute("aria-hidden","true");
    buy.prepend(gemIco);
    buy.disabled=state.gems<price;
    button("Patlat · +"+Tahta.economy.bubble.coins+" altın",()=>act("pop"));
  } else if (type === "wallet") {
    const wTab = slot === "ach" ? "ach" : (slot === "pickAvatar" || slot === "pickTitle" || slot === "pickBadges") ? slot : "overview";
    $("title").textContent = "";
    $("title").hidden = true;
    const achItems = Tahta.achievementList(state);
    const readyAch = achItems.filter(a => a.ready).length;
    const doneAch = achItems.filter(a => a.done).length;
    const svgCheck = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 8.4l3.1 3.1 6.5-6.8"/></svg>';
    const svgEdit = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11.3 2.5l2.2 2.2-7.8 7.8-2.8.6.6-2.8 7.8-7.8z"/></svg>';
    const svgBack = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.5 3.2L5.5 8l5 4.8"/></svg>';
    const svgPlus = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M8 3.2v9.6M3.2 8h9.6"/></svg>';
    const badgeNames = {
      merges: "Birleştirme",
      orders: "Teslimat",
      combos: "Kombin",
      hybrids: "Melez",
      legendary: "Efsanevi",
      coinsEarned: "Altın",
      loginDays: "Günlük Giriş",
      maxAnimals: "Usta Hayvan",
      basketUpgrades: "Sepet Ustası"
    };
    const tabs = add("nav", "", "ppNav");
    tabs.setAttribute("aria-label", "Oyuncu Pasaportu Sekmeleri");
    for (const [k, lbl, badgeCount] of [["overview", "Pasaport", 0], ["ach", "Başarımlar", readyAch]]) {
      const tb = document.createElement("button");
      tb.type = "button";
      tb.className = "ppTab";
      const active = wTab === k || (k === "overview" && wTab.startsWith("pick"));
      tb.setAttribute("aria-pressed", String(active));
      tb.innerHTML = '<span>' + lbl + '</span>' + (badgeCount ? '<em class="ppTabDot">' + badgeCount + '</em>' : "");
      onTapButton(tb, () => openPanel("wallet", k));
      tabs.append(tb);
    }
    if (wTab === "ach") {
      const achDesc = a => {
        const g = fmtNum(a.goal);
        if (a.cat === "merges") return g + " birleştirme yap";
        if (a.cat === "orders") return g + " sipariş teslim et";
        if (a.cat === "combos") return g + " pembe kombin keşfet";
        if (a.cat === "hybrids") return g + " mor melez keşfet";
        if (a.cat === "legendary") return g + " efsanevi hayvan keşfet";
        if (a.cat === "coinsEarned") return g + " altın kazan";
        if (a.cat === "loginDays") return g + " gün oyuna giriş yap";
        if (a.cat === "maxAnimals") return g + " türde Lv.9 hayvana ulaş";
        if (a.cat === "basketUpgrades") return g + " kez sepet yükselt";
        return "";
      };
      const summary = add("div", "", "ppAchHead");
      summary.innerHTML = '<div class="ppAchMeta"><b>Başarı Koleksiyonu</b><span>' + doneAch + ' / ' + achItems.length + ' seri tamamlandı</span></div>';
      if (readyAch > 1) {
        const allBtn = document.createElement("button");
        allBtn.type = "button";
        allBtn.className = "ppClaimAll";
        allBtn.textContent = "Tümünü Al (" + readyAch + ")";
        onTapButton(allBtn, () => {
          let cur = state, count = 0;
          for (const item of Tahta.achievementList(cur)) {
            if (!item.ready) continue;
            const n = Tahta.claimAchievement(cur, item.id);
            if (n) { cur = n; count++; }
          }
          if (!count) return;
          commit(cur);
          draw();
          chime(523, 659, 784, 1046);
          toast(count + " başarım ödülü alındı!");
          openPanel("wallet", "ach");
        });
        summary.append(allBtn);
      }
      const list = add("div", "", "ppAchList");
      for (const a of achItems) {
        const row = document.createElement("article");
        row.className = "ppAchRow" + (a.ready ? " ready" : a.done ? " done" : "");
        const badgeWrap = document.createElement("div");
        badgeWrap.className = "ppAchMedallion";
        badgeWrap.innerHTML = '<div class="achBadge ' + a.cat + '"><i>' + a.tierIdx + '</i></div>';
        const body = document.createElement("div");
        body.className = "ppAchBody";
        const top = document.createElement("div");
        top.className = "ppAchTop";
        top.innerHTML = '<b>' + a.name + '</b><span class="ppAchTier">' + (a.done ? "Usta" : "Kademe " + a.tierIdx + "/" + a.tierTotal) + '</span>';
        const desc = document.createElement("p");
        desc.className = "ppAchDesc";
        desc.textContent = achDesc(a);
        const foot = document.createElement("div");
        foot.className = "ppAchFoot";
        const progWrap = document.createElement("div");
        progWrap.className = "ppAchProgWrap";
        const pct = Math.min(100, Math.round((a.val / a.goal) * 100));
        progWrap.innerHTML = '<div class="ppAchProg"><i style="width:' + pct + '%"></i></div>' +
          '<span class="ppAchCount">' + fmtNum(Math.min(a.val, a.goal)) + ' / ' + fmtNum(a.goal) + '</span>';
        foot.append(progWrap);
        const fillRewardNode = container => {
          if (a.gems) { container.innerHTML = '<i class="colRico gem"></i><span>+' + fmtNum(a.gems) + '</span>'; return true; }
          if (a.energy) { container.innerHTML = '<i class="colRico energy"></i><span>+' + fmtNum(a.energy) + '</span>'; return true; }
          if (a.coins) { container.innerHTML = '<i class="colRico coin"></i><span>+' + fmtNum(a.coins) + '</span>'; return true; }
          if (a.chests) { container.append(pet(Tahta.energyChest)); const sp = document.createElement("span"); sp.textContent = "×" + a.chests; container.append(sp); return true; }
          if (a.gemChests) { container.append(pet(Tahta.gemChest)); const sp = document.createElement("span"); sp.textContent = "×" + a.gemChests; container.append(sp); return true; }
          return false;
        };
        if (a.done) {
          const seal = document.createElement("span");
          seal.className = "ppAchDone";
          seal.innerHTML = svgCheck + '<span>Tamamlandı</span>';
          foot.append(seal);
        } else if (a.ready) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "ppAchClaim";
          const lbl = document.createElement("span");
          lbl.className = "ppAchClaimLbl";
          lbl.textContent = "Al";
          btn.append(lbl);
          const rewWrap = document.createElement("span");
          rewWrap.className = "ppAchClaimRew";
          if (fillRewardNode(rewWrap)) btn.append(rewWrap);
          onTapButton(btn, () => {
            const next = Tahta.claimAchievement(state, a.id);
            if (!next) return;
            commit(next);
            draw();
            chime(659, 880, 1046);
            toast(a.name + " başarımı alındı!");
            openPanel("wallet", "ach");
          });
          foot.append(btn);
        } else {
          const rew = document.createElement("span");
          rew.className = "ppAchRew";
          if (fillRewardNode(rew)) foot.append(rew);
        }
        body.append(top, desc, foot);
        row.append(badgeWrap, body);
        list.append(row);
      }
      return;
    }
    const prof = state.profile ?? {};
    const allRecipes = new Map(Tahta.recipes.map(r => [r.id, r]));
    const renderCustNode = idx => {
      const el = document.createElement("span");
      el.className = "custImg";
      el.style.backgroundPosition = custPos(idx);
      return el;
    };
    const renderAvatarNode = av => {
      if (av?.kind === "cust") return renderCustNode(av.id);
      if (av?.kind === "hybrid" && allRecipes.has(av.id)) return hybridPet(allRecipes.get(av.id));
      if (av?.kind === "pet" && typeof av.id === "number") return pet(av.id);
      return renderCustNode(0);
    };
    const makePickerHead = (heading, metaText = "") => {
      const head = add("div", "", "ppPickHead");
      const back = document.createElement("button");
      back.type = "button";
      back.className = "ppBack";
      back.innerHTML = svgBack + '<span>Pasaport</span>';
      onTapButton(back, () => openPanel("wallet", "overview"));
      const titles = document.createElement("div");
      titles.className = "ppPickTitle";
      titles.innerHTML = '<b>' + heading + '</b>' + (metaText ? '<span>' + metaText + '</span>' : "");
      head.append(back, titles);
    };
    if (wTab === "pickAvatar") {
      makePickerHead("Avatarlar");
      const pickHead = $("content").querySelector(".ppPickHead");
      let coinSpan = null;
      if (pickHead) {
        const coinPill = document.createElement("span");
        coinPill.className = "ppCoinPill";
        coinPill.innerHTML = '<i class="colRico coin"></i><span>' + fmtNum(state.coins) + '</span>';
        coinSpan = coinPill.querySelector("span");
        pickHead.append(coinPill);
      }
      const grid = add("div", "", "ppAlbumGrid");
      const curId = prof.avatar?.kind === "cust" ? (Math.abs(Math.floor(Number(prof.avatar.id) || 0)) % AVATAR_COUNT) : (prof.avatar ? -1 : 0);
      for (let i = 0; i < AVATAR_COUNT; i++) {
        let unlocked = Tahta.isAvatarUnlocked(state, i);
        const cost = Tahta.avatarPrice(i);
        const b = document.createElement("button");
        b.type = "button";
        const active = unlocked && curId === i;
        b.className = "ppAlbumCard" + (active ? " active" : "") + (unlocked ? "" : " locked");
        b.dataset.avatarId = String(i);
        b.setAttribute("aria-label", unlocked ? "Avatar " + (i + 1) : "Kilitli avatar, " + cost + " altın");
        const frame = document.createElement("span");
        frame.className = "ppAlbumFrame";
        frame.append(renderCustNode(i));
        b.append(frame);
        if (active) {
          const mark = document.createElement("span");
          mark.className = "ppSelMark";
          mark.innerHTML = svgCheck;
          b.append(mark);
        } else if (!unlocked) {
          const price = document.createElement("span");
          price.className = "ppAlbumPrice";
          price.innerHTML = '<i class="colRico coin"></i><span>' + fmtNum(cost) + '</span>';
          b.append(price);
        }
        onTapButton(b, () => {
          if (unlocked) {
            commit(Tahta.updateProfile(state, { avatar: { kind: "cust", id: i } }));
            chime(659, 880);
            openPanel("wallet", "overview");
            return;
          }
          const next = Tahta.unlockAvatar(state, i);
          if (!next) { toast("Yeterli altının yok (" + fmtNum(cost) + " altın gerekli)."); return; }
          commit(next);
          draw();
          unlocked = true;
          if (coinSpan) coinSpan.textContent = fmtNum(state.coins);
          grid.querySelectorAll(".ppAlbumCard.active").forEach(el => {
            el.classList.remove("active");
            el.querySelector(".ppSelMark")?.remove();
          });
          b.classList.remove("locked", "justUnlocked");
          b.querySelector(".ppAlbumPrice")?.remove();
          b.setAttribute("aria-label", "Avatar " + (i + 1));
          const mark = document.createElement("span");
          mark.className = "ppSelMark";
          mark.innerHTML = svgCheck;
          b.append(mark);
          void b.offsetWidth;
          b.classList.add("active", "justUnlocked");
          chime(523, 659, 880, 1046);
          toast("Yeni avatar açıldı!");
        });
        grid.append(b);
      }
      return;
    }
    if (wTab === "pickTitle") {
      const titles = Tahta.unlockedTitles(state);
      makePickerHead("Unvanlar");
      if (prof.title) {
        const pickHead = $("content").querySelector(".ppPickHead");
        if (pickHead) {
          const clr = document.createElement("button");
          clr.type = "button";
          clr.className = "ppClearTitle";
          clr.textContent = "Kaldır";
          onTapButton(clr, () => {
            commit(Tahta.updateProfile(state, { title: "" }));
            chime(523, 440);
            openPanel("wallet", "overview");
          });
          pickHead.append(clr);
        }
      }
      const grid = add("div", "", "ppTitleGrid");
      if (!titles.length) {
        const empty = document.createElement("p");
        empty.className = "profEmpty";
        empty.textContent = "Başarımları tamamladıkça unvanların burada açılır.";
        grid.append(empty);
      } else {
        for (const t of titles) {
          const active = (prof.title ?? "") === t;
          const b = document.createElement("button");
          b.type = "button";
          b.className = "ppTitleCard" + (active ? " active" : "");
          b.innerHTML =
            '<span class="ppTitleCrest" aria-hidden="true"></span>' +
            '<span class="ppTitleText">' + t + '</span>' +
            (active ? '<em class="ppSelMark">' + svgCheck + '</em>' : "");
          onTapButton(b, () => {
            commit(Tahta.updateProfile(state, { title: t }));
            chime(659, 880);
            openPanel("wallet", "overview");
          });
          grid.append(b);
        }
      }
      return;
    }
    if (wTab === "pickBadges") {
      const unlocked = Tahta.unlockedBadges(state);
      const unlockedMap = new Map(unlocked.map(u => [u.cat, u.tierIdx]));
      const selList = (prof.badges ?? []).filter(c => unlockedMap.has(c)).slice(0, 3);
      const sel = new Set(selList);
      makePickerHead("Madalya Koleksiyonu", selList.length + " / 3 vitrinde");
      const preview = add("div", "", "ppShelf mini");
      const previewRail = document.createElement("div");
      previewRail.className = "ppShelfSlots";
      for (let i = 0; i < 3; i++) {
        const cat = selList[i];
        const sl = document.createElement("div");
        sl.className = "ppMedalSlot readonly" + (cat ? " filled" : "");
        if (cat) sl.innerHTML = '<div class="achBadge ' + cat + '"><i>' + unlockedMap.get(cat) + '</i></div>';
        else sl.innerHTML = '<span class="ppSlotEmpty">' + svgPlus + '</span>';
        previewRail.append(sl);
      }
      preview.append(previewRail);
      const grid = add("div", "", "ppMedalTray");
      if (!unlocked.length) {
        const empty = document.createElement("p");
        empty.className = "profEmpty";
        empty.textContent = "Henüz kazanılmış rozet yok. Başarımlardan ödül aldıkça madalyaların burada sergilenir.";
        grid.append(empty);
      } else {
        for (const ub of unlocked) {
          const active = sel.has(ub.cat);
          const b = document.createElement("button");
          b.type = "button";
          b.className = "ppMedalCard" + (active ? " active" : "");
          b.innerHTML =
            '<div class="achBadge ' + ub.cat + '"><i>' + ub.tierIdx + '</i></div>' +
            '<span class="ppMedalName">' + (badgeNames[ub.cat] || ub.cat) + '</span>' +
            (active ? '<span class="ppSelMark">' + svgCheck + '</span>' : "");
          onTapButton(b, () => {
            const cur = Array.isArray(prof.badges) ? prof.badges.slice() : [];
            const idx = cur.indexOf(ub.cat);
            if (idx >= 0) cur.splice(idx, 1);
            else if (cur.length < 3) cur.push(ub.cat);
            else { toast("En fazla 3 rozet sergileyebilirsin."); return; }
            commit(Tahta.updateProfile(state, { badges: cur }));
            chime(659, 880);
            openPanel("wallet", "pickBadges");
          });
          grid.append(b);
        }
      }
      return;
    }
    const rank = Tahta.waveProgress(state);
    const totalDelivered = Tahta.totalDelivered(state);
    const totalMerges = Math.max(state.stats?.merges ?? 0, state.daily?.merges ?? 0);
    const totalCoins = Math.max(state.stats?.coinsEarned ?? 0, state.coins ?? 0);
    const discCount = Tahta.totalDiscoveries(state);
    const sheet = add("div", "", "ppSheet");
    const hero = document.createElement("div");
    hero.className = "ppHero";
    const avBtn = document.createElement("button");
    avBtn.type = "button";
    avBtn.className = "ppPortrait";
    avBtn.setAttribute("aria-label", "Profil resmini değiştir");
    const avFrame = document.createElement("span");
    avFrame.className = "ppPortraitFrame";
    avFrame.append(renderAvatarNode(prof.avatar));
    const lvSeal = document.createElement("span");
    lvSeal.className = "ppLvSeal";
    lvSeal.textContent = "Lv." + rank.level;
    const editTag = document.createElement("span");
    editTag.className = "ppEditTag";
    editTag.innerHTML = svgEdit;
    avBtn.append(avFrame, lvSeal, editTag);
    onTapButton(avBtn, () => openPanel("wallet", "pickAvatar"));
    const ident = document.createElement("div");
    ident.className = "ppIdentity";
    const kicker = document.createElement("span");
    kicker.className = "ppKicker";
    kicker.textContent = "PURRTOPIA PASAPORTU";
    const nameEl = document.createElement("h3");
    nameEl.className = "ppName";
    nameEl.textContent = currentUser ? "@" + currentUser : "Purrtopia Oyuncusu";
    const titleBtn = document.createElement("button");
    titleBtn.type = "button";
    titleBtn.className = "ppTitleRibbon" + (prof.title ? " has" : "");
    titleBtn.innerHTML = '<span>' + (prof.title || "Unvan Seç") + '</span>' + svgEdit;
    onTapButton(titleBtn, () => openPanel("wallet", "pickTitle"));
    const pawTrack = document.createElement("div");
    pawTrack.className = "ppPawRow";
    const paws = document.createElement("div");
    paws.className = "ppPaws";
    for (let i = 0; i < rank.goal; i++) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 48 46");
      svg.setAttribute("class", "xpPaw" + (i < rank.current ? " filled" : ""));
      svg.innerHTML = '<use href="#pati"/>';
      paws.append(svg);
    }
    const pawNum = document.createElement("span");
    pawNum.className = "ppPawNum";
    pawNum.textContent = rank.current + "/" + rank.goal;
    pawTrack.append(paws, pawNum);
    ident.append(kicker, nameEl, titleBtn, pawTrack);
    hero.append(avBtn, ident);
    const shelf = document.createElement("div");
    shelf.className = "ppShelf";
    const scHead = document.createElement("div");
    scHead.className = "ppSecHead";
    scHead.innerHTML = '<span>MADALYA VİTRİNİ</span>';
    const scEdit = document.createElement("button");
    scEdit.type = "button";
    scEdit.className = "ppSecAction";
    scEdit.textContent = "Düzenle";
    onTapButton(scEdit, () => openPanel("wallet", "pickBadges"));
    scHead.append(scEdit);
    const slots = document.createElement("div");
    slots.className = "ppShelfSlots";
    const unlockedMap = new Map(Tahta.unlockedBadges(state).map(u => [u.cat, u.tierIdx]));
    const shown = (prof.badges ?? []).filter(c => unlockedMap.has(c)).slice(0, 3);
    for (let i = 0; i < 3; i++) {
      const sl = document.createElement("button");
      sl.type = "button";
      sl.className = "ppMedalSlot" + (shown[i] ? " filled" : "");
      sl.setAttribute("aria-label", shown[i] ? (badgeNames[shown[i]] || shown[i]) + " rozeti" : "Rozet ekle");
      if (shown[i]) sl.innerHTML = '<div class="achBadge ' + shown[i] + '"><i>' + unlockedMap.get(shown[i]) + '</i></div>';
      else sl.innerHTML = '<span class="ppSlotEmpty">' + svgPlus + '</span>';
      onTapButton(sl, () => openPanel("wallet", "pickBadges"));
      slots.append(sl);
    }
    shelf.append(scHead, slots);
    const ledger = document.createElement("div");
    ledger.className = "ppLedger";
    const ledgerHead = document.createElement("div");
    ledgerHead.className = "ppSecHead";
    ledgerHead.innerHTML = '<span>BAHÇE KAYITLARI</span>';
    const ledgerGrid = document.createElement("div");
    ledgerGrid.className = "ppLedgerGrid";
    const statItems = [
      ["Birleştirme", fmtNum(totalMerges)],
      ["Teslimat", fmtNum(totalDelivered)],
      ["Kazanılan Altın", fmtNum(totalCoins)],
      ["Koleksiyon", discCount + " / " + Tahta.maxDiscoveries]
    ];
    for (const [lbl, val] of statItems) {
      const cell = document.createElement("div");
      cell.className = "ppLedgerCell";
      cell.innerHTML = '<b>' + val + '</b><span>' + lbl + '</span>';
      ledgerGrid.append(cell);
    }
    ledger.append(ledgerHead, ledgerGrid);
    sheet.append(hero, shelf, ledger);
  } else if (type === "energy") {
    const shopTab = slot === "packs" ? "packs" : "deals";
    $("title").textContent = "";
    $("title").hidden = true;
    const svgCheck = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 8.4l3.1 3.1 6.5-6.8"/></svg>';
    const wrap = add("div", "", "msShop" + (shopTab === "packs" ? " modePacks" : " modeDeals"));
    const header = document.createElement("div");
    header.className = "msHeader";
    const awning = document.createElement("div");
    awning.className = "msAwning";
    awning.setAttribute("aria-hidden", "true");
    const stage = document.createElement("div");
    stage.className = "msStage";
    const sign = document.createElement("div");
    sign.className = "msSign";
    const signTitle = document.createElement("b");
    signTitle.className = "msSignTitle";
    signTitle.textContent = shopTab === "packs" ? "İksir Tezgâhı" : "Kasaba Dükkânı";
    const signSub = document.createElement("span");
    signSub.className = "msSignSub";
    signSub.textContent = shopTab === "packs" ? "Taze demlenmiş enerji iksirleri" : "Yenilenme · --:--:--";
    sign.append(signTitle, signSub);
    const mascot = document.createElement("div");
    mascot.className = "msMascot";
    mascot.setAttribute("aria-hidden", "true");
    stage.append(sign, mascot);
    const bal = document.createElement("div");
    bal.className = "msBalances";
    bal.innerHTML =
      '<span class="msBalItem"><i class="colRico energy" aria-hidden="true"></i><b>' + state.energy + '</b></span>' +
      '<span class="msBalSep" aria-hidden="true"></span>' +
      '<span class="msBalItem"><i class="colRico coin" aria-hidden="true"></i><b>' + fmtNum(state.coins) + '</b></span>' +
      '<span class="msBalSep" aria-hidden="true"></span>' +
      '<span class="msBalItem"><i class="colRico gem" aria-hidden="true"></i><b>' + fmtNum(state.gems) + '</b></span>';
    const tabs = document.createElement("nav");
    tabs.className = "msTabs";
    tabs.setAttribute("aria-label", "Mağaza Bölümleri");
    for (const [k, lbl] of [["deals", "Günlük Fırsatlar"], ["packs", "Enerji İksirleri"]]) {
      const tb = document.createElement("button");
      tb.type = "button";
      tb.className = "msTab";
      tb.textContent = lbl;
      tb.setAttribute("aria-pressed", String(k === shopTab));
      onTapButton(tb, () => openPanel("energy", k));
      tabs.append(tb);
    }
    header.append(awning, stage, bal, tabs);
    wrap.append(header);
    const body = document.createElement("div");
    body.className = "msBody";
    wrap.append(body);
    if (shopTab === "deals") {
      clearTimeout(shopTimer);
      const shop = Tahta.ensureDailyShop(state);
      if (state.dailyShop?.day !== shop.day) commit({ ...state, dailyShop: shop });
      const updateShopClock = () => {
        if (panel !== "energy") return;
        const fresh = Tahta.ensureDailyShop(state);
        if (fresh.day !== shop.day) {
          commit({ ...state, dailyShop: fresh });
          draw();
          openPanel("energy", "deals");
          toast("Günlük fırsatlar yenilendi!");
          return;
        }
        const remSec = Math.max(0, Math.ceil(Tahta.msUntilMidnight() / 1000));
        const hh = String(Math.floor(remSec / 3600)).padStart(2, "0");
        const mm = String(Math.floor((remSec % 3600) / 60)).padStart(2, "0");
        const ss = String(remSec % 60).padStart(2, "0");
        signSub.textContent = "Yenilenme · " + hh + ":" + mm + ":" + ss;
        shopTimer = setTimeout(updateShopClock, 1000);
      };
      updateShopClock();
      const bought = new Set(shop.bought ?? []);
      const itemLabel = it => it.kind === "energyPack" ? "+" + it.amount + " Enerji" :
        it.item === Tahta.energyChest ? "Enerji Sandığı" :
        it.item === Tahta.gemChest ? "Elmas Sandığı" :
        Tahta.isEnergy(it.item) ? "Enerji Lv." + Tahta.levelOf(it.item) :
        Tahta.isGem(it.item) ? "Elmas Lv." + Tahta.levelOf(it.item) :
        petName(it.item, true) + " Lv." + Tahta.levelOf(it.item);
      const itemArt = it => {
        const el = document.createElement("div");
        el.className = "msItemArt";
        if (it.kind === "energyPack") el.innerHTML = '<span class="epIcon p2" aria-hidden="true"></span>';
        else el.append(pet(it.item));
        return el;
      };
      const buyDeal = (it, idx, label) => {
        const fresh = Tahta.ensureDailyShop(state);
        if (fresh.day !== shop.day) {
          commit({ ...state, dailyShop: fresh });
          draw();
          openPanel("energy", "deals");
          toast("Günlük fırsatlar yenilendi!");
          return;
        }
        const next = Tahta.buyDailyShop(state, idx, Date.now(), { day: shop.day, id: it.id, cost: it.cost, item: it.item });
        if (!next) return;
        commit(next);
        draw();
        chime(659, 880, 1046);
        toast(it.kind === "energyPack" ? "+" + it.amount + " enerji eklendi!" : label + " hediye kutuna eklendi!");
        openPanel("energy", "deals");
      };
      const freeEntries = [];
      const shelfEntries = [];
      shop.items.forEach((it, idx) => {
        if (it.costType === "free") freeEntries.push({ it, idx });
        else shelfEntries.push({ it, idx });
      });
      for (const { it, idx } of freeEntries) {
        const done = bought.has(idx);
        const label = itemLabel(it);
        const ped = document.createElement("div");
        ped.className = "msFreeStage" + (done ? " done" : "");
        const pedLeft = document.createElement("div");
        pedLeft.className = "msCushionWrap";
        const cushion = document.createElement("div");
        cushion.className = "msCushion";
        cushion.setAttribute("aria-hidden", "true");
        const art = itemArt(it);
        art.classList.add("freeHero");
        pedLeft.append(cushion, art);
        const pedRight = document.createElement("div");
        pedRight.className = "msFreeInfo";
        pedRight.innerHTML = '<span class="msFreeKicker">GÜNÜN HEDİYESİ</span><b class="msFreeName">' + label + '</b>';
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "msFreeBtn" + (done ? " done" : "");
        btn.disabled = done;
        btn.innerHTML = done ? (svgCheck + '<span>Alındı</span>') : '<span>Ücretsiz Al</span>';
        if (!done) onTapButton(btn, () => buyDeal(it, idx, label));
        pedRight.append(btn);
        ped.append(pedLeft, pedRight);
        body.append(ped);
      }
      const perShelf = shelfEntries.length <= 4 ? 2 : 3;
      for (let s = 0; s < shelfEntries.length; s += perShelf) {
        const chunk = shelfEntries.slice(s, s + perShelf);
        const shelfBlock = document.createElement("div");
        shelfBlock.className = "msShelfBlock";
        const itemsRow = document.createElement("div");
        itemsRow.className = "msShelfItems cols" + chunk.length;
        const plank = document.createElement("div");
        plank.className = "msShelfPlank";
        plank.setAttribute("aria-hidden", "true");
        const tagsRow = document.createElement("div");
        tagsRow.className = "msShelfTags cols" + chunk.length;
        for (const { it, idx } of chunk) {
          const done = bought.has(idx);
          const label = itemLabel(it);
          const canAfford = it.costType === "coins" ? state.coins >= it.cost : state.gems >= it.cost;
          const slotEl = document.createElement("div");
          slotEl.className = "msSlot" + (done ? " done" : "") + (it.oldCost ? " disc" : "") + (it.help ? " help" : "") + (!done && !canAfford ? " poor" : "");
          if (it.oldCost && !done) {
            const pct = Math.round((1 - it.cost / it.oldCost) * 100);
            const rib = document.createElement("span");
            rib.className = "msRibbon disc";
            rib.textContent = pct > 0 ? "-" + pct + "%" : (it.tag || "İndirim");
            slotEl.append(rib);
          } else if (it.help && !done) {
            const rib = document.createElement("span");
            rib.className = "msRibbon help";
            rib.textContent = it.tag || "Sipariş";
            slotEl.append(rib);
          }
          const art = itemArt(it);
          slotEl.append(art);
          if (done) {
            const stamp = document.createElement("span");
            stamp.className = "msBoughtStamp";
            stamp.innerHTML = svgCheck + '<span>Alındı</span>';
            slotEl.append(stamp);
          }
          itemsRow.append(slotEl);
          const tagWrap = document.createElement("div");
          tagWrap.className = "msTagCol";
          const nm = document.createElement("span");
          nm.className = "msSlotName";
          nm.textContent = label;
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "msPriceTag" + (done ? " done" : !canAfford ? " poor" : it.oldCost ? " disc" : "");
          btn.disabled = done || !canAfford;
          if (done) {
            btn.innerHTML = svgCheck + '<span>Alındı</span>';
          } else {
            const icoCls = it.costType === "coins" ? "coin" : "gem";
            btn.innerHTML = '<i class="colRico ' + icoCls + '" aria-hidden="true"></i>' +
              (it.oldCost ? '<s>' + it.oldCost + '</s>' : '') + '<b>' + fmtNum(it.cost) + '</b>';
            onTapButton(btn, () => buyDeal(it, idx, label));
          }
          tagWrap.append(nm, btn);
          tagsRow.append(tagWrap);
        }
        shelfBlock.append(itemsRow, plank, tagsRow);
        body.append(shelfBlock);
      }
      return;
    }
    const counter = document.createElement("div");
    counter.className = "msElixirCounter";
    const packMeta = [
      { name: "Küçük İksir", desc: "Hızlı tazelenme", cls: "p1", tier: "t1", tag: "" },
      { name: "Büyük İksir", desc: "Uzun bahçe turu", cls: "p2", tier: "t2", tag: "Popüler" },
      { name: "Süper İksir", desc: "Efsanevi güneş iksiri", cls: "p3", tier: "t3", tag: "En Değerli" }
    ];
    Tahta.energyPacks.forEach(([cost, amount], idx) => {
      const m = packMeta[idx] || { name: "Enerji İksiri", desc: "", cls: "p2", tier: "t2", tag: "" };
      const canAfford = state.gems >= cost;
      const tier = document.createElement("div");
      tier.className = "msElixirRow " + m.tier + (canAfford ? "" : " poor");
      const vialStage = document.createElement("div");
      vialStage.className = "msVialStage";
      vialStage.innerHTML =
        '<span class="msVialAura" aria-hidden="true"></span>' +
        '<span class="msBubble b1" aria-hidden="true"></span>' +
        '<span class="msBubble b2" aria-hidden="true"></span>' +
        (idx >= 1 ? '<span class="msBubble b3" aria-hidden="true"></span>' : '') +
        (idx >= 2 ? '<span class="msSpark s1" aria-hidden="true"></span><span class="msSpark s2" aria-hidden="true"></span>' : '') +
        '<span class="epIcon ' + m.cls + '" aria-hidden="true"></span>';
      const info = document.createElement("div");
      info.className = "msElixirInfo";
      info.innerHTML =
        (m.tag ? '<span class="msElixirTag">' + m.tag + '</span>' : '') +
        '<b class="msElixirName">' + m.name + '</b>' +
        '<span class="msElixirAmt">+' + amount + ' Enerji</span>' +
        '<small class="msElixirDesc">' + m.desc + '</small>';
      const buyBtn = document.createElement("button");
      buyBtn.type = "button";
      buyBtn.className = "msElixirBuy" + (canAfford ? "" : " poor");
      buyBtn.disabled = !canAfford;
      buyBtn.innerHTML = '<i class="colRico gem" aria-hidden="true"></i><b>' + cost + '</b>';
      onTapButton(buyBtn, () => {
        const next = Tahta.buyEnergy(state, idx);
        if (!next) return;
        commit(next);
        draw();
        chime(659, 880, 1046);
        openPanel("energy", "packs");
        toast("+" + amount + " enerji eklendi!");
      });
      tier.append(vialStage, info, buyBtn);
      counter.append(tier);
    });
    body.append(counter);
    add("p", "Süreyle yenilenme 100’de durur. Elmasla alınan enerji 100’ün üstüne eklenir.", "sub energyNote");
  } else if (type === "leaderboard") {
    let tab = slot ?? "level";
    $("title").textContent = "";
    $("title").hidden = true;
    const svgBook = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4.5C4 3.7 4.7 3 5.5 3H16v13.5H5.5A1.5 1.5 0 0 0 4 18V4.5z"/><path d="M4 16.5A1.5 1.5 0 0 1 5.5 15H16"/><path d="M8 7h5M8 10h4"/></svg>';
    const svgBox = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 7.5L10 4l6.5 3.5v6.5L10 17.5 3.5 14V7.5z"/><path d="M3.5 7.5L10 11l6.5-3.5M10 11v6.5"/></svg>';
    const root = add("div", "", "cpRoot");
    const stage = document.createElement("div");
    stage.className = "cpStage";
    const head = document.createElement("div");
    head.className = "cpHead";
    head.innerHTML = '<div class="cpSign"><b>Şampiyonlar Meydanı</b></div>';
    const tabs = document.createElement("nav");
    tabs.className = "cpTabs";
    tabs.setAttribute("aria-label", "Sıralama Kategorileri");
    const podium = document.createElement("div");
    podium.className = "cpPodium";
    stage.append(head, tabs, podium);
    const list = document.createElement("div");
    list.className = "cpList";
    const myBar = document.createElement("div");
    myBar.className = "cpMyBar";
    root.append(stage, list, myBar);
    const makeCust = av => {
      const el = document.createElement("span");
      el.className = "custImg";
      el.style.backgroundPosition = custPos(av?.kind === "cust" ? av.id : 0);
      return el;
    };
    const scoreMain = (p, t) =>
      t === "collection" ? p.collection + "/" + Tahta.maxDiscoveries :
      t === "delivered" ? fmtNum(p.delivered) :
      t === "coins" ? fmtNum(p.coinsEarned) :
      "Lv." + p.level;
    const scoreSub = (p, t) =>
      t === "collection" ? "Keşif" :
      t === "delivered" ? "Teslimat" :
      t === "coins" ? "Altın" :
      fmtNum(p.delivered) + " sipariş";
    const renderMySticky = (sorted) => {
      const myIdx = currentUser ? sorted.findIndex(p => p.username === currentUser) : -1;
      const rankInfo = Tahta.waveProgress(state);
      const localP = {
        username: currentUser || "Misafir",
        level: rankInfo.level,
        collection: Tahta.totalDiscoveries(state),
        delivered: Tahta.totalDelivered(state),
        coinsEarned: Math.max(state.stats?.coinsEarned ?? 0, state.coins ?? 0),
        avatar: state.profile?.avatar ?? { kind: "cust", id: 0 },
        title: state.profile?.title ?? ""
      };
      const me = myIdx >= 0 ? sorted[myIdx] : localP;
      myBar.innerHTML = "";
      const rEl = document.createElement("span");
      rEl.className = "cpMyRank";
      rEl.textContent = myIdx >= 0 ? "#" + (myIdx + 1) : "Sen";
      const av = document.createElement("span");
      av.className = "cpAv sm";
      av.append(makeCust(me.avatar));
      const mid = document.createElement("div");
      mid.className = "cpMyMid";
      mid.innerHTML = '<b>' + (currentUser ? "@" + me.username : "Misafir") + '</b>' +
        '<span>' + (me.title || ("Lv." + me.level + " · Kendi Sıran")) + '</span>';
      const sc = document.createElement("div");
      sc.className = "cpMyScore";
      sc.innerHTML = '<b>' + scoreMain(me, tab) + '</b><span>' + scoreSub(me, tab) + '</span>';
      myBar.append(rEl, av, mid, sc);
    };
    const renderRows = (rows, animate = false) => {
      if (panel !== "leaderboard" || !list.isConnected) return;
      if (!Array.isArray(rows) || !rows.length) {
        podium.innerHTML = "";
        list.innerHTML = '<p class="sub cpEmpty">Henüz sıralamada oyuncu yok.</p>';
        renderMySticky([]);
        return;
      }
      const norm = rows.map(p => ({
        username: p.username,
        level: Number(p.level ?? 1),
        collection: Number(p.collection ?? 0),
        delivered: Number(p.delivered ?? 0),
        coinsEarned: Number(p.coins_earned ?? p.coins ?? 0),
        merges: Number(p.merges ?? 0),
        avatar: p.avatar ?? { kind: "cust", id: 0 },
        title: p.title ?? "",
        badges: Array.isArray(p.badges) ? p.badges.slice(0, 3) : []
      }));
      const sorted = norm.sort((a, b) =>
        tab === "collection" ? (b.collection - a.collection || b.level - a.level) :
        tab === "delivered" ? (b.delivered - a.delivered || b.level - a.level) :
        tab === "coins" ? (b.coinsEarned - a.coinsEarned || b.level - a.level) :
        (b.level - a.level || b.delivered - a.delivered || b.coinsEarned - a.coinsEarned)
      );
      // Podium order: Left (#2), Center (#1), Right (#3)
      podium.replaceChildren();
      const podOrder = [
        { idx: 1, place: 2, cls: "p2" },
        { idx: 0, place: 1, cls: "p1" },
        { idx: 2, place: 3, cls: "p3" }
      ];
      for (const slotDef of podOrder) {
        const p = sorted[slotDef.idx];
        const col = document.createElement(p ? "button" : "div");
        if (p) col.type = "button";
        col.className = "cpPod " + slotDef.cls + (animate ? " anim" : "") + (p && currentUser && p.username === currentUser ? " me" : "");
        if (!p) {
          col.innerHTML = '<div class="cpPedestal empty"><i>' + slotDef.place + '</i></div>';
          podium.append(col);
          continue;
        }
        const avStage = document.createElement("div");
        avStage.className = "cpPodAvStage";
        if (slotDef.place === 1) {
          avStage.insertAdjacentHTML("beforeend",
            '<span class="cpFlag" aria-hidden="true"></span>' +
            '<span class="cpChampGlow" aria-hidden="true"></span>' +
            '<span class="cpCrownLaurel" aria-hidden="true"></span>' +
            '<span class="ljSpark s1" aria-hidden="true"></span>' +
            '<span class="ljSpark s2" aria-hidden="true"></span>'
          );
        } else {
          avStage.insertAdjacentHTML("beforeend", '<span class="cpMedalCrest ' + slotDef.cls + '" aria-hidden="true">' + slotDef.place + '</span>');
        }
        const av = document.createElement("span");
        av.className = "cpPodAv";
        av.append(makeCust(p.avatar));
        avStage.append(av);
        const ped = document.createElement("div");
        ped.className = "cpPedestal";
        ped.innerHTML =
          '<span class="cpPedNum">' + slotDef.place + '</span>' +
          '<b class="cpPedUser">@' + p.username + '</b>' +
          (p.title ? '<span class="cpPedTitle">' + p.title + '</span>' : '') +
          '<span class="cpPedScore">' + scoreMain(p, tab) + '</span>';
        col.append(avStage, ped);
        onTapButton(col, () => openPanel("publicProfile", { player: p, backTab: tab }));
        podium.append(col);
      }
      // Ranks 4+ compact borderless list
      list.replaceChildren();
      const rest = sorted.slice(3);
      if (!rest.length) {
        list.innerHTML = '<p class="cpListEnd">İlk 3 şampiyon kürsüde yerini aldı.</p>';
      } else {
        rest.forEach((p, rIdx) => {
          const rankNum = rIdx + 4;
          const row = document.createElement("button");
          row.type = "button";
          row.className = "cpRow" + (currentUser && p.username === currentUser ? " me" : "");
          const rEl = document.createElement("span");
          rEl.className = "cpRank";
          rEl.textContent = String(rankNum);
          const av = document.createElement("span");
          av.className = "cpAv";
          av.append(makeCust(p.avatar));
          const mid = document.createElement("div");
          mid.className = "cpMid";
          mid.innerHTML = '<div class="cpNameLine"><b>@' + p.username + '</b><em>Lv.' + p.level + '</em></div>' +
            (p.title ? '<span class="cpTitle">' + p.title + '</span>' : '');
          const sc = document.createElement("div");
          sc.className = "cpScore";
          sc.innerHTML = '<b>' + scoreMain(p, tab) + '</b><span>' + scoreSub(p, tab) + '</span>';
          row.append(rEl, av, mid, sc);
          onTapButton(row, () => openPanel("publicProfile", { player: p, backTab: tab }));
          list.append(row);
        });
      }
      renderMySticky(sorted);
    };
    const tabDefs = [
      ["level", "Seviye", '<svg class="cpTabSvg paw" viewBox="0 0 48 46" aria-hidden="true"><use href="#pati"/></svg>'],
      ["collection", "Koleksiyon", '<span class="cpTabSvg">' + svgBook + '</span>'],
      ["delivered", "Teslimat", '<span class="cpTabSvg">' + svgBox + '</span>'],
      ["coins", "Altın", '<i class="colRico coin" aria-hidden="true"></i>']
    ];
    const tabBtns = [];
    for (const [k, label, ico] of tabDefs) {
      const t = document.createElement("button");
      t.type = "button";
      t.className = "cpTab";
      t.innerHTML = ico + '<span>' + label + '</span>';
      t.setAttribute("aria-pressed", String(k === tab));
      onTapButton(t, () => {
        if (tab === k) return;
        tab = k;
        tabBtns.forEach(([bk, btn]) => btn.setAttribute("aria-pressed", String(bk === tab)));
        if (lbCache) renderRows(lbCache, true);
      });
      tabBtns.push([k, t]);
      tabs.append(t);
    }
    if (lbCache) {
      renderRows(lbCache, true);
      if (Date.now() - lbFetchedAt >= LB_TTL_MS) {
        fetchLeaderboard(true).then(rows => { if (rows) renderRows(rows, false); }).catch(() => {});
      }
    } else {
      list.innerHTML = Array(5).fill('<div class="lbSkel" aria-hidden="true"><span></span><i></i><b></b></div>').join("");
      renderMySticky([]);
      fetchLeaderboard(true).then(rows => {
        renderRows(rows, true);
      }).catch(() => {
        if (panel === "leaderboard" && list.isConnected) list.innerHTML = '<p class="sub cpEmpty">Sıralama yüklenemedi.</p>';
      });
    }
  } else if (type === "publicProfile") {
    const p = slot?.player;
    const backTab = slot?.backTab ?? "level";
    if (!p) { openPanel("leaderboard", backTab); return; }
    $("title").textContent = "";
    $("title").hidden = true;
    const svgBack = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.5 3.2L5.5 8l5 4.8"/></svg>';
    const head = add("div", "", "ppPickHead");
    const back = document.createElement("button");
    back.type = "button";
    back.className = "ppBack";
    back.innerHTML = svgBack + '<span>Sıralama</span>';
    onTapButton(back, () => openPanel("leaderboard", backTab));
    const h = document.createElement("div");
    h.className = "ppPickTitle";
    h.innerHTML = '<b>Oyuncu Pasaportu</b>';
    head.append(back, h);
    const sheet = add("div", "", "ppSheet");
    const hero = document.createElement("div");
    hero.className = "ppHero";
    const av = document.createElement("div");
    av.className = "ppPortrait readonly";
    const avFrame = document.createElement("span");
    avFrame.className = "ppPortraitFrame";
    const img = document.createElement("span");
    img.className = "custImg";
    img.style.backgroundPosition = custPos(p.avatar?.kind === "cust" ? p.avatar.id : 0);
    avFrame.append(img);
    const lvSeal = document.createElement("span");
    lvSeal.className = "ppLvSeal";
    lvSeal.textContent = "Lv." + p.level;
    av.append(avFrame, lvSeal);
    const ident = document.createElement("div");
    ident.className = "ppIdentity";
    const kicker = document.createElement("span");
    kicker.className = "ppKicker";
    kicker.textContent = "PURRTOPIA PASAPORTU";
    const nameEl = document.createElement("h3");
    nameEl.className = "ppName";
    nameEl.textContent = "@" + p.username;
    ident.append(kicker, nameEl);
    if (p.title) {
      const ttl = document.createElement("span");
      ttl.className = "ppTitleRibbon has readonly";
      ttl.textContent = p.title;
      ident.append(ttl);
    }
    hero.append(av, ident);
    const shelf = document.createElement("div");
    shelf.className = "ppShelf";
    const scHead = document.createElement("div");
    scHead.className = "ppSecHead";
    scHead.innerHTML = '<span>MADALYA VİTRİNİ</span>';
    const slots = document.createElement("div");
    slots.className = "ppShelfSlots";
    for (let k = 0; k < 3; k++) {
      const b = p.badges?.[k];
      const sl = document.createElement("div");
      sl.className = "ppMedalSlot readonly" + (b?.cat ? " filled" : "");
      if (b?.cat) sl.innerHTML = '<div class="achBadge ' + b.cat + '"><i>' + (b.tier ?? 1) + '</i></div>';
      else sl.innerHTML = '<span class="ppSlotDash"></span>';
      slots.append(sl);
    }
    shelf.append(scHead, slots);
    const ledger = document.createElement("div");
    ledger.className = "ppLedger";
    const ledgerHead = document.createElement("div");
    ledgerHead.className = "ppSecHead";
    ledgerHead.innerHTML = '<span>BAHÇE KAYITLARI</span>';
    const ledgerGrid = document.createElement("div");
    ledgerGrid.className = "ppLedgerGrid";
    for (const [lbl, val] of [
      ["Birleştirme", fmtNum(p.merges)],
      ["Teslimat", fmtNum(p.delivered)],
      ["Kazanılan Altın", fmtNum(p.coinsEarned)],
      ["Koleksiyon", p.collection + " / " + Tahta.maxDiscoveries]
    ]) {
      const cell = document.createElement("div");
      cell.className = "ppLedgerCell";
      cell.innerHTML = '<b>' + val + '</b><span>' + lbl + '</span>';
      ledgerGrid.append(cell);
    }
    ledger.append(ledgerHead, ledgerGrid);
    sheet.append(hero, shelf, ledger);
  } else if (type === "login") {
    const login = Tahta.loginStatus(state);
    $("title").textContent = "";
    $("title").hidden = true;
    const svgCheck = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.2 8.4l3.1 3.1 6.5-6.8"/></svg>';
    const claimedCount = !login.canClaim && login.day === 0 && login.lastDay ? 7 : login.day;
    const doClaim = () => {
      if (!login.canClaim) return;
      const rw = Tahta.loginRewards[login.day];
      const next = Tahta.claimLoginReward(state);
      if (!next) return;
      commit(next);
      draw();
      chime(523, 659, 784, 1046);
      toast(rw.day + ". Gün ödülü alındı: " + rw.label);
      openPanel("login");
    };
    const root = add("div", "", "ljRoot");
    const head = document.createElement("div");
    head.className = "ljHead";
    head.innerHTML =
      '<div class="ljSign">' +
        '<b class="ljSignTitle">Hazine Yolculuğu</b>' +
      '</div>';
    const map = document.createElement("div");
    map.className = "ljMap";
    // Trail coordinates (% of map) aligned to the winding cobblestone path on trail-bg.webp
    const coords = [
      [22, 13],
      [60, 19],
      [76, 33],
      [35, 42],
      [23, 55],
      [67, 62]
    ];
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "ljPathSvg");
    svg.setAttribute("viewBox", "0 0 100 133");
    svg.setAttribute("preserveAspectRatio", "none");
    const pts = [...coords, [50, 84]].map(([x, y]) => [x, y * 1.33]);
    for (let s = 0; s < pts.length - 1; s++) {
      const [x1, y1] = pts[s], [x2, y2] = pts[s + 1];
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("x1", String(x1));
      line.setAttribute("y1", String(y1));
      line.setAttribute("x2", String(x2));
      line.setAttribute("y2", String(y2));
      line.setAttribute("class", s < claimedCount ? "ljSeg done" : "ljSeg");
      svg.append(line);
    }
    map.append(svg);
    const shortVal = r => r.coins ? fmtNum(r.coins) + " Altın" :
      r.chests ? r.chests + " Enerji Sandığı" :
      r.gemChests ? r.gemChests + " Elmas Sandığı" : r.label;
    for (let i = 0; i < 6; i++) {
      const r = Tahta.loginRewards[i];
      const done = i < claimedCount;
      const isNext = login.canClaim && i === login.day;
      const isTomorrow = !login.canClaim && i === login.day && claimedCount < 7;
      const stop = document.createElement(isNext ? "button" : "div");
      if (isNext) stop.type = "button";
      stop.className = "ljStop" + (done ? " done" : isNext ? " current" : isTomorrow ? " tomorrow" : " locked");
      stop.style.left = coords[i][0] + "%";
      stop.style.top = coords[i][1] + "%";
      const ped = document.createElement("div");
      ped.className = "ljPed";
      const base = document.createElement("span");
      base.className = "ljPedBase";
      base.setAttribute("aria-hidden", "true");
      const art = document.createElement("div");
      art.className = "ljArt";
      if (r.coins) art.innerHTML = '<i class="colRico coin" aria-hidden="true"></i>';
      else if (r.gemChests) art.append(pet(Tahta.gemChest));
      else art.append(pet(Tahta.energyChest));
      ped.append(base, art);
      if (isNext) {
        ped.insertAdjacentHTML("beforeend", '<span class="ljGlow" aria-hidden="true"></span><span class="ljSpark s1" aria-hidden="true"></span><span class="ljSpark s2" aria-hidden="true"></span>');
      }
      const dayBadge = document.createElement("span");
      dayBadge.className = "ljDayNum";
      dayBadge.textContent = r.day + ". Gün";
      if (done) {
        const seal = document.createElement("span");
        seal.className = "ljSeal";
        seal.innerHTML = svgCheck;
        ped.append(seal);
      } else if (isNext) {
        const nowTag = document.createElement("span");
        nowTag.className = "ljNowTag";
        nowTag.textContent = "Bugün";
        ped.append(nowTag);
      } else if (isTomorrow) {
        const tomTag = document.createElement("span");
        tomTag.className = "ljTomTag";
        tomTag.textContent = "Yarın";
        ped.append(tomTag);
      }
      const lbl = document.createElement("span");
      lbl.className = "ljVal";
      lbl.textContent = shortVal(r);
      stop.append(dayBadge, ped, lbl);
      if (isNext) onTapButton(stop, doClaim);
      map.append(stop);
    }
    // Day 7 Grand Finale Clearing
    const r7 = Tahta.loginRewards[6];
    const d7Done = 6 < claimedCount;
    const d7Next = login.canClaim && login.day === 6;
    const d7Tom = !login.canClaim && login.day === 6 && claimedCount < 7;
    const grand = document.createElement(d7Next ? "button" : "div");
    if (d7Next) grand.type = "button";
    grand.className = "ljGrand" + (d7Done ? " done" : d7Next ? " current" : d7Tom ? " tomorrow" : "");
    grand.innerHTML =
      '<div class="ljGrandStage">' +
        '<span class="ljRays" aria-hidden="true"></span>' +
        '<span class="ljSpark s1" aria-hidden="true"></span>' +
        '<span class="ljSpark s2" aria-hidden="true"></span>' +
        '<span class="ljSpark s3" aria-hidden="true"></span>' +
        '<span class="ljChestArt" aria-hidden="true"></span>' +
        (d7Done ? '<span class="ljSeal grand">' + svgCheck + '</span>' : '') +
      '</div>' +
      '<div class="ljGrandMeta">' +
        '<span class="ljGrandKicker">' + (d7Next ? '7. GÜN · BUGÜN HAZIR' : d7Tom ? '7. GÜN · YARIN' : d7Done ? '7. GÜN · KEŞFEDİLDİ' : '7. GÜN · BÜYÜK HAZİNE') + '</span>' +
        '<b class="ljGrandVal">' + r7.label + '</b>' +
      '</div>';
    if (d7Next) onTapButton(grand, doClaim);
    map.append(grand);
    root.append(head, map);
    if (login.canClaim) {
      const foot = document.createElement("div");
      foot.className = "ljFoot";
      const rw = Tahta.loginRewards[login.day];
      const cta = document.createElement("button");
      cta.type = "button";
      cta.className = "ljClaimBtn";
      cta.textContent = rw.day + ". Gün Ödülünü Al · " + rw.label;
      onTapButton(cta, doClaim);
      foot.append(cta);
      root.append(foot);
    }
  } else if (type === "daily") {
    clearTimeout(shopTimer);
    const daily = Tahta.ensureDaily(state);
    if (state.daily?.day !== daily.day || !Array.isArray(state.daily?.quests)) commit({ ...state, daily });
    const qList = daily.quests ?? [];
    const doneCnt = daily.claimed.length;
    const totalCnt = qList.length;
    const cm = daily.claimedMilestones ?? [];
    $("title").textContent = "Günlük Görevler";
    const head = add("div", "", "dqHead");
    const topMeta = document.createElement("div");
    topMeta.className = "dqMetaRow";
    const pill = document.createElement("span");
    pill.className = "dqPill";
    pill.textContent = doneCnt + "/" + totalCnt + " tamamlandı";
    const sub = document.createElement("span");
    sub.className = "dqSub dqClock";
    topMeta.append(pill, sub);
    const updateDailyClock = () => {
      if (panel !== "daily") return;
      const fresh = Tahta.ensureDaily(state);
      if (fresh.day !== daily.day) {
        commit({ ...state, daily: fresh });
        draw();
        openPanel("daily");
        toast("Günlük görevler yenilendi!");
        return;
      }
      const remSec = Math.max(0, Math.ceil(Tahta.msUntilMidnight() / 1000));
      const hh = String(Math.floor(remSec / 3600)).padStart(2, "0");
      const mm = String(Math.floor((remSec % 3600) / 60)).padStart(2, "0");
      const ss = String(remSec % 60).padStart(2, "0");
      sub.textContent = "Yenilenme: " + hh + ":" + mm + ":" + ss;
      shopTimer = setTimeout(updateDailyClock, 1000);
    };
    updateDailyClock();
    const track = document.createElement("div");
    track.className = "dqTrack";
    const trackBar = document.createElement("div");
    trackBar.className = "dqTrackBar";
    const trackFill = document.createElement("i");
    trackFill.style.width = Math.min(100, Math.round((doneCnt / Math.max(1, totalCnt)) * 100)) + "%";
    trackBar.append(trackFill);
    const chests = document.createElement("div");
    chests.className = "dqChests";
    for (const m of Tahta.dailyMilestones) {
      const got = cm.includes(m.goal);
      const can = doneCnt >= m.goal && !got;
      const ch = document.createElement("button");
      ch.type = "button";
      ch.className = "dqChest" + (got ? " done" : can ? " ready" : "");
      ch.disabled = !can;
      const artBox = document.createElement("span");
      artBox.className = "dqChestArt";
      if (m.gemChests) artBox.append(pet(Tahta.gemChest));
      else artBox.innerHTML = '<i class="colRico ' + m.ico + '"></i>';
      if (got) {
        const chk = document.createElement("em");
        chk.className = "dqChestChk";
        chk.textContent = "✓";
        artBox.append(chk);
      }
      const gLbl = document.createElement("b");
      gLbl.textContent = m.goal + " Görev";
      const rLbl = document.createElement("span");
      rLbl.textContent = got ? "Alındı" : can ? "Al · " + m.label : m.label;
      ch.append(artBox, gLbl, rLbl);
      if (can) onTapButton(ch, () => {
        const next = Tahta.claimDailyMilestone(state, m.goal);
        if (!next) return;
        commit(next);
        draw();
        chime(523, 659, 784, 1046);
        toast("Sandık ödülü: " + m.label);
        openPanel("daily");
      });
      chests.append(ch);
    }
    track.append(trackBar, chests);
    head.append(topMeta, track);
    const readyQuests = qList.filter(q => !daily.claimed.includes(q.id) && (daily[q.field ?? q.id] ?? 0) >= q.goal);
    const readyMs = Tahta.dailyMilestones.filter(m => doneCnt >= m.goal && !cm.includes(m.goal));
    const totalReady = readyQuests.length + readyMs.length;
    if (totalReady > 0) {
      const allBtn = add("button", "Tümünü Al (" + totalReady + ")", "achClaimAll");
      allBtn.type = "button";
      onTapButton(allBtn, () => {
        let cur = state, cnt = 0;
        for (const q of readyQuests) {
          const n = Tahta.claimDaily(cur, q.id);
          if (n) { cur = n; cnt++; }
        }
        for (const m of Tahta.dailyMilestones) {
          const n = Tahta.claimDailyMilestone(cur, m.goal);
          if (n) { cur = n; cnt++; }
        }
        if (!cnt) return;
        commit(cur);
        draw();
        chime(523, 659, 784, 1046);
        toast(cnt + " ödül alındı!");
        openPanel("daily");
      });
    }
    const list = add("div", "", "dailyList");
    const diffLabel = { easy: "Kolay", medium: "Orta", hard: "Zor" };
    const ordered = qList.slice().sort((a, b) => {
      const aDone = daily.claimed.includes(a.id), bDone = daily.claimed.includes(b.id);
      const aRdy = !aDone && (daily[a.field ?? a.id] ?? 0) >= a.goal;
      const bRdy = !bDone && (daily[b.field ?? b.id] ?? 0) >= b.goal;
      return Number(bRdy) - Number(aRdy) || Number(aDone) - Number(bDone);
    });
    for (const q of ordered) {
      const val = Math.min(q.goal, daily[q.field ?? q.id] ?? 0);
      const claimed = daily.claimed.includes(q.id);
      const ready = val >= q.goal && !claimed;
      const pct = Math.min(100, Math.round(val * 100 / q.goal));
      const fType = q.kind === "orders" || q.kind === "coins" ? "orders" : q.kind === "combos" || q.kind === "hybrids" || q.kind === "legendary" ? "specials" : "merges";
      const g0 = q.reward.gifts?.[0];
      const rType = q.reward.coins ? "coin" : q.reward.gemChests ? "gem" : g0 === 92 ? "e2" : g0 === 93 ? "e3" : g0 === 82 ? "g2" : "energy";
      const row = document.createElement("div");
      row.className = "dqRow" + (claimed ? " claimed" : ready ? " ready" : "");
      const leftIco = document.createElement("span");
      leftIco.className = "dqQuestArt";
      if (q.kind === "spawnCat") leftIco.append(pet(1));
      else if (q.kind === "spawnDog") leftIco.append(pet(-1));
      else if (q.kind === "spawnMouse") leftIco.append(pet(11));
      else if (q.kind === "spawnRabbit") leftIco.append(pet(101));
      else if (q.kind === "spawnItem") leftIco.append(pet(21));
      else if (q.kind === "reachLevel") leftIco.append(pet(Number((q.field ?? "lv3").slice(2)) || 3));
      else if (q.kind === "combos") leftIco.append(hybridPet(Tahta.catItemRecipes[0]));
      else if (q.kind === "hybrids") leftIco.append(hybridPet(Tahta.recipes[0]));
      else if (q.kind === "legendary") leftIco.append(hybridPet(Tahta.tripleRecipes[0]));
      else if (q.kind === "prismatic") leftIco.append(hybridPet(Tahta.prismaticRecipes[0]));
      else if (q.kind === "energy") leftIco.innerHTML = '<i class="colRico energy"></i>';
      else if (q.kind === "coins") leftIco.innerHTML = '<i class="colRico coin"></i>';
      else if (q.kind === "orders") leftIco.innerHTML = '<span class="achBadge orders"></span>';
      else leftIco.innerHTML = '<span class="achBadge merges"></span>';
      const mid = document.createElement("div");
      mid.className = "dqMid";
      mid.innerHTML = '<span class="dqTitle"><i class="dqDiff ' + (q.diff ?? "easy") + '">' + (diffLabel[q.diff] ?? "Kolay") + '</i>' + q.label + '</span>' +
        '<span class="dqBar"><span class="dqBarFill" style="width:' + pct + '%"></span></span>' +
        '<span class="dqProg">' + fmtNum(val) + '/' + fmtNum(q.goal) + '</span>';
      const right = document.createElement("div");
      right.className = "dqRight";
      if (ready) {
        const amt = q.reward.coins ?? q.reward.gemChests ?? q.reward.chests ?? q.reward.gifts?.length ?? 1;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dqClaimBtn";
        btn.innerHTML = '<span>Al</span><span class="dqRewIco ' + rType + '" aria-hidden="true"></span><span>+' + amt + '</span>';
        onTapButton(btn, () => {
          const next = Tahta.claimDaily(state, q.id);
          if (!next) return;
          commit(next);
          draw();
          chime(659, 880, 1046);
          openPanel("daily");
        });
        right.append(btn);
      } else {
        right.innerHTML = '<span class="dqRewIco ' + rType + '" aria-hidden="true"></span>' +
          '<span class="dqRewTxt">' + (claimed ? "Alındı ✓" : q.text) + '</span>';
        if (!claimed && (daily.rerollUsed ?? 0) < 1) {
          const rr = document.createElement("button");
          rr.type = "button";
          rr.className = "dqRerollBtn";
          rr.title = "Görevi değiştir (Günlük 1 ücretsiz hak)";
          rr.setAttribute("aria-label", "Görevi değiştir");
          rr.textContent = "↻";
          onTapButton(rr, () => {
            if (!window.confirm("Bu görevi aynı zorlukta yeni bir görevle değiştirmek istiyor musun? (Günlük 1 ücretsiz hak)")) return;
            const next = Tahta.rerollDailyQuest(state, q.id);
            if (!next) { toast("Değiştirilebilecek başka görev bulunamadı."); return; }
            commit(next);
            draw();
            chime(587, 784);
            toast("Görev değiştirildi!");
            openPanel("daily");
          });
          right.append(rr);
        }
      }
      row.append(leftIco, mid, right);
      list.append(row);
    }
  } else if (type === "order") {
    const order = Tahta.order(state, slot);
    const { animal, level, amount, available } = order;
    $("title").textContent = petName(animal,true) + " siparişi";
    const hero = pet(animal);
    hero.classList.add("hero");
    content.append(hero);
    add("p", amount + " × " + petName(animal) + " · " + Math.min(available, amount) + "/" + amount);
    content.append(rewardIcons(order, "payout"));
    add("p", level === 1 ? ((animal < 0 || Tahta.isDogItem(animal) ? "Köpek" : Tahta.isMouse(animal) || Tahta.isMouseItem(animal) ? "Fare" : Tahta.isRabbit(animal) || Tahta.isRabbitItem(animal) ? "Tavşan" : "Kedi") + " sepetinden çıkar.") :
      "Bir " + petName(animal, true) + " için iki " + petName(Tahta.prevPiece(animal), true) + " birleştir.");
    if (order.opensRecipe) add("p", "Sıradaki özel tarif için anahtarlı siparişleri teslim et.");
    add("p", "Depodaki parçaları teslim etmek için tahtaya taşı.", "sub");
    button("Tahtaya dön", closePanel, "main");
  } else if (type === "hybridOrder" || type === "hybridDetail") {
    const detail = type === "hybridDetail";
    const r = detail ? slot : Tahta.order(state,slot);
    $("title").textContent = r.name;
    const hero = hybridPet(r);
    hero.classList.add("hero");
    content.append(hero);
    add("span", r.rarity, "rarity" + (r.prismatic ? " prismatic" : r.triple ? " legend" : ""));
    content.append(labeledParents(r));
    if (detail) {
      add("p", "Üretim süresi " + duration(r.seconds) + " · " + state.collection[r.id] + " kez üretildi", "sub");
      const backTab = r.prismatic ? "prismatic" : r.triple ? "legendary" : r.item ? "combos" : "hybrids";
      button("Bahçeme dön", () => {
        openPanel("album", backTab);
        $("hybridGrid").scrollTop = albumScroll;
      }, "main");
    } else {
      content.append(rewardIcons(r, "payout"));
      if (r.producing || r.seconds > 0) {
        const pill = add("div", "", "hybridClockPill");
        pill.append(r.producing ? "Hazırlanıyor · " : "Süre · ");
        const clock = document.createElement("span");
        clock.className = "hybridTime";
        clock.dataset.slot = r.slot;
        clock.textContent = duration(r.producing ? Math.max(0, Math.ceil((r.endsAt - Date.now()) / 1000)) : r.seconds);
        pill.append(clock);
      }
      const actions = document.createElement("div");
      actions.className = "modalActions";
      const makeAction = (label, action, kind = "") => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "choice " + kind;
        btn.textContent = label;
        onTapButton(btn, action);
        actions.append(btn);
        return btn;
      };
      if (!r.producing && !r.merged) {
        const price = Tahta.refreshPrice(state);
        makeAction("↻ Yenile" + (price ? " · " + price + " 💎" : ""), () => {
          if (price!==Tahta.refreshPrice(state)) return openPanel("hybridOrder",slot);
          if (state.gems<price) return toast("Yeterli elmas yok.");
          const next=Tahta.refreshSpecial(state,slot);
          if (!next) return toast("Uygun başka tarif yok.");
          commit(next);
          closePanel();
          draw();
          toast("Yeni sipariş geldi!");
        });
        makeAction("Tahtaya dön", closePanel, "main");
      } else if (r.producing && r.endsAt > Date.now()) {
        const cost = Tahta.skipCost(r);
        const skipBtn = makeAction("Süreyi Geç · " + cost + " 💎", () => {
          if (state.gems < cost) return toast(cost + " elmas gerekiyor.");
          const next = Tahta.skipHybrid(state, r.slot);
          if (!next) return;
          commit(next);
          draw();
          closePanel();
          chime(523, 659, 784, 1046);
          toast(r.name + " hazır!");
        }, state.gems >= cost ? "main" : "");
        if (state.gems < cost) skipBtn.disabled = true;
        makeAction("Tahtaya dön", closePanel);
      } else {
        makeAction("Tahtaya dön", closePanel, "main");
      }
      content.append(actions);
    }
  } else if (type === "basket") {
    const kind = ["cat", "dog", "mouse", "rabbit"].includes(slot) ? slot : "cat";
    const meta = {
      cat: { name: "Kedi Sepeti", btn: $("spawn"), open: true },
      dog: { name: "Köpek Sepeti", btn: $("dogSpawn"), open: Tahta.dogsUnlocked(state) },
      mouse: { name: "Fare Sepeti", btn: $("mouseSpawn"), open: Tahta.miceUnlocked(state) },
      rabbit: { name: "Tavşan Sepeti", btn: $("rabbitSpawn"), open: Tahta.rabbitsUnlocked(state) }
    };
    $("title").textContent = "Sepet Geliştirme";
    const tabs = add("div", "", "albumTabs");
    for (const k of ["cat", "dog", "mouse", "rabbit"]) {
      const m = meta[k];
      const lv = state.basketLevels?.[k] ?? 1;
      const tab = document.createElement("button");
      tab.append(m.name.replace(" Sepeti", ""), document.createElement("br"), m.open ? "Lv." + lv + "/10" : "Kilitli");
      tab.setAttribute("aria-pressed", k === kind);
      tab.disabled = !m.open;
      onTapButton(tab, () => openPanel("basket", k));
      tabs.append(tab);
    }
    const lv = state.basketLevels?.[kind] ?? 1;
    const curOdds = Tahta.basketOdds[lv];
    const nextOdds = lv < 10 ? Tahta.basketOdds[lv + 1] : null;
    const curHigh = Math.max(0, 100 - (curOdds?.[0] ?? 100));
    const nextHigh = nextOdds ? Math.max(0, 100 - (nextOdds[0] ?? 100)) : null;
    const highDelta = nextHigh !== null ? nextHigh - curHigh : 0;
    const evolves = lv < 10 && Tahta.basketStage(lv + 1) > Tahta.basketStage(lv);

    const card = add("div", "", "basketCard");
    const head = document.createElement("div");
    head.className = "basketHead";
    head.innerHTML = '<h3>' + meta[kind].name + '</h3><span class="basketMeta">1 Enerji / üretim</span>';

    const compare = document.createElement("div");
    compare.className = "basketCompare";
    const makeStageBox = (level, cls, tagText, pillText) => {
      const box = document.createElement("div");
      box.className = "basketStageBox " + cls;
      if (tagText) {
        const tag = document.createElement("em");
        tag.className = "basketEvoTag";
        tag.textContent = tagText;
        box.append(tag);
      }
      const img = document.createElement("img");
      img.src = Tahta.basketSprite(kind, level);
      img.alt = "";
      const pill = document.createElement("span");
      pill.className = "basketLvPill" + (cls === "next" ? " next" : cls === "max" ? " max" : "");
      pill.textContent = pillText;
      box.append(img, pill);
      return box;
    };
    if (nextOdds) {
      const arrow = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      arrow.setAttribute("class", "basketArrow");
      arrow.setAttribute("viewBox", "0 0 28 28");
      arrow.setAttribute("aria-hidden", "true");
      arrow.innerHTML = '<path d="M5 14H22M16 8L22.5 14L16 20" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
      compare.append(
        makeStageBox(lv, "cur", "", "Lv." + lv),
        arrow,
        makeStageBox(lv + 1, "next", evolves ? "Yeni görünüm" : "", "Lv." + (lv + 1))
      );
    } else {
      compare.append(makeStageBox(10, "max", "", "Lv.10 · Maksimum"));
    }

    const gain = document.createElement("div");
    gain.className = "basketGain" + (nextOdds ? "" : " max");
    if (nextOdds) {
      const newTierHtml = nextOdds.length > curOdds.length
        ? '<small class="basketGainNew">Yeni: Lv.' + nextOdds.length + ' (%' + nextOdds[nextOdds.length - 1] + ')</small>'
        : '';
      gain.innerHTML =
        '<span class="basketGainLabel">Lv.2 ve üstü</span>' +
        '<div class="basketGainMain">' +
        '<strong class="basketGainVal">%' + curHigh + ' <span class="basketGainArrow" aria-hidden="true">→</span> %' + nextHigh + '</strong>' +
        '<span class="basketGainDelta">+' + highDelta + '%</span>' +
        '</div>' + newTierHtml;
    } else {
      gain.innerHTML =
        '<span class="basketGainLabel">Lv.2 ve üstü</span>' +
        '<div class="basketGainMain">' +
        '<strong class="basketGainVal">%' + curHigh + '</strong>' +
        '<span class="basketGainDelta max">Maksimum</span>' +
        '</div>';
    }

    const details = document.createElement("details");
    details.className = "basketDetails";
    const summary = document.createElement("summary");
    summary.className = "basketDetailsSummary";
    summary.innerHTML = '<span>Ayrıntılar</span><small>Seviye dağılımı</small>';
    const body = document.createElement("div");
    body.className = "basketDetailsBody";
    const table = document.createElement("div");
    table.className = "oddsTable";
    const maxLen = nextOdds ? Math.max(curOdds.length, nextOdds.length) : curOdds.length;
    for (let idx = 0; idx < maxLen; idx++) {
      const row = document.createElement("div");
      row.className = "oddsLine";
      const tier = document.createElement("b");
      tier.textContent = "Lv." + (idx + 1);
      const val = document.createElement("span");
      val.className = "oddsRange";
      if (nextOdds) {
        const c = curOdds[idx] ?? 0, n = nextOdds[idx] ?? 0, d = n - c;
        val.textContent = "%" + c + " → %" + n;
        const diff = document.createElement("span");
        if (c === 0 && n > 0) {
          diff.className = "oddsDiff new";
          diff.textContent = "Yeni";
        } else if (d > 0) {
          diff.className = "oddsDiff up";
          diff.textContent = "+" + d + "%";
        } else if (d < 0) {
          diff.className = "oddsDiff down";
          diff.textContent = d + "%";
        } else {
          diff.className = "oddsDiff";
          diff.textContent = "—";
        }
        row.append(tier, val, diff);
      } else {
        val.textContent = "%" + (curOdds[idx] ?? 0);
        row.append(tier, val);
      }
      table.append(row);
    }
    const note = document.createElement("p");
    note.className = "basketDetailsNote";
    note.textContent = "Henüz keşfedilmemiş seviyedeki hayvanlar doğrudan üretilmez.";
    body.append(table, note);
    details.append(summary, body);

    card.append(head, compare, gain, details);
    add("p", lv < 10 ? "Yükseltmek için Sepet Yükseltici’yi bu sepete sürükle." : "Bu sepet maksimum seviyeye ulaştı.", "sub");
    button("Tahtaya dön", closePanel);
  } else if (type === "storage") {
    const items = state.storage ?? [];
    const cap = state.storageCap ?? 3;
    const isEmpty = items.length === 0;
    $("title").textContent = "Depo (" + items.length + "/" + cap + ")";
    add("p", isEmpty
      ? "Hayvanı tahtadaki sandığa sürükleyerek sakla. Depodaki hayvanlar siparişlere sayılmaz."
      : "Depodaki hayvanlar siparişlere sayılmaz. Geri almak için hayvana dokun.", "sub");
    const grid = document.createElement("div");
    grid.className = "storageGrid";
    for (let i = 0; i < cap; i++) {
      if (i < items.length) {
        const animal = items[i];
        const card = document.createElement("button");
        card.type = "button";
        card.className = "storageSlot filled";
        card.append(pet(animal));
        const nm = document.createElement("span");
        nm.textContent = petName(animal, true);
        card.append(nm);
        onTapButton(card, () => {
          const next = Tahta.retrieveAnimal(state, i);
          if (!next) return toast("Tahtada boş kare yok.");
          commit(next);
          draw();
          chime(659, 880);
          openPanel("storage");
        });
        grid.append(card);
      } else if (isEmpty && i === 0) {
        const card = document.createElement("div");
        card.className = "storageSlot empty guideSlot";
        card.innerHTML =
          '<svg class="storageGuideArt" viewBox="0 0 72 56" aria-hidden="true">' +
            '<g fill="#8c5e3a" opacity=".28">' +
              '<path d="M13 21 L16 10 L23 17 Z"/>' +
              '<path d="M35 21 L32 10 L25 17 Z"/>' +
              '<ellipse cx="24" cy="24" rx="11.5" ry="10"/>' +
              '<ellipse cx="24" cy="40.5" rx="11" ry="10.5"/>' +
              '<path d="M32 45 C40 46 44 41 42 35" fill="none" stroke="#8c5e3a" stroke-width="4.2" stroke-linecap="round"/>' +
            '</g>' +
            '<path d="M40 20 C51 20 57 26 57 37" fill="none" stroke="#8a5a32" stroke-width="2.8" stroke-linecap="round" opacity=".82"/>' +
            '<path d="M51 32 L57 39 L63 32" fill="none" stroke="#8a5a32" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" opacity=".82"/>' +
          '</svg>' +
          '<span>Hayvanı sandığa sürükle</span>';
        grid.append(card);
      } else {
        const card = document.createElement("div");
        card.className = "storageSlot empty";
        card.innerHTML = '<span class="emptyPlus">·</span><span>Boş</span>';
        grid.append(card);
      }
    }
    content.append(grid);
    button("Tahtaya dön", closePanel, "main");
    if (cap < Tahta.maxStorage) {
      const cost = Tahta.storageCosts[cap];
      const expandBtn = button("+1 Depo Alanı · " + fmtNum(cost) + " Altın", () => {
        if (state.coins < cost) return toast(cost + " altın gerekiyor.");
        const next = Tahta.expandStorage(state);
        if (!next) return;
        commit(next);
        draw();
        chime(523, 659, 784);
        openPanel("storage");
      }, "storageExpand");
      if (state.coins < cost) expandBtn.disabled = true;
    } else {
      add("p", "Depo maksimum kapasiteye ulaştı.", "sub");
    }
  } else if (type === "levelUp") {
    const { before, after, newGifts } = slot;
    const step = Tahta.economy.levelChestInterval;
    const target = after + step - after % step;
    const milestone = Tahta.levelChests(after).length;
    const animalCount = newGifts.filter(g => Tahta.isCat(g) || Tahta.isDog(g) || Tahta.isMouse(g) || Tahta.isRabbit(g)).length;
    $("title").textContent = animalCount > 2 ? animalCount + " hayvan birden!" :
      milestone === 2 ? "Çifte sandık!" : "Seviye atladın!";
    const hero = add("div", "", "luHero");
    hero.innerHTML = '<i aria-hidden="true"></i><img alt="Mila ve Dudu"><div class="luMedal"><b></b></div><i aria-hidden="true"></i>';
    hero.querySelector("img").src = tutorialArt.celebrate;
    hero.querySelector("b").textContent = after;
    hero.querySelector("b").setAttribute("aria-label", "Seviye " + after);
    const unlocks = [
      [Tahta.hybridLevel, "Pembe kombinler açıldı!"],
      [Tahta.storageLevel, "Depo Sandığı açıldı!"],
      [Tahta.dogLevel, "Köpek Sepeti ve eşyaları açıldı!"],
      [Tahta.guideLevels.hybrid, "Mor melezler açıldı!"],
      [Tahta.mouseLevel, "Fare Sepeti ve eşyaları açıldı!"],
      [Tahta.guideLevels.legend, "Efsanevi melezler açıldı!"],
      [Tahta.rabbitLevel, "Tavşan Sepeti ve eşyaları açıldı!"],
      [Tahta.prismaticLevel, "Prizmatik tarifler açıldı!"]
    ];
    for (const [lv, message] of unlocks) {
      if (before < lv && after >= lv) add("div", message, "luUnlock");
    }
    add("div", "Hediye kutuna " + newGifts.length + " ödül eklendi", "luCaption");
    const list = add("div", "", "luRewards");
    const quantities = new Map();
    for (const g of newGifts) quantities.set(g, (quantities.get(g) ?? 0) + 1);
    for (const [g, count] of quantities) {
      const card = document.createElement("div");
      const chest = g === Tahta.energyChest || g === Tahta.gemChest;
      card.className = "luItem" + (chest ? " luChest" : "");
      const name = document.createElement("span");
      name.textContent = giftLabel(g) + (count > 1 ? " ×" + count : "");
      card.append(giftArt(g), name);
      list.append(card);
    }
    const next = add("div", "", "luNext");
    const chests = Tahta.levelChests(target);
    next.append(...chests.map(giftArt), "Seviye " + target + " ·");
    const label = document.createElement("b");
    label.textContent = chests.length === 2 ? "Çifte sandık" : giftLabel(chests[0]);
    next.append(label);
    button("Devam", closePanel, "main");
  } else if (type === "album") {
    $("title").textContent = "Bahçem";
    albumTab = slot ?? state.unclaimed?.map(Tahta.discoveryTab).find(Boolean) ?? "cats";
    showCollection(add);
    const reward = content.querySelector(".entry.claimable");
    if (reward) reward.scrollIntoView({block:"center", inline:"nearest", behavior:"instant"});
    else content.scrollTop = 0;
  } else if (type === "settings") {
    $("title").textContent = "Ayarlar";
    const prof = add("div", "", "setProfile");
    prof.innerHTML = '<span class="setPawIco" aria-hidden="true"></span>' +
      '<div class="setProfInfo"><b>' + (currentUser ? "@" + currentUser : "Misafir") + '</b>' +
      '<span><i class="setDot' + (authSession && currentUser ? " ok" : "") + '"></i>' + (authSession && currentUser ? "Google bağlı" : "Misafir") + '</span></div>';

    const sec1 = add("div", "Ses", "setSec");
    const makeToggle = (icoCls, label, on, onToggle) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "setRow";
      row.innerHTML = '<span class="setIco ' + icoCls + '" aria-hidden="true"></span>' +
        '<span class="setLbl">' + label + '</span>' +
        '<span class="setSwitch' + (on ? " on" : "") + '" aria-hidden="true"></span>';
      onTapButton(row, onToggle);
      content.append(row);
    };
    makeToggle("music", "Müzik", state.music !== false, () => {
      commit({ ...state, music: state.music === false });
      syncMusic();
      openPanel("settings");
    });
    makeToggle("sfx", "Ses efektleri", Boolean(state.sound), () => {
      commit({ ...state, sound: !state.sound });
      chime(659, 880);
      openPanel("settings");
    });
    makeToggle("book", "Birleştirme ipuçları", state.hints !== false, () => {
      commit({ ...state, hints: state.hints === false });
      resetIdleHint();
      openPanel("settings");
    });

    add("div", "Yardım", "setSec");
    const makeLink = (icoCls, label, action) => {
      const row = document.createElement("button");
      row.type = "button";
      row.className = "setRow";
      row.innerHTML = '<span class="setIco ' + icoCls + '" aria-hidden="true"></span>' +
        '<span class="setLbl">' + label + '</span>' +
        '<span class="setArrow" aria-hidden="true">›</span>';
      onTapButton(row, action);
      content.append(row);
    };
    makeLink("fb", "Öneri / Hata Bildir", () => openPanel("feedback"));
    makeLink("book", "Nasıl oynanır?", () => openPanel("help"));
    makeLink("book", state.tutorial.disabled ? "Eğitimleri aç" : "Eğitimleri kapat", () => {
      const disabled=!state.tutorial.disabled;
      saveGuide(disabled ? {...Tahta.pastGuides(state.level),disabled} : {disabled});
      openPanel("settings");
    });
    makeLink("book", "Eğitimi Tekrar Oynat", () => {
      closePanel();
      startTutorialReplay();
    });
    makeLink("book", "Gizlilik & Beta Kuralları", () => openPanel("privacy"));

    add("div", "Hesap", "setSec");
    if (authSession && currentUser) {
      const logoutBtn = document.createElement("button");
      logoutBtn.type = "button";
      logoutBtn.className = "setRow";
      logoutBtn.innerHTML = '<span class="setIco reset" aria-hidden="true"></span>' +
        '<span class="setLbl">Çıkış Yap</span>' +
        '<span class="setArrow" aria-hidden="true">›</span>';
      onTapButton(logoutBtn, () => {
        signOutGoogle();
      });
      content.append(logoutBtn);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "setRow setDangerRow";
      delBtn.innerHTML = '<span class="setIco reset" aria-hidden="true"></span>' +
        '<span class="setLbl">Hesabımı Sil</span>' +
        '<span class="setArrow" aria-hidden="true">›</span>';
      onTapButton(delBtn, () => openPanel("deleteAccount"));
      content.append(delBtn);
    } else {
      const gRow = document.createElement("button");
      gRow.type = "button";
      gRow.className = "setRow setGoogleRow";
      gRow.innerHTML = '<span class="setIco google" aria-hidden="true">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true">' +
          '<path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.83z"/>' +
          '<path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.1A12 12 0 0 0 12 24z"/>' +
          '<path fill="#FBBC05" d="M5.28 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.27a12 12 0 0 0 0 10.8l4.01-3.1z"/>' +
          '<path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.6l4.01 3.1C6.23 6.86 8.88 4.75 12 4.75z"/>' +
        '</svg></span>' +
        '<span class="setLbl">Google ile Kaydet</span>' +
        '<span class="setArrow" aria-hidden="true">›</span>';
      onTapButton(gRow, () => {
        gRow.disabled = true;
        startGoogleSignIn((m) => toast(m, 3400)).finally(() => { gRow.disabled = false; });
      });
      content.append(gRow);
    }

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "setReset";
    resetBtn.innerHTML = '<span class="setIco reset" aria-hidden="true"></span><span>Yeniden başla</span>';
    onTapButton(resetBtn, () => openPanel("reset"));
    content.append(resetBtn);
    add("p", "Sürüm: Beta 0.8.0", "sub setVer");
  } else if (type === "privacy") {
    $("title").textContent = "Gizlilik & Beta Kuralları";
    const list = add("div", "", "infoList");
    const items = [
      ["Verilerin Güvende", "Misafir oynarken ilerlemen yalnızca kendi cihazında saklanır; sunucuya kişisel bilgi gönderilmez."],
      ["Google ile Bulut Kayıt", "Hesabını bağladığında yalnızca seçtiğin oyuncu adı, e-postan ve bahçe ilerlemen yedekleme ile sıralama için tutulur."],
      ["Gizli E-posta", "Sıralama tablosunda yalnızca takma adın ve oyun istatistiklerin görünür; e-posta adresin kimseyle paylaşılmaz."],
      ["Beta Süreci & Hesap Silme", "Beta boyunca denge ve tasarım güncellemeleri yapılabilir. İstediğin zaman Ayarlar → Hesabımı Sil ile tüm verilerini kalıcı olarak kaldırabilirsin."]
    ];
    for (const [h, body] of items) {
      const card = document.createElement("div");
      card.className = "infoCard";
      card.innerHTML = "<b>" + h + "</b><span>" + body + "</span>";
      list.append(card);
    }
  } else if (type === "chooseName") {
    $("title").textContent = "Oyuncu Adını Seç";
    add("p", "Google hesabın bağlandı! Sıralama tablosunda e-postan yerine yalnızca seçtiğin bu ad görünecek. Mevcut bahçen sıfırlanmadan buluta aktarılacak.", "sub");
    const inp = document.createElement("input");
    inp.type = "text";
    inp.className = "nameBox";
    inp.placeholder = "ör. kedi_dostu";
    inp.maxLength = 20;
    inp.autocomplete = "off";
    inp.value = pendingSuggestedName || "";
    content.append(inp);
    const err = add("p", "", "authMsg");
    err.hidden = true;
    const saveBtn = button("Kaydet ve Devam Et", async () => {
      const clean = inp.value.trim().toLowerCase();
      if (!/^[a-z0-9_]{3,20}$/.test(clean)) {
        err.textContent = "3–20 karakter arasında sadece İngilizce harf, rakam ve _ kullan.";
        err.className = "authMsg";
        err.hidden = false;
        return;
      }
      saveBtn.disabled = true;
      err.hidden = true;
      try {
        const res = await sbRpc("claim_player_username", { p_username: clean, p_save: state }, false, true);
        if (res?.ok && res.username) {
          currentUser = res.username;
          pendingSuggestedName = "";
          try { localStorage.setItem(USER_KEY, currentUser); } catch {}
          closePanel();
          chime(523, 659, 784, 1046);
          toast("Hoş geldin @" + currentUser + "! Bahçen buluta kaydedildi.", 3400);
        } else if (res?.error === "username_taken") {
          err.textContent = "Bu oyuncu adı zaten alınmış, başka bir ad dene.";
          err.hidden = false;
        } else {
          err.textContent = "Kaydedilemedi, tekrar dene.";
          err.hidden = false;
        }
      } catch {
        err.textContent = "Sunucuya bağlanılamadı. İnternetini kontrol et.";
        err.hidden = false;
      } finally {
        saveBtn.disabled = false;
      }
    }, "main");
    inp.addEventListener("keydown", e => { if (e.key === "Enter") saveBtn.click(); });
    setTimeout(() => inp.focus({ preventScroll: true }), 80);
  } else if (type === "deleteAccount") {
    $("title").textContent = "Hesabımı Sil";
    add("p", "Bu işlem Google bağlantılı Purrtopia hesabını, buluttaki kaydını, sıralama tablosundaki profilini ve bu cihazdaki ilerlemeni KALICI olarak siler. Geri alınamaz.", "sub");
    const chkLabel = document.createElement("label");
    chkLabel.className = "delConfirmCheck";
    const chk = document.createElement("input");
    chk.type = "checkbox";
    chkLabel.append(chk, document.createTextNode("Tüm ilerlememin kalıcı olarak silineceğini onaylıyorum."));
    content.append(chkLabel);
    const err = add("p", "", "authMsg");
    err.hidden = true;
    const delConfirmBtn = button("Hesabımı Kalıcı Olarak Sil", async () => {
      if (!chk.checked) return;
      delConfirmBtn.disabled = true;
      err.hidden = true;
      try {
        const res = await sbRpc("delete_my_account", {}, false, true);
        if (!res?.ok) throw new Error(res?.error || "failed");
        const tok = authSession?.access_token;
        if (tok) {
          fetch(SB_URL + "/auth/v1/logout", {
            method: "POST",
            headers: { apikey: SB_KEY, Authorization: "Bearer " + tok },
            keepalive: true
          }).catch(() => {});
        }
        saveAuthSession(null);
        currentUser = "";
        cloudStatus = "idle";
        cloudDirty = false;
        clearTimeout(cloudTimer);
        try {
          localStorage.removeItem(USER_KEY);
          localStorage.removeItem(LOCAL_TS_KEY);
          localStorage.removeItem(CLOUD_TS_KEY);
          localStorage.removeItem(key);
          localStorage.removeItem(key + ".yedek");
        } catch {}
        state = Tahta.initial();
        firstLayout = true;
        draw();
        closePanel();
        if (typeof showTitleScreen === "function") showTitleScreen();
        toast("Hesabın ve tüm verilerin kalıcı olarak silindi.", 3600);
      } catch {
        err.textContent = "Hesap silinemedi. İnternet bağlantını kontrol edip tekrar dene.";
        err.hidden = false;
        delConfirmBtn.disabled = false;
      }
    }, "danger");
    delConfirmBtn.disabled = true;
    chk.addEventListener("change", () => { delConfirmBtn.disabled = !chk.checked; });
    button("Vazgeç", () => openPanel("settings"));
  } else if (type === "feedback") {
    $("title").textContent = "Öneri / Hata Bildir";
    add("p", "Fikirlerini veya bulduğun hataları doğrudan geliştiriciye ilet.", "sub");
    const ta = document.createElement("textarea");
    ta.className = "fbBox";
    ta.placeholder = "Önerini veya gördüğün hatayı yaz...";
    ta.maxLength = 420;
    content.append(ta);
    add("p", "Sürüm (Beta 0.4.0) ve ekran/cihaz bilgisi hata çözümünü hızlandırmak için otomatik eklenir.", "sub fbMetaNote");
    const sendBtn = button("Gönder", async () => {
      const text = ta.value.trim();
      if (text.length < 3) return toast("En az 3 karakter yaz.");
      sendBtn.disabled = true;
      const meta = "\n[v0.4.0 | " + window.innerWidth + "x" + window.innerHeight + " | " +
        (/Android/i.test(navigator.userAgent) ? "Android" : /iPhone|iPad/i.test(navigator.userAgent) ? "iOS" : "Web") +
        " | Lv." + (state.level || 1) + " | " + (authSession && currentUser ? "Bulut" : "Misafir") + "]";
      const fullMsg = (text + meta).slice(0, 500);
      try {
        const res = await sbRpc("submit_feedback", { p_username: currentUser || "misafir", p_message: fullMsg });
        if (res?.ok) {
          closePanel();
          chime(659, 880, 1046);
          toast("Önerin iletildi, teşekkürler!");
        } else toast("Gönderilemedi, tekrar dene.");
      } catch {
        toast("Sunucuya bağlanılamadı.");
      } finally {
        sendBtn.disabled = false;
      }
    }, "main");
    button("Geri dön", () => openPanel("settings"));
  } else if (type === "help") {
    $("title").textContent = "Nasıl Oynanır?";
    const list = add("div", "", "infoList");
    const items = [
      ["Birleştir & Yükselt", "Aynı tür ve seviyedeki iki hayvanı veya eşyayı üst üste sürükleyip birleştirerek bir üst seviyeye çıkar."],
      ["Sipariş Türleri", "Pembe Kombinler (hayvan + eşya) anında teslim edilir; Mor Melezler ve Altın Efsaneviler tahtada süreyle hazırlanır."],
      ["Açılan Özellikler", "Lv.5 Depo Sandığı · Lv.8 Köpek Sepeti · Lv.9 Mor Melezler · Lv.18 Fare Sepeti · Lv.20 Efsaneviler."],
      ["Sandıklar", "Enerji ve Elmas Sandıklarını tahtaya indirip aç; çıkan şişe ve elmasları birleştirerek daha büyük ödüller topla."],
      ["Sepet Yükseltme", "Her 2 seviyede gelen Sepet Yükseltici’yi sepetlerin üzerine sürükleyip Lv.10’a kadar güçlendirebilirsin."],
      ["Enerji & Çevrimdışı", "Enerjin 2 dakikada 1 yenilenir (üst sınır 100). Oyun kapalıyken de enerji ve üretim sayaçları işlemeye devam eder."]
    ];
    for (const [h, body] of items) {
      const card = document.createElement("div");
      card.className = "infoCard";
      card.innerHTML = "<b>" + h + "</b><span>" + body + "</span>";
      list.append(card);
    }
  } else if (type === "reset") {
    $("title").textContent = "Baştan başlansın mı?";
    add("p", "Tahtan, keşiflerin, siparişlerin ve altınların silinecek. İki Uykucu ile yeniden başlayacaksın.");
    button("Vazgeç", closePanel, "main");
    button("Sil ve yeniden başla", () => {
      const fresh = { ...Tahta.initial(), sound: state.sound };
      try {
        localStorage.setItem(key, JSON.stringify(fresh));
        localStorage.removeItem(key + ".yedek");
        saved = {};
      } catch { saved.offline = true; }
      firstLayout = true;
      $("discovery").hidden = true;
      replay=null;
      state = fresh;
      scheduleCloudSave();
      draw();
      closePanel();
      if (saved.offline) toast("Kayıt güncellenemedi. Yalnızca bu oturum sıfırlandı.");
    }, "danger");
  } else if (type === "space") {
    $("title").textContent = "Tahtada yer aç";
    const candidate=Tahta.spaceCandidate(state);
    if (!candidate) {
      add("p","Hazır siparişi teslim et, enerji veya elmas topla ya da yükselticiyi sepete sürükle.");
      button("Tahtaya dön", closePanel, "main");
    } else {
    add("p", "Bir " + petName(candidate) + " tahtadan kaldırılsın mı? Keşiflerin korunacak.");
    button("Bahçeye gönder", () => {
      const next=Tahta.makeSpace(state);
      if (!next || Tahta.spaceCandidate(state)!==candidate) return closePanel();
      commit(next);
      draw();
      closePanel();
    }, "main");
    button("Vazgeç", closePanel);
    }
  } else if (type === "complete") {
    const dog = slot < 0, mouse = Tahta.isMouse(slot), rabbit = Tahta.isRabbit(slot);
    $("title").textContent = rabbit ? "Tavşan albümü tamam!" : mouse ? "Fare albümü tamam!" : dog ? "Köpek albümü tamam!" : "Kedi albümü tamam!";
    const hero = pet(slot);
    hero.classList.add("hero");
    content.append(hero);
    add("p", rabbit ? "İlahi Tavşan da geldi. On iki tavşanın hepsi bahçende!" : mouse ? "Aurora da geldi. On iki farenin hepsi bahçende!" : dog ? "Astral da geldi. On iki köpeğin hepsi bahçende!" : "Prizma da geldi. On iki kedinin hepsi bahçende!");
    button("Bahçemi gör", () => openPanel("album", rabbit ? "rabbits" : mouse ? "mice" : dog ? "dogs" : "cats"), "main");
    button("Oynamaya devam et", closePanel);
  } else if (type === "broken") {
    $("title").textContent = "Kayıt okunamadı";
    add("p", "Eski kayıt korunuyor. Kayıt yapmadan oynayabilir veya yeni bir oyun başlatabilirsin.");
    button("Kaydetmeden oyna", closePanel);
    button("Yeni oyun", () => openPanel("reset"));
  }
  $("close").focus({ preventScroll: true });
}

onTapButton($("infoStrip"), () => {
  const g = $("infoStrip");
  if (g.dataset.basket) return openPanel("basket", g.dataset.basket);
  if (g.dataset.action === "storage") return openPanel("storage");
  if (g.dataset.action === "town") {
    cancelDrag();
    deselect();
    openTown();
    return;
  }
  if (g.dataset.action === "sort") {
    clearToolState();
    sortWithAnimation($("toolSort"));
    updateGuide();
    return;
  }
  if (g.dataset.slot !== undefined) return openPanel("hybridOrder", Number(g.dataset.slot));
});
onTapButton($("guide"), () => {
  const g = $("guide");
  if (g.dataset.basket) return openPanel("basket", g.dataset.basket);
  if (g.dataset.action === "storage") return openPanel("storage");
  if (g.dataset.action === "town") {
    cancelDrag();
    deselect();
    openTown();
    return;
  }
  if (g.dataset.action === "sort") {
    clearToolState();
    sortWithAnimation($("toolSort"));
    updateGuide();
    return;
  }
  if (g.dataset.slot !== undefined) return openPanel("hybridOrder", Number(g.dataset.slot));
});
onTapButton($("album"), () => openPanel("album"));
// Açan dokunuşun click olayı yeni ekrandaki inşa düğmesine gitmesin.
$("navTown").onclick=()=>{
  cancelDrag();
  deselect();
  openTown();
};
onTapButton($("navQuests"), () => openPanel("daily"));
onTapButton($("navShop"), () => openPanel("energy"));
onTapButton($("toolRank"), () => openPanel("leaderboard", "level"));
onTapButton($("toolLogin"), () => openPanel("login"));
function sortWithAnimation(button) {
  const icon = button?.querySelector("svg, img");
  if (icon?.animate) icon.animate(reduced.matches
    ? [{ opacity: .55 }, { opacity: 1 }]
    : [{ transform: "scale(1) rotate(0deg)" }, { transform: "scale(.85) rotate(-12deg)" },
       { transform: "scale(1.12) rotate(8deg)" }, { transform: "scale(1) rotate(0deg)" }],
    { duration: reduced.matches ? 220 : 420, easing: "ease-out" });
  const before = state;
  const next = Tahta.sortBoard(before);
  if (!next) return;
  const origins = new Map();
  if (!reduced.matches) {
    before.cells.forEach((value, i) => {
      if (!value || value === next.cells[i] || Tahta.working(before, i) || Tahta.lockedAt(before, i)) return;
      const art = tiles[i]?.querySelector(".pet");
      if (!art) return;
      const rect = art.getBoundingClientRect();
      if (!origins.has(value)) origins.set(value, []);
      origins.get(value).push({ x: rect.left, y: rect.top });
    });
  }
  deselect();
  commit(next);
  draw();
  next.cells.forEach((value, i) => {
    if (!value || value === before.cells[i] || Tahta.working(next, i) || Tahta.lockedAt(next, i)) return;
    const art = tiles[i]?.querySelector(".pet");
    if (!art?.animate) return;
    if (reduced.matches) {
      art.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 240, easing: "ease-out" });
      return;
    }
    const origin = origins.get(value)?.shift();
    if (!origin) return;
    const rect = art.getBoundingClientRect();
    const dx = origin.x - rect.left, dy = origin.y - rect.top;
    if (!dx && !dy) return;
    art.animate([
      { transform: `translate(${dx}px, ${dy}px)` },
      { transform: "translate(0, 0)" }
    ], { duration: 500, easing: "cubic-bezier(.22,.8,.25,1)" });
  });
  chime(587, 784);
}
onTapButton($("toolSort"), () => {
  clearToolState();
  sortWithAnimation($("toolSort"));
  updateGuide();
});
onTapButton($("sort"), () => sortWithAnimation($("sort")));
for (const [id, key] of [["toolRank", "rank"], ["toolLogin", "login"], ["toolSort", "sort"]]) {
  const btn = $(id);
  if (!btn) continue;
  btn.addEventListener("pointerenter", e => {
    if (e.pointerType === "touch") return;
    toolPreview = key;
    updateGuide();
  });
  btn.addEventListener("pointerleave", () => {
    if (toolPreview === key) { toolPreview = null; updateGuide(); }
  });
  btn.addEventListener("focus", () => {
    toolPreview = key;
    updateGuide();
  });
  btn.addEventListener("blur", () => {
    if (toolPreview === key) { toolPreview = null; updateGuide(); }
  });
}
let townRegionIdx = 0, townSelected = 0, townPop = -1;
// Pati Köyü'nün dokuz arsası ve 2048 × 2048 şeffaf atlasındaki bağımsız çizim sınırları.
const patiSlots = [[18,23],[81,23],[50,30],[20,45],[81,45],[48,52],[18,69],[81,69],[49,77]];
const patiBoxes = [
  [63,88,583,534], [721,98,600,533], [1433,87,543,545],
  [62,766,559,540], [747,729,552,594], [1398,772,608,528],
  [48,1452,595,524], [759,1485,542,482], [1561,1377,291,635]
];
const townSlots = [[19,24],[81,24],[49,33],[19,46],[81,46],[49,56],[19,69],[81,69],[49,77]];
const skySlots=[[19,22],[81,22],[49,34],[19,45],[81,45],[49,58],[19,70],[81,70],[49,83]];
const townLock = '<svg aria-hidden="true" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="3" d="M6 11V8a6 6 0 0 1 12 0v3"/><rect x="3" y="10" width="18" height="13" rx="4"/><circle cx="12" cy="16" r="2" fill="#936439"/></svg>';
function buildingArt(id) {
  const b=Tahta.townBuildings[id];
  if (b.region===0) return portrait(patiBoxes[b.slot], " bldg patiBuilding", false, 2048, 2048);
  return portrait(buildingBoxes[b.art], " bldg", false);
}
function townText(tag, text, cls="") {
  const node=document.createElement(tag);
  node.textContent=text;
  if(cls) node.className=cls;
  return node;
}
function openTown() {
  $("townView").hidden=false;
  for (const node of app.querySelectorAll("header,.play")) node.inert=true;
  visitDistrict(state.townJob ? Tahta.townBuildings[state.townJob.id].region : Tahta.townStats(state).activeRegion);
  $("townBack").focus({preventScroll:true});
}
function leaveTown() {
  if ($("townSheet").open) $("townSheet").close();
  $("townView").hidden=true;
  for (const node of app.querySelectorAll("header,.play")) node.inert=false;
  $("navTown").focus({preventScroll:true});
}
function visitDistrict(region) {
  if (!Tahta.townRegions[region]) return;
  townRegionIdx=region;
  const lots=Array.from({length:9},(_,k)=>Tahta.townLot(state,region,k));
  const empty=l=>!l.tier && Tahta.buildingUnlocked(state,l.id);
  townSelected=(lots.find(l=>l.active) || lots.find(empty) || lots.find(l=>l.vacancy!==undefined)
    || lots.find(l=>l.tier<3) || lots[0]).id;
  drawTown();
}
function saveTown(next, pop=-1) {
  if(!next) return drawTown();
  if($("townSheet").open) $("townSheet").close();
  townPop=pop;
  commit(next);
  draw();
  chime(523,659,784);
}
function townArt(symbol,cls) {
  const span=townText("span","",cls);
  span.setAttribute("aria-hidden","true");
  span.innerHTML='<svg><use href="#'+symbol+'"/></svg>';
  return span;
}
// Kaynak atlasın 2048 birimlik koordinatları. Lambaların yarı saydam ışığını da içerir.
const townDecorBoxes={
  rose:[87,122,520,482], daisy:[761,117,518,484], lavender:[1417,97,555,506],
  wood:[208,708,376,635], iron:[910,708,349,635], vine:[1532,708,344,635],
  bench:[58,1456,590,524], fence:[738,1470,577,505], fountain:[1415,1444,575,533]
};
// Her satır bir bölge. Her arsada çiçek, lamba ve uygun yerlerde ek bir dekor var.
const townDecorSets=[
  [["rose","iron"],["daisy","wood","bench"],["daisy","vine"],
   ["lavender","vine"],["lavender","iron"],["rose","wood"],
   ["daisy","vine"],["rose","wood"],["lavender","iron","fountain"]],
  [["daisy","wood"],["rose","wood"],["lavender","vine"],
   ["daisy","iron","bench"],["rose","wood"],["lavender","iron"],
   ["daisy","vine","fountain"],["rose","iron"],["lavender","vine"]],
  [["lavender","vine"],["daisy","iron"],["lavender","iron"],
   ["rose","vine"],["daisy","wood","bench"],["rose","iron"],
   ["lavender","wood"],["daisy","vine","fountain"],["rose","iron"]]
];
// Bank ve çeşmenin konumları bina kutusundan bağımsız, harita yüzdesiyle.
const townSquares = [
  {bench:[71,13.5],fountain:[72,82]},
  {bench:[27,57],fountain:[22,83]},
  {bench:[73,57],fountain:[78,85]}
];
function townDecor(name,cls){
  const [x,y,w,h]=townDecorBoxes[name];
  const sprite=townText("span","","townDecor "+cls);
  sprite.setAttribute("aria-hidden","true");
  sprite.dataset.decor=name;
  sprite.style.aspectRatio=w+"/"+h;
  sprite.style.backgroundSize=(2048/w*100)+"% "+(2048/h*100)+"%";
  sprite.style.backgroundPosition=(x/(2048-w)*100)+"% "+(y/(2048-h)*100)+"%";
  return sprite;
}
function decorateTown(stage,r,st) {
  const scene=townText("div","","townScene");
  scene.setAttribute("aria-hidden","true");
  if(r===0) scene.append(townText("span","","brook"));
  const spots=[[28,11],[69,37],[27,59],[72,79],[9,52],[91,28],[45,13],[56,88],[81,57]];
  spots.forEach(([x,y],i)=>{
    const light=townText("i","","townLight");
    light.style.cssText="left:"+x+"%;top:"+y+"%;animation-delay:-"+i*.7+"s";
    if(r===2 || i<st.stages/3) scene.append(light);

  });
  if(r===0){
    const trail=[[61,5,-22],[60,10,22],[54,15,35],[46,18,47],[35,23,41],[30,30,6],[34,35,-32],[48,39,-47],[60,42,-45],[68,49,-8],[65,56,23],[51,61,44],[37,66,40],[29,74,5],[32,82,-19]];
    for(const [x,y,angle] of trail.slice(0,Math.ceil(st.stages*trail.length/27))){
      const stone=townText("i","","townStone");
      stone.style.cssText="left:"+x+"%;top:"+y+"%;transform:translate(-50%,-50%) rotate("+angle+"deg)";
      scene.append(stone);
    }
  }
  if(st.built>=3 && r!==2) scene.append(townText("span","","townBunting"));
  stage.append(scene);
  return scene;
}
function drawTown() {
  const r=townRegionIdx, region=Tahta.townRegions[r], st=Tahta.townDistrict(state,r);
  const job=Tahta.townJobStatus(state);
  $("townView").dataset.theme=region.theme;
  $("townCoins").textContent=fmtNum(state.coins);
  $("townPage").textContent="BÖLGE "+(r+1)+" / 3 ▾";
  $("townRegionInfo").textContent=region.name;
  $("townPrev").disabled=!r;
  $("townNext").disabled=r===2;
  const progress=townText("span","","townMeter");
  const fill=townText("i","");
  fill.style.width=100*st.stages/27+"%";
  progress.append(fill);
  const reward=townText("span",st.settled===27?"9/9":(st.settled%3)+"/3","townReward");
  $("townProgress").replaceChildren(townText("span",st.stages+"/27","townScore"),progress,reward);
  $("townProgress").setAttribute("aria-label",st.stages+" / 27 kademe, "+st.settled+" komşu. Ödülleri göster");
  const stage=$("townStage");
  stage.className="theme-"+region.theme;
  stage.replaceChildren();
  const scene=decorateTown(stage,r,st);
  (r===0?patiSlots:r===2?skySlots:townSlots).forEach(([x,y],k)=>{
    const lot=Tahta.townLot(state,r,k), id=lot.id, b=Tahta.townBuildings[id];
    const locked=!Tahta.buildingUnlocked(state,id), selected=townSelected===id;
    const btn=townText("button","","townPlot "+(lot.tier?"built":locked?"sealed":"vacant"));
    btn.style.left=x+"%";btn.style.top=y+"%";
    btn.dataset.lot=id;btn.dataset.tier=lot.tier;
    btn.setAttribute("aria-pressed",String(selected));
    const status=lot.active?(job.ready?"Hazır":"Görevde"):lot.tier?lot.tier+". kademe":locked?"Kilitli":fmtNum(b.costs[0])+" altın";
    btn.setAttribute("aria-label",b.name+", "+status);
    if(id===townPop) btn.classList.add("justBuilt");
    const art=townText("span","","townPlotArt");
    if(!locked) art.append(buildingArt(id));
    if(!lot.tier){
      const mark=townText("span",locked?"":"+", "plotMark");
      if(locked) mark.innerHTML=townLock;
      art.append(mark);
    }else{
      if(lot.tier>=2){
        const [planter,lantern,feature]=townDecorSets[b.region][b.slot];
        art.append(townDecor("fence","gardenFence"));
        art.append(townDecor(planter,"flowers"));
        if(lot.tier===3){
          art.append(townDecor(lantern,"lamp"));
          if(feature){
            const [left,top]=townSquares[r][feature];
            const item=townDecor(feature,"feature");
            item.style.left=left+"%";
            item.style.top=top+"%";
            scene.append(item);
          }
        }
      }
      const animals=lot.occupied.map(i=>state.residents[i]);
      if(lot.active)animals.unshift(job.animal);
      animals.forEach((n,i)=>{
        const friend=townText("span","","townFriend friend"+i);
        friend.append(pet(n));
        art.append(friend);
      });
    }
    btn.append(art);
    if(!locked) btn.append(townText("span",lot.active?status:b.name,"lotLabel"+(lot.active?(job.ready?" reward":" busy"):"")));
    btn.onclick=()=>{
      townSelected=id;
      for(const el of stage.querySelectorAll(".townPlot"))el.setAttribute("aria-pressed",String(el===btn));
      drawTownDetails();
    };
    stage.append(btn);
  });
  townPop=-1;
  drawTownDetails();
}
function drawTownDetails() {
  const id=townSelected, r=townRegionIdx, b=Tahta.townBuildings[id], lot=Tahta.townLot(state,r,b.slot);
  const job=Tahta.townJobStatus(state), next=Tahta.townBuildings[lot.next];
  const go=$("townAction"), extra=$("townExtra");
  extra.hidden=true;
  extra.onclick=null;
  $("townName").textContent=b.name;
  $("townStars").replaceChildren(...[1,2,3].map(i=>townArt("townStar",i<=lot.tier?"lit":"")));
  $("townStars").setAttribute("aria-label",lot.tier+" / 3 kademe");
  $("townPortrait").replaceChildren(lot.active?pet(job.animal):buildingArt(id));
  const show=(hint,label,action,mode="")=>{
    $("townHint").textContent=hint;
    go.textContent=label;
    go.onclick=action;
    go.className=mode;
  };
  const also=(label,fn)=>{extra.hidden=false;extra.textContent=label;extra.onclick=fn;};
  if(!Tahta.regionUnlocked(state,r)){
    const prev=Tahta.townRegions[r-1];
    return show(prev.name+" bölgesinde 27 kademeyi tamamla.","Açık bölgeye dön",()=>visitDistrict(Tahta.townStats(state).activeRegion),"light");
  }
  if(!Tahta.buildingUnlocked(state,id)){
    const left=Tahta.townNeeds[b.slot]-Tahta.townDistrict(state,r).built;
    return show("Bu arsa için "+left+" bina daha inşa et.","Açık arsayı göster",()=>$("townStage").querySelector(".vacant")?.click(),"light");
  }
  if(lot.active){
    const who=petName(job.animal,true), prize=Tahta.townDistrict(state,r).settled%3===2;
    if(job.ready)return show(who+" taşınmaya hazır!"+(prize?" Sandığın da hazır.":""),"Yerleştir"+(prize?" ve sandığı al":""),()=>{
      const result=Tahta.finishTownJob(state);
      if(!result)return drawTown();
      saveTown(result,id);
      toast(prize?"Enerji sandığı hediyelerine eklendi!":who+" taşındı!");
    });
    show(who+" için "+(job.kind==="merge"?"birleştirme yap":"sipariş teslim et")+" · "+job.count+"/"+job.goal,"Tahtaya dön",leaveTown);
    const meter=townText("progress","");
    meter.max=job.goal;meter.value=job.count;meter.setAttribute("aria-label","Görev ilerlemesi");
    $("townHint").append(meter);
    return;
  }
  const manage=()=>townHousehold(lot);
  const residents=lot.occupied.length+"/"+lot.tier+" komşu";
  if(lot.tier)also(lot.occupied.length===0&&!job?"Davet et":"Komşular",manage);
  if(next){
    const cost=next.costs[0], price=fmtNum(cost)+" altın";
    const benefit=["Bir dost için yer aç. ","Çiçeklik ve ikinci komşu. ","Sokak lambası ve üçüncü komşu. "][lot.tier];
    if(state.coins<cost) return show(price+" · "+fmtNum(cost-state.coins)+" eksik. Sipariş teslim et.","Tahtaya dön",leaveTown,"light");
    show(benefit+"+"+next.energy+" enerji",(lot.tier?"Geliştir":"İnşa et")+" · "+price,()=>{
      const result=Tahta.upgradeTown(state,next.id);
      if(!result)return drawTown();
      saveTown(result,id);
      if(Tahta.townDistrict(result,r).stages===27)toast(r<2?Tahta.townRegions[r+1].name+" açıldı!":"Kasaban tamamlandı!");
      else toast("+"+next.energy+" enerji");
    });
    return;
  }
  if(Tahta.townDistrict(state,r).stages===27 && r<2)
    return show(residents+" · Bölge tamamlandı!","Sonraki bölge ›",()=>visitDistrict(r+1));
  extra.hidden=true;
  show(residents+" · Son kademe",lot.occupied.length===0&&!job?"Davet et":"Komşuları gör",manage);
}
function townHousehold(lot){
  if(!lot.occupied.length&&!state.townJob)return chooseNeighbor(lot.vacancy);
  const body=townDialog(Tahta.townBuildings[lot.id].name);
  body.append(townText("p","Her kademe bir komşuya yer açar. Komşu değiştirmek ücretsiz."));
  for(const i of lot.built){
    const n=state.residents[i], job=state.townJob;
    const row=townText("button","","townDestination");
    row.append(n?pet(n):buildingArt(lot.id),townText("b",n?petName(n,true):"Boş yer"),townText("span",n?"Değiştir":job?"Göreve git":"Davet et"));
    row.onclick=()=>{
      $("townSheet").close();
      if(!n&&job)return visitDistrict(Tahta.townBuildings[job.id].region);
      chooseNeighbor(i);
    };
    body.append(row);
  }
}
function townDialog(title) {
  $("townSheetTitle").textContent=title;
  const body=$("townChoices");
  body.replaceChildren();
  $("townSheet").showModal();
  body.scrollTop=0;
  return body;
}
function chooseNeighbor(id) {
  const moving=!!state.residents?.[id], body=townDialog(Tahta.townBuildings[id].name);
  body.append(townText("p",moving?"Yeni bir komşu seç. Bu seçim ücretsiz.":"Keşfettiğin bir dostu seç. Tahtandaki hayvanlar yerinde kalır."));
  const grid=townText("div","","neighborList");
  let animal=state.residents?.[id]||Tahta.townAnimals(state)[0];
  const confirm=townText("div","","townTasks");
  const change=townText("button","Komşuyu değiştir");
  for(const n of Tahta.townAnimals(state)){
    const card=townText("button","");
    card.append(pet(n),townText("span",petName(n,true)));
    card.setAttribute("aria-pressed",String(n===animal));
    card.onclick=()=>{
      animal=n;
      for(const c of grid.children) c.setAttribute("aria-pressed",String(c===card));
      change.disabled=animal===state.residents?.[id];
    };
    grid.append(card);
  }
  body.append(grid);
  if(moving){
    change.disabled=true;
    change.onclick=()=>saveTown(Tahta.changeResident(state,id,animal),id);
    confirm.append(change);
  }else{
    body.append(townText("b","Taşınması için bir görev seç"));
    for(const kind of ["merge","order"]){
      const action=townText("button",Tahta.townGoal(id,kind)+(kind==="merge"?" birleştirme yap":" sipariş teslim et"));
      action.onclick=()=>saveTown(Tahta.startTownJob(state,id,animal,kind));
      confirm.append(action);
    }
  }
  body.append(confirm);
}
$("townProgress").onclick=$("townAtlas").onclick=()=>{
  const body=townDialog("Kasabam · "+Tahta.townStats(state).stages+"/81");
  const current=Tahta.townDistrict(state,townRegionIdx);
  body.append(townText("p","9 binayı üçer kademeye yükselt, yeni bölgeye geç. Her 3 komşuda bir enerji sandığı hediyelerine eklenir."));
  body.append(townText("p",current.settled===27?"Burada 9 sandığı da kazandın!":"Bu bölgede bir sonraki sandığa "+(3-current.settled%3)+" komşu kaldı.","townPrize"));
  for(const region of Tahta.townRegions){
    const id=region.id, info=Tahta.townDistrict(state,id);
    const row=townText("button","","townDestination place "+region.theme);
    const caption=townText("span","");
    caption.append(townText("b",region.name),townText("small",info.stages+"/27 kademe · "+info.settled+" komşu"));
    row.append(buildingArt(id*27+8),caption,townText("span",!Tahta.regionUnlocked(state,id)?"Kilitli":Tahta.townBuildings[state.townJob?.id]?.region===id?"Görev":info.stages===27?"Tamam":"›"));
    row.setAttribute("aria-current",String(id===townRegionIdx));
    row.onclick=()=>{$("townSheet").close();visitDistrict(id)};
    body.append(row);
  }
};
$("townBack").onclick=leaveTown;
$("townPrev").onclick=()=>visitDistrict(townRegionIdx-1);
$("townNext").onclick=()=>visitDistrict(townRegionIdx+1);
$("townClose").onclick=()=>$("townSheet").close();
onTapButton($("rank"), () => openPanel("wallet"));
onTapButton($("energy"), () => openPanel("energy", "packs"));
onTapButton($("settings"), () => openPanel("settings"));
onTapButton($("close"), closePanel);
// Açan dokunuşun bitişi, yeni açılan pencereyi kapatmasın.
let backdropPointer = null;
$("layer").onpointerdown = e => {
  backdropPointer = e.target === $("layer") ? e.pointerId : null;
};
$("layer").onpointerup = e => {
  if (e.pointerId === backdropPointer && e.target === $("layer")) closePanel();
  backdropPointer = null;
};
$("layer").onpointercancel = () => { backdropPointer = null; };
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  if (!$("townView").hidden) { if (!$("townSheet").open) leaveTown(); return; }
  if (panel) closePanel();
  else { cancelDrag(); deselect(); $("hint").hidden = !firstLayout; }
});

// Supabase Beta Hesap & Bulut Kayıt ve Rehber durumları — ilk draw() içinde settleBubble() -> commit() -> recordGuides() çağrılabildiği için önceden hazır olmalı.
const SB_URL = "https://dhnfcvbkibtewtkkfivs.supabase.co";
const SB_KEY = "sb_publishable_513Vy9oztKFLXHZaRjeU3Q_OLmJgyXl";
const USER_KEY = "purrtopia.user";
const SESSION_KEY = "purrtopia.auth.v1";
const LOCAL_TS_KEY = "purrtopia.localSavedAt";
const CLOUD_TS_KEY = "purrtopia.cloudSyncedAt";
let currentUser = "";
let authSession = null;
let pendingSuggestedName = "";
let cloudStatus = navigator.onLine === false ? "offline" : "idle";
let localSavedAt = 0;
let cloudSyncedAt = 0;
try { localSavedAt = Number(localStorage.getItem(LOCAL_TS_KEY) || 0) || 0; } catch {}
try { cloudSyncedAt = Number(localStorage.getItem(CLOUD_TS_KEY) || 0) || 0; } catch {}
try { currentUser = localStorage.getItem(USER_KEY) || ""; } catch {}
try {
  const rawS = localStorage.getItem(SESSION_KEY);
  if (rawS) {
    const parsedS = JSON.parse(rawS);
    if (parsedS && parsedS.access_token) authSession = parsedS;
  }
} catch {}
let cloudTimer = null, cloudDirty = false;
let replay = null, guideTimer, guideLayer;
const panels = {garden:"album", quest:"daily", shop:"energy"};
const routes = {garden:"album",quest:"navQuests",shop:"navShop"};
const guideTabs = {combo:"combos",hybrid:"hybrids",legend:"legendary",prismatic:"prismatic"};
const milestones = {combo:"comboCelebrate",hybrid:"hybridProd",legend:"legendCelebrate",prismatic:"prismaticCelebrate",upgrader:"upgraderCelebrate"};
const recipesById = new Map(Tahta.recipes.map(r=>[r.id,r]));
let authReady = false;

draw();
resetIdleHint();
requestAnimationFrame(scrollRailHome);
if (saved.completed) celebrate(saved.completed);
if (saved.blocked) openPanel("broken");
if (saved.recovered) toast("Son sağlam yedek açıldı.");
if (saved.offline) toast("Bu tarayıcıda kayıt yapılamıyor.", 4000);

// Supabase Beta Hesap & Bulut Kayıt

function saveAuthSession(sess) {
  authSession = sess;
  try {
    if (sess) localStorage.setItem(SESSION_KEY, JSON.stringify(sess));
    else localStorage.removeItem(SESSION_KEY);
  } catch {}
}

async function getValidAccessToken() {
  if (!authSession?.access_token) return null;
  if (!authSession.expires_at || Date.now() < authSession.expires_at - 60000) return authSession.access_token;
  if (!authSession.refresh_token) return authSession.access_token;
  try {
    const res = await fetch(SB_URL + "/auth/v1/token?grant_type=refresh_token", {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SB_KEY },
      body: JSON.stringify({ refresh_token: authSession.refresh_token })
    });
    if (!res.ok) {
      if (res.status === 400 || res.status === 401) saveAuthSession(null);
      return null;
    }
    const d = await res.json();
    if (d?.access_token) {
      saveAuthSession({
        access_token: d.access_token,
        refresh_token: d.refresh_token || authSession.refresh_token,
        expires_at: Date.now() + (Number(d.expires_in) || 3600) * 1000
      });
      return authSession.access_token;
    }
  } catch {}
  return authSession?.access_token || null;
}

async function sbRpc(fn, body, keepalive = false, useAuth = false) {
  let token = SB_KEY;
  if (useAuth) {
    token = keepalive ? authSession?.access_token : await getValidAccessToken();
    if (!token) throw new Error("UNAUTHENTICATED");
  }
  const res = await fetch(SB_URL + "/rest/v1/rpc/" + fn, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: "Bearer " + token },
    body: JSON.stringify(body),
    keepalive
  });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}

function saveSummary(s) {
  if (!s) return { level: 1, xp: 0, coins: 0, gems: 0, discovered: 0, delivered: 0, pieces: 0 };
  const colCount = s.collection ? Object.keys(s.collection).length : 0;
  const discovered = (s.discovered || 0) + (s.dogDiscovered || 0) + (s.mouseDiscovered || 0) +
    (s.catItemDiscovered || 0) + (s.dogItemDiscovered || 0) + (s.mouseItemDiscovered || 0) + colCount;
  const delArr = Array.isArray(s.delivered) ? s.delivered.reduce((a, b) => a + (Number(b) || 0), 0) : 0;
  const delCol = s.collection ? Object.values(s.collection).reduce((a, b) => a + (Number(b) || 0), 0) : 0;
  const pieces = Array.isArray(s.cells) ? s.cells.filter(Boolean).length : 0;
  return {
    level: Number(s.level) || 1,
    xp: Number(s.xp) || 0,
    coins: Number(s.coins) || 0,
    gems: Number(s.gems) || 0,
    discovered,
    delivered: delArr + delCol,
    pieces
  };
}

function isFreshSave(s) {
  const sum = saveSummary(s);
  return sum.level <= 1 && sum.xp === 0 && sum.delivered === 0 && sum.discovered <= 1;
}

function savesDiffer(a, b) {
  const sa = saveSummary(a), sb = saveSummary(b);
  return sa.level !== sb.level || sa.xp !== sb.xp || sa.coins !== sb.coins ||
    sa.gems !== sb.gems || sa.discovered !== sb.discovered || sa.delivered !== sb.delivered;
}

function markLocalSaved() {
  localSavedAt = Date.now();
  try { localStorage.setItem(LOCAL_TS_KEY, String(localSavedAt)); } catch {}
}

function markCloudSynced(isoOrMs) {
  const ts = typeof isoOrMs === "string" ? Date.parse(isoOrMs) : Number(isoOrMs);
  cloudSyncedAt = Number.isFinite(ts) && ts > 0 ? ts : Date.now();
  cloudStatus = "saved";
  try { localStorage.setItem(CLOUD_TS_KEY, String(cloudSyncedAt)); } catch {}
}

function flushCloudSave(keepalive = false) {
  if (!authSession?.access_token || !currentUser || !cloudDirty) return;
  if (navigator.onLine === false) { cloudStatus = "offline"; return; }
  cloudDirty = false;
  cloudStatus = "saving";
  clearTimeout(cloudTimer);
  sbRpc("sync_my_save", { p_save: state }, keepalive, true).then(res => {
    if (res?.ok) markCloudSynced(res.updated_at || Date.now());
    else { cloudDirty = true; cloudStatus = "error"; }
  }).catch(() => {
    cloudDirty = true;
    cloudStatus = navigator.onLine === false ? "offline" : "error";
  });
}

function scheduleCloudSave() {
  markLocalSaved();
  if (!authSession?.access_token || !currentUser) return;
  cloudDirty = true;
  if (navigator.onLine === false) { cloudStatus = "offline"; return; }
  clearTimeout(cloudTimer);
  cloudTimer = setTimeout(() => flushCloudSave(false), 1800);
}

window.addEventListener("online", () => {
  if (authSession?.access_token && currentUser && cloudDirty) flushCloudSave(false);
  else if (authSession?.access_token && currentUser) cloudStatus = "saved";
});
window.addEventListener("offline", () => {
  if (authSession?.access_token && currentUser) cloudStatus = "offline";
});

async function startGoogleSignIn(onStatus) {
  try {
    const res = await fetch(SB_URL + "/auth/v1/settings", { headers: { apikey: SB_KEY } });
    const data = res.ok ? await res.json() : null;
    if (data?.external?.google) {
      const redirectTo = encodeURIComponent(location.origin + location.pathname);
      location.href = SB_URL + "/auth/v1/authorize?provider=google&redirect_to=" + redirectTo;
      return;
    }
    if (onStatus) onStatus("Google girişi yakında aktif olacak! Şimdilik misafir olarak güvenle oynayabilirsin.", true);
  } catch {
    if (onStatus) onStatus("Sunucuya bağlanılamadı. Çevrimdışı oynamaya devam edebilirsin.", false);
  }
}

function signOutGoogle() {
  flushCloudSave(true);
  const tok = authSession?.access_token;
  if (tok) {
    fetch(SB_URL + "/auth/v1/logout", {
      method: "POST",
      headers: { apikey: SB_KEY, Authorization: "Bearer " + tok },
      keepalive: true
    }).catch(() => {});
  }
  saveAuthSession(null);
  currentUser = "";
  try { localStorage.removeItem(USER_KEY); } catch {}
  closePanel();
  if (typeof showTitleScreen === "function") showTitleScreen();
}

window.addEventListener("pagehide", () => flushCloudSave(true));
document.addEventListener("visibilitychange", () => { if (document.hidden) flushCloudSave(true); });

function applyCloudSave(rawSave, updatedAt) {
  if (!rawSave) return;
  const parsed = Tahta.parse(typeof rawSave === "string" ? rawSave : JSON.stringify(rawSave));
  if (!parsed) return;
  state = Tahta.fillOrders(Tahta.recharge(parsed, Date.now()));
  firstLayout = false;
  try { Tahta.save(localStorage, key, state); } catch {}
  markLocalSaved();
  markCloudSynced(updatedAt || Date.now());
  draw();
  renderTutorial();
}

let showTitleScreen = () => {};

function initAuth() {
  const gate = $("authGate");
  const playBtn = $("titlePlayBtn");
  const playStage = playBtn?.closest(".titlePlayStage");
  const playFill = $("titlePlayFill");
  const playText = $("titlePlayText");
  const googleBtn = $("titleGoogleBtn");
  const userBadge = $("titleUserBadge");
  const privacyBtn = $("titlePrivacyBtn");
  const bubblesWrap = $("titleBubbles");
  const msg = $("authMsg");
  let entering = false;

  const showMsg = (text, ok = false) => {
    msg.textContent = text;
    msg.className = "authMsg titleMsg" + (ok ? " ok" : "");
    msg.hidden = false;
  };

  const bubblesFar = $("titleBubblesFar");
  const bubblesNear = $("titleBubblesNear");
  const petalsWrap = $("titlePetals");

  if (bubblesWrap && !bubblesWrap.childElementCount) {
    const highTierPool = [8, 9, 50, 51, 52, -8, -9, -10, -11, -12, 18, 19, 60, 61, 62];
    let bag = [];
    const nextPetId = () => {
      if (!bag.length) {
        bag = highTierPool.slice();
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
      }
      return bag.pop();
    };
    const layers = [
      { wrap: bubblesFar,  cls: "far",  count: 4, szMin: 8.4,  szSpan: 2.0, durMin: 6.0, durSpan: 1.8, op: ".72", endScale: "0.94", distXMin: 48, distYMin: 42 },
      { wrap: bubblesWrap, cls: "mid",  count: 5, szMin: 11.6, szSpan: 2.4, durMin: 4.4, durSpan: 1.3, op: ".94", endScale: "1.06", distXMin: 56, distYMin: 48 },
      { wrap: bubblesNear, cls: "near", count: 3, szMin: 14.8, szSpan: 2.6, durMin: 3.4, durSpan: 1.0, op: ".98", endScale: "1.18", distXMin: 64, distYMin: 54 }
    ];
    const setRandomPath = (el, layer, sectorIdx, total) => {
      const baseAngle = (-Math.PI * 1.00) + ((sectorIdx + Math.random() * 0.85) / total) * (Math.PI * 0.48);
      const jitter = (Math.random() - 0.5) * 0.12;
      const angle = Math.max(-Math.PI * 1.00, Math.min(-Math.PI * 0.52, baseAngle + jitter));
      const distX = layer.distXMin + Math.random() * 18;
      const distY = layer.distYMin + Math.random() * 18;
      const dx = Math.cos(angle) * distX;
      const dy = Math.sin(angle) * distY;
      const sz = (layer.szMin + Math.random() * layer.szSpan).toFixed(1);
      el.style.setProperty("--sx", (73 + Math.random() * 6).toFixed(1) + "%");
      el.style.setProperty("--sy", (70 + Math.random() * 4).toFixed(1) + "%");
      el.style.setProperty("--sz", sz + "cqw");
      el.style.setProperty("--op", layer.op);
      el.style.setProperty("--endScale", layer.endScale);
      el.style.setProperty("--dx", dx.toFixed(1) + "cqw");
      el.style.setProperty("--dy", dy.toFixed(1) + "cqh");
      el.replaceChildren(pet(nextPetId()));
    };
    for (const layer of layers) {
      if (!layer.wrap) continue;
      for (let i = 0; i < layer.count; i++) {
        const el = document.createElement("span");
        el.className = "titleBubble " + layer.cls;
        const dur = (layer.durMin + Math.random() * layer.durSpan).toFixed(2);
        const delay = (-((i + Math.random() * 0.65) / layer.count) * Number(dur)).toFixed(2);
        el.style.setProperty("--dur", dur + "s");
        el.style.setProperty("--delay", delay + "s");
        setRandomPath(el, layer, i, layer.count);
        el.addEventListener("animationiteration", () => {
          setRandomPath(el, layer, Math.floor(Math.random() * layer.count), layer.count);
        });
        layer.wrap.append(el);
      }
    }
  }

  if (petalsWrap && !petalsWrap.childElementCount) {
    const colors = ["#ffb6c8", "#ffd4df", "#fff4c2", "#ffc7a8", "#f7a8be"];
    for (let i = 0; i < 11; i++) {
      const p = document.createElement("span");
      p.className = "titlePetal";
      const dur = (7.2 + Math.random() * 5.2).toFixed(2);
      const delay = (-Math.random() * Number(dur)).toFixed(2);
      p.style.setProperty("--px0", (12 + Math.random() * 92).toFixed(1) + "%");
      p.style.setProperty("--psz", (2.4 + Math.random() * 1.8).toFixed(1) + "cqw");
      p.style.setProperty("--pcol", colors[i % colors.length]);
      p.style.setProperty("--pdur", dur + "s");
      p.style.setProperty("--pdelay", delay + "s");
      p.style.setProperty("--drift", (-20 - Math.random() * 34).toFixed(1) + "cqw");
      p.style.setProperty("--spin", ((Math.random() < .5 ? -1 : 1) * (180 + Math.random() * 260)).toFixed(0) + "deg");
      petalsWrap.append(p);
    }
  }

  if (gate && !gate.dataset.parallax) {
    gate.dataset.parallax = "1";
    gate.addEventListener("pointermove", e => {
      if (gate.hidden) return;
      const r = gate.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      gate.style.setProperty("--px", (nx * 10).toFixed(1) + "px");
      gate.style.setProperty("--py", (ny * 8).toFixed(1) + "px");
    }, { passive: true });
  }

  const resetPlayBtn = () => {
    entering = false;
    playBtn.disabled = false;
    playBtn.classList.remove("loading");
    playStage?.classList.remove("falling");
    playFill.style.width = "0%";
    playText.textContent = "OYNA";
    msg.hidden = true;
    googleBtn.hidden = Boolean(currentUser);
    if (currentUser) {
      userBadge.textContent = "@" + currentUser + " · Bulut kayıt hazır";
      userBadge.hidden = false;
    } else {
      userBadge.hidden = true;
    }
  };

  showTitleScreen = () => {
    resetPlayBtn();
    gate.classList.remove("leaving");
    gate.hidden = false;
  };

  const preloadCore = () => Promise.all(
    ["gorseller/bahce.webp", "gorseller/kediler.webp", "gorseller/sepet.webp"].map(src => new Promise(resolve => {
      const img = new Image();
      img.onload = img.onerror = resolve;
      img.src = src;
    }))
  );

  const wait = ms => new Promise(r => setTimeout(r, ms));

  const enterGarden = async () => {
    if (entering) return;
    entering = true;
    playBtn.disabled = true;
    playBtn.classList.add("loading");
    playStage?.classList.add("falling");
    msg.hidden = true;
    playText.textContent = "Bahçe kuruluyor...";
    playFill.style.width = "24%";
    const preload = preloadCore();
    await wait(200);
    playFill.style.width = "60%";
    await Promise.all([preload, wait(240)]);
    playFill.style.width = "90%";
    await wait(260);
    playFill.style.width = "100%";
    await wait(200);
    syncMusic();
    authReady = true;
    gate.classList.add("leaving");
    await wait(260);
    gate.hidden = true;
    gate.classList.remove("leaving");
    resetPlayBtn();
    renderTutorial();
    scheduleGuide();
    setTimeout(() => { fetchLeaderboard(false).catch(() => {}); }, 1200);
  };

  onTapButton(playBtn, () => { enterGarden(); });

  const heroAnchor = $("titleHeroAnchor");
  if (heroAnchor) {
    onTapButton(heroAnchor, () => {
      if (!playStage || playStage.classList.contains("falling")) return;
      playStage.classList.add("falling");
      chime(659, 880, 1046);
    });
  }

  onTapButton(privacyBtn, () => openPanel("privacy"));

  onTapButton(googleBtn, async () => {
    if (entering) return;
    googleBtn.disabled = true;
    msg.hidden = true;
    await startGoogleSignIn((text, ok) => showMsg(text, ok));
    googleBtn.disabled = false;
  });

  const syncAuthenticatedPlayer = async (fromRedirect = false) => {
    try {
      const res = await sbRpc("get_my_player", {}, false, true);
      if (res?.ok && res.needs_username) {
        // Suggest a clean default handle from Google profile (user always chooses!)
        try {
          const tok = await getValidAccessToken();
          const ur = tok ? await fetch(SB_URL + "/auth/v1/user", { headers: { apikey: SB_KEY, Authorization: "Bearer " + tok } }) : null;
          const u = ur?.ok ? await ur.json() : null;
          const rawName = u?.user_metadata?.name || u?.email?.split("@")[0] || "";
          pendingSuggestedName = rawName.toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 20);
        } catch {}
        authReady = true;
        gate.hidden = true;
        openPanel("chooseName");
        return;
      }
      if (res?.ok && res.username) {
        currentUser = res.username;
        try { localStorage.setItem(USER_KEY, currentUser); } catch {}
        const cloudParsed = res.save_data ? Tahta.parse(typeof res.save_data === "string" ? res.save_data : JSON.stringify(res.save_data)) : null;
        const cloudTs = res.updated_at ? Date.parse(res.updated_at) : 0;
        if (!cloudParsed) {
          cloudDirty = true;
          flushCloudSave(false);
        } else if (isFreshSave(state) || !savesDiffer(state, cloudParsed)) {
          applyCloudSave(cloudParsed, cloudTs);
        } else {
          // Automatically keep the higher-progress save without interrupting the player
          const ls = saveSummary(state), cs = saveSummary(cloudParsed);
          const localAhead =
            ls.level !== cs.level ? ls.level > cs.level :
            ls.xp !== cs.xp ? ls.xp > cs.xp :
            ls.discovered !== cs.discovered ? ls.discovered > cs.discovered :
            ls.delivered !== cs.delivered ? ls.delivered > cs.delivered :
            (localSavedAt || 0) > (cloudTs || 0);
          if (localAhead) {
            cloudDirty = true;
            flushCloudSave(false);
          } else {
            applyCloudSave(cloudParsed, cloudTs);
          }
        }
        if (fromRedirect) {
          showTitleScreen();
          showMsg("Hoş geldin @" + currentUser + "! OYNA ile bahçene girebilirsin.", true);
        }
      }
    } catch {} finally {
      if (!fromRedirect) { authReady = true; scheduleGuide(); }
    }
  };

  let handledRedirect = false;
  if (location.hash && location.hash.includes("access_token=")) {
    try {
      const params = new URLSearchParams(location.hash.slice(1));
      const accessToken = params.get("access_token");
      const refreshToken = params.get("refresh_token") || "";
      const expiresIn = Number(params.get("expires_in")) || 3600;
      if (accessToken) {
        handledRedirect = true;
        history.replaceState(null, "", location.pathname + location.search);
        saveAuthSession({
          access_token: accessToken,
          refresh_token: refreshToken,
          expires_at: Date.now() + expiresIn * 1000
        });
        syncAuthenticatedPlayer(true);
      }
    } catch {}
  }

  if (!handledRedirect) {
    if (authSession?.access_token) {
      if (!currentUser) showTitleScreen();
      syncAuthenticatedPlayer(false);
    } else if (!currentUser) {
      showTitleScreen();
    } else {
      authReady = true;
      scheduleGuide();
    }
  }
}
const tutorialArt = {
  welcome: "gorseller/rehber/welcome.webp",
  right: "gorseller/rehber/right.webp",
  left: "gorseller/rehber/left.webp",
  up: "gorseller/rehber/up.webp",
  down: "gorseller/rehber/down.webp",
  celebrate: "gorseller/rehber/celebrate.webp",
  thinking: "gorseller/rehber/thinking.webp",
  surprised: "gorseller/rehber/surprised.webp",
  love: "gorseller/rehber/love.webp"
};

function showDogPawEffect() {
  const bTile = $("dogSpawn");
  const r = bTile?.getBoundingClientRect();
  const cx = r ? r.left + r.width / 2 : window.innerWidth / 2;
  const cy = r ? r.top + r.height / 2 : window.innerHeight / 2;
  const paw = document.createElement("div");
  paw.className = "tutPawPop";
  paw.style.left = cx + "px";
  paw.style.top = cy + "px";
  paw.innerHTML = '<svg viewBox="0 0 48 46"><use href="#pati"/></svg>';
  document.body.append(paw);
  chime(587, 784, 1046);
  setTimeout(() => paw.remove(), 650);
}

// Tek katman. Sıra ve sayfa kayıtta, tekrar oynatma yalnızca bellekte tutulur. (Durum değişkenleri ilk draw() üstünde tanımlıdır.)
function guideJob(id,s=state) {
  return Tahta.jobs(s).find(j=>j.startedAt===null && Tahta.discoveryTab(j.id)===guideTabs[id]);
}
function queueGuides(s) {
  const t=s.tutorial;
  if (!t.done || t.disabled) return s;
  const queue=[...t.queue];
  for(const [id,min] of Object.entries(Tahta.guideLevels)) {
    if(s.level<min || t[id+"Done"] || queue.includes(id)) continue;
    if(guideTabs[id] && !guideJob(id,s)) continue;
    if(id==="upgrader" && !s.cells.includes(Tahta.basketUpgrader)) continue;
    queue.push(id);
  }
  return queue.length===t.queue.length?s:Tahta.updateTutorial(s,{queue});
}
function recordGuides(prev,next,action) {
  const t=next.tutorial;
  if(replay || t.disabled) return next;
  const patch={}, queue=t.queue.slice();
  if(!t.done) {
    if(t.step===2 && action==="merge") patch.step=3;
    if(t.step===4 && action==="deliver") patch.step=5;
    if(t.step===6 && action==="spawn") {
      patch.spawns=(t.spawns||0)+1;
      if(patch.spawns>=3) patch.step=7;
    }
  }
  const once=(event,flag)=>{
    if(!event || t[flag+"Done"] || queue.includes(flag)) return;
    queue.push(flag);
  };
  const added=prev.collection===next.collection ? [] :
    Object.keys(next.collection).filter(id=>!prev.collection[id]).map(Tahta.discoveryTab);
  once(added.includes("combos"),"comboCelebrate");
  once(added.includes("legendary"),"legendCelebrate");
  once(added.includes("prismatic"),"prismaticCelebrate");
  once(Object.keys(next.basketLevels).some(k=>next.basketLevels[k]>prev.basketLevels[k]),"upgraderCelebrate");
  once(Tahta.jobs(next).some(j=>j.startedAt!==null && Tahta.discoveryTab(j.id)==="hybrids" &&
    !Tahta.jobs(prev).some(old=>old.id===j.id && old.startedAt!==null)),"hybridProd");
  if(action==="dog" && next.dogDiscovered>0 && !t.dogPawDone) {
    patch.dogPawDone=true;
    setTimeout(showDogPawEffect,60);
  }
  return queueGuides(Tahta.updateTutorial(next,{...patch,queue}));
}
function saveGuide(patch) {
  state=queueGuides(Tahta.updateTutorial(state,patch));
  if(saved.offline || saved.blocked) return;
  try { Tahta.save(localStorage,key,state); scheduleCloudSave(); } catch {saved.offline=true;}
}
function scheduleGuide(delay=70){
  clearTimeout(guideTimer);
  guideTimer=setTimeout(renderTutorial,delay);
}
function startTutorialReplay(){
  replay={step:0,spawns:0};
  app.inert=true;
  scheduleGuide(190);
}
function endGuide(id,skip=false){
  if(replay) {replay=null;app.inert=false;}
  else if(id==="intro") saveGuide({step:99,done:true});
  else {
    const patch={page:0,[id+"Done"]:true,queue:state.tutorial.queue.filter(k=>k!==id)};
    if(skip && milestones[id]){
      patch[milestones[id]+"Done"]=true;
      patch.queue=patch.queue.filter(k=>k!==milestones[id]);
    }
    saveGuide(patch);
  }
  hideGuide();
  scheduleGuide(180);
}
function hideGuide(){
  if(guideLayer){guideLayer.hidden=true;guideLayer.replaceChildren();}
}
function guidePanel(type){
  hideGuide();
  const t=state.tutorial;
  if(!replay && t.done && panels[t.queue[0]]===type && !t.page) saveGuide({page:1});
  scheduleGuide(240);
}
function introTarget(step){
  if(step===2){
    const cats=state.cells.flatMap((n,i)=>n===1?[tiles[i]]:[]);
    return cats.length>=2?cats.slice(0,2):[];
  }
  if(step===4){
    const card=orderCards.find((_,i)=>{const o=Tahta.order(state,i);return o?.ready && o.animal===2;});
    return [card];
  }
  if(step===6)return [state.energy && Tahta.freeSlot(state)>=0 ? $("spawn"):null];
  if(step===7)return [$("energy")];
  return null;
}
function comboInfo(){
  const job=guideJob("combo");
  const r=job?recipesById.get(job.id):null;
  if(!job || !r)return null;
  const a=state.cells.indexOf(r.parentA);
  const b=state.cells.indexOf(r.parentB);
  const missing=[];
  if(a<0)missing.push(petName(r.parentA,true));
  if(b<0)missing.push(petName(r.parentB,true));
  return {job,r,a,b,cells:a>=0&&b>=0?[tiles[a],tiles[b]]:null,missing};
}
function guideTarget(id,page){
  if(id==="intro")return introTarget(page);
  if(id==="combo" && page===2){
    const info=comboInfo();
    if(info?.cells)return info.cells;
    return [orderCards[info?.job?.slot]];
  }
  if(guideTabs[id])return [orderCards[guideJob(id)?.slot]];
  if(routes[id] && !page)return [$(routes[id])];
  if(id==="garden")return [document.querySelector(".roadTrack")];
  if(id==="quest")return [document.querySelector(".dqChests")];
  if(id==="shop")return [document.querySelector(page===3?".shopTabs":".dealCard")];
  if(id==="hybridProd"){
    const j=Tahta.jobs(state).find(j=>j.startedAt!==null && Tahta.discoveryTab(j.id)==="hybrids");
    return [j && tiles.find((_,i)=>Tahta.position(state,i)===j.pos)];
  }
  if(id==="upgrader")return [tiles[state.cells.indexOf(Tahta.basketUpgrader)]];
  if(["storage","mouse","dog","rabbit"].includes(id) && page>=2){
    const box=id==="storage"?tiles[state.cells.indexOf(Tahta.storageBox)]:$(id+"Spawn");
    return [box && !box.hidden?box:giftCard];
  }
  return null;
}
const lessons={
  intro:[
    ["welcome","Merhaba! Ben Mila, bu da en yakın arkadaşım Dudu. Purrtopia'ya hoş geldin!"],
    ["welcome","Sonunda geldin! Patilerimizi hazırladık, seni bekliyorduk!",1],
    ["down","Bir Uykucu’yu diğerinin üstüne sürükle."],
    ["celebrate","İlk Tekirimiz geldi!",1],
    ["up","Harika! İlk müşterimiz seni bekliyor. Tekir siparişini teslim edelim!"],
    ["celebrate","İlk altınlarımızı kazandık! Böyle devam edersek çok zengin olacağız!",1],
    ["down","Yeni dostlar edinmek için kedi sepetine üç kez dokun!"],
    ["up","Her dokunuş bir enerji harcar. Merak etme, enerjin zamanla yeniden dolar!",1],
    ["love","Artık hazırsın! Yeni dostlar keşfet ve siparişleri tamamla. Yardıma ihtiyacın olursa yine buradayız!"]
  ],
  combo:[["up","Bazı dostlarımızın özel eşyalara ihtiyacı var!"],["thinking","Bir kediyle oyuncağını birleştirirsen çok tatlı bir kombin oluşur!",1],["up","İkisini üst üste sürükle."]],
  comboCelebrate:[["celebrate","İlk kombinimizi tamamladık!",1]],
  garden:[["down","Keşfettiğimiz bütün dostlarımız burada bizi bekliyor! Bahçem’i aç.",1],["right","Yeni keşiflerini açarak enerji kazanabilirsin. Koleksiyon Yolu’nda daha büyük ödüller seni bekliyor!"],["right","Bakalım " + Tahta.maxDiscoveries + " keşfin tamamını bulabilecek misin?",1]],
  quest:[["down","Her gün seni bekleyen yeni görevlerimiz var! Görevler’i aç."],["right","Görevleri tamamladıkça altın, enerji ve elmas kazanabilirsin!",1],["right","Tüm görevleri tamamla ve günün büyük ödülünü al!"]],
  storage:[["thinking","Eyvah! Tahtamız dolmaya başladı. Şimdi ne yapacağız?",1],["welcome","Merak etme Dudu! Artık bir depomuz var."],["down","Depoyu hediyelerden al. Saklamak istediğin hayvanları ve eşyaları sandığa sürükle, gerektiğinde geri al."],["down","Üstelik depomuzu büyütebiliriz!",1]],
  shop:[["down","Mila! Mağazada ücretsiz hediyeler var! Hadi bakalım.",1],["right","Günlük fırsatlarda eksik hayvanları ve eşyaları bulabilirsin."],["right","Ücretsiz günlük hediyeni unutma!",1],["up","Enerji sekmesinde elmaslarınla enerji alabilirsin."]],
  dog:[["surprised","Mila! Bir havlama sesi duydum!",1],["celebrate","Yeni dostlarımız geldi! Artık köpekler de bizimle."],["down","Mavi sepeti hediyelerden al. İçinden köpekler ve onların eşyaları çıkıyor!",1]],
  mouse:[["surprised","Bir dakika! Az önce buradan minicik bir şey geçti!",1],["welcome","Korkma Dudu, onlar yeni dostlarımız!"],["down","Fare sepeti geldi! Umarım peynirlerimizi bitirmezler.",1],["down","Farelerle yeni kombinler ve melezler keşfedebilirsin. Çok yakında daha büyük bir sürprizimiz var!"]],
  hybrid:[["up","Şimdi sana Purrtopia’nın en büyük sırlarından birini göstereceğim!"],["surprised","İki farklı hayvanı birleştirebiliyor muyuz?",1],["up","Evet! Mor karttaki iki hayvanı birleştir."],["up","Melezler tahtada hazırlanır. Süre dolduğunda teslim etmeyi unutma!"]],
  hybridProd:[["down","Ben burada beklerim. Sen diğer siparişlerle ilgilen!",1]],
  upgrader:[["thinking","Bu altın oklu sepet ne işe yarıyor acaba?",1],["down","Yükselticiyi uygun bir üretici sepetine sürükle."],["down","Daha güçlü sepetlerden yüksek seviyeli dostlar çıkabilir. Sepetlerini 10. seviyeye kadar geliştirebilirsin!"]],
  upgraderCelebrate:[["celebrate","Sepetimiz güçlendi!",1]],
  legend:[["surprised","MİLA! Şu altın parıltıya bak!",1],["up","Nihayet zamanı geldi. Efsanevi dostlarımız seni bekliyor!"],["up","İstenen üç hayvandan ikisini birleştir. Üçüncüyü oluşan parçanın üzerine sürükle."],["celebrate","Yüzlerce farklı efsanevi dost keşfedebiliriz!",1]],
  legendCelebrate:[["celebrate","İlk efsanevi dostumuzu keşfettik!",1]],
  rabbit:[["surprised","Mila! Çimenlerin arasından uzun kulaklar gördüm!",1],["welcome","Harika haber Dudu! Tavşan ailesi de Purrtopia’ya katıldı."],["down","Mint yeşili Tavşan Sepeti’ni hediyelerden al. İçinden tavşanlar ve eşyaları çıkıyor!",1],["down","Tavşanlarla yeni kombinler, melezler ve efsanevi dostlar seni bekliyor!"]],
  prismatic:[["surprised","MİLA! Gökkuşağı gibi parlayan bir sipariş belirdi!",1],["up","Bu Prizmatik tarif! Kedi, köpek, fare ve tavşanın dördünü bir araya getirir."],["up","Önce iki hayvanı birleştir, ardından üçüncü ve dördüncüyü oluşan parçanın üzerine sürükle."],["celebrate","Tam 144 prizmatik dost bizi bekliyor!",1]],
  prismaticCelebrate:[["celebrate","İlk prizmatik dostumuzu keşfettik! İnanılmaz parlıyor!",1]]
};

function guideNode(parent,cls,text="",tag="div"){
  const el=document.createElement(tag);
  el.className=cls;
  if(text) el.textContent=text;
  parent.append(el);
  return el;
}
const TUT_HAND_SVG=`<svg viewBox="0 0 40 40" width="30" height="30" aria-hidden="true"><path d="M18 6c-2.2 0-4 1.8-4 4v11.2l-2.6-2.3a3.3 3.3 0 0 0-4.7.3 3.2 3.2 0 0 0 .3 4.5l7.9 7.8c1.5 1.5 3.6 2.5 5.9 2.5h4.3c4.6 0 8.2-3.7 8.2-8.2v-7.1a3.2 3.2 0 0 0-5.4-2.3 3.2 3.2 0 0 0-5.1-1.3A3.2 3.2 0 0 0 22 10c0-2.2-1.8-4-4-4z" fill="#fff8ea" stroke="#4f2a10" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/><path d="M22 16v5M27 17v4.5" stroke="#c28947" stroke-width="1.8" stroke-linecap="round"/></svg>`;
function tutSvgEl(tag,attrs={}){
  const el=document.createElementNS("http://www.w3.org/2000/svg",tag);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
  return el;
}
function highlight(targets,box,hand,destination,extraCard=null,arcColor="#ffd166"){
  const rs=targets.map(el=>el.getBoundingClientRect());
  const top=Math.min(...rs.map(r=>r.top)),bottom=Math.max(...rs.map(r=>r.bottom));
  const cutouts=rs.slice();
  if(extraCard?.getClientRects().length)cutouts.push(extraCard.getBoundingClientRect());
  const dim=tutSvgEl("svg",{class:"tutPreviewDim",viewBox:`0 0 ${innerWidth} ${innerHeight}`,"aria-hidden":"true"});
  const defs=tutSvgEl("defs");
  const mask=tutSvgEl("mask",{id:"tutCutMask"});
  mask.append(tutSvgEl("rect",{x:0,y:0,width:innerWidth,height:innerHeight,fill:"#fff"}));
  for(const r of cutouts){
    mask.append(tutSvgEl("rect",{x:Math.max(0,r.left-4),y:Math.max(0,r.top-4),width:r.width+8,height:r.height+8,rx:12,fill:"#000"}));
  }
  defs.append(mask);dim.append(defs);
  dim.append(tutSvgEl("rect",{x:0,y:0,width:innerWidth,height:innerHeight,fill:"rgba(24,14,8,.5)",mask:"url(#tutCutMask)"}));
  guideLayer.append(dim);
  if(extraCard?.getClientRects().length){
    const cr=extraCard.getBoundingClientRect();
    const ring=guideNode(guideLayer,"tutOrderRing");
    Object.assign(ring.style,{left:cr.left-3+"px",top:cr.top-3+"px",width:cr.width+6+"px",height:cr.height+6+"px"});
  }
  for(const r of rs){
    const spot=guideNode(guideLayer,"tutSpot cellOnly");
    Object.assign(spot.style,{left:r.left-3+"px",top:r.top-3+"px",width:r.width+6+"px",height:r.height+6+"px"});
  }
  const navTop=document.querySelector(".controls.navBar")?.getBoundingClientRect().top??innerHeight-66;
  const boxH=box.getBoundingClientRect().height||104;
  const spaceBelow=navTop-bottom-18;
  const below=spaceBelow>=boxH || spaceBelow>=top-60;
  if(below){
    box.style.top=Math.round(bottom+16)+"px";
    box.style.bottom="auto";
    box.style.maxHeight=Math.max(80,Math.round(innerHeight-bottom-24))+"px";
  }else{
    box.style.bottom=Math.round(innerHeight-top+14)+"px";
    box.style.top="auto";
    box.style.maxHeight=Math.max(80,Math.round(top-28))+"px";
  }
  const skip=guideLayer.querySelector(".tutSkip");
  const boxRect=box.getBoundingClientRect();
  const skipRect=skip.getBoundingClientRect();
  if(top<60 || (boxRect.top<skipRect.bottom+6 && boxRect.bottom>skipRect.top-6)){
    skip.style.top="auto";skip.style.bottom="calc(var(--safe-bottom, 0px) + 74px)";
  }
  if(!hand)return;
  const a=rs[0],b=destination?.getBoundingClientRect()??(rs.length>1?rs.at(-1):null);
  if(b){
    const x1=a.left+a.width*.5,y1=a.top+1,x2=b.left+b.width*.5,y2=b.top+1;
    const mx=(x1+x2)/2,my=Math.min(y1,y2)-Math.max(24,Math.abs(x2-x1)*.28);
    const arc=tutSvgEl("svg",{class:"tutDragArc",viewBox:`0 0 ${innerWidth} ${innerHeight}`,"aria-hidden":"true"});
    const adefs=tutSvgEl("defs");
    const marker=tutSvgEl("marker",{id:"tutArrowHead",markerWidth:8,markerHeight:8,refX:6,refY:4,orient:"auto"});
    marker.append(tutSvgEl("path",{d:"M0,1 L7,4 L0,7 z",fill:arcColor}));
    adefs.append(marker);arc.append(adefs);
    const d=`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2-2}`;
    arc.append(tutSvgEl("path",{d,fill:"none",stroke:"#4f2a10","stroke-width":6,"stroke-linecap":"round",opacity:.4}));
    arc.append(tutSvgEl("path",{d,fill:"none",stroke:arcColor,"stroke-width":3.2,"stroke-dasharray":"6 5","stroke-linecap":"round","marker-end":"url(#tutArrowHead)"}));
    guideLayer.append(arc);
  }
  const icon=guideNode(guideLayer,"tutHand"+(b?"":" tap"));
  icon.innerHTML=TUT_HAND_SVG;
  if(b){
    icon.style.left=a.right-14+"px";
    icon.style.top=a.bottom-10+"px";
    icon.style.setProperty("--hx",b.left-a.left+"px");
    icon.style.setProperty("--hy",b.top-a.top+"px");
  }else{
    icon.style.left=a.left+a.width*.72+"px";
    icon.style.top=a.top+a.height*.72+"px";
  }
}
function renderTutorial(){
  clearTimeout(guideTimer);
  hideGuide();
  if(!authReady || !$("authGate").hidden || !$("townView").hidden || saved.blocked || document.hidden) return;
  if(drag || skipPop || !$("discovery").hidden || (!panel && !$("layer").hidden)) {
    scheduleGuide(200);return;
  }
  if(!replay && state.tutorial.disabled)return;
  if(!replay && queueGuides(state)!==state)saveGuide({});
  const t=state.tutorial;
  const id=(replay || !t.done)?"intro":t.queue[0];
  if(!id)return;
  const intro=id==="intro";
  let page=intro?(replay??t).step:t.page||0;
  if(panel && (!page || panels[id]!==panel))return;
  if(!panel && page && panels[id]){
    // Kayıttan dönüşte ilgili sekmeyi tekrar açtır, anlatımı kaldığı yerden sürdür.
    page=0;
  }
  const line=lessons[id]?.[page];
  if(!line)return endGuide(id);
  let targets=replay?null:guideTarget(id,page);
  const required=intro && [2,4,6].includes(page) || routes[id] && !page;
  if(targets && (!targets.length || targets.some(el=>!el?.getClientRects().length || el.disabled))){
    if(required || guideTabs[id] || id==="hybridProd" || id==="upgrader")return endGuide(id);
    targets=null;
  }
  if(targets?.[0]?.closest("#orders"))targets[0].scrollIntoView({behavior:"instant",inline:"center",block:"nearest"});
  if(!guideLayer)guideLayer=guideNode(document.body,"tutLayer");
  stopHint();
  guideLayer.hidden=false;
  guideLayer.className="tutLayer"+(targets?" interactive":"");
  guideLayer.dataset.lesson=id;
  guideLayer.dataset.page=page;
  const skip=guideNode(guideLayer,"tutSkip","Geç","button");
  skip.setAttribute("aria-label","Eğitimi geç");
  onTapButton(skip,()=>endGuide(id,true));
  const box=guideNode(guideLayer,targets?"tutGuideBox clickable":"tutCenter");
  const [pose,text,dudu]=line;
  const art=guideNode(box,targets?"tutArtSmall":"tutArt","","img");
  art.src=tutorialArt[pose];art.alt="Mila ve Dudu";
  const bubble=guideNode(box,"tutBubble"+(targets?" compact":"")+(id.startsWith("legend")?" gold":""));
  guideNode(bubble,"tutName "+(dudu?"dudu":"mila"),dudu?"Dudu":"Mila","b");
  guideNode(bubble,"",text,"p");
  const cInfo=id==="combo"?comboInfo():null;
  if(guideTabs[id] && page>=1){
    const r=recipesById.get(guideJob(id).id);
    const mats=guideNode(bubble,"tutMats"+(id==="combo"?" labeled":""));
    if(id==="combo"){
      const chipA=guideNode(mats,"tutMatChip");
      chipA.append(pet(r.parentA));guideNode(chipA,"",petName(r.parentA,true),"small");
      guideNode(mats,"tutMatOp","+","span");
      const chipB=guideNode(mats,"tutMatChip");
      chipB.append(pet(r.parentB));guideNode(chipB,"",petName(r.parentB,true),"small");
      guideNode(mats,"tutMatOp","→","span");
      const chipR=guideNode(mats,"tutMatChip");
      chipR.append(hybridPet(r));guideNode(chipR,"",r.name,"small");
      if(page===2 && cInfo?.missing.length){
        guideNode(bubble,"tutMissing","Eksik: "+cInfo.missing.join(", "));
      }
    }else{
      mats.append(pet(r.parentA),"+",pet(r.parentB));
      if(r.triple || r.prismatic)mats.append("+",pet(r.parentC));
      if(r.prismatic)mats.append("+",pet(r.parentD));
      mats.append("→",hybridPet(r));
    }
  }
  if(intro && page===6)guideNode(bubble,"tutProg",((replay??t).spawns||0)+"/3");
  if(replay && required){
    const sample=guideNode(bubble,"tutMats");
    if(page===2)sample.append(pet(1),"+",pet(1),"→",pet(2));
    if(page===4)sample.append(pet(2),"Teslim et");
    if(page===6)sample.append("Sepete dokun · Deneme");
  }
  if(!required || replay){
    const last=page===lessons[id].length-1;
    guideNode(bubble,last?"tutStartBtn":"tutTap",last?(intro?"Haydi Başlayalım!":"Anladım"):"Devam etmek için dokun",last?"button":"span");
    onTapButton(box,()=>{
      if(last)return endGuide(id);
      if(replay){
        if(page!==6 || ++replay.spawns>=3)replay.step++;
      }else saveGuide(intro?{step:page+1}:{page:page+1});
      renderTutorial();
    });
  }
  if(targets){
    const destination=id==="upgrader" && page===1 && baskets.find(btn=>!btn.hidden &&
      Tahta.useBasketUpgrader(state,state.cells.indexOf(Tahta.basketUpgrader),basketKind(btn)));
    const comboReady=id==="combo" && page===2 && !!cInfo?.cells;
    highlight(targets,box,required || destination || comboReady,destination||null,comboReady?orderCards[cInfo.job.slot]:null,comboReady?"#f472b6":"#ffd166");
  }
  if(id.startsWith("legend") && !reduced.matches){
    for(let i=0;i<10;i++){
      const star=guideNode(guideLayer,"tutGoldStar","✦");
      Object.assign(star.style,{left:(i%2?94:2)+"%",top:(12+8*i)+"%",animationDelay:-i*.3+"s",zIndex:97});
    }
    if(id==="legendCelebrate")chime(523,659,784,1046);
  }
  if(id==="hybridProd") {
    const active=box;
    setTimeout(()=>{if(active.isConnected)endGuide(id);},3600);
  }
}
initAuth();
window.addEventListener("resize",()=>scheduleGuide(160));
rail.addEventListener("scrollend",()=>{
  if(guideLayer && !guideLayer.hidden && guideLayer.querySelector(".tutSpot"))scheduleGuide();
});
document.addEventListener("visibilitychange",()=>scheduleGuide());
new MutationObserver(()=>scheduleGuide()).observe($("townView"),{attributes:true,attributeFilter:["hidden"]});

