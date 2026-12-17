"use strict";

const $ = id => document.getElementById(id);
const app = document.querySelector(".app");
const board = $("board");
const baskets = [$("spawn"), $("dogSpawn"), $("mouseSpawn")];
const key = "purrtopia.tahta.v1";
const names = ["", "Uykucu", "Meraklı Tekir", "Şapşik Sarman", "Siyam",
  "Somurtkan British", "Pamuk", "Kral", "Melek", "Galaksi"];
const short = ["", "Uykucu", "Tekir", "Sarman", "Siyam", "British", "Pamuk", "Kral", "Melek", "Galaksi"];
const dogs = ["", "Labrador", "Beagle", "Corgi", "Dachshund", "Bulldog", "Samoyed", "Şövalye", "Buz Kurdu", "Anka"];
const mice = ["", "Uykucu Fare", "Başak", "Peynirci", "Fularlı", "Gözlüklü", "Kurdele", "Peynir Kral", "Melek Fare", "Galaksi Fare"];
const petName = (n, brief = false) => n < 0 ? dogs[-n] : n > 10 ? mice[n - 10] : (brief ? short : names)[n];
// Görseller eşit karelere oturmuyor. Kuyruk ve kulak payları dahil kaynak sınırları.
const boxes = [null, [51,187,326,180], [450,12,329,360], [838,41,373,330],
  [48,397,332,372], [424,471,359,294], [805,386,420,383],
  [24,783,399,415], [424,789,355,425], [810,799,431,415]];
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
let firstLayout = state.discovered === 1 && !state.delivered.some(Boolean) && state.cells[30] === 1 && state.cells[31] === 1
  && state.cells.filter(Boolean).length === 2;

function pet(n, unknown = false) {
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
    outer.innerHTML = '<svg viewBox="0 0 48 48" style="width:86%;height:86%;filter:drop-shadow(0 2px 3px #5c321455)"><circle cx="24" cy="24" r="21" fill="url(#upgG)" stroke="#fff6d6" stroke-width="3"/><defs><linearGradient id="upgG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffdf6b"/><stop offset="100%" stop-color="#e8941c"/></linearGradient></defs><path d="M24 11l11 12h-7v13h-8V23h-7z" fill="#fffdf5" stroke="#8a4b08" stroke-width="2" stroke-linejoin="round"/></svg>';
    return outer;
  }
  return n < 0 ? portrait(dogBoxes[-n], " dog", unknown)
    : n > 10 ? portrait(mouseBoxes[n - 10], " mouse", unknown)
    : portrait(boxes[n], "", unknown);
}

function hybridPet(recipe, unknown = false) {
  return recipe.sheet === "tr"
    ? portrait(tripleBoxes[recipe.index], " hybrid tr", unknown)
    : recipe.sheet === "dm"
    ? portrait(dogMouseBoxes[recipe.index], " hybrid dm", unknown)
    : recipe.sheet === "cm"
    ? portrait(catMouseBoxes[recipe.index], " hybrid cm", unknown)
    : portrait(hybridBoxes[recipe.index], " hybrid", unknown);
}

function portrait(box, style, unknown) {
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
  image.style.setProperty("--size", 125400 / w + "% " + 125400 / h + "%");
  image.style.setProperty("--pos", 100 * x / (1254 - w) + "% " + 100 * y / (1254 - h) + "%");
  outer.append(image);
  return outer;
}

function toast(message, ms = 2300) {
  clearTimeout(timer);
  $("toast").textContent = message;
  $("toast").hidden = !message;
  if (message) timer = setTimeout(() => $("toast").hidden = true, ms);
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

function commit(next) {
  state = Tahta.fillOrders(next);
  if (saved.offline || saved.blocked) return;
  try { Tahta.save(localStorage, key, state); }
  catch {
    saved.offline = true;
    toast("Tarayıcıya kaydedilemiyor. İlerleme bu oturumda kalacak.", 4800);
  }
  scheduleCloudSave();
}

let energyTimer;
function refreshEnergy() {
  clearTimeout(energyTimer);
  const now = Date.now();
  // Kayıttaki dolum zamanı yeterli. Saniye başına kayıt yazma veya tahtayı yeniden çizme.
  state = Tahta.recharge(state, now);
  const { energy, nextEnergyAt } = state;
  const seconds = Math.ceil((nextEnergyAt - now) / 1000);
  const time = nextEnergyAt === null ? "Dolu" : duration(seconds);
  $("energyCount").textContent = energy;
  $("energy").classList.toggle("empty", energy === 0);
  $("energy").classList.toggle("full", nextEnergyAt === null);
  $("rechargeTime").hidden = nextEnergyAt === null;
  $("rechargeTime").textContent = time;

  const fullBoard = Tahta.freeSlot(state) < 0;
  const exhausted = !fullBoard && energy === 0;
  $("emptyBoard").hidden = state.cells.some(Boolean) || Tahta.jobs(state).some(j=>j.endsAt);
  $("emptyBoard").textContent = exhausted ? "Yeni yavruya " + time : "Yeni bir yavru için sepete dokun";
  for (const button of baskets) {
    const dog = button === $("dogSpawn"), mouse = button === $("mouseSpawn");
    button.classList.toggle("tired", exhausted);
    button.classList.toggle("space", fullBoard);
    button.querySelector(".cost").hidden = fullBoard || exhausted;
    button.querySelector(".action").textContent = fullBoard ? "Yer aç" : exhausted ? time : "";
    const label = fullBoard ? "Yer aç" : exhausted ? "Enerji yok. Sonraki enerjiye " + seconds + " saniye kaldı." :
      petName(mouse ? 11 : dog ? -1 : 1) + " getir, 1 enerji";
    button.setAttribute("aria-label", (mouse ? "Fare sepeti, " : dog ? "Köpek sepeti, " : "Kedi sepeti, ") + label);
  }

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
    if (enabled() && button.contains(document.elementFromPoint(e.clientX, e.clientY))) action();
  });
  button.addEventListener("lostpointercapture", e => {
    if (pointer === e.pointerId) pointer = null;
  });
  button.addEventListener("click", e => { if (e.detail === 0 && enabled()) action(); });
}

