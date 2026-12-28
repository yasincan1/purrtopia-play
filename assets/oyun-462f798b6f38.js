"use strict";

const $ = id => document.getElementById(id);
const app = document.querySelector(".app");
const board = $("board");
const baskets = [$("spawn"), $("dogSpawn"), $("mouseSpawn")];
const key = "purrtopia.tahta.v2";
const names = ["", "Uykucu", "Meraklı Tekir", "Şapşik Sarman", "Siyam",
  "Somurtkan British", "Pamuk", "Kral", "Melek", "Galaksi", "Şafak", "Ejder", "Prizma"];
const short = ["", "Uykucu", "Tekir", "Sarman", "Siyam", "British", "Pamuk", "Kral", "Melek", "Galaksi", "Şafak", "Ejder", "Prizma"];
const dogs = ["", "Labrador", "Beagle", "Corgi", "Dachshund", "Bulldog", "Samoyed", "Şövalye", "Buz Kurdu", "Anka", "Fırtına", "Mercan", "Astral"];
const mice = ["", "Uykucu Fare", "Başak", "Peynirci", "Fularlı", "Gözlüklü", "Kurdele", "Peynir Kral", "Melek Fare", "Galaksi Fare"];
const catItems = ["", "Yün Yumağı", "Süt Kasesi", "Mama Kabı", "Tüylü Olta", "Pofuduk Minder", "Tırmalama Direği", "Kedi Kulesi", "Kedi Evi", "Kraliyet Şatosu"];
const dogItems = ["", "Kemik Bisküvi", "Tenis Topu", "Örgü Halat", "Köpek Maması", "Künyeli Tasma", "Köpek Yatağı", "Köpek Kulübesi", "Oyun Parkı", "Kraliyet Köşkü"];
const mouseItems = ["", "Peynir Dilimi", "Tohum Kasesi", "Çilekli Kurabiye", "Koşu Tekerleği", "Papatyalı Yuva", "Peynir Tüneli", "Çaydanlık Ev", "Peynir Fırını", "Kraliyet Sarayı"];
const petName = (n, brief = false) => n < 0 ? dogs[-n] : Tahta.isMouseItem(n) ? mouseItems[n - 40] : Tahta.isDogItem(n) ? dogItems[n - 30] : Tahta.isCatItem(n) ? catItems[n - 20] : Tahta.isCat(n) ? (brief ? short : names)[Tahta.levelOf(n)] : n > 10 ? mice[n - 10] : (brief ? short : names)[n];
// Görseller eşit karelere oturmuyor. Kuyruk ve kulak payları dahil kaynak sınırları.
const boxes = [null, [51,187,326,180], [450,12,329,360], [838,41,373,330],
  [48,397,332,372], [424,471,359,294], [805,386,420,383],
  [24,783,399,415], [424,789,355,425], [810,799,431,415]];
const catExtBoxes = [[35,9,348,400], [467,9,320,400], [879,9,331,400]];
const dogExtBoxes = [[9,10,400,399], [481,10,292,399], [865,9,359,400]];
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
    : Tahta.isMouseItem(n) ? gridPortrait(3, n - 41, " mouseItem", unknown, "pet:" + n)
    : Tahta.isDogItem(n) ? gridPortrait(3, n - 31, " dogItem", unknown)
    : Tahta.isCatItem(n) ? gridPortrait(3, n - 21, " catItem", unknown)
    : Tahta.isCat(n) ? (Tahta.levelOf(n) <= Tahta.max
      ? portrait(boxes[Tahta.levelOf(n)], "", unknown)
      : portrait(catExtBoxes[Tahta.levelOf(n) - Tahta.max - 1], " catExt", unknown, 1254, 418))
    : n > 10 ? portrait(mouseBoxes[n - 10], " mouse", unknown)
    : portrait(boxes[n], "", unknown);
}

function hybridPet(recipe, unknown = false) {
  return recipe.sheet === "tr"
    ? (recipe.index < 81
      ? portrait(tripleBoxes[recipe.index], " hybrid tr", unknown)
      : recipe.index < 108
      ? gridPortrait(9, recipe.index - 81, " hybrid trExt", unknown, null, 3)
      : recipe.index < 135
      ? gridPortrait(9, recipe.index - 108, " hybrid trExt2", unknown, null, 3)
      : gridPortrait(3, recipe.index - 135, " hybrid trExt3", unknown, null, 3))
    : recipe.sheet === "mi"
    ? gridPortrait(9, recipe.index, " hybrid mi", unknown, "recipe:" + recipe.id)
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
      : gridPortrait(9, recipe.index - 81, " hybrid dmExt", unknown, null, 3))
    : recipe.sheet === "cm"
    ? (recipe.index < 81
      ? portrait(catMouseBoxes[recipe.index], " hybrid cm", unknown)
      : gridPortrait(9, recipe.index - 81, " hybrid cmExt", unknown, null, 3))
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
    const dog = button === $("dogSpawn"), mouse = button === $("mouseSpawn");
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
      petName(mouse ? 11 : dog ? -1 : 1) + " getir, 1 enerji";
    button.setAttribute("aria-label", (mouse ? "Fare sepeti, " : dog ? "Köpek sepeti, " : "Kedi sepeti, ") + label);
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
    if (head !== "dogBasket" && head !== "mouseBasket" && tiles[slot]) tiles[slot].classList.add("new");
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

