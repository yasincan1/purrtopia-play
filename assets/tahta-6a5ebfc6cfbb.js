"use strict";

// Ayrı bir derleme adımı olmadan hem tarayıcıda hem Node testlerinde çalışır.
const Tahta = (() => {
  const columns = 7, rows = 9, size = columns * rows - 1, max = 9;
  const maxEnergy = 100, rechargeMs = 120_000, startGems = 50;
  const energyPacks = [[10, 25], [35, 100], [100, 300]];
  const dogLevel = 3;
  const hybridLevel = 5;
  const storageLevel = 7;
  const mouseLevel = 10;
  const storageCosts = [0, 0, 0, 100, 200, 350, 550, 800, 1100, 1500, 2000, 2600];
  const maxStorage = storageCosts.length;
  const townHall = 97, storageBox = 98, basketUpgrader = 99;
  const isMouse = n => n > 10 && n <= 19;
  const levelOf = n => (n === basketUpgrader || n === storageBox || n === townHall) ? 0 : n > 10 ? n - 10 : Math.abs(n);
  // [Kedi ve köpek seviyeleri toplamının üst sınırı, üretim süresi (saniye)]
  const productionTimes = [[3,15], [5,30], [7,60], [9,180], [11,300], [13,600], [15,1200], [17,1800], [18,3600]];
  const discoveryBonus = { coins: 5 };
  const adjectives = ["Uykucu", "Çizgili", "Turuncu", "Mavi", "Somurtkan", "Pamuk", "Asil", "Kanatlı", "Kozmik"];
  const nicknames = ["Boncuk", "Fındık", "Kıtır", "Tarçın", "Tombik", "Köpük", "Atlas", "Ayaz", "Köz"];
  const mouseNicknames = ["Peynir", "Başak", "Lokum", "Fular", "Gözlük", "Kurdele", "Taç", "Hale", "Yıldız"];
  const dogAdjectives = ["Uykucu", "Benekli", "Kısa", "Uzun", "Tonton", "Kar", "Zırhlı", "Buzul", "Alev"];
  const catDogRecipes = Array.from({ length: max * max }, (_, index) => {
    const cat = Math.floor(index / max) + 1, dog = index % max + 1;
    const sum = cat + dog;
    const seconds = productionTimes.find(([limit]) => sum <= limit)[1];
    const rarity = sum < 6 ? "Yaygın" : sum < 10 ? "Nadir" : sum < 14 ? "Destansı" : "Efsanevi";
    const name = adjectives[cat - 1] + " " + nicknames[dog - 1];
    return { id: "hybrid_0" + cat + "_0" + dog, index, sheet: "cd", cat, dog, parentA: cat, parentB: -dog, seconds, rarity, name };
  });
  const catMouseRecipes = Array.from({ length: max * max }, (_, index) => {
    const cat = Math.floor(index / max) + 1, mouse = index % max + 1;
    const sum = cat + mouse;
    const seconds = productionTimes.find(([limit]) => sum <= limit)[1];
    const rarity = sum < 6 ? "Yaygın" : sum < 10 ? "Nadir" : sum < 14 ? "Destansı" : "Efsanevi";
    const name = adjectives[cat - 1] + " " + mouseNicknames[mouse - 1];
    return { id: "cm_0" + cat + "_0" + mouse, index, sheet: "cm", cat, mouse, parentA: cat, parentB: 10 + mouse, seconds, rarity, name };
  });
  const dogMouseRecipes = Array.from({ length: max * max }, (_, index) => {
    const dog = Math.floor(index / max) + 1, mouse = index % max + 1;
    const sum = dog + mouse;
    const seconds = productionTimes.find(([limit]) => sum <= limit)[1];
    const rarity = sum < 6 ? "Yaygın" : sum < 10 ? "Nadir" : sum < 14 ? "Destansı" : "Efsanevi";
    const name = dogAdjectives[dog - 1] + " " + mouseNicknames[mouse - 1];
    return { id: "dm_0" + dog + "_0" + mouse, index, sheet: "dm", dog, mouse, parentA: -dog, parentB: 10 + mouse, seconds, rarity, name };
  });
  const tripleMatrix = [
    [1,9,8,7,6,5,4,3,2], [3,2,1,9,8,7,6,5,4], [5,4,3,2,1,9,8,7,6],
    [7,6,5,4,3,2,1,9,8], [9,8,7,6,5,4,3,2,1], [2,1,9,8,7,6,5,4,3],
    [4,3,2,1,9,8,7,6,5], [6,5,4,3,2,1,9,8,7], [8,7,6,5,4,3,2,1,9]
  ];
  const tripleThemes = [
    "Rüya Muhafızları", "Orman Ruhları", "Güneş Muhafızları",
    "Okyanus Bilgeleri", "Kristal Titanlar", "Çiçek Perileri",
    "Kraliyet Hanedanı", "Gökyüzü Melekleri", "Kozmik Tanrılar"
  ];
  const triplePrefixes = ["Rüya", "Orman", "Güneş", "Okyanus", "Kristal", "Çiçek", "Kraliyet", "Gökyüzü", "Kozmik"];
  const tripleTitles = ["Yavrusu", "İzcisi", "Koruyucu", "Bilgesi", "Bekçisi", "Ruhu", "Şövalyesi", "Meleği", "Efsanesi"];
  const pad2 = n => String(n).padStart(2, "0");
  const tripleRecipes = Array.from({ length: max * max }, (_, index) => {
    const r = Math.floor(index / max), c = index % max;
    const cat = r + 1, dog = c + 1, mouse = tripleMatrix[r][c];
    const sum = cat + dog + mouse;
    const seconds = productionTimes.find(([limit]) => Math.ceil(sum * 2 / 3) <= limit)[1];
    const id = "triple_" + pad2(cat) + "_" + pad2(dog) + "_" + pad2(mouse);
    return {
      id, index, sheet: "tr", triple: true, theme: tripleThemes[r],
      cat, dog, mouse, parentA: cat, parentB: -dog, parentC: 10 + mouse,
      seconds, rarity: "Efsanevi", name: triplePrefixes[r] + " " + tripleTitles[c]
    };
  });
  const recipes = [...catDogRecipes, ...catMouseRecipes, ...dogMouseRecipes, ...tripleRecipes];
  const byId = new Map(recipes.map(r => [r.id, r]));
  const levelPoints = [0, 1, 1, 2, 3, 5, 8, 12, 18, 25];
  const hybridCount = s => Object.values(s.collection).reduce((total, count) => total + count, 0);
  const totalDelivered = s => s.delivered.reduce((sum, n) => sum + n, hybridCount(s));
  const orderPoints = s => s.points ?? totalDelivered(s);
  const dogsUnlocked = s => (s.level ?? 1) >= dogLevel;
  const storageUnlocked = s => (s.level ?? 1) >= storageLevel;
  const miceUnlocked = s => (s.level ?? 1) >= mouseLevel;

  function waveTotal(s) {
    return (s.level ?? 1) >= hybridLevel && s.dogBasket !== null ? menus.length + 3 : menus.length;
  }

  function waveProgress(s) {
    const level = s.level ?? 1;
    const goal = waveTotal(s);
    const current = (s.waveDone?.length ?? 0) + (s.hybridWaveDone?.length ?? 0);
    return { level, current, goal };
  }

  function advanceWave(s) {
    const { level, current, goal } = waveProgress(s);
    if (current < goal) return s;
    const nextLevel = level + 1;
    const cleared = { ...s, level: nextLevel, waveDone: [], hybridWaveDone: [] };
    return fillOrders(reserveBasket(addLevelGifts(cleared, level, nextLevel)));
  }

  function reward(level, amount = 1) {
    const cost = amount * 2 ** (level - 1);
    return { coins: 5 * cost, points: levelPoints[level] * amount };
  }

  // İlk tarif kolaydır. Sonra keşfedilmiş ebeveynlerle en az üretilen tarife öncelik ver.
  function minimumLevel(level) {
    return 2 + [5, 8, 12, 16, 20].filter(start => level >= start).length;
  }

  // Zorluğu kart yenilendiğinde sabitle. Diğer kartların hedefleri değişmesin.
  function renew(s, slot) {
    const floors = menus.map((_, i) => s.floors?.[i] ?? 2);
    floors[slot] = minimumLevel(s.level ?? 1);
    return { ...s, floors };
  }

  const hybridFields = ["hybrid", "second", "third"];
  const jobs = s => hybridFields.map(k => s[k]).filter(Boolean);
  const fieldOf = (s, job) => hybridFields.find(k => s[k] === job);

  function offerHybrid(s, slot, mode = "easy") {
    const rank = s.level ?? 1;
    if (s.hybrid || rank < hybridLevel || s.dogBasket === null) return s;
    const limit = rank - hybridLevel + 2;
    const used = new Set(jobs(s).map(j => j.id));
    const pool = recipes.filter(r => {
      if (used.has(r.id)) return false;
      if (r.triple) return miceUnlocked(s) && s.mouseBasket !== null && r.cat <= Math.min(limit, s.discovered) &&
        r.dog <= Math.min(limit, Math.max(1, s.dogDiscovered)) && r.mouse <= Math.min(limit, Math.max(1, s.mouseDiscovered ?? 0));
      if (r.sheet === "dm") return miceUnlocked(s) && s.mouseBasket !== null && r.dog <= Math.min(limit, Math.max(1, s.dogDiscovered)) && r.mouse <= Math.min(limit, Math.max(1, s.mouseDiscovered ?? 0));
      if (r.cat > Math.min(limit, s.discovered)) return false;
      if (r.sheet === "cm") return miceUnlocked(s) && s.mouseBasket !== null && r.mouse <= Math.min(limit, Math.max(1, s.mouseDiscovered ?? 0));
      return r.dog <= Math.min(limit, Math.max(1, s.dogDiscovered));
    });
    if (!pool.length) return s;
    const count = r => s.collection[r.id] ?? 0;
    const rSum = r => r.triple ? r.cat + r.dog + r.mouse : (r.sheet === "dm" ? r.dog + r.mouse : r.cat + (r.sheet === "cm" ? r.mouse : r.dog));
    // Kolay düşük seviyeden, orta seviyeye uygun, zor en yüksek seviyeden seçilir.
    if (mode === "hard") {
      pool.sort((a,b) => count(a)-count(b) || rSum(b)-rSum(a) || b.index-a.index);
    } else if (mode === "easy") {
      pool.sort((a,b) => count(a)-count(b) || rSum(a)-rSum(b) || a.index-b.index);
    } else {
      const threshold = rank <= hybridLevel ? 2 : Math.min(minimumLevel(rank) * 2, Math.max(...pool.map(rSum)));
      const tier = r => (count(r) ? 2 : 0) + Number(rSum(r) < threshold);
      pool.sort((a,b) => tier(a)-tier(b) || count(a)-count(b) || rSum(a)-rSum(b) || a.index-b.index);
    }
    const id = pool[0].id;
    return { ...s, hybrid: { id, slot, orderId: id + "-" + (hybridCount(s) + 1), startedAt: null, endsAt: null } };
  }

  function fillOrders(s) {
    const pinned = Array.isArray(s.pinnedOrders) ? s.pinnedOrders.slice(0, menus.length) : Array(menus.length).fill(null);
    let changed = !Array.isArray(s.pinnedOrders);
    const used = new Set(pinned.filter(Boolean));
    for (let slot = 0; slot < menus.length; slot++) {
      if (!pinned[slot]) {
        const o = order({ ...s, pinnedOrders: pinned }, slot, used);
        if (o && o.kind !== "hybrid") {
          pinned[slot] = o.animal;
          used.add(o.animal);
          changed = true;
        }
      }
    }
    if (changed) s = { ...s, pinnedOrders: pinned };
    if (!s.hybrid) s = offerHybrid(s, menus.length, "easy");
    if (!s.hybrid) return s;
    if (!s.second) {
      const second = offerHybrid({ ...s, hybrid: null, second: s.hybrid }, menus.length + 1, "mid").hybrid;
      if (second) s = { ...s, second };
    }
    if (!s.third) {
      const third = offerHybrid({ ...s, hybrid: null, third: s.hybrid }, menus.length + 2, "hard").hybrid;
      if (third) s = { ...s, third };
    }
    return s;
  }
  function hybridOrder(s, job = s.hybrid) {
    if (!job) return null;
    const r = byId.get(job.id);
    const first = !s.collection[r.id];
    const bonus = first ? discoveryBonus : { coins: 0 };
    const field = fieldOf(s, job);
    const countsForLevel = !(s.hybridWaveDone ?? []).includes(field);
    if (r.triple) {
      const a = reward(r.cat), b = reward(r.dog), c = reward(r.mouse);
      const merged = job.merged ?? [];
      const hasA = merged.includes(r.parentA) || s.cells.includes(r.parentA);
      const hasB = merged.includes(r.parentB) || s.cells.includes(r.parentB);
      const hasC = merged.includes(r.parentC) || s.cells.includes(r.parentC);
      const gems = Math.max(5, Math.ceil((r.cat + r.dog + r.mouse) / 2)) + (first ? 5 : 0);
      return {
        ...r, ...job, kind: "hybrid", first, producing: job.startedAt !== null,
        hasCat: hasA, hasDog: hasB, hasA, hasB, hasC,
        coins: Math.ceil((a.coins + b.coins + c.coins) * 2) + bonus.coins,
        points: countsForLevel ? Math.ceil((a.points + b.points + c.points) * 2) : 0,
        gems, countsForLevel
      };
    }
    const a = reward(r.sheet === "dm" ? r.dog : r.cat), b = reward(r.sheet === "cd" ? r.dog : r.mouse);
    const hasA = s.cells.includes(r.parentA), hasB = s.cells.includes(r.parentB);
    return {
      ...r, ...job, kind: "hybrid", first, producing: job.startedAt !== null,
      hasCat: hasA, hasDog: hasB, hasA, hasB, gems: 0,
      coins: Math.ceil((a.coins + b.coins) * 1.5) + bonus.coins,
      points: countsForLevel ? Math.ceil((a.points + b.points) * 1.5) : 0,
      countsForLevel
    };
  }

  function matchesHybrid(job, a, b) {
    if (job.startedAt !== null || job.merged) return false;
    const r = byId.get(job.id);
    if (r.triple) {
      const need = [r.parentA, r.parentB, r.parentC];
      return a !== b && need.includes(a) && need.includes(b);
    }
    return (a === r.parentA && b === r.parentB) || (b === r.parentA && a === r.parentB);
  }

  // Süre bitince oyuncu Teslim et'e basana kadar melez beklemede kalır.
  function finishHybrid(s, now = Date.now(), slot) {
    const job = jobs(s).find(j=>j.endsAt !== null && now >= j.endsAt && (slot === undefined || j.slot === slot));
    if (!job) return null;
    const order = hybridOrder(s,job);
    const collection = { ...s.collection, [order.id]: (s.collection[order.id] ?? 0) + 1 };
    // Aktif işin silinmesi, keşif ve bütün ödüller tek durum değişikliğidir.
    const field = fieldOf(s, job);
    const prevDone = s.hybridWaveDone ?? [];
    const hybridWaveDone = prevDone.includes(field) ? prevDone : [...prevDone, field];
    const unclaimed = (s.unclaimed ?? []).slice();
    if (!s.collection[order.id] && !unclaimed.includes(order.id)) unclaimed.push(order.id);
    const next = { ...s, [field]:null, collection, unclaimed, hybridWaveDone,
      coins:s.coins+order.coins, gems:(s.gems ?? startGems)+(order.gems ?? 0), points:orderPoints(s)+order.points,
      daily: { ...bumpDaily(s, "orders", now), specials: (ensureDaily(s, now).specials ?? 0) + 1 } };
    for (const key of hybridFields) {
      if (next[key]) next[key] = {...next[key],orderId: next[key].id+"-"+(hybridCount(next)+1)};
    }
    const updated = order.slot < menus.length ? renew(next,order.slot) : next;
    return advanceWave(updated);
  }

  function validHybrids(s) {
    if (!s.collection || typeof s.collection !== "object" || Array.isArray(s.collection)) return false;
    const entries = Object.entries(s.collection);
    const known = r => r && (r.triple ? r.cat <= s.discovered && r.dog <= s.dogDiscovered && r.mouse <= (s.mouseDiscovered ?? 0) : r.sheet === "dm" ? r.dog <= s.dogDiscovered && r.mouse <= (s.mouseDiscovered ?? 0) : r.cat <= s.discovered && (r.sheet === "cm" ? r.mouse <= (s.mouseDiscovered ?? 0) : r.dog <= s.dogDiscovered));
    if (!entries.every(([id, n]) => known(byId.get(id)) && counter(n) && n > 0) || !counter(hybridCount(s))) return false;
    const job = s.hybrid;
    if ((s.level ?? 1) < hybridLevel || s.dogBasket === null) return !entries.length && job === null;
    if (job === null) return true;
    const r = byId.get(job?.id);
    if (!r || (r.triple ? (r.cat > s.discovered || r.dog > Math.max(1, s.dogDiscovered) || r.mouse > Math.max(1, s.mouseDiscovered ?? 0)) : r.sheet === "dm" ? (r.dog > Math.max(1, s.dogDiscovered) || r.mouse > Math.max(1, s.mouseDiscovered ?? 0)) : (r.cat > s.discovered || (r.sheet === "cm" ? r.mouse > Math.max(1, s.mouseDiscovered ?? 0) : r.dog > Math.max(1, s.dogDiscovered)))) ||
        !counter(job.slot) || (job.slot >= s.delivered.length && job.slot !== menus.length) || job.orderId !== r.id + "-" + (hybridCount(s) + 1)) return false;
    if (job.startedAt === null) return job.endsAt === null;
    return known(r) && counter(job.startedAt) && counter(job.endsAt) && job.endsAt > job.startedAt;
  }
  // Hücrede 0 boş, 1…9 kedi, -1…-9 köpek. Mutlak değer hayvanın seviyesi.
  // Her sütun kendi sırasında ilerler. Satırlar [seviye, adet].
  const menus = [
    [[2, 1], [3, 1], [2, 1], [3, 1]],
    [[3, 1], [2, 1], [3, 1], [4, 1]],
    [[4, 1], [5, 1], [4, 1], [6, 1], [5, 1], [7, 1], [6, 1], [8, 1], [7, 1], [9, 1]]
  ];
  const baseSlots = menus.length;
  const dogMenus = [
    [[2, 1], [3, 1], [2, 1], [3, 1], [4, 1]],
    [[2, 1], ...menus[1]],
    [[3, 1], ...menus[2]]
  ];
  const newOrders = () => ({ level: 1, coins: 100, points: 0, delivered: Array(baseSlots).fill(0), waveDone: [], hybridWaveDone: [] });
  const newDogs = () => ({ dogDiscovered: 0, dogBasket: null, mouseDiscovered: 0, mouseBasket: null, rotations: Array(baseSlots).fill(0) });
  const counter = n => Number.isSafeInteger(n) && n >= 0;
  const validIndex = i => Number.isInteger(i) && i >= 0 && i <= size;
  // 9 kilitli kare: köşelerde 3 kedi, 3 köpek, 3 fare (köşeye doğru zorlaşır).
  const defaultLocked = {
    0: 7, 1: 5, 7: 4,
    5: 15, 6: 17, 13: 14,
    56: -7, 57: -5, 49: -4
  };
  const initial = () => {
    const cells = Array(size).fill(0);
    // Kedi sepeti ortada (pos 31), iki Uykucu hemen yanında (pos 30 ve pos 32), Kasaba alt sırada.
    cells[30] = cells[31] = 1;
    cells[59] = townHall;
    return { version: 5, cells, basket: 31, discovered: 1, sound: true, energy: maxEnergy, nextEnergyAt: null,
      gems: startGems, locked: { ...defaultLocked }, gifts: [], unclaimed: [], claimedCollections: [], basketLevels: { cat: 1, dog: 1, mouse: 1 }, loginBonus: { day: 0, lastDay: "" }, storage: [], storageCap: 3, town: emptyTown(), townScroll: 0, hybrid: null, collection: {},
      ...newOrders(), ...newDogs() };
  };

  function parse(raw) {
    try {
      const s = JSON.parse(raw);
      if (![1, 2, 3, 4, 5].includes(s?.version) || !Array.isArray(s.cells) ||
          !Number.isInteger(s.discovered) || s.discovered < 1 || s.discovered > max ||
          typeof s.sound !== "boolean") return null;
      if (s.version === 1) Object.assign(s, { energy: maxEnergy, nextEnergyAt: null });
      if (s.version < 3) Object.assign(s, newOrders());
      if (s.version < 4) Object.assign(s, newDogs());
      if (s.version < 5) Object.assign(s, { version: 5, hybrid: null, collection: {} });
      delete s.hearts;
      if (s.points === undefined) s.points = totalDelivered(s);
      if (!counter(s.points)) return null;
      if (s.level === undefined) s.level = progress(s.points).level;
      if (!Number.isInteger(s.level) || s.level < 1) return null;
      if (s.waveDone === undefined) s.waveDone = [];
      if (s.hybridWaveDone === undefined) s.hybridWaveDone = [];
      if (s.gems === undefined) s.gems = startGems;
      if (!counter(s.coins) || !counter(s.gems) || !Array.isArray(s.delivered) ||
          ![baseSlots, 6].includes(s.delivered.length) || !s.delivered.every(counter)) return null;
      if (s.delivered.length > baseSlots) {
        s.delivered = s.delivered.slice(0, baseSlots);
        if (Array.isArray(s.rotations)) s.rotations = s.rotations.slice(0, baseSlots);
      }
      if (s.floors !== undefined) {
        if (!Array.isArray(s.floors) || ![baseSlots, 6].includes(s.floors.length) ||
            !s.floors.every(n => Number.isInteger(n) && n >= 1 && n <= 6)) return null;
        if (s.floors.length > baseSlots) s.floors = s.floors.slice(0, baseSlots);
      }
      if (s.hybrid && s.hybrid.slot >= baseSlots) s.hybrid = { ...s.hybrid, slot: baseSlots };
      if (s.second && s.second.slot >= baseSlots) s.second = { ...s.second, slot: baseSlots + 1 };
      if (s.third && s.third.slot >= baseSlots) s.third = { ...s.third, slot: baseSlots + 2 };
      if (s.mouseDiscovered === undefined) s.mouseDiscovered = 0;
      if (s.mouseBasket === undefined) s.mouseBasket = null;
      if (!counter(s.dogDiscovered) || s.dogDiscovered > max ||
          !counter(s.mouseDiscovered) || s.mouseDiscovered > max ||
          !s.cells.every(n => Number.isInteger(n) && (n === 0 || n === townHall || n === storageBox || n === basketUpgrader || (n < 0 && -n <= s.dogDiscovered) || (n > 0 && n <= max && n <= s.discovered) || (n > 10 && n <= 19 && n - 10 <= s.mouseDiscovered))) ||
          !Array.isArray(s.rotations) || s.rotations.length !== s.delivered.length ||
          !s.rotations.every((n, i) => counter(n) && n <= s.delivered[i])) return null;
      if (!dogsUnlocked(s) && (s.dogDiscovered || s.rotations.some(Boolean) || s.dogBasket !== null)) return null;
      if (!validIndex(s.basket)) delete s.basket;
      const basketCount = 1 + Number(s.dogBasket !== null) + Number(s.mouseBasket !== null);
      if (s.dogBasket === null && s.mouseBasket === null) {
        if (![size, size + 1].includes(s.cells.length)) return null;
      } else if (s.cells.length !== size + 1 - basketCount) return null;
      // Son hayvan teslim edildiğinde boş bir tahta da geçerli bir kayıttır.
      if (!validHybrids(s)) return null;
      for (const [key, offset] of [["second", 1], ["third", 2]]) {
        const extra = s[key];
        if (!extra) continue;
        const others = hybridFields.filter(k => k !== key).map(k => s[k]).filter(Boolean);
        if (extra.slot !== menus.length + offset || others.some(o => o.id === extra.id) ||
            !validHybrids({ ...s, hybrid: { ...extra, slot: 0 } })) return null;
        if (extra.startedAt !== null && (extra.pos == null || others.some(o => o.startedAt !== null && o.pos === extra.pos) ||
            !s.cells.some((n, i) => !n && position(s, i) === extra.pos))) return null;
      }
      if (s.hybrid && s.hybrid.startedAt !== null) {
        if (s.hybrid.pos == null) {
          const empty = s.cells.indexOf(0);
          if (empty >= 0) s.hybrid.pos = position(s, empty);
        } else if (!s.cells.some((n,i) => !n && position(s,i)===s.hybrid.pos)) return null;
      }
      if (!s.cells.some(Boolean) && !s.delivered.some(Boolean) && !jobs(s).some(j=>j.endsAt) && !hybridCount(s)) return null;
      if (!counter(s.energy)) return null;
      if (s.energy >= maxEnergy ? s.nextEnergyAt !== null :
          !Number.isSafeInteger(s.nextEnergyAt) || s.nextEnergyAt <= 0) return null;
      if (s.locked === undefined) {
        const locked = {};
        for (const [p, v] of Object.entries(defaultLocked)) {
          const pos = Number(p);
          const idx = s.cells.findIndex((n, i) => position(s, i) === pos);
          if (idx >= 0 && !s.cells[idx] && !working(s, idx)) locked[pos] = v;
        }
        s.locked = locked;
      } else if (!s.locked || typeof s.locked !== "object" || Array.isArray(s.locked)) return null;
      if (s.gifts === undefined) s.gifts = [];
      else if (!Array.isArray(s.gifts) || !s.gifts.every(n => n === "dogBasket" || n === "mouseBasket" || n === storageBox || n === basketUpgrader || (Number.isInteger(n) && n !== 0 && levelOf(n) <= max))) return null;
      if (s.unclaimed === undefined) s.unclaimed = [];
      else if (!Array.isArray(s.unclaimed) || !s.unclaimed.every(k => typeof k === "string")) return null;
      if (s.claimedCollections === undefined) s.claimedCollections = [];
      else if (!Array.isArray(s.claimedCollections) || !s.claimedCollections.every(k => typeof k === "string")) return null;
      if (s.basketLevels === undefined) s.basketLevels = { cat: 1, dog: 1, mouse: 1 };
      else if (!s.basketLevels || typeof s.basketLevels !== "object") return null;
      else {
        for (const k of ["cat", "dog", "mouse"]) {
          const lv = s.basketLevels[k] ?? 1;
          if (!Number.isInteger(lv) || lv < 1 || lv > 5) return null;
          s.basketLevels[k] = lv;
        }
      }
      if (s.loginBonus === undefined) s.loginBonus = { day: 0, lastDay: "" };
      else if (!s.loginBonus || typeof s.loginBonus !== "object" ||
          !Number.isInteger(s.loginBonus.day) || s.loginBonus.day < 0 || s.loginBonus.day > 6 ||
          typeof s.loginBonus.lastDay !== "string") return null;
      if (s.storage === undefined) s.storage = [];
      else if (!Array.isArray(s.storage) || !s.storage.every(n => Number.isInteger(n) && n !== 0 && levelOf(n) <= max)) return null;
      if (s.storageCap === undefined) s.storageCap = 3;
      else if (!Number.isInteger(s.storageCap) || s.storageCap < 3 || s.storageCap > maxStorage) return null;
      if (s.town === undefined) s.town = emptyTown();
      else if (Array.isArray(s.town) && (s.town.length === 5 || s.town.length === 81) && s.town.every(n => Number.isInteger(n) && n >= 0 && n <= 5)) {
        if (s.town.length === 5) s.town = [...s.town, ...Array(76).fill(0)];
      } else return null;
      if (s.townScroll === undefined || !Number.isFinite(s.townScroll) || s.townScroll < 0) s.townScroll = 0;
      return reserveBasket(s);
    } catch { return null; }
  }

  // Eski tam kayıtlar ilk boşluk oluşana kadar 42 kediyi korur.
  function reserveBasket(s) {
    if (s.cells.length === size + 1 && s.cells.includes(0)) {
      const cells = s.cells.slice();
      const last = cells.pop();
      if (last) cells[cells.indexOf(0)] = last;
      s = { ...s, cells };
    }
    if (dogsUnlocked(s) && s.dogBasket === null && !(s.gifts ?? []).includes("dogBasket")) {
      s = { ...s, gifts: ["dogBasket", ...(s.gifts ?? [])] };
    }
    if (miceUnlocked(s) && s.mouseBasket === null && !(s.gifts ?? []).includes("mouseBasket")) {
      s = { ...s, gifts: ["mouseBasket", ...(s.gifts ?? [])] };
    }
    if (storageUnlocked(s) && !s.cells.includes(storageBox) && !(s.gifts ?? []).includes(storageBox)) {
      s = { ...s, gifts: [storageBox, ...(s.gifts ?? [])] };
    }
    if (!s.cells.includes(townHall)) {
      const slot = freeSlot(s);
      if (slot >= 0) {
        const cells = s.cells.slice();
        cells[slot] = townHall;
        s = { ...s, cells };
      }
    }
    const earnedUpg = Math.min(12, Math.floor((s.level ?? 1) / 2));
    const bl = s.basketLevels ?? { cat: 1, dog: 1, mouse: 1 };
    const usedUpg = ((bl.cat ?? 1) - 1) + ((bl.dog ?? 1) - 1) + ((bl.mouse ?? 1) - 1);
    const onBoardUpg = s.cells.filter(n => n === basketUpgrader).length;
    const inGiftsUpg = (s.gifts ?? []).filter(n => n === basketUpgrader).length;
    const missingUpg = earnedUpg - (usedUpg + onBoardUpg + inGiftsUpg);
    if (missingUpg > 0) {
      s = { ...s, gifts: [...(s.gifts ?? []), ...Array(missingUpg).fill(basketUpgrader)] };
    }
    // Eski yüksek seviyeli kayıtta orta kartın normal sırası üretim boyunca bekler.
    return !s.hybrid && !hybridCount(s) ? offerHybrid(s, 1) : s;
  }

  // cells sepetleri içermez. Görsel sırada tüm açık sepetleri sırayla atla.
  function basketPositions(s) {
    return [s.basket ?? size, s.dogBasket, s.mouseBasket].filter(p => p !== null && p !== undefined).sort((a, b) => a - b);
  }
  function position(s, i) {
    if (s.cells.length > size) return i;
    for (const bp of basketPositions(s)) {
      if (i >= bp) i++;
    }
    return i;
  }

  // Sepetler taşındığında hücre dizisi kayar. Üretimi veya üçlü ara ürünü görünen kareye sabitle.
  function working(s,i) {
    return jobs(s).some(j=>(j.startedAt !== null || j.merged) && position(s,i) === j.pos);
  }
  function lockedAt(s, i) {
    return s.locked?.[position(s, i)] ?? 0;
  }
  function lockedVisible(s, i) {
    if (!lockedAt(s, i)) return false;
    const pos = position(s, i), r = Math.floor(pos / columns), c = pos % columns;
    for (const [dr, dc] of [[-1,0],[1,0],[0,-1],[0,1]]) {
      const nr = r + dr, nc = c + dc;
      if (nr >= 0 && nr < rows && nc >= 0 && nc < columns && !s.locked[nr * columns + nc]) return true;
    }
    return false;
  }
  function freeSlot(s) {
    return s.cells.findIndex((n,i) => !n && !working(s,i) && !lockedAt(s,i));
  }
  function moveBasket(s, to, kind = false) {
    if (s.cells.length > size || s.cells[to] !== 0 || working(s,to) || lockedAt(s,to) || !validIndex(to)) return null;
    const key = kind === "mouse" ? "mouseBasket" : (kind === true || kind === "dog") ? "dogBasket" : "basket";
    const old = key === "basket" ? (s.basket ?? size) : s[key];
    if (old === null || old === undefined) return null;
    const others = basketPositions(s).filter(p => p !== old);
    const basket = position(s, to);
    const cells = s.cells.slice();
    cells.splice(old - others.filter(p => p < old).length, 0, 0);
    cells.splice(basket - others.filter(p => p < basket).length, 1);
    return { ...s, cells, [key]: basket };
  }

  function markDiscovered(s, animal) {
    const lv = levelOf(animal);
    const prefix = animal < 0 ? "d" : isMouse(animal) ? "m" : "c";
    const album = animal < 0 ? "dogDiscovered" : isMouse(animal) ? "mouseDiscovered" : "discovered";
    if (lv <= (s[album] ?? 0)) return {};
    const unclaimed = (s.unclaimed ?? []).slice();
    for (let n = (s[album] ?? 0) + 1; n <= lv; n++) {
      const k = prefix + n;
      if (!unclaimed.includes(k)) unclaimed.push(k);
    }
    return { [album]: lv, unclaimed };
  }

  function discoveryTab(key) {
    if (key.startsWith("triple_")) return "legendary";
    if (/^(hybrid|cm|dm)_/.test(key)) return "hybrids";
    return {c:"cats", d:"dogs", m:"mice"}[key[0]];
  }

  function discoveryEnergy(key) {
    const tab = discoveryTab(key);
    return tab === "legendary" ? 10 : tab === "hybrids" ? 5 : 1;
  }

  function claimDiscovery(s, key, now = Date.now()) {
    if (!s.unclaimed?.includes(key)) return null;
    const ready = recharge(s, now);
    const energy = ready.energy + discoveryEnergy(key);
    const unclaimed = s.unclaimed.filter(k => k !== key);
    return { ...ready, energy, nextEnergyAt: energy >= maxEnergy ? null : ready.nextEnergyAt, unclaimed };
  }

  function move(s, from, to, now = Date.now()) {
    if (lockedAt(s,from) || !validIndex(from) || !validIndex(to) || from >= s.cells.length || to >= s.cells.length || from === to) return null;
    const a = s.cells[from], b = s.cells[to];
    if (a === basketUpgrader || a === storageBox || a === townHall) {
      if (b !== 0 || lockedAt(s, to) || working(s, to)) return null;
      const cells = s.cells.slice();
      cells[to] = a;
      cells[from] = 0;
      return { ...s, cells };
    }
    if (b === storageBox) {
      if (!a || working(s, from)) return null;
      return storeAnimal(s, from);
    }
    // Üçlü melez ara ürününün üstüne 3. doğru hayvan sürüklenince üretim başlar.
    const waitingJob = jobs(s).find(j => j.merged && j.startedAt === null && position(s, to) === j.pos);
    if (waitingJob) {
      if (!a || working(s, from)) return null;
      const r = byId.get(waitingJob.id);
      const missing = [r.parentA, r.parentB, r.parentC].find(p => !waitingJob.merged.includes(p));
      if (a !== missing) return null;
      const cells = s.cells.slice();
      cells[from] = 0;
      const endsAt = now + r.seconds * 1000;
      const updated = { ...waitingJob, startedAt: now, endsAt };
      delete updated.merged;
      return { ...s, cells, [fieldOf(s, waitingJob)]: updated };
    }
    if (working(s, to)) return null;
    // Kilitli kareye yalnızca aynı tür ve seviyedeki hayvan bırakılabilir; doğrudan birleşir ve kilidi açar.
    const lock = lockedAt(s, to);
    if (lock) {
      if (!lockedVisible(s, to) || working(s, from) || !a || a !== lock || levelOf(a) === max) return null;
      const cells = s.cells.slice();
      cells[from] = 0;
      cells[to] = a < 0 ? a - 1 : a + 1;
      const locked = { ...s.locked };
      delete locked[position(s, to)];
      const d = ensureDaily(s, now);
      return reserveBasket({ ...s, cells, locked, ...markDiscovered(s, cells[to]),
        daily: { ...d, merges: (d.merges ?? 0) + 1, specials: (d.specials ?? 0) + 1 } });
    }
    // Hazırlanan melez yalnızca boş kareye taşınır. Süre ve sipariş aynı kalır.
    if (working(s,from)) {
      if (b) return null;
      const job = jobs(s).find(j=>(j.startedAt !== null || j.merged) && j.pos === position(s,from));
      return { ...s, [fieldOf(s, job)]: { ...job, pos: position(s,to) } };
    }
    const spA = a < 0 ? 1 : isMouse(a) ? 2 : a > 0 ? 0 : -1;
    const spB = b < 0 ? 1 : isMouse(b) ? 2 : b > 0 ? 0 : -1;
    if (spA >= 0 && spB >= 0 && spA !== spB) {
      const job = jobs(s).find(j=>matchesHybrid(j,a,b));
      if (!job) return null;
      const r = byId.get(job.id);
      const cells = s.cells.slice();
      cells[from] = cells[to] = 0;
      if (r.triple) {
        return { ...s, cells, [fieldOf(s, job)]: { ...job, pos: position(s, to), merged: [a, b] } };
      }
      const endsAt = now + r.seconds * 1000;
      return { ...s, cells, [fieldOf(s, job)]: { ...job, pos: position(s,to), startedAt: now, endsAt } };
    }
    if (!a || (b && (a !== b || levelOf(a) === max))) return null;
    const cells = s.cells.slice();
    cells[from] = 0;
    cells[to] = b ? (a < 0 ? a - 1 : a + 1) : a;
    return reserveBasket({ ...s, cells, ...markDiscovered(s, cells[to]),
      ...(b ? { daily: bumpDaily(s, "merges", now) } : {}) });
  }

  // Sonraki dolumun mutlak zamanı, oyun kapalıyken geçen kesik dakikayı da korur.
  function recharge(s, now = Date.now()) {
    if (s.energy >= maxEnergy) return s;
    // Cihaz saati geriye alınırsa oyuncu bir dakikadan fazla beklemesin.
    if (s.nextEnergyAt > now + rechargeMs) return { ...s, nextEnergyAt: now + rechargeMs };
    if (now < s.nextEnergyAt) return s;
    const earned = 1 + Math.floor((now - s.nextEnergyAt) / rechargeMs);
    const energy = Math.min(maxEnergy, s.energy + earned);
    const nextEnergyAt = energy >= maxEnergy ? null : s.nextEnergyAt + earned * rechargeMs;
    return { ...s, energy, nextEnergyAt };
  }

  function buyEnergy(s, packIndex, now = Date.now()) {
    const pack = energyPacks[packIndex];
    if (!pack) return null;
    const [cost, amount] = pack;
    const ready = recharge(s, now);
    if (ready.gems < cost) return null;
    const energy = ready.energy + amount;
    return { ...ready, gems: ready.gems - cost, energy, nextEnergyAt: energy >= maxEnergy ? null : ready.nextEnergyAt };
  }

  const basketUpgradeCosts = [0, 500, 1500, 4000, 10000];
  const basketOdds = [null, [100, 0, 0], [90, 10, 0], [80, 20, 0], [70, 25, 5], [60, 30, 10]];

  function upgradeBasket(s, kind) {
    if (!["cat", "dog", "mouse"].includes(kind)) return null;
    if (kind === "dog" && !dogsUnlocked(s)) return null;
    if (kind === "mouse" && !miceUnlocked(s)) return null;
    const levels = { cat: 1, dog: 1, mouse: 1, ...(s.basketLevels ?? {}) };
    const lv = levels[kind];
    if (lv >= 5) return null;
    const cost = basketUpgradeCosts[lv];
    if (s.coins < cost) return null;
    levels[kind] = lv + 1;
    return { ...s, coins: s.coins - cost, basketLevels: levels };
  }

  function spawn(s, now = Date.now(), kind = false) {
    const mouse = kind === "mouse", dog = kind === true || kind === "dog";
    if (dog && (!dogsUnlocked(s) || s.dogBasket === null)) return null;
    if (mouse && (!miceUnlocked(s) || s.mouseBasket === null)) return null;
    const slot = freeSlot(s);
    if (slot === -1) return null;
    const ready = recharge(s, now);
    if (ready.energy === 0) return null;
    const k = mouse ? "mouse" : dog ? "dog" : "cat";
    const lv = ready.basketLevels?.[k] ?? 1;
    const odds = basketOdds[lv] ?? [100, 0, 0];
    const roll = Math.random() * 100;
    let tier = roll < odds[0] ? 1 : roll < odds[0] + odds[1] ? 2 : 3;
    const disc = mouse ? (ready.mouseDiscovered ?? 0) : dog ? (ready.dogDiscovered ?? 0) : (ready.discovered ?? 1);
    tier = Math.min(tier, Math.max(1, disc));
    const cells = s.cells.slice();
    const born = mouse ? 10 + tier : dog ? -tier : tier;
    cells[slot] = born;
    const energy = ready.energy - 1;
    return { ...ready, cells, ...((dog || mouse) ? markDiscovered(ready, born) : {}),
      energy, nextEnergyAt: energy >= maxEnergy ? null : (ready.nextEnergyAt ?? now + rechargeMs) };
  }

  function progress(total) {
    // 1. seviye: 5, 2-10. seviye: 10, 11-20. seviye: 12, 21+: 15 puan.
    let level = 1, rem = total;
    while (true) {
      const goal = level === 1 ? 5 : level <= 10 ? 10 : level <= 20 ? 12 : 15;
      if (rem < goal) return { level, current: rem, goal };
      rem -= goal;
      level++;
    }
  }

  function order(s, slot, used) {
    const job = jobs(s).find(j=>j.slot===slot);
    if (job) return hybridOrder(s,job);
    if (!Number.isInteger(slot) || !menus[slot]) return null;
    if (!used) {
      used = new Set();
      for (let i = 0; i < slot; i++) {
        const prev = order(s, i, used);
        if (prev && prev.kind !== "hybrid") used.add(prev.animal);
      }
    }
    const serial = s.delivered[slot] ?? 0;
    const pinned = s.pinnedOrders?.[slot];
    if (pinned) {
      const level = levelOf(pinned);
      const amount = 1;
      const available = s.cells.filter(n => n === pinned).length;
      const countsForLevel = !(s.waveDone ?? []).includes(slot);
      const rew = reward(level, amount);
      return {
        slot, serial, animal: pinned, level, amount, available, ready: available >= amount,
        coins: rew.coins, points: countsForLevel ? rew.points : 0, countsForLevel
      };
    }
    // Yalnızca yenilenen kart tür değiştirir. Açılış öncesindeki kedi sırası kaybolmaz.
    const turns = s.rotations[slot] ?? 0;
    const mod = miceUnlocked(s) ? 3 : 2;
    const dog = turns % mod === 1, mouse = mod === 3 && turns % 3 === 2;
    const dogsDelivered = Math.floor(turns / mod);
    const menu = dog ? dogMenus[slot] : menus[slot];
    const index = (dog || mouse) ? dogsDelivered : serial - dogsDelivered;
    const [base, amount] = menu[index % menu.length];
    const floor = s.floors?.[slot] ?? 2;
    // 1. seviye sipariş olarak gelmez; üst sınır keşfedilen + 1 (Sıradaki).
    const disc = mouse ? (s.mouseDiscovered ?? 0) : dog ? s.dogDiscovered : s.discovered;
    const cap = Math.max(2, Math.min(max, disc + 1));
    let level = Math.min(cap, Math.max(2, base, floor + Number(floor >= 3 && (slot === 2 || slot === 4))));
    const encode = lv => mouse ? 10 + lv : dog ? -lv : lv;
    let animal = encode(level);
    // Aynı anda iki normal kart aynı hayvanı istemesin.
    if (used.has(animal)) {
      for (let d = 1; d < max; d++) {
        for (const cand of [level + d, level - d]) {
          if (cand >= 2 && cand <= cap && !used.has(encode(cand))) {
            level = cand;
            animal = encode(cand);
            d = max;
            break;
          }
        }
      }
    }
    const available = s.cells.filter(n => n === animal).length;
    const countsForLevel = !(s.waveDone ?? []).includes(slot);
    const rew = reward(level, amount);
    return {
      slot, serial, animal, level, amount, available, ready: available >= amount,
      coins: rew.coins, points: countsForLevel ? rew.points : 0, countsForLevel
    };
  }

  function deliver(s, slot, serial) {
    // Aynı hayvan birden fazla siparişe uyabilir. Onay anında yeniden say.
    const current = order(s, slot);
    if (!current?.ready || current.serial !== serial) return null;
    const cells = s.cells.slice();
    for (let i = 0; i < current.amount; i++) cells[cells.indexOf(current.animal)] = 0;
    const delivered = s.delivered.slice();
    const rotations = s.rotations.slice();
    if (slot >= delivered.length) {
      while (delivered.length < menus.length) { delivered.push(0); rotations.push(0); }
    }
    delivered[slot]++;
    const pinnedOrders = Array.isArray(s.pinnedOrders) ? s.pinnedOrders.slice() : Array(menus.length).fill(null);
    pinnedOrders[slot] = null;
    const prevDone = s.waveDone ?? [];
    const waveDone = prevDone.includes(slot) ? prevDone : [...prevDone, slot];
    const next = { ...s, cells, delivered, rotations, waveDone, pinnedOrders,
      coins: s.coins + current.coins, points: orderPoints(s) + current.points,
      daily: bumpDaily(s, "orders") };
    if (dogsUnlocked(next)) next.rotations[slot]++;
    return advanceWave(reserveBasket(renew(next, slot)));
  }

  function skipCost(job, now = Date.now()) {
    if (!job || job.startedAt === null || job.endsAt <= now) return 0;
    return Math.max(1, Math.ceil((job.endsAt - now) / 60000));
  }

  function skipHybrid(s, slot, now = Date.now()) {
    const field = hybridFields.find(k => s[k]?.slot === slot);
    if (!field) return null;
    const job = s[field];
    if (!job || job.startedAt === null || job.endsAt <= now) return null;
    const cost = skipCost(job, now);
    if ((s.gems ?? 0) < cost) return null;
    return { ...s, gems: s.gems - cost, [field]: { ...job, endsAt: now } };
  }

  function pair(s) {
    const first = new Map();
    for (const [i, n] of s.cells.entries()) {
      if (!n || Math.abs(n) === max) continue;
      if (first.has(n)) return [first.get(n), i];
      first.set(n, i);
    }
    for (const job of jobs(s)) {
      if (job.startedAt !== null) continue;
      const { cat, dog } = byId.get(job.id);
      const a = s.cells.indexOf(cat), b = s.cells.indexOf(-dog);
      if (a >= 0 && b >= 0) return [a, b];
    }
    return null;
  }

  function spaceCandidate(s) {
    if (freeSlot(s) >= 0 || pair(s)) return null;
    return [max, -max].find(n => s.cells.filter(v => v === n).length >= 2) ?? null;
  }

  function sortBoard(s) {
    const isFixed = n => n === townHall || n === storageBox || n === basketUpgrader;
    const group = n => isMouse(n) ? 2 : n < 0 ? 1 : 0;
    const items = s.cells.filter(n => n && !isFixed(n)).sort((a, b) => group(a) - group(b) || levelOf(a) - levelOf(b));
    const cells = s.cells.map(n => isFixed(n) ? n : 0);
    let k = 0;
    for (let i = 0; i < cells.length && k < items.length; i++) {
      if (!cells[i] && !working(s, i) && !lockedAt(s, i)) cells[i] = items[k++];
    }
    if (cells.every((n, i) => n === s.cells[i])) return null;
    return { ...s, cells };
  }

  const loginRewards = [
    { day: 1, energy: 25, label: "25 Enerji" },
    { day: 2, coins: 250, label: "250 Altın" },
    { day: 3, gems: 30, label: "30 Elmas" },
    { day: 4, energy: 50, label: "50 Enerji" },
    { day: 5, coins: 750, label: "750 Altın" },
    { day: 6, gems: 75, label: "75 Elmas" },
    { day: 7, energy: 100, gems: 100, label: "100 Enerji + 100 Elmas" }
  ];
  function loginStatus(s, now = Date.now()) {
    const lb = s.loginBonus ?? { day: 0, lastDay: "" };
    const today = todayKey(now);
    const canClaim = lb.lastDay !== today;
    return { day: lb.day, lastDay: lb.lastDay, canClaim };
  }
  function claimLoginReward(s, now = Date.now()) {
    const st = loginStatus(s, now);
    if (!st.canClaim) return null;
    const reward = loginRewards[st.day];
    if (!reward) return null;
    const ready = recharge(s, now);
    const energy = ready.energy + (reward.energy ?? 0);
    const nextDay = (st.day + 1) % loginRewards.length;
    return {
      ...ready,
      energy,
      nextEnergyAt: energy >= maxEnergy ? null : ready.nextEnergyAt,
      coins: ready.coins + (reward.coins ?? 0),
      gems: (ready.gems ?? 0) + (reward.gems ?? 0),
      loginBonus: { day: nextDay, lastDay: todayKey(now) }
    };
  }

  const dailyQuests = [
    { id: "merges", field: "merges", label: "5 birleştirme yap", goal: 5, reward: { energy: 15 }, text: "+15 Enerji" },
    { id: "orders", field: "orders", label: "3 sipariş teslim et", goal: 3, reward: { coins: 60 }, text: "+60 Altın" },
    { id: "specials", field: "specials", label: "1 melez veya kilit aç", goal: 1, reward: { gems: 15 }, text: "+15 Elmas" },
    { id: "merges15", field: "merges", label: "15 birleştirme yap", goal: 15, reward: { energy: 25 }, text: "+25 Enerji" },
    { id: "orders6", field: "orders", label: "6 sipariş teslim et", goal: 6, reward: { coins: 120 }, text: "+120 Altın" },
    { id: "specials3", field: "specials", label: "3 melez veya kilit aç", goal: 3, reward: { gems: 25 }, text: "+25 Elmas" },
    { id: "merges30", field: "merges", label: "30 birleştirme yap", goal: 30, reward: { energy: 40 }, text: "+40 Enerji" },
    { id: "orders12", field: "orders", label: "12 sipariş teslim et", goal: 12, reward: { coins: 250 }, text: "+250 Altın" }
  ];
  const todayKey = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);
  const freshDaily = (now = Date.now()) => ({ day: todayKey(now), merges: 0, orders: 0, specials: 0, claimed: [] });
  function ensureDaily(s, now = Date.now()) {
    const day = todayKey(now);
    return s.daily?.day === day ? s.daily : freshDaily(now);
  }
  function bumpDaily(s, field, now = Date.now()) {
    const d = ensureDaily(s, now);
    return { ...d, [field]: (d[field] ?? 0) + 1 };
  }
  function claimDaily(s, id, now = Date.now()) {
    const q = dailyQuests.find(x => x.id === id);
    if (!q) return null;
    const d = ensureDaily(s, now);
    if ((d[q.field ?? q.id] ?? 0) < q.goal || d.claimed.includes(id)) return null;
    const ready = recharge(s, now);
    const energy = ready.energy + (q.reward.energy ?? 0);
    return {
      ...ready,
      energy,
      nextEnergyAt: energy >= maxEnergy ? null : ready.nextEnergyAt,
      coins: ready.coins + (q.reward.coins ?? 0),
      gems: ready.gems + (q.reward.gems ?? 0),
      daily: { ...d, claimed: [...d.claimed, id] }
    };
  }

  const townRegions = [
    { id: 0, name: "Pati Köyü", theme: "pati" },
    { id: 1, name: "Sakura Mahallesi", theme: "sakura" },
    { id: 2, name: "Orman Kasabası", theme: "orman" },
    { id: 3, name: "Sahil Kasabası", theme: "sahil" },
    { id: 4, name: "Peri Ormanı", theme: "peri" },
    { id: 5, name: "Kar Kasabası", theme: "kar" },
    { id: 6, name: "Altın Çöl", theme: "col" },
    { id: 7, name: "Kraliyet Şehri", theme: "kraliyet" },
    { id: 8, name: "Gökyüzü Krallığı", theme: "gokyuzu" }
  ];
  const buildingNames = [
    "Kedi Kafe", "Köpek Parkı", "Peynir Fırını", "Çiçek Bahçesi", "Melez Evi", "Kırmızı Kulübe", "Turkuaz Ev", "Meyve Tezgahı", "Saat Kulesi",
    "Ramen Dükkanı", "Çay Evi", "Sakura Evi", "Fenerli Konak", "Kaplıca", "Koi Köprüsü", "Samuray Konağı", "Tapınak Kapısı", "Kızıl Pagoda",
    "Oduncu Evi", "Ağaç Evi", "Bal Kulübesi", "Ekmek Fırını", "Avcı Dükkanı", "Su Değirmeni", "Gözcü Kulesi", "Ulu Ağaç", "Orman Şatosu",
    "Hindistan Cevizi Barı", "Sörf Kulübesi", "Dondurmacı", "Mavi Tekne Evi", "Yengeç Lokantası", "İskele Evi", "Akvaryum Kubbesi", "Deniz Feneri", "Sahil Villası",
    "Kırmızı Mantar Ev", "Mor Mantar Dükkan", "İksir Atölyesi", "Kristal Sera", "Kelebek Kemeri", "Bilge Kütüphanesi", "Büyücü Kulesi", "Işıltılı Ağaç", "Peri Sarayı",
    "Kar Kulübesi", "İglo", "Sıcak Çikolata Barı", "Hediye Evi", "Zencefilli Ev", "Kayak Evi", "Kardan Adam Evi", "Buz Kristali", "Kar Şatosu",
    "Çöl Çadırı", "Vaha Evi", "Baharat Çarşısı", "Mücevher Evi", "İpek Köşkü", "Kum Kalesi", "Uçan Halı Evi", "Altın Kubbe", "Çöl Sarayı",
    "Nöbet Kulesi", "Kraliyet Fırını", "Soylu Konağı", "Saray Çeşmesi", "Pati Kalesi", "Altın Hazine", "Büyük Akademi", "Pembe Şato", "Kraliyet Sarayı",
    "Bulut Evi", "Ay Kafesi", "Gözlemevi", "Gökkuşağı Şelalesi", "Melek Tapınağı", "Kristal Katedral", "Yıldız Kulesi", "Kozmik Küre", "Gökyüzü Sarayı"
  ];
  const legacyCosts = [
    [50, 120, 250, 500, 900], [80, 180, 350, 650, 1100], [120, 260, 480, 850, 1400],
    [150, 320, 600, 1000, 1600], [220, 450, 800, 1300, 2000]
  ];
  const townBuildings = buildingNames.map((name, id) => {
    const region = Math.floor(id / 9);
    const base = 60 + id * 35 + region * 90;
    const costs = legacyCosts[id] ?? [base, Math.round(base * 1.5), Math.round(base * 2.1), Math.round(base * 2.8), Math.round(base * 3.6)];
    return {
      id, name, region, costs,
      energy: 10 + Math.min(20, region * 2),
      gems: 3 + region,
      benefit: null,
      image: "gorseller/binalar/building_" + String(id + 1).padStart(3, "0") + ".png"
    };
  });
  const emptyTown = () => Array(81).fill(0);
  function buildingUnlocked(s, id) {
    if (id < 0 || id >= 81) return false;
    if (id === 0) return true;
    return ((s.town ?? emptyTown())[id - 1] ?? 0) >= 1;
  }
  function regionUnlocked(s, regionId) {
    return regionId === 0 || buildingUnlocked(s, regionId * 9);
  }
  function townStats(s) {
    const t = s.town ?? emptyTown();
    let built = 0, stars = 0, lastBuilt = -1;
    for (let i = 0; i < 81; i++) {
      if (t[i] > 0) { built++; stars += t[i]; lastBuilt = i; }
    }
    const activeRegion = Math.min(8, Math.floor(Math.max(0, lastBuilt + 1) / 9));
    let regionBuilt = 0;
    for (let i = activeRegion * 9; i < activeRegion * 9 + 9; i++) if (t[i] > 0) regionBuilt++;
    return { built, total: 81, stars, maxStars: 405, lastBuilt, activeRegion, regionBuilt };
  }

  function upgradeTown(s, index, now = Date.now()) {
    const b = townBuildings[index];
    if (!b || !buildingUnlocked(s, index)) return null;
    const town = (s.town ?? emptyTown()).slice();
    while (town.length < 81) town.push(0);
    if ((town[index] ?? 0) >= 1) return null;
    const cost = b.costs[0];
    if (s.coins < cost) return null;
    const ready = recharge(s, now);
    town[index] = 1;
    const energy = ready.energy + b.energy;
    return {
      ...ready,
      town,
      coins: ready.coins - cost,
      energy,
      nextEnergyAt: energy >= maxEnergy ? null : ready.nextEnergyAt,
      gems: (ready.gems ?? startGems) + b.gems
    };
  }

  function levelGift(s, level) {
    // 5. seviyeden itibaren yalnızca zaten keşfedilmiş kedi/köpeklerden hediye verir.
    const dog = level % 2 === 0 && s.dogDiscovered > 0;
    const cap = dog ? s.dogDiscovered : s.discovered;
    const tier = Math.max(1, Math.min(cap, Math.min(6, Math.floor(level / 2) + 1)));
    return dog ? -tier : tier;
  }

  function useBasketUpgrader(s, from, kind) {
    if (!["cat", "dog", "mouse"].includes(kind)) return null;
    if (!validIndex(from) || from >= s.cells.length || s.cells[from] !== basketUpgrader) return null;
    if (kind === "dog" && !dogsUnlocked(s)) return null;
    if (kind === "mouse" && !miceUnlocked(s)) return null;
    const levels = { cat: 1, dog: 1, mouse: 1, ...(s.basketLevels ?? {}) };
    const lv = levels[kind];
    if (lv >= 5) return null;
    const openKinds = ["cat", ...(dogsUnlocked(s) ? ["dog"] : []), ...(miceUnlocked(s) ? ["mouse"] : [])];
    const minLv = Math.min(...openKinds.map(k => levels[k]));
    if (openKinds.length > 1 && lv > minLv) return null;
    const cells = s.cells.slice();
    cells[from] = 0;
    levels[kind] = lv + 1;
    return { ...s, cells, basketLevels: levels };
  }

  function addLevelGifts(s, beforeLevel, afterLevel) {
    if (afterLevel <= beforeLevel) return s;
    const gifts = (s.gifts ?? []).slice();
    for (let lv = beforeLevel + 1; lv <= afterLevel; lv++) {
      if (lv >= 2 && lv % 2 === 0 && lv <= 24) gifts.push(basketUpgrader);
      if (lv >= hybridLevel) gifts.push(levelGift(s, lv));
    }
    return { ...s, gifts };
  }

  function claimGift(s) {
    if (!s.gifts?.length) return null;
    const slot = freeSlot(s);
    if (slot === -1) return null;
    const [head, ...gifts] = s.gifts;
    if (head === "dogBasket" || head === "mouseBasket") {
      if (s[head] !== null && s[head] !== undefined) return { ...s, gifts };
      const cells = s.cells.slice();
      const pos = position(s, slot);
      cells.splice(slot, 1);
      return reserveBasket({ ...s, cells, gifts, [head]: pos });
    }
    const cells = s.cells.slice();
    cells[slot] = head;
    if (head === basketUpgrader || head === storageBox) return reserveBasket({ ...s, cells, gifts });
    return reserveBasket({ ...s, cells, gifts, ...markDiscovered(s, head) });
  }

  function storeAnimal(s, from) {
    if (!storageUnlocked(s) || !validIndex(from) || from >= s.cells.length) return null;
    if (working(s, from) || lockedAt(s, from)) return null;
    const animal = s.cells[from];
    if (!animal || animal === townHall || animal === storageBox || animal === basketUpgrader) return null;
    const storage = (s.storage ?? []).slice();
    const cap = s.storageCap ?? 3;
    if (storage.length >= cap) return null;
    const cells = s.cells.slice();
    cells[from] = 0;
    storage.push(animal);
    return { ...s, cells, storage };
  }

  function retrieveAnimal(s, idx) {
    const storage = (s.storage ?? []).slice();
    if (idx < 0 || idx >= storage.length) return null;
    const slot = freeSlot(s);
    if (slot === -1) return null;
    const [animal] = storage.splice(idx, 1);
    const cells = s.cells.slice();
    cells[slot] = animal;
    return { ...s, cells, storage };
  }

  const collectionRewards = {
    cats: { coins: 300, gems: 25, energy: 20 },
    dogs: { coins: 400, gems: 30, energy: 25 },
    mice: { coins: 500, gems: 40, energy: 30 },
    hybrids: { coins: 2500, gems: 150, energy: 60 },
    legendary: { coins: 5000, gems: 300, energy: 100 }
  };

  function collectionProgress(s, key) {
    const reward = collectionRewards[key];
    if (!reward) return null;
    let current = 0, total = max;
    if (key === "cats") current = s.discovered ?? 0;
    else if (key === "dogs") current = s.dogDiscovered ?? 0;
    else if (key === "mice") current = s.mouseDiscovered ?? 0;
    else if (key === "hybrids") {
      const list = recipes.filter(r => !r.triple);
      total = list.length;
      current = list.filter(r => s.collection[r.id]).length;
    } else if (key === "legendary") {
      total = tripleRecipes.length;
      current = tripleRecipes.filter(r => s.collection[r.id]).length;
    }
    const claimed = (s.claimedCollections ?? []).includes(key);
    return { current, total, complete: current >= total, claimed, reward };
  }

  function claimCollectionReward(s, key) {
    const p = collectionProgress(s, key);
    if (!p || !p.complete || p.claimed) return null;
    const { coins, gems, energy } = p.reward;
    const nextEnergy = s.energy + energy;
    return {
      ...s,
      coins: s.coins + coins,
      gems: (s.gems ?? 0) + gems,
      energy: nextEnergy,
      nextEnergyAt: nextEnergy >= maxEnergy ? null : s.nextEnergyAt,
      claimedCollections: [...(s.claimedCollections ?? []), key]
    };
  }

  function expandStorage(s) {
    if (!storageUnlocked(s)) return null;
    const cap = s.storageCap ?? 3;
    if (cap >= maxStorage) return null;
    const cost = storageCosts[cap];
    if (s.coins < cost) return null;
    return { ...s, coins: s.coins - cost, storageCap: cap + 1 };
  }

  function makeSpace(s) {
    const animal = spaceCandidate(s);
    if (!animal) return null;
    const cells = s.cells.slice();
    for (let i = 0; i < 2; i++) cells[cells.indexOf(animal)] = 0;
    return reserveBasket({ ...s, cells });
  }

  function load(store, key, now = Date.now()) {
    const current = store.getItem(key);
    const previous = store.getItem(key + ".yedek");
    if (current === null && previous === null) return { state: initial() };
    const primary = parse(current);
    const restored = primary ?? parse(previous);
    if (!restored) return { state: initial(), blocked: true };
    const state = recharge(restored, now);
    return primary ? { state } : { state, recovered: true };
  }

  function save(store, key, state) {
    const old = store.getItem(key);
    if (parse(old)) store.setItem(key + ".yedek", old);
    store.setItem(key, JSON.stringify(state));
  }

  return { jobs, fillOrders, orderCount: menus.length, totalDelivered, orderPoints, waveProgress, dailyQuests, ensureDaily, claimDaily, loginRewards, loginStatus, claimLoginReward, claimGift, discoveryTab, discoveryEnergy, claimDiscovery, townRegions, townBuildings, buildingUnlocked, regionUnlocked, townStats, upgradeTown, working, lockedAt, lockedVisible, freeSlot, progress, position, moveBasket, reserveBasket, sortBoard, columns, size, max, maxEnergy, rechargeMs, startGems, energyPacks, buyEnergy, initial, parse, move, recharge, spawn,
    recipes, tripleRecipes, hybridLevel, hybridOrder, hybridCount, discoveryBonus, finishHybrid, skipCost, skipHybrid,
    order, deliver, pair, spaceCandidate, makeSpace, load, save, dogLevel, dogsUnlocked, storageLevel, storageUnlocked, storageCosts, maxStorage, townHall, storageBox, storeAnimal, retrieveAnimal, expandStorage, collectionRewards, collectionProgress, claimCollectionReward, basketUpgradeCosts, basketOdds, upgradeBasket, basketUpgrader, useBasketUpgrader, mouseLevel, miceUnlocked, isMouse, levelOf };
})();
if (typeof module !== "undefined") module.exports = Tahta;