const compact = new Intl.NumberFormat("tr-TR", { notation: "compact", maximumFractionDigits: 0 });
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
$("orders").append(rankCard);
const loginCard = document.createElement("button");
loginCard.id = "loginSlot";
loginCard.className = "order loginOrder";
loginCard.addEventListener("click", e => {
  if (!panel && !drag && (!scrolled || !e.detail)) openPanel("login");
});
$("orders").append(loginCard);
const dailyCard = document.createElement("button");
dailyCard.id = "dailySlot";
dailyCard.className = "order dailyOrder";
dailyCard.addEventListener("click", e => {
  if (!panel && !drag && (!scrolled || !e.detail)) openPanel("daily");
});
$("orders").append(dailyCard);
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
    (order.gems ? '<span><i class="ordIcon gem" aria-hidden="true"></i>+' + order.gems + '</span>' : '') +
    (order.countsForLevel ? '<span class="xp"><svg aria-hidden="true" viewBox="0 0 48 46"><use href="#pati"/></svg>+1</span>' : '');
  box.setAttribute("aria-label", order.coins + " altın" + (order.gems ? ", " + order.gems + " elmas" : "") + (order.countsForLevel ? ", +1 pati" : ""));
  return box;
}

function selectOrder(slot) {
  const order = Tahta.order(state, slot);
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
    return;
  }
  if (!order.ready) return;
  const next = Tahta.deliver(state, slot, order.serial);
  if (!next) return;
  const before = Tahta.waveProgress(state).level;
  firstLayout = false;
  commit(next);
  draw();
  const after = Tahta.waveProgress(state).level;
  if (after > before) {
    chime(523,659,784,1046,1318);
    if (!reduced.matches) $("rank").animate([{transform:"scale(1)"},{transform:"scale(1.12)"},{transform:"scale(1)"}],500);
    const unlock = before < Tahta.hybridLevel && after >= Tahta.hybridLevel ? " · Melez siparişleri açıldı!" :
      before < Tahta.dogLevel && after >= Tahta.dogLevel ? " · Mavi köpek sepeti açıldı!" : "";
    toast("★ Seviye " + after + "!" + unlock, unlock ? 3600 : 2600);
    return;
  }
  chime(659, 880, 1046);
  toast("+" + order.coins + " altın" + (order.countsForLevel ? " · ★+" + order.points : ""));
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

function drawHybrid(card, order) {
  const done = hybridReady(order);
  const ready = !order.producing && order.hasCat && order.hasDog && (!order.triple || order.hasC);
  card.className = "order special" + (order.producing ? " producing" : "") + (done ? " done" : ready ? " ready" : "");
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
  if (done) strip.append("✓ Teslim et");
  else if (ready) strip.append("✓ Birleştir", clock);
  else strip.append(order.producing ? "Hazırlanıyor" : parents(order), clock);
  if (order.producing && !done) {
    const bar = document.createElement("span");
    bar.className = "productionBar";
    bar.append(document.createElement("span"));
    strip.append(bar);
  }
  card.replaceChildren(card.firstElementChild, customerAvatar(order.index ?? order.slot, true), art, rewardIcons(order, "prize large"), strip);
}

let productionTimer, discoveryTimer;
function celebrate(order) {
  clearTimeout(discoveryTimer);
  const banner = $("discovery");
  const label = document.createElement("strong");
  label.textContent = (order.first ? "Yeni keşif · " : "Teslim edildi · ") + order.name;
  const payout = rewardIcons(order, "payout");
  banner.replaceChildren(hybridPet(order), label, payout);
  banner.hidden = false;
  discoveryTimer = setTimeout(() => banner.hidden = true, 3300);
  chime(659, 784, 988, 1318);
}

function collect(slot) {
  const next = Tahta.finishHybrid(state, Date.now(), slot);
  if (!next) return;
  {
    cancelDrag();
    const completed = Tahta.hybridOrder(state,Tahta.jobs(state).find(j=>j.slot===slot));
    commit(next);
    draw();
    if (panel === "hybridOrder") closePanel();
    else if (panel === "wallet") openPanel("wallet");
    else if (panel === "album") {
      const scroll = $("hybridGrid")?.scrollTop;
      openPanel("album", albumTab);
      if (scroll !== undefined) $("hybridGrid").scrollTop = scroll;
    }
    celebrate(completed);
  }
}