function selectOrder(slot) {
  const order = Tahta.order(state, slot);
  if (!order) return;
  if (order.kind === "hybrid") {
    if (hybridReady(order)) return collect(slot);
    if (!order.producing && order.hasCat && order.hasDog && (!order.triple || order.hasC)) {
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
  const before = Tahta.waveProgress(state).level;
  const prevCoins = state.coins;
  const prevGiftsLen = (state.gifts ?? []).length;
  firstLayout = false;
  commit(next, order.animal===2?"deliver":null);
  draw();
  flyReward(orderCards[slot], $("coins"), "coin", 6);
  if (order.countsForLevel) flyReward(orderCards[slot], $("level"), "paw", 1);
  animateCounter($("coins"), prevCoins, state.coins);
  const after = Tahta.waveProgress(state).level;
  if (after > before) {
    chime(523,659,784,1046,1318);
    $("rank").animate([{transform:"scale(1)"},{transform:"scale(1.12)"},{transform:"scale(1)"}],500);
    const newGifts = (state.gifts ?? []).slice(prevGiftsLen);
    openPanel("levelUp", { before, after, newGifts });
    return;
  }
  chime(659, 880, 1046);
}

function duration(seconds) {
  return String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");
}

function parents(order) {
  const pair = document.createElement("span");
  pair.className = "parents" + (order.triple ? " triple" : "");
  const a = pet(order.parentA), b = pet(order.parentB);
  if (order.kind === "hybrid") {
    a.classList.add(order.hasCat || order.producing ? "collected" : "needed");
    b.classList.add(order.hasDog || order.producing ? "collected" : "needed");
  }
  pair.append(a, "+", b);
  if (order.triple) {
    const c = pet(order.parentC);
    if (order.kind === "hybrid") c.classList.add(order.hasC || order.producing ? "collected" : "needed");
    pair.append("+", c);
  }
  return pair;
}

function labeledParents(order) {
  const wrap = document.createElement("div");
  wrap.className = "recipeParts" + (order.triple ? " triple" : "");
  const items = [
    { id: order.parentA, has: order.hasCat || order.producing },
    { id: order.parentB, has: order.hasDog || order.producing }
  ];
  if (order.triple) items.push({ id: order.parentC, has: order.hasC || order.producing });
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
  return petName(r.parentA, true) + " + " + petName(r.parentB) + (r.triple ? " + " + petName(r.parentC) : "");
}

function hybridReady(order) { return order.producing && Date.now() >= order.endsAt; }

function customerAvatar(seed, hybrid = false) {
  const idx = hybrid ? 27 + (Math.abs(seed * 17 + 13) % 54) : Math.abs(seed * 31 + 7) % 81;
  const col = idx % 9, row = Math.floor(idx / 9);
  const span = document.createElement("span");
  span.className = "custAvatar" + (hybrid ? " hybridCust" : "");
  span.setAttribute("aria-hidden", "true");
  const img = document.createElement("span");
  img.className = "custImg";
  img.style.backgroundPosition = (col * 12.5) + "% " + (row * 12.5) + "%";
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
  const ready = !order.producing && order.hasCat && order.hasDog && (!order.triple || order.hasC);
  card.className = "order special" + (order.triple ? " tripleOrder" : (order.sheet === "ci" || order.sheet === "di" || order.sheet === "mi") ? " comboOrder" : "") + (order.producing ? " producing" : "") + (done ? " done" : ready ? " ready" : "");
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
    const before = Tahta.waveProgress(state).level;
    const prevCoins = state.coins;
    const prevGiftsLen = (state.gifts ?? []).length;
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
    const after = Tahta.waveProgress(state).level;
    if (after > before) {
      chime(523,659,784,1046,1318);
      const newGifts = (state.gifts ?? []).slice(prevGiftsLen);
      openPanel("levelUp", { before, after, newGifts });
    }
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
    const ready = hybrid ? hybridReady(o) || (!o.producing && o.hasA && o.hasB && (!o.triple || o.hasC)) : o.ready;
    const waiting = hybrid && o.producing && !hybridReady(o);
    const starred = Boolean(o.countsForLevel);
    const cost = hybrid ? [o.parentA,o.parentB,o.parentC].filter(Boolean)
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
  if ($("navTown")) $("navTown").dataset.badge = "";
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
    const isBasketGift = head === "dogBasket" || head === "mouseBasket";
    const title = head === "dogBasket" ? "Köpek Sepeti" : head === "mouseBasket" ? "Fare Sepeti" : head === Tahta.energyChest ? "Enerji Sandığı" : head === Tahta.gemChest ? "Elmas Sandığı" : head === Tahta.storageBox ? "Depo Sandığı" : head === Tahta.basketUpgrader ? "Sepet Yükseltici" : petName(head);
    giftCard.setAttribute("aria-label", "Hediye: " + title + ". Tahtaya almak için dokun.");
    const badge = document.createElement("span");
    badge.className = "prize";
    badge.textContent = gifts.length > 1 ? "Hediye ×" + gifts.length : "Hediye";
    const group = document.createElement("span");
    group.className = "orderPets";
    if (isBasketGift) {
      const img = document.createElement("img");
      img.src = head === "dogBasket" ? $("dogSpawn").querySelector("img").src : $("mouseSpawn").querySelector("img").src;
      img.style.cssText = "height:14cqw;width:auto;object-fit:contain";
      img.alt = "";
      group.append(img);
    } else group.append(pet(head));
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
          : (Tahta.isMouse(animal) || Tahta.isMouseItem(animal)) ? $("mouseSpawn") : $("spawn");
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
    card.className = "order" + (animal < 0 ? " dogOrder" : Tahta.isMouse(animal) ? " mouseOrder" : "") + (ready ? " ready" : "");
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
      const names = { cat: "Kedi Sepeti", dog: "Köpek Sepeti", mouse: "Fare Sepeti" };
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
        const names = { cat: "kedi", dog: "köpek", mouse: "fare" };
        const eligible = ["cat", "dog", "mouse"].filter(k => Tahta.useBasketUpgrader(state, selected, k)).map(k => names[k]);
        let msg = "Uygun sepet yok";
        if (eligible.length === 1) msg = eligible[0][0].toUpperCase() + eligible[0].slice(1) + " sepetine sürükle";
        else if (eligible.length === 2) msg = eligible[0][0].toUpperCase() + eligible[0].slice(1) + " veya " + eligible[1] + " sepetine sürükle";
        else if (eligible.length === 3) msg = "Kedi, köpek veya fare sepetine sürükle";
        else if (["cat", ...(Tahta.dogsUnlocked(state) ? ["dog"] : []), ...(Tahta.miceUnlocked(state) ? ["mouse"] : [])].every(k => (state.basketLevels?.[k] ?? 1) >= 10)) {
          msg = "Tüm sepetler maksimum seviyede";
        }
        label.innerHTML = '<b>Sepet Yükseltici</b><small>' + msg + '</small>';
      } else {
        const lv = Tahta.levelOf(cellVal);
        const nextVal = lv < Tahta.maxLevelOf(cellVal) ? Tahta.nextPiece(cellVal) : null;
        const evo = nextVal ? "→ " + petName(nextVal, true) : "MAX";
        label.innerHTML = '<b>' + petName(cellVal, true) + ' · Lv.' + lv + '</b><small>' + evo + '</small>';
        const usedJob = jobs.find(j => !j.producing && [j.parentA, j.parentB, j.parentC].includes(cellVal));
        if (usedJob) {
          const others = [usedJob.parentA, usedJob.parentB, usedJob.parentC].filter(p => p && p !== cellVal);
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
    const need = j.triple ? 3 : 2;
    const have = Number(j.hasA) + Number(j.hasB) + (j.triple ? Number(j.hasC) : 0);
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
  const jobs = Tahta.jobs(state).map(j=>Tahta.hybridOrder(state,j));
  const partners = new Set();
  for (const j of jobs) {
    if (j.producing) continue;
    for (const n of [j.parentA,j.parentB,j.parentC]) {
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
      if (job.triple) tile.classList.add("tripleInc");
      const clock = document.createElement("span");
      clock.className = "hybridTime";
      clock.dataset.slot = job.slot;
      let doneRays = null;
      if (job.merged && !job.producing) {
        tile.classList.add("waiting");
        tile.setAttribute("aria-label", job.name + " ara ürün, 3. hayvanı sürükle");
        clock.textContent = "2/3";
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
      if (Tahta.isCatItem(n) || Tahta.isDogItem(n) || Tahta.isMouseItem(n) || Tahta.isEnergy(n) || Tahta.isGem(n) ||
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
  const count = isSpecial ? (theme === "triple" ? 8 : 7) : 5;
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
const allRecipeMap = new Map([...Tahta.recipes, ...Tahta.catItemRecipes, ...Tahta.dogItemRecipes, ...Tahta.mouseItemRecipes, ...Tahta.tripleRecipes].map(r => [r.id, r]));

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
    t.classList.remove("compatible", "mark", "target", "source", "bad", "mergeMate", "recipeMate", "recipePink", "recipePurple", "recipeGold");
    for (const b of t.querySelectorAll(".tileStateBadge")) b.remove();
  }
  for (const b of board.querySelectorAll(".tileStateBadge")) b.remove();
}

function showMatches(from) {
  for (const t of [...tiles, ...baskets]) {
    t.classList.remove("compatible", "mergeMate", "recipeMate", "recipePink", "recipePurple", "recipeGold");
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
      if (isWorking && j.merged && j.pos === targetPos && r.triple) {
        const ps = [r.parentA, r.parentB, r.parentC];
        return ps.includes(src) && !j.merged.includes(src);
      }
      if (!n) return false;
      const ps = r.triple ? [r.parentA, r.parentB, r.parentC] : [r.parentA, r.parentB];
      return ps.includes(src) && ps.includes(n);
    });
    if (matchJob) {
      const r = allRecipeMap.get(matchJob.id);
      const cls = r.triple ? "recipeGold" : r.item ? "recipePink" : "recipePurple";
      const bCls = r.triple ? "gold" : r.item ? "pink" : "purple";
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
    Tahta.isMouseItem(n) ? "mi" : Tahta.isDogItem(n) ? "di" : Tahta.isCatItem(n) ? "ci" :
    Tahta.isMouse(n) ? "m" : n < 0 ? "d" : "c";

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
    for (const p of [j.parentA, j.parentB, j.parentC].filter(Boolean)) {
      if (!j.merged || !j.merged.includes(p)) addProtect(p, 1);
    }
  }

  // Öncelik 1: Aktif özel siparişi tamamlayabilecek parçalar
  for (const j of activeJobs) {
    if (j.producing) continue;
    if (j.triple && j.merged) {
      const missing = [j.parentA, j.parentB, j.parentC].find(p => !j.merged.includes(p));
      const a = cells.indexOf(missing);
      const b = cells.findIndex((_, idx) => Tahta.position(state, idx) === j.pos);
      if (a >= 0 && b >= 0 && Tahta.move(state, a, b)) return [a, b];
    } else {
      const a = cells.indexOf(j.parentA), b = cells.indexOf(j.parentB);
      if (a >= 0 && b >= 0 && (!j.triple || cells.includes(j.parentC)) && Tahta.move(state, a, b)) return [a, b];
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
    for (const p of [j.parentA, j.parentB, j.parentC].filter(Boolean)) {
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
      if (!n || Tahta.levelOf(n) <= 1 || Tahta.isCatItem(n) || Tahta.isDogItem(n) || Tahta.isMouseItem(n) ||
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
function basketKind(btn) { return btn === $("mouseSpawn") ? "mouse" : btn === $("dogSpawn") ? "dog" : "cat"; }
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
    fly.style.width = fr.width * 0.85 + "px";
    fly.style.height = fr.height * 0.85 + "px";
    fly.style.left = (cx - fr.width * 0.425) + "px";
    fly.style.top = (cy - fr.height * 0.425) + "px";
    fly.innerHTML = '<i class="colRico ' + (kind === "gem" ? "gem" : "energy") + '"></i>';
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
      townRegionIdx = Tahta.townStats(state).activeRegion;
      $("townView").hidden = false;
      drawTown();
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
  const before = state.level, giftCount = state.gifts.length;
  const instant = Tahta.jobs(state).find(j=>!state.collection[j.id] && next.collection[j.id]);
  const completed = instant && Tahta.hybridOrder(state,instant);
  const discovery = next.discovered > state.discovered || next.dogDiscovered > state.dogDiscovered;
  // Dolu eski tahtada ilk birleşim, sepet için ayrılan kareyi diziden çıkarabilir.
  const pos = Tahta.position(state, to);
  const basketAdded = next.dogBasket !== null && state.dogBasket === null;
  firstLayout = false;
  toast("");
  commit(Tahta.offerBubble(state,next,from,to),state.cells[from]===1 && target===1?"merge":null);
  draw();
  if (completed) {
    const cTheme = completed.triple ? "triple" : (completed.sheet === "ci" || completed.sheet === "di" || completed.sheet === "mi") ? "combo" : "hybrid";
    burst(to, cTheme, Boolean(completed.first));
    flyReward(tiles[to], $("coins"), "coin", 7);
    if (completed.countsForLevel) flyReward(tiles[to], $("level"), "paw", 1);
    celebrate(completed);
    if (state.level>before) openPanel("levelUp",{before,after:state.level,newGifts:state.gifts.slice(giftCount)});
    return;
  }
  const started = Tahta.jobs(state).find(j=>j.pos===pos && (j.merged || j.startedAt!==null));
  if (started && !isBasket(from) && (target || started.startedAt!==null)) {
    const startedOrd = Tahta.hybridOrder(state, started);
    const sTheme = startedOrd?.triple ? "triple" : (startedOrd?.sheet === "ci" || startedOrd?.sheet === "di" || startedOrd?.sheet === "mi") ? "combo" : "hybrid";
    burst(to, sTheme, Boolean(startedOrd?.first));
    chime(523,784,988);
    if (started.merged) toast("Üçüncü hayvanı ekle.");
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
  const hybrids = albumTab === "hybrids", legendary = albumTab === "legendary", combos = albumTab === "combos", dog = albumTab === "dogs", mouse = albumTab === "mice", catItem = albumTab === "catItems";
  const unlocked = Tahta.dogsUnlocked(state), miceOpen = Tahta.miceUnlocked(state);
  const unclaimed = new Set(state.unclaimed ?? []);
  const normalHybrids = Tahta.recipes.filter(r => !r.triple && r.sheet !== "ci" && r.sheet !== "di" && r.sheet !== "mi");
  const allCombos = [...Tahta.catItemRecipes, ...Tahta.dogItemRecipes, ...Tahta.mouseItemRecipes];
  const comboCount = allCombos.filter(r => state.collection[r.id]).length;
  const legendCount = Tahta.tripleRecipes.filter(r => state.collection[r.id]).length;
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
    ["cats", "Kediler", state.discovered + "/" + Tahta.catMax, colReady("cats") || [...unclaimed].some(k => k.startsWith("c") && !k.startsWith("cm_") && !k.startsWith("ci_"))],
    ["catItems", "Eşyalar", ((state.catItemDiscovered ?? 0) + (state.dogItemDiscovered ?? 0) + (state.mouseItemDiscovered ?? 0)) + "/27", colReady("catItems") || [...unclaimed].some(k => k.startsWith("i") || k.startsWith("k") || k.startsWith("f"))],
    ["dogs", "Köpekler", state.dogDiscovered + "/" + Tahta.dogMax, colReady("dogs") || [...unclaimed].some(k => k.startsWith("d") && !k.startsWith("dm_") && !k.startsWith("di_"))],
    ["mice", "Fareler", (state.mouseDiscovered ?? 0) + "/9", colReady("mice") || [...unclaimed].some(k => k.startsWith("m") && !k.startsWith("mi_"))],
    ["hybrids", "Melezler", normalHybridCount + "/" + normalHybrids.length, colReady("hybrids") || [...unclaimed].some(k => k.startsWith("hybrid_") || k.startsWith("cm_") || k.startsWith("dm_"))],
    ["combos", "Kombinler", comboCount + "/" + allCombos.length, colReady("combos") || [...unclaimed].some(k => k.startsWith("ci_") || k.startsWith("di_") || k.startsWith("mi_"))],
    ["legendary", "Efsanevi", legendCount + "/" + Tahta.tripleRecipes.length, colReady("legendary") || [...unclaimed].some(k => k.startsWith("triple_"))]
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
  if (hybrids || legendary || combos) {
    const grid = add("div", "", "collection hybrids bahceGrid");
    grid.id = "hybridGrid";
    grid.setAttribute("aria-label", legendary ? "Efsanevi Melezler" : combos ? "Kombinler" : "Melezler");
    const renderCards = list => {
      for (const r of list) {
        const locked = !state.collection[r.id];
        const fresh = !locked && unclaimed.has(r.id);
        const entry = document.createElement("button");
        entry.className = "entry bahceCard" + (locked ? " locked" : fresh ? " claimable" : " owned");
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
        ["Fare Kombinleri", Tahta.mouseItemRecipes]
      ]) {
        const done = list.filter(r => state.collection[r.id]).length;
        const hdr = document.createElement("div");
        hdr.className = "itemSecHdr";
        hdr.innerHTML = '<span>' + title + '</span><span>' + done + '/' + list.length + '</span>';
        grid.append(hdr);
        renderCards(list);
      }
    } else {
      renderCards(legendary ? Tahta.tripleRecipes : normalHybrids);
    }
    return;
  }
  if (catItem) {
    const grid = add("div", "", "collection bahceGrid catItems");
    for (const [title, base, disc, pref, open] of [
      ["Kedi Eşyaları", 20, state.catItemDiscovered ?? 0, "i", true],
      ["Köpek Eşyaları", 30, state.dogItemDiscovered ?? 0, "k", Tahta.dogItemsUnlocked(state)],
      ["Fare Eşyaları", 40, state.mouseItemDiscovered ?? 0, "f", Tahta.miceUnlocked(state)]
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
  const discovered = mouse ? (state.mouseDiscovered ?? 0) : dog ? state.dogDiscovered : state.discovered;
  const grid = add("div", "", "collection bahceGrid" + (mouse ? " mice" : dog ? " dogs" : ""));
  const catLimit = mouse ? Tahta.max : dog ? Tahta.dogMax : Tahta.catMax;
  for (let n = 1; n <= catLimit; n++) {
    const animal = mouse ? 10 + n : dog ? -n : Tahta.catCode(n);
    const locked = n > discovered;
    const k = (mouse ? "m" : dog ? "d" : "c") + n;
    const fresh = !locked && unclaimed.has(k);
    const upcoming = n === discovered + 1 && (mouse ? miceOpen : !dog || unlocked);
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
    const tabs = add("div", "", "shopTabs");
    for (const [k, lbl] of [["overview", "Profil"], ["ach", readyAch ? "Başarımlar (" + readyAch + ")" : "Başarımlar"]]) {
      const tb = document.createElement("button");
      tb.type = "button";
      tb.setAttribute("aria-pressed", String(wTab === k || (k === "overview" && wTab.startsWith("pick"))));
      tb.textContent = lbl;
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
      if (readyAch > 0) {
        const allBtn = add("button", "Tümünü Al (" + readyAch + ")", "achClaimAll");
        allBtn.type = "button";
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
      }
      const list = add("div", "", "achList");
      for (const a of achItems) {
        const row = document.createElement("div");
        row.className = "achRow" + (a.ready ? " ready" : a.done ? " done" : "");
        const badge = document.createElement("div");
        badge.className = "achBadge " + a.cat;
        badge.innerHTML = "<i>" + a.tierIdx + "</i>";
        const mid = document.createElement("div");
        mid.className = "achMid";
        const top = document.createElement("div");
        top.className = "achTop";
        top.innerHTML = "<b>" + a.name + "</b><span>" + fmtNum(Math.min(a.val, a.goal)) + " / " + fmtNum(a.goal) + "</span>";
        const desc = document.createElement("div");
        desc.className = "achDesc";
        desc.textContent = achDesc(a);
        const prog = document.createElement("div");
        prog.className = "achProg";
        const fill = document.createElement("i");
        fill.style.width = Math.min(100, Math.round((a.val / a.goal) * 100)) + "%";
        prog.append(fill);
        mid.append(top, desc, prog);
        const right = document.createElement("div");
        right.className = "achRight";
        const rew = document.createElement("span");
        rew.className = "achRew";
        if (a.gems) rew.innerHTML = '<i class="colRico gem"></i>+' + fmtNum(a.gems);
        else if (a.energy) rew.innerHTML = '<i class="colRico energy"></i>+' + fmtNum(a.energy);
        else if (a.coins) rew.innerHTML = '<i class="colRico coin"></i>+' + fmtNum(a.coins);
        if (a.done) {
          const badge = document.createElement("span");
          badge.className = "dailyDone";
          badge.textContent = "Tamam ✓";
          right.append(badge);
        } else {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "dailyClaim" + (a.ready ? "" : " wait");
          btn.disabled = !a.ready;
          btn.textContent = a.ready ? "Al" : a.tierIdx + "/" + a.tierTotal;
          if (a.ready) onTapButton(btn, () => {
            const next = Tahta.claimAchievement(state, a.id);
            if (!next) return;
            commit(next);
            draw();
            chime(659, 880, 1046);
            toast(a.name + " başarımı alındı!");
            openPanel("wallet", "ach");
          });
          right.append(rew, btn);
        }
        row.append(badge, mid, right);
        list.append(row);
      }
      return;
    }
    const prof = state.profile ?? {};
    const allRecipes = new Map([...Tahta.recipes, ...Tahta.catItemRecipes, ...Tahta.dogItemRecipes, ...Tahta.mouseItemRecipes, ...Tahta.tripleRecipes].map(r => [r.id, r]));
    const renderCustNode = idx => {
      const i = Math.max(0, Math.min(80, Number(idx) || 0));
      const el = document.createElement("span");
      el.className = "custImg";
      el.style.backgroundPosition = ((i % 9) * 12.5) + "% " + (Math.floor(i / 9) * 12.5) + "%";
      return el;
    };
    const renderAvatarNode = av => {
      if (av?.kind === "cust") return renderCustNode(av.id);
      if (av?.kind === "hybrid" && allRecipes.has(av.id)) return hybridPet(allRecipes.get(av.id));
      if (av?.kind === "pet" && typeof av.id === "number") return pet(av.id);
      return renderCustNode(0);
    };
    const makePickerHead = heading => {
      const head = add("div", "", "profPickHead");
      const back = document.createElement("button");
      back.type = "button";
      back.className = "profBack";
      back.textContent = "← Profil";
      onTapButton(back, () => openPanel("wallet", "overview"));
      const h = document.createElement("b");
      h.textContent = heading;
      head.append(back, h);
    };
    if (wTab === "pickAvatar") {
      makePickerHead("Profil Resmi Seç");
      const grid = add("div", "", "profAvGrid");
      for (let i = 0; i < 81; i++) {
        const b = document.createElement("button");
        b.type = "button";
        const active = (prof.avatar?.kind === "cust" ? prof.avatar.id : (prof.avatar ? -1 : 0)) === i;
        b.className = "profAvOpt" + (active ? " active" : "");
        b.append(renderCustNode(i));
        onTapButton(b, () => {
          commit(Tahta.updateProfile(state, { avatar: { kind: "cust", id: i } }));
          chime(659, 880);
          openPanel("wallet", "overview");
        });
        grid.append(b);
      }
      return;
    }
    if (wTab === "pickTitle") {
      makePickerHead("Unvan Seç");
      const titles = Tahta.unlockedTitles(state);
      const list = add("div", "", "profTitleList");
      const addOpt = (val, label) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "profTitleOpt" + ((prof.title ?? "") === val ? " active" : "");
        b.textContent = label;
        onTapButton(b, () => {
          commit(Tahta.updateProfile(state, { title: val }));
          chime(659, 880);
          openPanel("wallet", "overview");
        });
        list.append(b);
      };
      addOpt("", "Unvan Yok");
      for (const t of titles) addOpt(t, t);
      if (!titles.length) {
        const empty = document.createElement("p");
        empty.className = "profEmpty";
        empty.textContent = "Başarımları tamamladıkça unvanların burada açılır.";
        list.append(empty);
      }
      return;
    }
    if (wTab === "pickBadges") {
      makePickerHead("Sergilenecek Rozetler (En fazla 3)");
      const unlocked = Tahta.unlockedBadges(state);
      const sel = new Set(prof.badges ?? []);
      const grid = add("div", "", "profBadgeGrid");
      if (!unlocked.length) {
        const empty = document.createElement("p");
        empty.className = "profEmpty";
        empty.textContent = "Henüz kazanılmış rozet yok. Başarımlardan ödül aldıkça rozetlerin açılır.";
        grid.append(empty);
      } else {
        for (const ub of unlocked) {
          const b = document.createElement("button");
          b.type = "button";
          b.className = "profBadgeOpt" + (sel.has(ub.cat) ? " active" : "");
          b.innerHTML = '<div class="achBadge ' + ub.cat + '"><i>' + ub.tierIdx + '</i></div>';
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
    const card = add("div", "", "profCard");
    const avBtn = document.createElement("button");
    avBtn.type = "button";
    avBtn.className = "profAvatar";
    avBtn.append(renderAvatarNode(prof.avatar));
    const editDot = document.createElement("span");
    editDot.className = "profEditDot";
    editDot.textContent = "✎";
    avBtn.append(editDot);
    onTapButton(avBtn, () => openPanel("wallet", "pickAvatar"));
    const info = document.createElement("div");
    info.className = "profInfo";
    const nameRow = document.createElement("div");
    nameRow.className = "profNameRow";
    nameRow.innerHTML = '<b>' + (currentUser ? "@" + currentUser : "Purrtopia Oyuncusu") + '</b><span class="profLv">Lv.' + rank.level + '</span>';
    const titleBtn = document.createElement("button");
    titleBtn.type = "button";
    titleBtn.className = "profTitleBtn" + (prof.title ? " has" : "");
    titleBtn.textContent = prof.title ? prof.title + " ✎" : "Unvan Seç +";
    onTapButton(titleBtn, () => openPanel("wallet", "pickTitle"));
    const paws = document.createElement("div");
    paws.className = "profPaws";
    for (let i = 0; i < rank.goal; i++) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 48 46");
      svg.setAttribute("class", "xpPaw" + (i < rank.current ? " filled" : ""));
      svg.innerHTML = '<use href="#pati"/>';
      paws.append(svg);
    }
    info.append(nameRow, titleBtn, paws);
    card.append(avBtn, info);
    const showcase = add("div", "", "profShowcase");
    const scHead = document.createElement("div");
    scHead.className = "profSecHead";
    scHead.innerHTML = "<b>Sergilenen Rozetler</b>";
    const scEdit = document.createElement("button");
    scEdit.type = "button";
    scEdit.className = "profSecBtn";
    scEdit.textContent = "Düzenle";
    onTapButton(scEdit, () => openPanel("wallet", "pickBadges"));
    scHead.append(scEdit);
    const slots = document.createElement("div");
    slots.className = "profSlots";
    const unlockedMap = new Map(Tahta.unlockedBadges(state).map(u => [u.cat, u.tierIdx]));
    const shown = (prof.badges ?? []).filter(c => unlockedMap.has(c)).slice(0, 3);
    for (let i = 0; i < 3; i++) {
      const sl = document.createElement("button");
      sl.type = "button";
      sl.className = "profSlot" + (shown[i] ? " filled" : "");
      if (shown[i]) sl.innerHTML = '<div class="achBadge ' + shown[i] + '"><i>' + unlockedMap.get(shown[i]) + '</i></div>';
      else sl.textContent = "+";
      onTapButton(sl, () => openPanel("wallet", "pickBadges"));
      slots.append(sl);
    }
    showcase.append(scHead, slots);
    const statsGrid = add("div", "", "profStats");
    const statItems = [
      ["Toplam Birleştirme", fmtNum(totalMerges)],
      ["Toplam Teslimat", fmtNum(totalDelivered)],
      ["Kazanılan Altın", fmtNum(totalCoins)],
      ["Koleksiyon", discCount + " / " + Tahta.maxDiscoveries]
    ];
    for (const [lbl, val] of statItems) {
      const sc = document.createElement("div");
      sc.className = "profStat";
      sc.innerHTML = "<b>" + val + "</b><span>" + lbl + "</span>";
      statsGrid.append(sc);
    }
  } else if (type === "energy") {
    const shopTab = slot === "packs" ? "packs" : "deals";
    $("title").textContent = "Mağaza";
    const bal = add("div", "", "energyBal");
    bal.innerHTML = '<span class="energyBalPill"><svg viewBox="0 0 32 44" aria-hidden="true"><use href="#bolt"/></svg>' + state.energy + '</span>' +
      '<span class="energyBalPill"><svg viewBox="0 0 36 36" aria-hidden="true"><use href="#coin"/></svg>' + fmtNum(state.coins) + '</span>' +
      '<span class="energyBalPill gem"><svg viewBox="0 0 36 36" aria-hidden="true"><use href="#gem"/></svg>' + fmtNum(state.gems) + '</span>';
    const tabs = add("div", "", "shopTabs");
    for (const [k, lbl] of [["deals", "Günlük Fırsatlar"], ["packs", "Enerji"]]) {
      const tb = document.createElement("button");
      tb.type = "button";
      tb.textContent = lbl;
      tb.setAttribute("aria-pressed", k === shopTab);
      onTapButton(tb, () => openPanel("energy", k));
      tabs.append(tb);
    }
    if (shopTab === "deals") {
      clearTimeout(shopTimer);
      const shop = Tahta.ensureDailyShop(state);
      if (state.dailyShop?.day !== shop.day) commit({ ...state, dailyShop: shop });
      const timerEl = add("div", "", "shopTimer");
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
        timerEl.textContent = "Yenilenmeye kalan süre: " + hh + ":" + mm + ":" + ss;
        shopTimer = setTimeout(updateShopClock, 1000);
      };
      updateShopClock();
      const grid = add("div", "", "dealsGrid");
      const bought = new Set(shop.bought ?? []);
      shop.items.forEach((it, idx) => {
        const done = bought.has(idx);
        const card = document.createElement("div");
        card.className = "dealCard" + (done ? " done" : it.costType === "free" ? " free" : it.oldCost ? " disc" : "");
        if (it.tag || it.help) {
          const badge = document.createElement("span");
          badge.className = "dealTag" + (it.costType === "free" ? " free" : it.oldCost ? " disc" : it.help ? " help" : "");
          badge.textContent = it.tag || "Sipariş";
          card.append(badge);
        }
        const art = document.createElement("div");
        art.className = "dealArt";
        if (it.kind === "energyPack") {
          art.innerHTML = '<span class="epIcon p2" aria-hidden="true"></span>';
        } else {
          art.append(pet(it.item));
        }
        const nm = document.createElement("span");
        nm.className = "dealName";
        nm.textContent = it.kind === "energyPack" ? "+" + it.amount + " Enerji" :
          it.item === Tahta.energyChest ? "Enerji Sandığı" :
          it.item === Tahta.gemChest ? "Elmas Sandığı" :
          Tahta.isEnergy(it.item) ? "Enerji Lv." + Tahta.levelOf(it.item) + " (+" + Tahta.energyValues[it.item] + ")" :
          Tahta.isGem(it.item) ? "Elmas Lv." + Tahta.levelOf(it.item) + " (+" + Tahta.gemValues[it.item] + ")" :
          petName(it.item, true) + " Lv." + Tahta.levelOf(it.item);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "dealBtn" + (done ? " done" : it.costType === "free" ? " free" : "");
        const canAfford = it.costType === "free" || (it.costType === "coins" ? state.coins >= it.cost : state.gems >= it.cost);
        btn.disabled = done || !canAfford;
        if (done) {
          btn.textContent = "Alındı ✓";
        } else if (it.costType === "free") {
          btn.textContent = "Ücretsiz Al";
        } else {
          const icoCls = it.costType === "coins" ? "coin" : "gem";
          btn.innerHTML = '<i class="colRico ' + icoCls + '" aria-hidden="true"></i>' +
            (it.oldCost ? '<s>' + it.oldCost + '</s>' : '') + '<span>' + fmtNum(it.cost) + '</span>';
        }
        if (!done) {
          onTapButton(btn, () => {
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
            toast(it.kind === "energyPack" ? "+" + it.amount + " enerji eklendi!" : nm.textContent + " hediye kutuna eklendi!");
            openPanel("energy", "deals");
          });
        }
        card.append(art, nm, btn);
        grid.append(card);
      });
      const usedRef = shop.refreshes ?? 0;
      const maxRef = Tahta.refreshShopCosts.length;
      const remRef = Math.max(0, maxRef - usedRef);
      const refCost = usedRef < maxRef ? Tahta.refreshShopCosts[usedRef] : null;
      const refBtn = button("", () => {
        const next = Tahta.refreshDailyShop(state);
        if (!next) return toast(refCost > 0 ? refCost + " elmas gerekiyor." : "Yenileme hakkı doldu.");
        commit(next);
        draw();
        chime(587, 784);
        openPanel("energy", "deals");
      }, remRef > 0 && state.gems >= (refCost ?? 0) ? "main" : "");
      if (remRef <= 0) {
        refBtn.textContent = "Bugünkü yenileme hakkı bitti (0/" + maxRef + ")";
      } else if (refCost === 0) {
        refBtn.textContent = "Ücretsiz Yenile · " + remRef + " hak kaldı";
      } else {
        refBtn.innerHTML = 'Yenile · <span class="shopRefGem" aria-hidden="true"></span> ' + refCost + " · " + remRef + " hak kaldı";
      }
      if (remRef <= 0 || state.gems < (refCost ?? 0)) refBtn.disabled = true;
      return;
    }
    const shop = add("div", "", "energyShop");
    const packMeta = [
      { name: "Küçük İksir", cls: "p1", gold: false },
      { name: "Büyük İksir", cls: "p2", gold: false },
      { name: "Süper İksir", cls: "p3", gold: true }
    ];
    Tahta.energyPacks.forEach(([cost, amount], idx) => {
      const m = packMeta[idx] || { name: "Enerji İksiri", cls: "p2", gold: false };
      const card = document.createElement("div");
      card.className = "energyPack" + (m.gold ? " gold" : "");
      const ico = document.createElement("span");
      ico.className = "epIcon " + m.cls;
      ico.setAttribute("aria-hidden", "true");
      const info = document.createElement("div");
      info.className = "epInfo";
      info.innerHTML = '<span class="epName">' + m.name + '</span><span class="epAmt">+' + amount + ' Enerji</span>';
      const buyBtn = document.createElement("button");
      buyBtn.type = "button";
      buyBtn.className = "epBuy";
      buyBtn.disabled = state.gems < cost;
      buyBtn.innerHTML = '<svg viewBox="0 0 36 36" aria-hidden="true"><use href="#gem"/></svg><span>' + cost + '</span>';
      onTapButton(buyBtn, () => {
        const next = Tahta.buyEnergy(state, idx);
        if (!next) return;
        commit(next);
        draw();
        chime(659, 880, 1046);
        openPanel("energy");
        toast("+" + amount + " enerji eklendi!");
      });
      card.append(ico, info, buyBtn);
      shop.append(card);
    });
    add("p", "Süreyle yenilenme 100’de durur. Elmasla alınan enerji 100’ün üstüne eklenir.", "sub energyNote");
  } else if (type === "leaderboard") {
    const tab = slot ?? "level";
    $("title").textContent = "Sıralama";
    const tabs = add("div", "", "lbTabs four");
    for (const [k, label] of [["level", "Seviye"], ["collection", "Koleksiyon"], ["delivered", "Teslimat"], ["coins", "Altın"]]) {
      const t = document.createElement("button");
      t.type = "button";
      t.textContent = label;
      t.setAttribute("aria-pressed", String(k === tab));
      onTapButton(t, () => openPanel("leaderboard", k));
      tabs.append(t);
    }
    const list = add("div", "", "lbList");
    list.innerHTML = '<p class="sub">Yükleniyor...</p>';
    const makeCust = av => {
      const i = av?.kind === "cust" ? Math.max(0, Math.min(80, Number(av.id) || 0)) : 0;
      const el = document.createElement("span");
      el.className = "custImg";
      el.style.backgroundPosition = ((i % 9) * 12.5) + "% " + (Math.floor(i / 9) * 12.5) + "%";
      return el;
    };
    sbRpc("get_leaderboard", {}).then(rows => {
      if (panel !== "leaderboard") return;
      if (!Array.isArray(rows) || !rows.length) {
        list.innerHTML = '<p class="sub">Henüz sıralamada oyuncu yok.</p>';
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
      list.replaceChildren();
      sorted.forEach((p, idx) => {
        const row = document.createElement("button");
        row.type = "button";
        const topCls = idx === 0 ? " top1" : idx === 1 ? " top2" : idx === 2 ? " top3" : "";
        row.className = "lbRow" + topCls + (currentUser && p.username === currentUser ? " me" : "");
        const rankEl = document.createElement("span");
        rankEl.className = "lbRank" + topCls;
        rankEl.textContent = idx === 0 ? "1" : idx === 1 ? "2" : idx === 2 ? "3" : String(idx + 1);
        const avWrap = document.createElement("span");
        avWrap.className = "lbAv";
        avWrap.append(makeCust(p.avatar));
        const mid = document.createElement("span");
        mid.className = "lbMid";
        const topLine = document.createElement("span");
        topLine.className = "lbNameLine";
        topLine.innerHTML = '<b class="lbUser">@' + p.username + '</b><i class="lbLv">Lv.' + p.level + '</i>';
        mid.append(topLine);
        if (p.title) {
          const ttl = document.createElement("span");
          ttl.className = "lbTitle";
          ttl.textContent = p.title;
          mid.append(ttl);
        }
        const val = document.createElement("span");
        val.className = "lbVal";
        val.innerHTML = tab === "collection" ? '<span>' + p.collection + '/' + Tahta.maxDiscoveries + '</span><span>Keşif</span>' :
          tab === "delivered" ? '<span>' + fmtNum(p.delivered) + '</span><span>Teslimat</span>' :
          tab === "coins" ? '<span>' + fmtNum(p.coinsEarned) + '</span><span>Altın</span>' :
          '<span>Lv.' + p.level + '</span><span>' + fmtNum(p.delivered) + ' sipariş</span>';
        row.append(rankEl, avWrap, mid, val);
        onTapButton(row, () => openPanel("publicProfile", { player: p, backTab: tab }));
        list.append(row);
      });
    }).catch(() => {
      if (panel === "leaderboard") list.innerHTML = '<p class="sub">Sıralama yüklenemedi.</p>';
    });
  } else if (type === "publicProfile") {
    const p = slot?.player;
    const backTab = slot?.backTab ?? "level";
    if (!p) { openPanel("leaderboard", backTab); return; }
    $("title").textContent = "";
    $("title").hidden = true;
    const head = add("div", "", "profPickHead");
    const back = document.createElement("button");
    back.type = "button";
    back.className = "profBack";
    back.textContent = "← Sıralama";
    onTapButton(back, () => openPanel("leaderboard", backTab));
    const h = document.createElement("b");
    h.textContent = "Oyuncu Profili";
    head.append(back, h);
    const card = add("div", "", "profCard");
    const av = document.createElement("div");
    av.className = "profAvatar readonly";
    const i = p.avatar?.kind === "cust" ? Math.max(0, Math.min(80, Number(p.avatar.id) || 0)) : 0;
    const img = document.createElement("span");
    img.className = "custImg";
    img.style.backgroundPosition = ((i % 9) * 12.5) + "% " + (Math.floor(i / 9) * 12.5) + "%";
    av.append(img);
    const info = document.createElement("div");
    info.className = "profInfo";
    const nameRow = document.createElement("div");
    nameRow.className = "profNameRow";
    nameRow.innerHTML = '<b>@' + p.username + '</b><span class="profLv">Lv.' + p.level + '</span>';
    info.append(nameRow);
    if (p.title) {
      const ttl = document.createElement("span");
      ttl.className = "profTitleBtn has readonly";
      ttl.textContent = p.title;
      info.append(ttl);
    }
    card.append(av, info);
    const showcase = add("div", "", "profShowcase");
    const scHead = document.createElement("div");
    scHead.className = "profSecHead";
    scHead.innerHTML = "<b>Sergilenen Rozetler</b>";
    const slots = document.createElement("div");
    slots.className = "profSlots";
    for (let k = 0; k < 3; k++) {
      const b = p.badges?.[k];
      const sl = document.createElement("div");
      sl.className = "profSlot readonly" + (b?.cat ? " filled" : "");
      if (b?.cat) sl.innerHTML = '<div class="achBadge ' + b.cat + '"><i>' + (b.tier ?? 1) + '</i></div>';
      else sl.textContent = "—";
      slots.append(sl);
    }
    showcase.append(scHead, slots);
    const statsGrid = add("div", "", "profStats");
    for (const [lbl, val] of [
      ["Toplam Birleştirme", fmtNum(p.merges)],
      ["Toplam Teslimat", fmtNum(p.delivered)],
      ["Kazanılan Altın", fmtNum(p.coinsEarned)],
      ["Koleksiyon", p.collection + " / " + Tahta.maxDiscoveries]
    ]) {
      const sc = document.createElement("div");
      sc.className = "profStat";
      sc.innerHTML = "<b>" + val + "</b><span>" + lbl + "</span>";
      statsGrid.append(sc);
    }
  } else if (type === "login") {
    const login = Tahta.loginStatus(state);
    $("title").textContent = "Günlük Giriş Ödülü";
    const grid = add("div", "", "loginGrid");
    const claimedCount = !login.canClaim && login.day === 0 && login.lastDay ? 7 : login.day;
    Tahta.loginRewards.forEach((r, i) => {
      const done = i < claimedCount;
      const isNext = login.canClaim && i === login.day;
      const isTomorrow = !login.canClaim && i === login.day && claimedCount < 7;
      const icoCls = i === 6 ? "grand" : r.coins ? "coins" : r.gemChests ? "gems" : "energy";
      const tagText = done ? "Alındı ✓" : isNext ? "Bugün" : isTomorrow ? "Yarın" : "Kilitli";
      const card = document.createElement("div");
      card.className = "loginDay" + (i === 6 ? " grand" : "") + (done ? " done" : isNext ? " current" : isTomorrow ? " tomorrow" : " locked");
      if (i === 6) {
        card.innerHTML = '<span class="ldIco grand" aria-hidden="true"></span>' +
          '<div class="ldGrandInfo"><span class="ldNum">7. Gün</span><span class="ldVal">' + r.label + '</span><span class="ldTag">' + tagText + '</span></div>';
      } else {
        card.innerHTML = '<span class="ldNum">' + r.day + '. Gün</span>' +
          '<span class="ldIco ' + icoCls + '" aria-hidden="true"></span>' +
          '<span class="ldVal">' + r.label + '</span>' +
          '<span class="ldTag">' + tagText + '</span>';
      }
      grid.append(card);
    });
    if (login.canClaim) {
      const rw = Tahta.loginRewards[login.day];
      button(rw.day + ". Gün Ödülünü Al (" + rw.label + ")", () => {
        const next = Tahta.claimLoginReward(state);
        if (!next) return;
        commit(next);
        draw();
        chime(523, 659, 784, 1046);
        toast(rw.day + ". Gün ödülü alındı: " + rw.label);
        openPanel("login");
      }, "main");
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
      else if (q.kind === "spawnItem") leftIco.append(pet(21));
      else if (q.kind === "reachLevel") leftIco.append(pet(Number((q.field ?? "lv3").slice(2)) || 3));
      else if (q.kind === "combos") leftIco.append(hybridPet(Tahta.catItemRecipes[0]));
      else if (q.kind === "hybrids") leftIco.append(hybridPet(Tahta.recipes[0]));
      else if (q.kind === "legendary") leftIco.append(hybridPet(Tahta.tripleRecipes[0]));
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
    add("p", level === 1 ? ((animal < 0 || Tahta.isDogItem(animal) ? "Köpek" : Tahta.isMouse(animal) || Tahta.isMouseItem(animal) ? "Fare" : "Kedi") + " sepetinden çıkar.") :
      "Bir " + petName(animal, true) + " için iki " + petName(animal - Math.sign(animal), true) + " birleştir.");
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
    add("span", r.rarity, "rarity" + (r.triple ? " legend" : ""));
    content.append(labeledParents(r));
    if (detail) {
      add("p", "Üretim süresi " + duration(r.seconds) + " · " + state.collection[r.id] + " kez üretildi", "sub");
      button("Melezlere dön", () => {
        openPanel("album", "hybrids");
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
    const kind = ["cat", "dog", "mouse"].includes(slot) ? slot : "cat";
    const meta = {
      cat: { name: "Kedi Sepeti", btn: $("spawn"), open: true },
      dog: { name: "Köpek Sepeti", btn: $("dogSpawn"), open: Tahta.dogsUnlocked(state) },
      mouse: { name: "Fare Sepeti", btn: $("mouseSpawn"), open: Tahta.miceUnlocked(state) }
    };
    $("title").textContent = "Sepet Geliştirme";
    const tabs = add("div", "", "albumTabs");
    for (const k of ["cat", "dog", "mouse"]) {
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
    const { before, after, newGifts = [] } = slot;
    $("title").textContent = "Seviye Atladın!";
    const hero = add("div", "", "luHero");
    hero.innerHTML = '<div class="luMedal"><span>SEVİYE</span><b>' + after + '</b></div>';
    const unlocks = [];
    if (before < Tahta.hybridLevel && after >= Tahta.hybridLevel) unlocks.push("Kedi × Eşya Kombinleri açıldı!");
    if (before < Tahta.storageLevel && after >= Tahta.storageLevel) unlocks.push("Depo Sandığı açıldı!");
    if (before < Tahta.dogLevel && after >= Tahta.dogLevel) unlocks.push("Köpek Sepeti ve Köpek Eşyaları açıldı!");
    if (before < 9 && after >= 9) unlocks.push("Mor melezler açıldı!");
    if (before < Tahta.mouseLevel && after >= Tahta.mouseLevel) unlocks.push("Fare Sepeti açıldı!");
    if (before < 20 && after >= 20) unlocks.push("Efsanevi melezler açıldı!");
    for (const u of unlocks) add("div", u, "luUnlock");
    if (newGifts.length) {
      add("p", "Kazanılan Ödüller (Hediye kutusuna eklendi):", "sub luSub");
      const list = add("div", "", "luRewards");
      const giftLabel = g => g === "dogBasket" ? "Köpek Sepeti" : g === "mouseBasket" ? "Fare Sepeti" :
        g === Tahta.energyChest ? "Enerji Sandığı" : g === Tahta.gemChest ? "Elmas Sandığı" :
        g === Tahta.storageBox ? "Depo Sandığı" : g === Tahta.basketUpgrader ? "Sepet Yükseltici" : petName(g);
      for (const g of newGifts) {
        const card = document.createElement("div");
        card.className = "luItem";
        if (g === "dogBasket" || g === "mouseBasket") {
          const img = document.createElement("img");
          img.src = g === "dogBasket" ? $("dogSpawn").querySelector("img").src : $("mouseSpawn").querySelector("img").src;
          img.alt = "";
          card.append(img);
        } else card.append(pet(g));
        const nm = document.createElement("span");
        nm.textContent = giftLabel(g);
        card.append(nm);
        list.append(card);
      }
    } else {
      add("p", "Harika gidiyorsun! Yeni siparişlerle ilerlemeye devam et.", "sub");
    }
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
      '<span><i class="setDot"></i>' + (currentUser ? "Bulut kayıt" : "Yerel kayıt") + '</span></div>';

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

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "setReset";
    resetBtn.innerHTML = '<span class="setIco reset" aria-hidden="true"></span><span>Yeniden başla</span>';
    onTapButton(resetBtn, () => openPanel("reset"));
    content.append(resetBtn);
    add("p", "Sürüm: Beta 0.3.7.2", "sub setVer");
  } else if (type === "feedback") {
    $("title").textContent = "Öneri / Hata Bildir";
    add("p", "Fikirlerini veya bulduğun hataları doğrudan geliştiriciye ilet.", "sub");
    const ta = document.createElement("textarea");
    ta.className = "fbBox";
    ta.placeholder = "Önerini veya gördüğün hatayı yaz...";
    ta.maxLength = 500;
    content.append(ta);
    const sendBtn = button("Gönder", async () => {
      const text = ta.value.trim();
      if (text.length < 3) return toast("En az 3 karakter yaz.");
      sendBtn.disabled = true;
      try {
        const res = await sbRpc("submit_feedback", { p_username: currentUser || "misafir", p_message: text });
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
    $("title").textContent = "Nasıl oynanır?";
    add("p", "Aynı tür ve seviyedeki iki hayvanı veya eşyayı üst üste sürükleyerek birleştir ve üst seviyeye çıkar.");
    add("p", "Pembe kartlardaki Kombinler (hayvan + eşya) süresizdir, birleştirince anında teslim edilir. Mor Melezler ve altın Efsaneviler tahtada hazırlanır.");
    add("p", "Lv.5 Depo Sandığı, Lv.8 Köpek Sepeti, Lv.9 Mor Melezler, Lv.18 Fare Sepeti, Lv.20 Efsaneviler.");
    add("p", "Enerji ve Elmas Sandıklarını tahtaya indirip seçerek aç; çıkan şişe ve elmasları birleştirip daha fazla ödül topla.");
    add("p", "Her 2 seviyede gelen Sepet Yükseltici’yi sepetlere sürükleyerek Lv.10’a kadar güçlendirebilirsin.");
    add("p", "Enerjin 2 dakikada 1 artar ve 100’de durur. Oyun kapalıyken de enerji ve melez süreleri işlemeye devam eder.");
    button("Anladım", closePanel, "main");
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
    const dog = slot < 0;
    $("title").textContent = dog ? "Köpek albümü tamam!" : "Kedi albümü tamam!";
    const hero = pet(slot);
    hero.classList.add("hero");
    content.append(hero);
    add("p", dog ? "Astral da geldi. On iki köpeğin hepsi bahçende!" : "Prizma da geldi. On iki kedinin hepsi bahçende!");
    button("Bahçemi gör", () => openPanel("album", dog ? "dogs" : "cats"), "main");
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
    townRegionIdx = Tahta.townStats(state).activeRegion;
    $("townView").hidden = false;
    drawTown();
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
    townRegionIdx = Tahta.townStats(state).activeRegion;
    $("townView").hidden = false;
    drawTown();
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
onTapButton($("navTown"), () => {
  cancelDrag();
  deselect();
  townRegionIdx = Tahta.townStats(state).activeRegion;
  $("townView").hidden = false;
  drawTown();
});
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
  if (!sortArmed) {
    selected = null;
    closeSkipPop();
    clearMatchMarkers();
    sortArmed = true;
    toolPreview = null;
    $("toolSort").classList.add("armed");
    $("toolSort").setAttribute("aria-pressed", "true");
    updateGuide();
    return;
  }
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
let townRegionIdx = 0;
const slotsStandard = [
  [19, 23], [81, 23], [49, 32],
  [19, 45], [81, 45], [49, 54],
  [19, 67], [81, 67], [49, 75]
];
const slotsForest = [
  [50, 15], [25, 27], [75, 27],
  [50, 40], [24, 52], [76, 52],
  [50, 65], [24, 79], [76, 79]
];
const slotsGrid = [
  [18, 22], [50, 22], [82, 22],
  [18, 43], [50, 43], [82, 43],
  [18, 64], [50, 64], [82, 64]
];
const regionSlotMap = [
  slotsStandard, slotsStandard, slotsForest,
  slotsStandard, slotsStandard, slotsStandard,
  slotsStandard, slotsStandard, slotsStandard
];

function buildingArt(id, locked) {
  return portrait(buildingBoxes[id], " bldg", locked);
}

function drawTown(popId = -1) {
  $("townCoins").textContent = state.coins.toLocaleString("tr-TR");
  const st = Tahta.townStats(state);
  const reg = Tahta.townRegions[townRegionIdx];
  const town = state.town ?? [];
  let regBuilt = 0;
  for (let k = 0; k < 9; k++) if ((town[townRegionIdx * 9 + k] ?? 0) >= 1) regBuilt++;
  $("townRegionInfo").textContent = (townRegionIdx + 1) + ". " + reg.name + " · " + regBuilt + "/9";
  $("townTotalInfo").textContent = st.built + "/81 Bina";
  $("townPrev").disabled = townRegionIdx <= 0;
  $("townNext").disabled = townRegionIdx >= Tahta.townRegions.length - 1;
  const stage = $("townStage");
  stage.className = "theme-" + reg.theme;
  stage.replaceChildren();
  for (let k = 0; k < 9; k++) {
    const i = townRegionIdx * 9 + k;
    const b = Tahta.townBuildings[i];
    const built = (town[i] ?? 0) >= 1;
    const unlocked = Tahta.buildingUnlocked(state, i);
    const cost = built ? null : b.costs[0];
    const canBuy = unlocked && !built && state.coins >= cost;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "plot " + (built ? "lv1" : "lv0") + (unlocked ? " unlocked" : " locked") + (canBuy ? " canBuy" : "") + (i === popId ? " pop" : "");
    const slots = regionSlotMap[townRegionIdx] || slotsStandard;
    btn.style.left = slots[k][0] + "%";
    btn.style.top = slots[k][1] + "%";
    const art = document.createElement("span");
    art.className = "plotArt";
    if (built || !unlocked) art.append(buildingArt(i, !unlocked));
    else art.textContent = "+";
    const tag = document.createElement("span");
    tag.className = "plotTag";
    tag.innerHTML = built ? b.name : !unlocked ? b.name + "<br>Kilitli" : b.name + "<br>İnşa et · " + cost;
    btn.append(art, tag);
    onTapButton(btn, () => {
      if (!unlocked) return toast("Önce bir önceki binayı inşa et.");
      if (built) return;
      if (state.coins < cost) return toast(cost + " altın gerekiyor.");
      const next = Tahta.upgradeTown(state, i);
      if (!next) return;
      commit(next);
      draw();
      drawTown(i);
      chime(523, 659, 784, 1046);
      toast(b.name + " açıldı! +" + b.energy + " Enerji, +" + b.gems + " Elmas");
    });
    stage.append(btn);
  }
}

onTapButton($("townBack"), () => { $("townView").hidden = true; });
onTapButton($("townPrev"), () => { if (townRegionIdx > 0) { townRegionIdx--; drawTown(); } });
onTapButton($("townNext"), () => { if (townRegionIdx < Tahta.townRegions.length - 1) { townRegionIdx++; drawTown(); } });
onTapButton($("rank"), () => openPanel("wallet"));
onTapButton($("wallet"), () => openPanel("wallet"));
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
  if (panel) closePanel();
  else { cancelDrag(); deselect(); $("hint").hidden = !firstLayout; }
});

// Supabase Beta Hesap & Bulut Kayıt ve Rehber durumları — ilk draw() içinde settleBubble() -> commit() -> recordGuides() çağrılabildiği için önceden hazır olmalı.
const SB_URL = "https://dhnfcvbkibtewtkkfivs.supabase.co";
const SB_KEY = "sb_publishable_513Vy9oztKFLXHZaRjeU3Q_OLmJgyXl";
const USER_KEY = "purrtopia.user";
let currentUser = "";
try { currentUser = localStorage.getItem(USER_KEY) || ""; } catch {}
let cloudTimer = null, cloudDirty = false;
let replay = null, guideTimer, guideLayer;
const panels = {garden:"album", quest:"daily", shop:"energy"};
const routes = {garden:"album",quest:"navQuests",shop:"navShop"};
const guideTabs = {combo:"combos",hybrid:"hybrids",legend:"legendary"};
const milestones = {combo:"comboCelebrate",hybrid:"hybridProd",legend:"legendCelebrate",upgrader:"upgraderCelebrate"};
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

async function sbRpc(fn, body, keepalive = false) {
  const res = await fetch(SB_URL + "/rest/v1/rpc/" + fn, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SB_KEY, Authorization: "Bearer " + SB_KEY },
    body: JSON.stringify(body),
    keepalive
  });
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}

function flushCloudSave(keepalive = false) {
  if (!currentUser || !cloudDirty) return;
  cloudDirty = false;
  clearTimeout(cloudTimer);
  sbRpc("sync_player_save", { p_username: currentUser, p_save: state }, keepalive).catch(() => { cloudDirty = true; });
}

function scheduleCloudSave() {
  if (!currentUser) return;
  cloudDirty = true;
  clearTimeout(cloudTimer);
  cloudTimer = setTimeout(() => flushCloudSave(false), 1800);
}

window.addEventListener("pagehide", () => flushCloudSave(true));
document.addEventListener("visibilitychange", () => { if (document.hidden) flushCloudSave(true); });

function applyCloudSave(rawSave) {
  if (!rawSave) return;
  const parsed = Tahta.parse(typeof rawSave === "string" ? rawSave : JSON.stringify(rawSave));
  if (!parsed) return;
  state = Tahta.fillOrders(Tahta.recharge(parsed, Date.now()));
  firstLayout = false;
  try { Tahta.save(localStorage, key, state); } catch {}
  draw();
  renderTutorial();
}

function initAuth() {
  const gate = $("authGate"), form = $("authForm"), uIn = $("authUser"), eIn = $("authEmail");
  const msg = $("authMsg"), submitBtn = $("authSubmit"), tabLogin = $("tabLogin"), tabReg = $("tabRegister");
  let mode = "login", busy = false;
  const setMode = m => {
    if (busy) return;
    mode = m;
    tabLogin.setAttribute("aria-pressed", m === "login");
    tabReg.setAttribute("aria-pressed", m === "register");
    eIn.hidden = m === "login";
    eIn.required = m === "register";
    submitBtn.textContent = m === "login" ? "Oyuna Gir" : "Kayıt Talebi Gönder";
    msg.hidden = true;
  };
  const showMsg = (text, ok = false) => {
    msg.textContent = text;
    msg.className = "authMsg" + (ok ? " ok" : "");
    msg.hidden = false;
  };
  [uIn, eIn].forEach(el => el.addEventListener("focus", () => setTimeout(() => el.scrollIntoView({ block: "nearest" }), 60)));
  onTapButton(tabLogin, () => setMode("login"));
  onTapButton(tabReg, () => setMode("register"));

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (busy || submitBtn.disabled) return;
    const username = uIn.value.trim().toLowerCase();
    const email = eIn.value.trim().toLowerCase();
    if (username.length < 3) return showMsg("Kullanıcı adı en az 3 karakter olmalı.");
    if (mode === "register" && !email.includes("@")) return showMsg("Geçerli bir e-posta adresi gir.");
    busy = true;
    submitBtn.disabled = true;
    submitBtn.dataset.loading = "1";
    submitBtn.textContent = mode === "login" ? "Giriş yapılıyor..." : "Gönderiliyor...";
    msg.hidden = true;
    try {
      if (mode === "register") {
        const res = await sbRpc("register_player", { p_username: username, p_email: email });
        if (res?.ok) {
          showMsg("Kayıt talebin alındı! Onaylandıktan sonra sadece kullanıcı adınla giriş yapabilirsin.", true);
          uIn.value = username;
          eIn.value = "";
        } else if (res?.error === "username_taken") showMsg("Bu kullanıcı adı zaten alınmış.");
        else if (res?.error === "email_taken") showMsg("Bu e-posta zaten kayıtlı.");
        else showMsg("Kayıt sırasında bir hata oluştu.");
      } else {
        const res = await sbRpc("login_player", { p_username: username });
        if (res?.ok) {
          currentUser = res.username;
          try { localStorage.setItem(USER_KEY, currentUser); } catch {}
          if (res.save_data) applyCloudSave(res.save_data);
          else scheduleCloudSave();
          authReady=true;
          gate.hidden = true;
          renderTutorial();
        } else if (res?.error === "pending") {
          showMsg("Hesabın henüz onaylanmadı. Yönetici onayından sonra giriş yapabilirsin.");
        } else if (res?.error === "not_found") {
          showMsg("Kullanıcı adı bulunamadı. Önce Hesap Oluştur sekmesinden kayıt ol.");
        } else showMsg("Giriş yapılamadı.");
      }
    } catch {
      showMsg("Sunucuya bağlanılamadı. İnternet bağlantını kontrol et.");
    } finally {
      busy = false;
      submitBtn.disabled = false;
      delete submitBtn.dataset.loading;
      submitBtn.textContent = mode === "login" ? "Oyuna Gir" : "Kayıt Talebi Gönder";
    }
  });

  if (!currentUser) {
    gate.hidden = false;
  } else {
    sbRpc("login_player", { p_username: currentUser }).then(res => {
      if (res?.ok && res.save_data) applyCloudSave(res.save_data);
      else if (res?.ok && !res.save_data) scheduleCloudSave();
    }).catch(() => {}).finally(()=>{authReady=true;scheduleGuide();});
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
  if(["storage","mouse","dog"].includes(id) && page>=2){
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
  legend:[["surprised","MİLA! Şu altın parıltıya bak!",1],["up","Nihayet zamanı geldi. Efsanevi dostlarımız seni bekliyor!"],["up","İstenen üç hayvandan ikisini birleştir. Üçüncüyü oluşan parçanın üzerine sürükle."],["celebrate","Tam 81 farklı efsanevi dost keşfedebiliriz!",1]],
  legendCelebrate:[["celebrate","İlk efsanevi dostumuzu keşfettik!",1]]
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
      if(r.triple)mats.append("+",pet(r.parentC));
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