function refreshProduction() {
  clearTimeout(productionTimer);
  const now = Date.now();
  const active = Tahta.jobs(state).filter(j=>j.startedAt !== null && j.endsAt > now);
  // Süresi yeni biten kartı Teslim et düğmesiyle yeniden çiz.
  if (Tahta.jobs(state).some(j=>j.startedAt !== null && j.endsAt <= now && !orderCards[j.slot].classList.contains("done"))) {
    if (panel === "hybridOrder") closePanel();
    return draw();
  }
  if (!active.length || document.hidden) return;
  let delay = 1000;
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
  const x = Math.max(0, dailyCard.offsetLeft - rail.clientWidth * 0.1);
  rail.scrollLeft = x;
}
let readyKeys = new Set(), hybridKeys = "";
function sortOrders() {
  const ranked = orderCards.map((card, slot) => {
    const o = Tahta.order(state, slot);
    card.hidden = !o;
    if (!o) return null;
    const hybrid = o.kind === "hybrid";
    const ready = hybrid ? hybridReady(o) || (!o.producing && o.hasCat && o.hasDog) : o.ready;
    const waiting = hybrid && o.producing && !hybridReady(o);
    const starred = Boolean(o.countsForLevel);
    const cost = hybrid ? 2 ** ((o.sheet === "dm" ? o.dog : o.cat)-1) + 2 ** ((o.sheet === "cd" ? o.dog : o.mouse)-1) : o.amount * 2 ** (o.level-1);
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
  const total = state.discovered + state.dogDiscovered + (state.mouseDiscovered ?? 0) + Object.keys(state.collection).length;
  $("count").textContent = total + (Tahta.miceUnlocked(state) ? "/351" : level >= Tahta.hybridLevel ? "/99" : Tahta.dogsUnlocked(state) ? "/18" : "/9");
  $("album").dataset.badge = state.unclaimed?.length || "";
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
  $("coins").textContent = compact.format(state.coins);
  $("gems").textContent = compact.format(state.gems);
  if (!$("townView").hidden) drawTown();
  $("wallet").setAttribute("aria-label", state.coins + " altın, " + state.gems + " elmas");
  const daily = Tahta.ensureDaily(state);
  const dailyReady = Tahta.dailyQuests.filter(q => (daily[q.field ?? q.id] ?? 0) >= q.goal && !daily.claimed.includes(q.id)).length;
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
  const dailyDone = daily.claimed.length;
  dailyCard.className = "order dailyOrder" + (dailyReady > 0 ? " ready" : "");
  dailyCard.setAttribute("aria-label", "Günlük görevler, " + dailyDone + "/" + Tahta.dailyQuests.length + " tamamlandı");
  const dBadge = document.createElement("span");
  dBadge.className = "prize";
  dBadge.textContent = dailyReady > 0 ? "Ödül hazır!" : "Günlük";
  const dIcon = document.createElement("span");
  dIcon.className = "dailyIcon";
  const dTicket = document.createElement("span");
  dTicket.className = "ticket";
  dTicket.textContent = dailyReady > 0 ? "✓ Ödül al" : dailyDone + "/" + Tahta.dailyQuests.length + " Görev";
  dailyCard.replaceChildren(dBadge, dIcon, dTicket);
  const gifts = state.gifts ?? [];
  giftCard.hidden = !gifts.length;
  if (gifts.length) {
    const head = gifts[0];
    const isBasketGift = head === "dogBasket" || head === "mouseBasket";
    const title = head === "dogBasket" ? "Köpek Sepeti" : head === "mouseBasket" ? "Fare Sepeti" : head === Tahta.storageBox ? "Depo Sandığı" : head === Tahta.basketUpgrader ? "Sepet Yükseltici" : petName(head);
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
    ticket.className = "ticket";
    ticket.textContent = ready ? "✓ Teslim et" : petName(animal, true) + " " + progress;
    card.className = "order" + (animal < 0 ? " dogOrder" : animal > 10 ? " mouseOrder" : "") + (ready ? " ready" : "");
    card.setAttribute("aria-label", "Sipariş " + (slot + 1) + ", " + petName(animal) + " " + progress +
      ", " + order.coins + " altın. " + (ready ? "Teslim et" : "Nasıl hazırlanır?"));
    const group = document.createElement("span");
    group.className = "orderPets";
    for (let i = 0; i < amount; i++) {
      const portrait = pet(animal);
      if (amount > 1) portrait.classList.add(i < available ? "collected" : "needed");
      group.append(portrait);
    }
    card.replaceChildren(card.firstElementChild, customerAvatar(slot * 7 + (order.serial ?? 0)), group,
      rewardIcons(order, order.coins >= 100 ? "prize large" : "prize"), ticket);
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
  button.className = pos === null ? "basket" : "basket " + tileClass(pos);
  let lvTag = button.querySelector(".basketLv");
  if (!lvTag) {
    lvTag = document.createElement("span");
    lvTag.className = "basketLv";
    button.append(lvTag);
  }
  const lv = state.basketLevels?.[basketKind(button)] ?? 1;
  lvTag.textContent = "Lv." + lv;
}

function updateGuide() {
  const guide = $("guide");
  delete guide.dataset.basket;
  delete guide.dataset.action;
  delete guide.dataset.slot;
  if (selected !== null) {
    if (isBasket(selected)) {
      const k = basketKind(piece(selected));
      const lv = state.basketLevels?.[k] ?? 1;
      const names = { cat: "Kedi Sepeti", dog: "Köpek Sepeti", mouse: "Fare Sepeti" };
      guide.hidden = false;
      guide.dataset.basket = k;
      const label = document.createElement("span");
      label.textContent = names[k] + " (Lv." + lv + ") · Geliştir →";
      guide.replaceChildren(label);
      return;
    }
    const cellVal = state.cells[selected];
    if (cellVal) {
      guide.hidden = false;
      const ico = pet(cellVal);
      const label = document.createElement("span");
      if (cellVal === Tahta.storageBox) {
        guide.dataset.action = "storage";
        label.textContent = "Depo (" + (state.storage?.length ?? 0) + "/" + (state.storageCap ?? 3) + ") · Aç";
      } else if (cellVal === Tahta.townHall) {
        guide.dataset.action = "town";
        label.textContent = "Purrtopia Kasabası · Gir";
      } else if (cellVal === Tahta.basketUpgrader) {
        label.textContent = "Sepet Yükseltici · Bir sepete sürükle";
      } else {
        label.textContent = petName(cellVal) + " · Lv." + Tahta.levelOf(cellVal);
      }
      guide.replaceChildren(ico, label);
      return;
    }
  }
  const jobs = Tahta.jobs(state).map(j=>Tahta.hybridOrder(state,j));
  const job = jobs.find(j=>!j.producing && j.hasCat && j.hasDog) || jobs.find(j=>!j.producing) || jobs[0];
  guide.hidden = !job;
  if (job) {
    guide.dataset.slot = job.slot;
    guide.replaceChildren(parents(job));
    const label = document.createElement("span");
    label.textContent = job.producing ? "Tahtada hazırlanıyor" :
      job.hasCat && job.hasDog ? "Mor çifti birleştir" : recipeLabel(job) + " birleştir";
    guide.append(label);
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
  const job = jobs.find(j=>!j.producing && j.hasCat && j.hasDog) || jobs.find(j=>!j.producing) || jobs[0];
  updateGuide();
  for (const [i, tile] of tiles.entries()) {
    tile.hidden = i >= state.cells.length;
    if (tile.hidden) continue;
    const pos = Tahta.position(state,i);
    const lockValue = Tahta.lockedAt(state, i);
    const partner = job && !job.producing && (i === state.cells.indexOf(job.cat) || i === state.cells.indexOf(-job.dog));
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
    if (Tahta.working(state,i)) {
      const job = jobs.find(j=>j.pos===pos && (j.producing || j.merged));
      tile.classList.add("incubator");
      const clock = document.createElement("span");
      clock.className = "hybridTime";
      clock.dataset.slot = job.slot;
      if (job.merged && !job.producing) {
        tile.classList.add("waiting");
        tile.setAttribute("aria-label", job.name + " ara ürün, 3. hayvanı sürükle");
        clock.textContent = "2/3";
      } else {
        tile.setAttribute("aria-label", job.name + " hazırlanıyor");
        if (hybridReady(job)) {
          tile.classList.add("done");
          clock.textContent = "✓ Hazır";
        }
      }
      tile.append(hybridPet(job, Boolean(job.merged && !job.producing)), clock);
    } else if (Tahta.lockedAt(state, i)) {
      const lock = Tahta.lockedAt(state, i);
      const visible = Tahta.lockedVisible(state, i);
      tile.classList.add("lockedTile");
      if (visible) {
        tile.setAttribute("aria-label", petName(lock) + ", kilitli. Açmak için eşini sürükle.");
        tile.append(pet(lock));
      } else {
        tile.classList.add("hiddenTile");
        tile.setAttribute("aria-label", "Kapalı kare. Önce yanındaki kilitli kareyi aç.");
      }
    } else if (n) {
      if (partner) tile.classList.add("partner");
      tile.classList.add("occupied");
      if (Tahta.levelOf(n) === 1) tile.classList.add("sleepy");
      tile.append(pet(n));
    } else if ([10, 18, 25, 33, 40, 45, 52].includes(pos)) {
      tile.innerHTML = '<svg class="print" aria-hidden="true" viewBox="0 0 48 46"><use href="#pati"/></svg>';
    }
  }
  $("hint").hidden = !firstLayout;
  drawOrders();
  refreshEnergy();
}

function burst(i) {
  if (reduced.matches) return;
  const tile = tiles[i];
  const x = tile.offsetLeft + tile.offsetWidth * .5, y = tile.offsetTop + tile.offsetHeight * .5;
  for (let j = 0; j < 7; j++) {
    const a = j * Math.PI * 2 / 7;
    const star = document.createElement("span");
    star.className = "spark";
    star.textContent = "✦";
    star.setAttribute("aria-hidden", "true");
    star.style.left = x + "px";
    star.style.top = y + "px";
    board.append(star);
    const animation = star.animate([
      { transform: "translate(-50%,-50%) scale(.35)", opacity: 1 },
      { transform: "translate(" + (Math.cos(a) * 10 - 2) + "cqw," + (Math.sin(a) * 10 - 3) + "cqw) scale(1)", opacity: 1, offset: .58 },
      { transform: "translate(" + (Math.cos(a) * 13 - 2) + "cqw," + (Math.sin(a) * 13 - 3) + "cqw) scale(.2)", opacity: 0 }
    ], { duration: 520, easing: "ease-out" });
    animation.onfinish = () => star.remove();
  }
}

function showMatches(from) {
  if (isBasket(from)) return;
  if (state.cells[from] === Tahta.basketUpgrader) {
    for (const b of baskets) {
      if (!b.hidden && Tahta.useBasketUpgrader(state, from, basketKind(b))) b.classList.add("compatible");
    }
    return;
  }
  state.cells.forEach((n,i) => {
    if ((n || Tahta.lockedAt(state, i)) && Tahta.move(state,from,i)) tiles[i].classList.add("compatible");
  });
}

function deselect() {
  selected = null;
  for (const t of [...tiles, ...baskets]) t.classList.remove("compatible", "mark", "target", "source", "bad");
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
  if (Tahta.working(state,i)) {
    const order = Tahta.hybridOrder(state,Tahta.jobs(state).find(j=>j.pos===Tahta.position(state,i)));
    return hybridReady(order) ? collect(order.slot) : openPanel('hybridOrder',order.slot);
  }
  if (Tahta.lockedAt(state, i)) {
    if (!Tahta.lockedVisible(state, i)) return toast("Önce yanındaki kilitli kareyi aç.");
    if (selected !== null) return drop(selected, i);
    return toast("Kilidi açmak için " + petName(Tahta.lockedAt(state, i), true) + " sürükle.");
  }
  if (isBasket(i)) {
    if (selected !== null && !isBasket(selected) && state.cells[selected] === Tahta.basketUpgrader) return drop(selected, i);
    if (selected === i) return bringPet(piece(i), i);
    deselect();
    selected = i;
    piece(i).classList.add("mark");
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
  const next = tryMove(from, to);
  if (!next) return;
  const target = state.cells[to] || Tahta.lockedAt(state, to);
  const started = state.cells[from] * target < 0;
  const discovery = next.discovered > state.discovered || next.dogDiscovered > state.dogDiscovered;
  // Dolu eski tahtada ilk birleşim, sepet için ayrılan kareyi diziden çıkarabilir.
  const pos = Tahta.position(state, to);
  const basketAdded = next.dogBasket !== null && state.dogBasket === null;
  firstLayout = false;
  toast("");
  commit(next);
  draw();
  if (!target) return;
  if (started) {
    burst(to);
    chime(523,784,988);
    toast(Tahta.hybridOrder(state,Tahta.jobs(state).find(j=>j.pos===pos)).name + " hazırlanıyor!");
    return;
  }
  const index = state.cells.findIndex((_, i) => Tahta.position(state, i) === pos);
  const dest = index < 0 ? from : index;
  tiles[dest].classList.add("match");
  burst(dest);
  const merged = state.cells[dest];
  if (merged > 0 && merged <= Tahta.max) {
    meow(merged);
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
    if (Math.abs(animal) === Tahta.max) openPanel("complete", animal);
    else toast(petName(animal) + " bahçene katıldı!");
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

function bringPet(button, keepSelected = null) {
  if (panel || drag) return;
  deselect();
  const slot = Tahta.freeSlot(state);
  const next = Tahta.spawn(state, Date.now(), basketKind(button));
  if (!next) {
    if (slot !== -1) return refreshEnergy();
    const pair = Tahta.pair(state);
    if (!pair) return openPanel("space");
    pair.forEach(i => tiles[i].classList.add("mark"));
    toast("Tahta dolu. İşaretli hayvanları birleştir.");
    return;
  }
  toast("");
  firstLayout = false;
  commit(next);
  draw();
  if (keepSelected !== null) {
    selected = keepSelected;
    piece(keepSelected).classList.add("mark");
  }
  tiles[slot].classList.add("new");
  button.classList.add("busy");
  const k = basketKind(button);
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

function closePanel() {
  panel = null;
  $("layer").hidden = true;
  app.querySelector("header").inert = false;
  app.querySelector(".play").inert = false;
  previousFocus?.focus({ preventScroll: true });
}

let albumTab = "cats", albumScroll = 0;
function showCollection(add) {
  const hybrids = albumTab === "hybrids", legendary = albumTab === "legendary", dog = albumTab === "dogs", mouse = albumTab === "mice";
  const unlocked = Tahta.dogsUnlocked(state), miceOpen = Tahta.miceUnlocked(state);
  const unclaimed = new Set(state.unclaimed ?? []);
  const normalHybrids = Tahta.recipes.filter(r => !r.triple);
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
  const tabs = add("div", "", "albumTabs");
  const colReady = k => { const p = Tahta.collectionProgress(state, k); return p && p.complete && !p.claimed; };
  for (const [key, label, progress, dot] of [
    ["cats", "Kediler", state.discovered + "/9", colReady("cats") || [...unclaimed].some(k => k.startsWith("c") && !k.startsWith("cm_"))],
    ["dogs", "Köpekler", state.dogDiscovered + "/9", colReady("dogs") || [...unclaimed].some(k => k.startsWith("d") && !k.startsWith("dm_"))],
    ["mice", "Fareler", (state.mouseDiscovered ?? 0) + "/9", colReady("mice") || [...unclaimed].some(k => k.startsWith("m"))],
    ["hybrids", "Melezler", normalHybridCount + "/" + normalHybrids.length, colReady("hybrids") || [...unclaimed].some(k => k.startsWith("hybrid_") || k.startsWith("cm_") || k.startsWith("dm_"))],
    ["legendary", "Efsanevi", legendCount + "/81", colReady("legendary") || [...unclaimed].some(k => k.startsWith("triple_"))]
  ]) {
    const tab = document.createElement("button");
    tab.append(label + (dot ? " •" : ""), document.createElement("br"), progress);
    tab.setAttribute("aria-pressed", key === albumTab);
    onTapButton(tab, () => openPanel("album", key));
    tabs.append(tab);
  }
  const prog = Tahta.collectionProgress(state, albumTab);
  if (prog) {
    const box = add("div", "", "colProgress");
    const top = document.createElement("div");
    top.className = "colTop";
    const pct = Math.min(100, Math.round((prog.current / prog.total) * 100));
    top.innerHTML = '<span>Koleksiyon İlerlemesi</span><span>' + prog.current + '/' + prog.total + '</span>';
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
    rw.textContent = "Ödül: +" + prog.reward.coins + " Altın · +" + prog.reward.gems + " Elmas · +" + prog.reward.energy + " Enerji";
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
    box.append(top, bar, foot);
  }
  if (hybrids || legendary) {
    const list = legendary ? Tahta.tripleRecipes : normalHybrids;
    const grid = add("div", "", "collection hybrids");
    grid.id = "hybridGrid";
    grid.setAttribute("aria-label", legendary ? "Efsanevi Melezler" : "Melezler");
    for (const r of list) {
      const locked = !state.collection[r.id];
      const fresh = !locked && unclaimed.has(r.id);
      const entry = document.createElement("button");
      entry.className = "entry" + (locked ? " locked" : fresh ? " claimable" : "");
      entry.disabled = locked;
      entry.setAttribute("aria-label", locked ? "Kilitli melez " + (r.index+1) : fresh ? "Yeni keşfi aç, +" + Tahta.discoveryEnergy(r.id) + " enerji" : r.name);
      entry.append(hybridPet(r, locked || fresh), locked ? "№ " + String(r.index+1).padStart(2,"0") : fresh ? "⚡+" + Tahta.discoveryEnergy(r.id) + " Aç" : r.name);
      if (fresh) onTapButton(entry, () => claim(r.id, grid.scrollTop));
      else if (!locked) onTapButton(entry, () => {
        albumScroll = grid.scrollTop;
        openPanel("hybridDetail", r);
      });
      grid.append(entry);
    }
    add("p", legendary ? "81 özel üçlü melez (Kedi + Köpek + Fare). 10. seviyede açılır." :
      Tahta.waveProgress(state).level < Tahta.hybridLevel ?
      "Melez siparişleri 5. seviyede açılır." : "Bir melezi incelemek için resmine dokun.", "sub");
    return;
  }
  const discovered = mouse ? (state.mouseDiscovered ?? 0) : dog ? state.dogDiscovered : state.discovered;
  const grid = add("div", "", mouse ? "collection mice" : dog ? "collection dogs" : "collection");
  for (let n = 1; n <= Tahta.max; n++) {
    const animal = mouse ? 10 + n : dog ? -n : n;
    const locked = n > discovered;
    const k = (mouse ? "m" : dog ? "d" : "c") + n;
    const fresh = !locked && unclaimed.has(k);
    const upcoming = n === discovered + 1 && (mouse ? miceOpen : !dog || unlocked);
    const entry = document.createElement(fresh ? "button" : "div");
    entry.className = "entry" + (locked ? " locked" : "") + (upcoming ? " upcoming" : "") + (fresh ? " claimable" : "");
    entry.append(pet(animal, locked || fresh), locked ? (upcoming ? "Sıradaki" : "?") : fresh ? "⚡+1 Aç" : petName(animal, true));
    if (fresh) onTapButton(entry, () => claim(k));
    grid.append(entry);
  }
  if (mouse && !miceOpen) add("p", "Fareler " + Tahta.mouseLevel + ". seviyede açılır.");
  else if (mouse && state.mouseBasket === null) add("p", "Fare sepeti için tahtada bir boş kare aç.");
  else if (mouse && !discovered) add("p", "İlk Uykucu Fare için fare sepetine dokun.");
  else if (dog && !unlocked) add("p", "Köpekler " + Tahta.dogLevel + ". seviyede açılır. Sipariş teslim ederek seviye atla.");
  else if (dog && state.dogBasket === null) add("p", "Mavi sepet için tahtada bir boş kare aç.");
  else if (!discovered) add("p", "İlk Labrador için mavi sepete dokun.");
  else if (discovered < Tahta.max) add("p", "Sıradaki " + (mouse ? "fare" : dog ? "köpek" : "kedi") + " için iki " +
    petName(mouse ? 10 + discovered : dog ? -discovered : discovered, true) + " birleştir.");
  else add("p", mouse ? "Dokuz farenin hepsi bahçende!" : dog ? "Dokuz köpeğin hepsi bahçende!" : "Dokuz kedinin hepsi bahçende!");
}

function openPanel(type, slot) {
  if (drag) return;
  if (!panel) previousFocus = document.activeElement;
  panel = type;
  deselect();
  toast("");
  $("layer").hidden = false;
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
  if (type === "wallet") {
    $("title").textContent = "";
    $("title").hidden = true;
    const rank = Tahta.waveProgress(state);
    const totalDelivered = state.delivered.reduce((sum, n) => sum + n, Tahta.hybridCount(state));
    const remain = Math.max(0, rank.goal - rank.current);
    const hero = add("div", "", "advHero");
    const medal = document.createElement("div");
    medal.className = "advMedal";
    medal.innerHTML = "<b>" + rank.level + "</b><span>SEVİYE</span>";
    const paws = document.createElement("div");
    paws.className = "advPaws";
    for (let i = 0; i < rank.goal; i++) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 48 46");
      svg.setAttribute("class", "xpPaw" + (i < rank.current ? " filled" : ""));
      svg.innerHTML = '<use href="#pati"/>';
      paws.append(svg);
    }
    const rem = document.createElement("span");
    rem.className = "advRemain";
    rem.textContent = remain === 1 ? "Sonraki seviyeye 1 sipariş kaldı" : "Sonraki seviyeye " + remain + " sipariş kaldı";
    hero.append(medal, paws, rem);
    const stats = add("div", "", "advStats");
    const makeCard = (iconSvg, val, label = "") => {
      const c = document.createElement("div");
      c.className = "advCard";
      c.innerHTML = iconSvg + "<b>" + val + "</b>" + (label ? "<span>" + label + "</span>" : "");
      stats.append(c);
    };
    makeCard('<svg viewBox="0 0 48 46" aria-hidden="true" style="fill:#8c44c9"><use href="#pati"/></svg>',
      totalDelivered.toLocaleString("tr-TR"), "Pati");
    makeCard('<svg viewBox="0 0 36 36" aria-hidden="true"><use href="#coin"/></svg>',
      state.coins.toLocaleString("tr-TR"));
    makeCard('<svg viewBox="0 0 36 36" aria-hidden="true"><use href="#gem"/></svg>',
      state.gems.toLocaleString("tr-TR"));
  } else if (type === "energy") {
    $("title").textContent = "Enerji Mağazası";
    const bal = add("div", "", "energyBal");
    bal.innerHTML = '<span class="energyBalPill"><svg viewBox="0 0 32 44" aria-hidden="true"><use href="#bolt"/></svg>' + state.energy + '</span>' +
      '<span class="energyBalPill gem"><svg viewBox="0 0 36 36" aria-hidden="true"><use href="#gem"/></svg>' + state.gems.toLocaleString("tr-TR") + '</span>';
    const shop = add("div", "", "energyShop");
    const packMeta = [
      { name: "Küçük Pil", bars: 1, gold: false },
      { name: "Büyük Pil", bars: 2, gold: false },
      { name: "Süper Paket", bars: 3, gold: true }
    ];
    Tahta.energyPacks.forEach(([cost, amount], idx) => {
      const m = packMeta[idx] || { name: "Enerji Paketi", bars: 2, gold: false };
      const card = document.createElement("div");
      card.className = "energyPack" + (m.gold ? " gold" : "");
      const fillCol = m.gold ? "#f59e0b" : "#34b872";
      const batSvg = '<svg class="epIcon" viewBox="0 0 48 48" aria-hidden="true">' +
        '<rect x="19" y="4" width="10" height="4" rx="1.5" fill="#7c4227"/>' +
        '<rect x="12" y="8" width="24" height="36" rx="5" fill="#fffdf5" stroke="#7c4227" stroke-width="2.8"/>' +
        '<rect x="16" y="' + (m.bars === 1 ? 31 : m.bars === 2 ? 22 : 13) + '" width="16" height="' + (m.bars === 1 ? 9 : m.bars === 2 ? 18 : 27) + '" rx="2.5" fill="' + fillCol + '"/>' +
        '<path d="M26 15l-7 11h5l-2 9 7-11h-5z" fill="#ffe14d" stroke="#7c4227" stroke-width="1.5" stroke-linejoin="round"/></svg>';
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
      card.innerHTML = batSvg;
      card.append(info, buyBtn);
      shop.append(card);
    });
    add("p", "Süreyle yenilenme 100’de durur. Elmasla alınan enerji 100’ün üstüne eklenir.", "sub energyNote");
  } else if (type === "leaderboard") {
    const tab = slot ?? "level";
    $("title").textContent = "Sıralama";
    const tabs = add("div", "", "lbTabs");
    for (const [k, label] of [["level", "Seviye"], ["town", "Kasaba"], ["collection", "Koleksiyon"]]) {
      const t = document.createElement("button");
      t.textContent = label;
      t.setAttribute("aria-pressed", k === tab);
      onTapButton(t, () => openPanel("leaderboard", k));
      tabs.append(t);
    }
    const list = add("div", "", "lbList");
    list.innerHTML = '<p class="sub">Yükleniyor...</p>';
    sbRpc("get_leaderboard", {}).then(rows => {
      if (panel !== "leaderboard") return;
      if (!Array.isArray(rows) || !rows.length) {
        list.innerHTML = '<p class="sub">Henüz sıralamada oyuncu yok.</p>';
        return;
      }
      const sorted = rows.slice().sort((a, b) =>
        tab === "town" ? (b.town - a.town || b.level - a.level) :
        tab === "collection" ? (b.collection - a.collection || b.level - a.level) :
        (b.level - a.level || b.delivered - a.delivered || b.coins - a.coins)
      );
      list.replaceChildren();
      sorted.forEach((p, idx) => {
        const row = document.createElement("div");
        row.className = "lbRow" + (currentUser && p.username === currentUser ? " me" : "");
        const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : String(idx + 1);
        const val = tab === "town" ? '<span>' + p.town + '/81</span><span>Bina</span>' :
          tab === "collection" ? '<span>' + p.collection + '/351</span><span>Keşif</span>' :
          '<span>Lv.' + p.level + '</span><span>' + p.delivered + ' sipariş</span>';
        row.innerHTML = '<span class="lbRank">' + medal + '</span>' +
          '<span class="lbUser">@' + p.username + '</span>' +
          '<span class="lbVal">' + val + '</span>';
        list.append(row);
      });
    }).catch(() => {
      if (panel === "leaderboard") list.innerHTML = '<p class="sub">Sıralama yüklenemedi.</p>';
    });
  } else if (type === "login") {
    const login = Tahta.loginStatus(state);
    $("title").textContent = "Günlük Giriş Ödülü";
    const grid = add("div", "", "loginGrid");
    const claimedCount = !login.canClaim && login.day === 0 && login.lastDay ? 7 : login.day;
    Tahta.loginRewards.forEach((r, i) => {
      const done = i < claimedCount;
      const isNext = login.canClaim && i === login.day;
      const isTomorrow = !login.canClaim && i === login.day && claimedCount < 7;
      const icoCls = i === 6 ? "grand" : r.coins ? "coins" : r.gems ? "gems" : "energy";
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
    const daily = Tahta.ensureDaily(state);
    const doneCnt = daily.claimed.length;
    const totalCnt = Tahta.dailyQuests.length;
    $("title").textContent = "Günlük Görevler";
    const head = add("div", "", "dqHead");
    const pill = document.createElement("span");
    pill.className = "dqPill";
    pill.textContent = doneCnt + "/" + totalCnt + " tamamlandı";
    const paws = document.createElement("div");
    paws.className = "dqPaws";
    for (let i = 0; i < totalCnt; i++) {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 48 46");
      svg.setAttribute("class", "dqPaw" + (i < doneCnt ? " filled" : ""));
      svg.innerHTML = '<use href="#pati"/>';
      paws.append(svg);
    }
    const sub = document.createElement("span");
    sub.className = "dqSub";
    sub.textContent = "Her gün yenilenir.";
    head.append(pill, paws, sub);
    const list = add("div", "", "dailyList");
    for (const q of Tahta.dailyQuests) {
      const val = Math.min(q.goal, daily[q.field ?? q.id] ?? 0);
      const claimed = daily.claimed.includes(q.id);
      const ready = val >= q.goal && !claimed;
      const pct = Math.min(100, Math.round(val * 100 / q.goal));
      const fType = q.field ?? q.id;
      const rType = q.reward.coins ? "coin" : q.reward.gems ? "gem" : "energy";
      const row = document.createElement("div");
      row.className = "dqRow" + (claimed ? " claimed" : ready ? " ready" : "");
      const leftIco = document.createElement("span");
      leftIco.className = "dqIco " + fType;
      const mid = document.createElement("div");
      mid.className = "dqMid";
      mid.innerHTML = '<span class="dqTitle">' + q.label + '</span>' +
        '<span class="dqBar"><span class="dqBarFill" style="width:' + pct + '%"></span></span>' +
        '<span class="dqProg">' + val + '/' + q.goal + '</span>';
      const right = document.createElement("div");
      right.className = "dqRight";
      if (ready) {
        const amt = q.reward.coins ?? q.reward.gems ?? q.reward.energy ?? 0;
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
      }
      row.append(leftIco, mid, right);
      list.append(row);
    }
  } else if (type === "order") {
    const order = Tahta.order(state, slot);
    const { animal, level, amount, available } = order;
    $("title").textContent = animal < 0 ? "Köpek siparişi" : "Kedi siparişi";
    const hero = pet(animal);
    hero.classList.add("hero");
    content.append(hero);
    add("p", amount + " × " + petName(animal) + " · " + Math.min(available, amount) + "/" + amount);
    content.append(rewardIcons(order, "payout"));
    add("p", "+" + order.xp + " XP");
    add("p", level === 1 ? (animal < 0 ? "Mavi sepete dokunarak bir Labrador getir." : "Sepete dokunarak bir Uykucu getir.") :
      "Bir " + petName(animal, true) + " için iki " + petName(animal - Math.sign(animal), true) + " birleştir.");
    add("p", "Siparişler için yalnızca tahtadaki hayvanlar sayılır.", "sub");
    button("Tahtaya dön", closePanel, "main");
  } else if (type === "hybridOrder" || type === "hybridDetail") {
    const detail = type === "hybridDetail";
    const r = detail ? slot : Tahta.order(state,slot);
    $("title").textContent = r.name;
    const hero = hybridPet(r);
    hero.classList.add("hero");
    content.append(hero);
    add("span", r.rarity, "rarity");
    content.append(parents(r));
    add("p", recipeLabel(r), "recipeName");
    if (detail) {
      add("p", "Üretim süresi " + duration(r.seconds) + " · " + state.collection[r.id] + " kez üretildi");
      button("Melezlere dön", () => {
        openPanel("album", "hybrids");
        $("hybridGrid").scrollTop = albumScroll;
      }, "main");
    } else {
      const payout = rewardIcons(r, "payout");
      payout.append("+" + r.xp + " XP");
      content.append(payout);
      if (r.first) add("p", "İlk keşif bonusu dahil", "sub");
      const time = add("p", r.producing ? "Hazırlanıyor · " : "Üretim süresi ");
      const clock = document.createElement("span");
      clock.className = "hybridTime";
      clock.dataset.slot = r.slot;
      clock.textContent = duration(r.producing ? Math.max(0, Math.ceil((r.endsAt - Date.now()) / 1000)) : r.seconds);
      time.append(clock);
      add("p", r.producing ? "Oyun kapalıyken de süre işler. Süre bitince karttaki Teslim et düğmesine bas." :
        "Başlatmak için bu iki hayvanı tahtada üst üste sürükle veya sırayla seç.", "sub");
      if (r.producing && r.endsAt > Date.now()) {
        const cost = Tahta.skipCost(r);
        const skipBtn = button("Süreyi Geç · " + cost + " Elmas", () => {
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
      }
      button("Tahtaya dön", closePanel, r.producing && r.endsAt > Date.now() ? "" : "main");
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
      tab.append(m.name.replace(" Sepeti", ""), document.createElement("br"), m.open ? "Lv." + lv + "/5" : "Kilitli");
      tab.setAttribute("aria-pressed", k === kind);
      tab.disabled = !m.open;
      onTapButton(tab, () => openPanel("basket", k));
      tabs.append(tab);
    }
    const lv = state.basketLevels?.[kind] ?? 1;
    const curOdds = Tahta.basketOdds[lv];
    const nextOdds = lv < 5 ? Tahta.basketOdds[lv + 1] : null;
    const fmtOdds = o => o.map((p, idx) => p > 0 ? "%" + p + " Lv" + (idx + 1) : null).filter(Boolean).join("  ·  ");
    const card = add("div", "", "basketCard");
    const hero = document.createElement("div");
    hero.className = "basketHero";
    const img = document.createElement("img");
    img.src = meta[kind].btn.querySelector("img").src;
    img.alt = "";
    const info = document.createElement("div");
    info.innerHTML = "<h3>" + meta[kind].name + "</h3><p>Mevcut Seviye: " + lv + " / 5 · 1 Enerji / üretim</p>";
    hero.append(img, info);
    const curBox = document.createElement("div");
    curBox.className = "oddsBox";
    curBox.innerHTML = '<span class="oddsTitle">Mevcut Üretim Olasılıkları</span><div class="oddsRow"><span>' + fmtOdds(curOdds) + '</span></div>';
    card.append(hero, curBox);
    if (nextOdds) {
      const nextBox = document.createElement("div");
      nextBox.className = "oddsBox next";
      nextBox.innerHTML = '<span class="oddsTitle">Sonraki Seviye (Lv.' + (lv + 1) + ') Avantajları</span><div class="oddsRow"><span>' + fmtOdds(nextOdds) + '</span></div>';
      card.append(nextBox);
    }
    add("p", "Henüz keşfedilmemiş seviyedeki hayvanlar doğrudan üretilmez.", "sub");
    if (lv < 5) {
      add("p", "Yükseltmek için seviye ödüllerinden gelen Sepet Yükseltici ikonunu bu sepete sürükle.", "sub");
    } else {
      add("p", "Bu sepet maksimum seviyeye ulaştı! ✓", "sub");
    }
    button("Tahtaya dön", closePanel);
  } else if (type === "storage") {
    const items = state.storage ?? [];
    const cap = state.storageCap ?? 3;
    $("title").textContent = "Depo (" + items.length + "/" + cap + ")";
    add("p", "Depodaki hayvanlar siparişlere sayılmaz. Geri almak için hayvana dokun.", "sub");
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
      } else {
        const card = document.createElement("div");
        card.className = "storageSlot empty";
        card.innerHTML = '<span class="emptyPlus">·</span><span>Boş</span>';
        grid.append(card);
      }
    }
    content.append(grid);
    if (cap < Tahta.maxStorage) {
      const cost = Tahta.storageCosts[cap];
      const expandBtn = button("+1 Depo Alanı · " + cost + " Altın", () => {
        if (state.coins < cost) return toast(cost + " altın gerekiyor.");
        const next = Tahta.expandStorage(state);
        if (!next) return;
        commit(next);
        draw();
        chime(523, 659, 784);
        openPanel("storage");
      }, state.coins >= cost ? "main" : "");
      if (state.coins < cost) expandBtn.disabled = true;
    } else {
      add("p", "Depo maksimum kapasiteye ulaştı.", "sub");
    }
    button("Tahtaya dön", closePanel);
  } else if (type === "album") {
    $("title").textContent = "Bahçem";
    albumTab = slot ?? state.unclaimed?.map(Tahta.discoveryTab).find(Boolean) ?? "cats";
    showCollection(add);
    const reward = content.querySelector(".entry.claimable");
    if (reward) reward.scrollIntoView({block:"center", inline:"nearest", behavior:"instant"});
    else content.scrollTop = 0;
    button("Tahtaya dön", closePanel, "main");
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

    const resetBtn = document.createElement("button");
    resetBtn.type = "button";
    resetBtn.className = "setReset";
    resetBtn.innerHTML = '<span class="setIco reset" aria-hidden="true"></span><span>Yeniden başla</span>';
    onTapButton(resetBtn, () => openPanel("reset"));
    content.append(resetBtn);
    add("p", "Sürüm: Beta 0.1.2.1", "sub setVer");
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
    add("p", "Aynı tür ve seviyedeki iki hayvanı üst üste sürükle veya sırayla seç.");
    add("p", "5. seviyeden itibaren yalnızca mor kartın istediği kediyle köpek birleşir. Melez hazır olunca ödüller ve keşif otomatik kaydedilir.");
    add("p", "Köpekler " + Tahta.dogLevel + ". seviyede açılır. Mavi sepet Labrador, pembe örtülü sepet Uykucu getirir.");
    add("p", "Sepetten gelen her yavru 1 enerji harcar. Enerjin 2 dakikada 1 artar ve 100’de durur. Oyun kapalıyken de yenilenir.");
    add("p", "Sepetleri ve hayvanları boş karelere ücretsiz taşıyabilirsin. Birleştirmek de ücretsiz.");
    add("p", "Yeşil siparişe dokunarak altın kazan ve seviye atla. Teslim edilen hayvanlar tahtadan çıkar, albümde kalır.");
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
      state = fresh;
      draw();
      closePanel();
      if (saved.offline) toast("Kayıt güncellenemedi. Yalnızca bu oturum sıfırlandı.");
    }, "danger");
  } else if (type === "space") {
    $("title").textContent = "Tahtada yer aç";
    add("p", "İki " + petName(Tahta.spaceCandidate(state)) + " bahçeye gitsin mi? Keşiflerin korunacak.");
    button("Bahçeye gönder", () => {
      commit(Tahta.makeSpace(state));
      draw();
      closePanel();
    }, "main");
    button("Vazgeç", closePanel);
  } else if (type === "complete") {
    const dog = slot < 0;
    $("title").textContent = dog ? "Köpek albümü tamam!" : "Kedi albümü tamam!";
    const hero = pet(slot);
    hero.classList.add("hero");
    content.append(hero);
    add("p", dog ? "Anka da geldi. Dokuz köpeğin hepsi bahçende!" : "Galaksi de geldi. Dokuz kedinin hepsi bahçende!");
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
  if (g.dataset.slot !== undefined) return openPanel("hybridOrder", Number(g.dataset.slot));
});
onTapButton($("album"), () => openPanel("album"));
onTapButton($("sort"), () => {
  const next = Tahta.sortBoard(state);
  if (!next) return;
  deselect();
  commit(next);
  draw();
  chime(587, 784);
});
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
onTapButton($("energy"), () => openPanel("energy"));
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

draw();
requestAnimationFrame(scrollRailHome);
if (saved.completed) celebrate(saved.completed);
if (saved.blocked) openPanel("broken");
if (saved.recovered) toast("Son sağlam yedek açıldı.");
if (saved.offline) toast("Bu tarayıcıda kayıt yapılamıyor.", 4000);

// Supabase Beta Hesap & Bulut Kayıt
const SB_URL = "https://dhnfcvbkibtewtkkfivs.supabase.co";
const SB_KEY = "sb_publishable_513Vy9oztKFLXHZaRjeU3Q_OLmJgyXl";
const USER_KEY = "purrtopia.user";
let currentUser = "";
try { currentUser = localStorage.getItem(USER_KEY) || ""; } catch {}
let cloudTimer = null, cloudDirty = false;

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
}

function initAuth() {
  const gate = $("authGate"), form = $("authForm"), uIn = $("authUser"), eIn = $("authEmail");
  const msg = $("authMsg"), submitBtn = $("authSubmit"), tabLogin = $("tabLogin"), tabReg = $("tabRegister");
  let mode = "login";
  const setMode = m => {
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
  onTapButton(tabLogin, () => setMode("login"));
  onTapButton(tabReg, () => setMode("register"));

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const username = uIn.value.trim().toLowerCase();
    const email = eIn.value.trim().toLowerCase();
    if (username.length < 3) return showMsg("Kullanıcı adı en az 3 karakter olmalı.");
    submitBtn.disabled = true;
    msg.hidden = true;
    try {
      if (mode === "register") {
        if (!email.includes("@")) return showMsg("Geçerli bir e-posta adresi gir.");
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
          gate.hidden = true;
          toast("Hoş geldin @" + currentUser + "!");
        } else if (res?.error === "pending") {
          showMsg("Hesabın henüz onaylanmadı. Yönetici onayından sonra giriş yapabilirsin.");
        } else if (res?.error === "not_found") {
          showMsg("Kullanıcı adı bulunamadı. Önce Hesap Oluştur sekmesinden kayıt ol.");
        } else showMsg("Giriş yapılamadı.");
      }
    } catch {
      showMsg("Sunucuya bağlanılamadı. İnternet bağlantını kontrol et.");
    } finally {
      submitBtn.disabled = false;
    }
  });

  if (!currentUser) {
    gate.hidden = false;
  } else {
    sbRpc("login_player", { p_username: currentUser }).then(res => {
      if (res?.ok && res.save_data) applyCloudSave(res.save_data);
      else if (res?.ok && !res.save_data) scheduleCloudSave();
    }).catch(() => {});
  }
}
initAuth();


