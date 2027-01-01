"use strict";

// Ayrı bir derleme adımı olmadan hem tarayıcıda hem Node testlerinde çalışır.
const Tahta = (() => {
  const columns = 7, rows = 9, size = columns * rows - 1, max = 9, catMax = 12, dogMax = 12, mouseMax = 12, rabbitMax = 12;
  const rabbitData = typeof purrtopiaRabbitData !== "undefined" ? purrtopiaRabbitData : (typeof require === "function" ? require("./tavsan-tarifler.js") : { rabbitNames: [], rabbitItemNames: [], rows: [] });
  const scalePos = (n, factor) => (n ? Math.max(1, Math.ceil(n * factor)) : 0);
  const economy = {
    maxEnergy: 100,
    startEnergy: 50,
    startGems: 15,
    rechargeMs: 120_000,
    basketCost: 1,
    bubble: { chance:.08, lifetime:60000, coins:5, prices:[0,0,1,2,3,5,9,16,30,55,95,160,260] },
    energyValues: { 91: 2, 92: 5, 93: 12, 94: 30 },
    gemValues: { 81: 1, 82: 2, 83: 5, 84: 12 },
    chestMinDrops: 2,
    chestMaxDrops: 4,
    chestLv2Chance: 0.15,
    levelEnergyChestChance: 0.08,
    levelGemChestChance: 0.02,
    levelChestInterval: 5,
    levelAnimalOdds: { two: 0.50, three: 0.35, four: 0.15 },
    discoveryEnergy: { normal: 1, combos: 1, hybrids: 2, legendary: 3, prismatic: 5 },
    achievementGemScale: 0.25,
    achievementEnergyScale: 0.40,
    dailyEnergyScale: 0.50,
    dailyGemScale: 0.50,
    collectionEnergyScale: 0.50,
    collectionGemScale: 0.40,
    townBuildingEnergy: 3,
    townBuildingGems: 0,
    energyPacks: [[10, 25], [35, 100], [100, 300]],
    dailyDiscountEnergy: { amount: 100, oldCost: 35, cost: 26 }
  };
  const maxEnergy = economy.maxEnergy, rechargeMs = economy.rechargeMs, startGems = economy.startGems;
  const energyPacks = economy.energyPacks;
  const hybridLevel = 2;
  const storageLevel = 5;
  const dogLevel = 8;
  const dogItemLevel = 8;
  const mouseLevel = 18;
  const rabbitLevel = 30;
  const prismaticLevel = 45;
  const storageCosts = [0, 0, 0, 100, 200, 350, 550, 800, 1100, 1500, 2000, 2600];
  const maxStorage = storageCosts.length;
  const gemMin = 81, gemMax = 84, gemChest = 86;
  const gemValues = economy.gemValues;
  const isGem = n => n >= gemMin && n <= gemMax;
  const energyMin = 91, energyMax = 94, energyChest = 96, townHall = 97, storageBox = 98, basketUpgrader = 99;
  const energyValues = economy.energyValues;
  const isEnergy = n => n >= energyMin && n <= energyMax;
  const isMouse = n => (n > 10 && n <= 19) || (n >= 60 && n <= 50 + mouseMax);
  const mouseCode = lv => lv <= max ? 10 + lv : 50 + lv;
  const catItemMin = 21, catItemMax = 29;
  const isCatItem = n => n >= catItemMin && n <= catItemMax;
  const dogItemMin = 31, dogItemMax = 39;
  const isDogItem = n => n >= dogItemMin && n <= dogItemMax;
  const mouseItemMin = 41, mouseItemMax = 49;
  const isMouseItem = n => n >= mouseItemMin && n <= mouseItemMax;
  const rabbitMin = 101, rabbitItemMin = 121, rabbitItemMax = 129;
  const isRabbit = n => n >= rabbitMin && n <= 100 + rabbitMax;
  const rabbitCode = lv => 100 + lv;
  const isRabbitItem = n => n >= rabbitItemMin && n <= rabbitItemMax;
  const isCat = n => (n >= 1 && n <= max) || (n >= 50 && n <= 40 + catMax);
  const isDog = n => n <= -1 && n >= -dogMax;
  const catCode = lv => lv <= max ? lv : 40 + lv;
  const isItem = n => isCatItem(n) || isDogItem(n) || isMouseItem(n) || isRabbitItem(n);
  const maxLevelOf = n => isCat(n) ? catMax : isDog(n) ? dogMax : isMouse(n) ? mouseMax : isRabbit(n) ? rabbitMax : max;
  const nextPiece = n => n < 0 ? n - 1 : n === max ? 50 : n === 19 ? 60 : n + 1;
  const prevPiece = n => n < 0 ? n + 1 : n === 50 ? max : n === 60 ? 19 : n - 1;
  const levelOf = n => isRabbitItem(n) ? n - 120 : isRabbit(n) ? n - 100 : isEnergy(n) ? n - 90 : isGem(n) ? n - 80 : (n >= 60 && n <= 50 + mouseMax) ? n - 50 : (n >= 50 && n <= 40 + catMax) ? n - 40 : isMouseItem(n) ? n - 40 : isDogItem(n) ? n - 30 : isCatItem(n) ? n - 20 : (n === basketUpgrader || n === storageBox || n === townHall || n === energyChest || n === gemChest) ? 0 : n > 10 ? n - 10 : Math.abs(n);
  const discoveryBonus = { coins: 5 };
  const adjectives = ["Uykucu", "Çizgili", "Turuncu", "Mavi", "Somurtkan", "Pamuk", "Asil", "Kanatlı", "Kozmik", "Şafak", "Ejder", "Prizma"];
  const nicknames = ["Boncuk", "Fındık", "Kıtır", "Tarçın", "Tombik", "Köpük", "Atlas", "Ayaz", "Köz", "Şimşek", "Dalga", "Astral"];
  const mouseNicknames = ["Peynir", "Başak", "Lokum", "Fular", "Gözlük", "Kurdele", "Taç", "Hale", "Yıldız", "Sakura", "Krono", "Aurora"];
  const dogAdjectives = ["Uykucu", "Benekli", "Kısa", "Uzun", "Tonton", "Kar", "Zırhlı", "Buzul", "Alev", "Fırtına", "Mercan", "Astral"];
  const makeCatDog = (index, cat, dog, rarityOverride) => {
    const sum = cat + dog;
    const rarity = rarityOverride ?? (sum < 6 ? "Yaygın" : sum < 10 ? "Nadir" : sum < 14 ? "Destansı" : "Efsanevi");
    const name = adjectives[cat - 1] + " " + nicknames[dog - 1];
    const id = "hybrid_" + String(cat).padStart(2, "0") + "_" + String(dog).padStart(2, "0");
    return { id, index, sheet: "cd", cat, dog, parentA: catCode(cat), parentB: -dog, rarity, name };
  };
  const catDogRecipes = [
    ...Array.from({ length: catMax * max }, (_, index) => makeCatDog(index, Math.floor(index / max) + 1, index % max + 1)),
    ...Array.from({ length: max * (dogMax - max) }, (_, i) => makeCatDog(108 + i, (i % max) + 1, max + 1 + Math.floor(i / max))),
    ...Array.from({ length: (catMax - max) * (dogMax - max) }, (_, i) => makeCatDog(135 + i, max + 1 + Math.floor(i / (dogMax - max)), max + 1 + (i % (dogMax - max)), "Efsanevi"))
  ];
  const makeCatMouse = (index, cat, mouse, rarityOverride) => {
    const sum = cat + mouse;
    const rarity = rarityOverride ?? (sum < 6 ? "Yaygın" : sum < 10 ? "Nadir" : sum < 14 ? "Destansı" : "Efsanevi");
    const name = adjectives[cat - 1] + " " + mouseNicknames[mouse - 1];
    const id = "cm_" + String(cat).padStart(2, "0") + "_" + String(mouse).padStart(2, "0");
    return { id, index, sheet: "cm", cat, mouse, parentA: catCode(cat), parentB: mouseCode(mouse), rarity, name };
  };
  const catMouseRecipes = [
    ...Array.from({ length: catMax * max }, (_, index) => makeCatMouse(index, Math.floor(index / max) + 1, index % max + 1)),
    ...Array.from({ length: max * (mouseMax - max) }, (_, i) => makeCatMouse(108 + i, (i % max) + 1, max + 1 + Math.floor(i / max))),
    ...Array.from({ length: (catMax - max) * (mouseMax - max) }, (_, i) => makeCatMouse(135 + i, max + 1 + Math.floor(i / (mouseMax - max)), max + 1 + (i % (mouseMax - max)), "Efsanevi"))
  ];
  const makeDogMouse = (index, dog, mouse, rarityOverride) => {
    const sum = dog + mouse;
    const rarity = rarityOverride ?? (sum < 6 ? "Yaygın" : sum < 10 ? "Nadir" : sum < 14 ? "Destansı" : "Efsanevi");
    const name = dogAdjectives[dog - 1] + " " + mouseNicknames[mouse - 1];
    const id = "dm_" + String(dog).padStart(2, "0") + "_" + String(mouse).padStart(2, "0");
    return { id, index, sheet: "dm", dog, mouse, parentA: -dog, parentB: mouseCode(mouse), rarity, name };
  };
  const dogMouseRecipes = [
    ...Array.from({ length: dogMax * max }, (_, index) => makeDogMouse(index, Math.floor(index / max) + 1, index % max + 1)),
    ...Array.from({ length: max * (mouseMax - max) }, (_, i) => makeDogMouse(108 + i, (i % max) + 1, max + 1 + Math.floor(i / max))),
    ...Array.from({ length: (dogMax - max) * (mouseMax - max) }, (_, i) => makeDogMouse(135 + i, max + 1 + Math.floor(i / (mouseMax - max)), max + 1 + (i % (mouseMax - max)), "Efsanevi"))
  ];
  const catItemNicknames = ["Yumak", "Sütçü", "Mamacı", "Oltacı", "Minderci", "Tırmalayıcı", "Kuleci", "Evci", "Şatocu"];
  const catItemRecipes = Array.from({ length: catMax * max }, (_, index) => {
    const cat = Math.floor(index / max) + 1, item = index % max + 1;
    const sum = cat + item;
    const rarity = sum < 6 ? "Yaygın" : sum < 10 ? "Nadir" : sum < 14 ? "Destansı" : "Efsanevi";
    const name = adjectives[cat - 1] + " " + catItemNicknames[item - 1];
    const id = "ci_" + String(cat).padStart(2, "0") + "_" + String(item).padStart(2, "0");
    return { id, index, sheet: "ci", cat, item, parentA: catCode(cat), parentB: 20 + item, rarity, name };
  });
  const dogItemNicknames = ["Kemikçi", "Topçu", "Halatçı", "Mamacı", "Tasmalı", "Yatakçı", "Kulübeci", "Parkçı", "Köşklü"];
  const dogItemRecipes = Array.from({ length: dogMax * max }, (_, index) => {
    const dog = Math.floor(index / max) + 1, item = index % max + 1;
    const sum = dog + item;
    const rarity = sum < 6 ? "Yaygın" : sum < 10 ? "Nadir" : sum < 14 ? "Destansı" : "Efsanevi";
    const name = dogAdjectives[dog - 1] + " " + dogItemNicknames[item - 1];
    const id = "di_" + String(dog).padStart(2, "0") + "_" + String(item).padStart(2, "0");
    return { id, index, sheet: "di", dog, item, parentA: -dog, parentB: 30 + item, rarity, name };
  });
  const mouseItemNicknames = ["Peynirci", "Tohumcu", "Kurabiyeci", "Tekerlekçi", "Yuvacı", "Tünelci", "Çaydanlık", "Fırıncı", "Saraylı"];
  const mouseItemRecipes = Array.from({ length: mouseMax * max }, (_, index) => {
    const mouse = Math.floor(index / max) + 1, item = index % max + 1;
    const sum = mouse + item;
    const rarity = sum < 6 ? "Yaygın" : sum < 10 ? "Nadir" : sum < 14 ? "Destansı" : "Efsanevi";
    const name = mouseNicknames[mouse - 1] + " " + mouseItemNicknames[item - 1];
    const id = "mi_" + String(mouse).padStart(2, "0") + "_" + String(item).padStart(2, "0");
    return { id, index, sheet: "mi", mouse, item, parentA: mouseCode(mouse), parentB: 40 + item, rarity, name };
  });
  const tripleMatrix = [
    [1,9,8,7,6,5,4,3,2], [3,2,1,9,8,7,6,5,4], [5,4,3,2,1,9,8,7,6],
    [7,6,5,4,3,2,1,9,8], [9,8,7,6,5,4,3,2,1], [2,1,9,8,7,6,5,4,3],
    [4,3,2,1,9,8,7,6,5], [6,5,4,3,2,1,9,8,7], [8,7,6,5,4,3,2,1,9],
    [1,9,8,7,6,5,4,3,2], [3,2,1,9,8,7,6,5,4], [5,4,3,2,1,9,8,7,6]
  ];
  const tripleThemes = [
    "Rüya Muhafızları", "Orman Ruhları", "Güneş Muhafızları",
    "Okyanus Bilgeleri", "Kristal Titanlar", "Çiçek Perileri",
    "Kraliyet Hanedanı", "Gökyüzü Melekleri", "Kozmik Tanrılar",
    "Şafak İmparatorları", "Zümrüt Ejderler", "Prizma Hükümdarları"
  ];
  const triplePrefixes = ["Rüya", "Orman", "Güneş", "Okyanus", "Kristal", "Çiçek", "Kraliyet", "Gökyüzü", "Kozmik", "Şafak", "Ejder", "Prizma"];
  const tripleTitles = ["Yavrusu", "İzcisi", "Koruyucu", "Bilgesi", "Bekçisi", "Ruhu", "Şövalyesi", "Meleği", "Efsanesi", "Fırtınası", "Mercanı", "Astrali"];
  const pad2 = n => String(n).padStart(2, "0");
  const makeTriple = (index, cat, dog, mouse) => ({
    id: "triple_" + pad2(cat) + "_" + pad2(dog) + "_" + pad2(mouse),
    index, sheet: "tr", triple: true, theme: tripleThemes[cat - 1],
    cat, dog, mouse, parentA: catCode(cat), parentB: -dog, parentC: mouseCode(mouse),
    rarity: "Efsanevi", name: triplePrefixes[cat - 1] + " " + tripleTitles[dog - 1]
  });
  const tripleRecipes = [
    ...Array.from({ length: catMax * max }, (_, index) => {
      const r = Math.floor(index / max), c = index % max;
      return makeTriple(index, r + 1, c + 1, tripleMatrix[r][c]);
    }),
    ...Array.from({ length: max * (dogMax - max) }, (_, i) => {
      const dr = Math.floor(i / max), cc = i % max;
      return makeTriple(108 + i, cc + 1, max + 1 + dr, max + 1 + ((dr + cc) % (mouseMax - max)));
    }),
    ...Array.from({ length: (catMax - max) * (dogMax - max) }, (_, i) => {
      const cr = Math.floor(i / (dogMax - max)), dc = i % (dogMax - max);
      return makeTriple(135 + i, max + 1 + cr, max + 1 + dc, max + 1 + ((cr + dc) % (mouseMax - max)));
    })
  ];
  const rabbitItemRecipes = [], catRabbitRecipes = [], dogRabbitRecipes = [], mouseRabbitRecipes = [];
  const rabbitTripleRecipes = [], prismaticRecipes = [];
  for (const row of (rabbitData.rows || [])) {
    const [id, sheet, index, cat, dog, mouse, rabbit, item, name] = row;
    if (sheet === "ri") {
      const sum = rabbit + item;
      const rarity = sum < 6 ? "Yaygın" : sum < 10 ? "Nadir" : sum < 14 ? "Destansı" : "Efsanevi";
      rabbitItemRecipes.push({ id, index, sheet, rabbit, item, parentA: rabbitCode(rabbit), parentB: 120 + item, rarity, name });
    } else if (sheet === "cr") {
      const sum = cat + rabbit;
      const rarity = (cat > 9 && rabbit > 9) ? "Efsanevi" : sum < 6 ? "Yaygın" : sum < 10 ? "Nadir" : sum < 14 ? "Destansı" : "Efsanevi";
      catRabbitRecipes.push({ id, index, sheet, cat, rabbit, parentA: catCode(cat), parentB: rabbitCode(rabbit), rarity, name });
    } else if (sheet === "dr") {
      const sum = dog + rabbit;
      const rarity = (dog > 9 && rabbit > 9) ? "Efsanevi" : sum < 6 ? "Yaygın" : sum < 10 ? "Nadir" : sum < 14 ? "Destansı" : "Efsanevi";
      dogRabbitRecipes.push({ id, index, sheet, dog, rabbit, parentA: -dog, parentB: rabbitCode(rabbit), rarity, name });
    } else if (sheet === "mr") {
      const sum = mouse + rabbit;
      const rarity = (mouse > 9 && rabbit > 9) ? "Efsanevi" : sum < 6 ? "Yaygın" : sum < 10 ? "Nadir" : sum < 14 ? "Destansı" : "Efsanevi";
      mouseRabbitRecipes.push({ id, index, sheet, mouse, rabbit, parentA: mouseCode(mouse), parentB: rabbitCode(rabbit), rarity, name });
    } else if (sheet === "cdr") {
      rabbitTripleRecipes.push({ id, index, sheet, triple: true, cat, dog, rabbit, parentA: catCode(cat), parentB: -dog, parentC: rabbitCode(rabbit), rarity: "Efsanevi", name });
    } else if (sheet === "cmr") {
      rabbitTripleRecipes.push({ id, index, sheet, triple: true, cat, mouse, rabbit, parentA: catCode(cat), parentB: mouseCode(mouse), parentC: rabbitCode(rabbit), rarity: "Efsanevi", name });
    } else if (sheet === "dmr") {
      rabbitTripleRecipes.push({ id, index, sheet, triple: true, dog, mouse, rabbit, parentA: -dog, parentB: mouseCode(mouse), parentC: rabbitCode(rabbit), rarity: "Efsanevi", name });
    } else if (sheet === "cdmr") {
      prismaticRecipes.push({ id, index, sheet, prismatic: true, cat, dog, mouse, rabbit, parentA: catCode(cat), parentB: -dog, parentC: mouseCode(mouse), parentD: rabbitCode(rabbit), rarity: "Prizmatik", name });
    }
  }
  const allTripleRecipes = [...tripleRecipes, ...rabbitTripleRecipes];
  const recipes = [
    ...catDogRecipes, ...catMouseRecipes, ...dogMouseRecipes,
    ...catRabbitRecipes, ...dogRabbitRecipes, ...mouseRabbitRecipes,
    ...catItemRecipes, ...dogItemRecipes, ...mouseItemRecipes, ...rabbitItemRecipes,
    ...allTripleRecipes, ...prismaticRecipes
  ];
  const totalBasicDiscoveries = catMax + dogMax + mouseMax + rabbitMax + max * 4;
  const maxDiscoveries = totalBasicDiscoveries + recipes.length;
  const byId = new Map(recipes.map(r => [r.id, r]));
  const levelPoints = [0, 1, 1, 2, 3, 5, 8, 12, 18, 25, 36, 50, 70];
  const hybridCount = s => Object.values(s.collection).reduce((total, count) => total + count, 0);
  const totalDelivered = s => s.delivered.reduce((sum, n) => sum + n, hybridCount(s));
  const orderPoints = s => s.points ?? totalDelivered(s);
  const dogsUnlocked = s => (s.level ?? 1) >= dogLevel;
  const dogItemsUnlocked = s => (s.level ?? 1) >= dogItemLevel;
  const storageUnlocked = s => (s.level ?? 1) >= storageLevel;
  const miceUnlocked = s => (s.level ?? 1) >= mouseLevel;
  const rabbitsUnlocked = s => (s.level ?? 1) >= rabbitLevel;
  const prismaticUnlocked = s => (s.level ?? 1) >= prismaticLevel;

  function waveProgress(s) {
    const level = s.level ?? 1;
    const goal = level === 1 ? 1 : level < 5 ? 3 : level < 9 ? 4 : level < 18 ? 5 : 6;
    const current = s.paws ?? ((s.waveDone?.length ?? 0) + (s.hybridWaveDone?.length ?? 0));
    return { level, current, goal };
  }

  function advanceWave(s, earned = 1) {
    let next = { ...s, orderStamp: null };
    for (let i = 0; i < earned; i++) {
      const { level, current, goal } = waveProgress(next);
      next = { ...next, waveDone: [], hybridWaveDone: [], paws: current + 1 };
      if (next.paws >= goal) {
        next.level++;
        next.paws = 0;
        next = reserveBasket(addLevelGifts(next, level, next.level));
      }
    }
    return fillOrders(next);
  }

  function reward(level, amount = 1) {
    const cost = amount * 2 ** (level - 1);
    return { coins: 5 * cost, points: levelPoints[level] * amount };
  }

  const hybridFields = ["hybrid", "second", "third"];
  const extraOrderFields = ["normal0", "normal1", "normal2"];
  const allJobFields = [...hybridFields, ...extraOrderFields];
  const jobs = s => allJobFields.map(k => s[k]).filter(Boolean);
  const fieldOf = (s, job) => allJobFields.find(k => s[k] === job);
  const parents = r => r.prismatic ? [r.parentA, r.parentB, r.parentC, r.parentD] : r.triple ? [r.parentA, r.parentB, r.parentC] : [r.parentA, r.parentB];
  const family = r => r.prismatic ? "prismatic" : r.triple ? "gold" : r.item ? "pink" : "purple";
  const species = n => n < 0 || isDogItem(n) ? "dog" : isRabbit(n) || isRabbitItem(n) ? "rabbit" : isMouse(n) || isMouseItem(n) ? "mouse" : "cat";
  const chain = n => species(n) + (isItem(n) ? "Item" : "");
  const basics = [
    ...[1,-1,11,21,31,41].flatMap(start => Array.from({length:9}, (_,i)=> start < 0 ? start-i : start+i)),
    50, 51, 52, -10, -11, -12, 60, 61, 62,
    ...Array.from({length: rabbitMax}, (_, i) => 101 + i),
    ...Array.from({length: max}, (_, i) => 121 + i)
  ];
  const units = n => 2 ** (levelOf(n)-1);
  const baseCost = r => parents(r).reduce((sum,n)=>sum+units(n),0);
  function secondsFor(r) {
    if (r.item) return 0;
    const band = [10,25,50,100,200,400,Infinity].findIndex(limit => baseCost(r) <= limit);
    return (r.prismatic ? [240,600,1200,2400,3600,5400,9000] : r.triple ? [120,300,600,1200,2400,3600,7200] : [15,45,120,300,600,1200,1800])[band];
  }
  for (const r of recipes) r.seconds = secondsFor(r);

  function plan(s) {
    const lv = s.level;
    if (lv < 2) return [];
    if (lv < 5) return ["pink"];
    if (lv < 9 || s.dogBasket == null) return ["pink","pink"];
    if (lv >= prismaticLevel && s.rabbitBasket != null && s.mouseBasket != null) return ["purple","gold","prismatic"];
    if (lv >= 20 && s.mouseBasket != null) return ["pink","purple","gold"];
    return lv >= 12 && lv % 2 ? ["pink","purple","purple"] : ["pink","pink","purple"];
  }

  // Üst seviye parçalar bölünemez. Aynı sepetten birlikte çıkan iki zincir için
  // beklenen enerji maliyetlerinin büyüğünü, farklı sepetler için toplamını kullan.
  function inventory(s) {
    const stock = [...s.cells,...(s.storage ?? [])].filter(n=>basics.includes(n));
    const table = new Map();
    for (const n of basics) {
      const k = species(n), tier = levelOf(n);
      if (k === "dog" && (!dogsUnlocked(s) || s.dogBasket == null)) continue;
      if (k === "mouse" && (!miceUnlocked(s) || s.mouseBasket == null)) continue;
      if (k === "rabbit" && (!rabbitsUnlocked(s) || s.rabbitBasket == null)) continue;
      const cap = Math.max(1, k === "cat" ? s.discovered : s[k+"Discovered"] ?? 1);
      const odds = basketOdds[s.basketLevels?.[k]] ?? basketOdds[1];
      const yieldPerTap = odds.reduce((v,p,i)=>{
        const t = Math.min(cap,i+1);
        return v + (t<=tier ? p/100 * 2**(t-1) : 0);
      },0) * (isItem(n) ? .3 : .7);
      const have = stock.reduce((v,m)=>v+(chain(m)===chain(n) && levelOf(m)<=tier ? units(m) : 0),0);
      const count = s.cells.filter(m=>m===n).length;
      const tiers = Array(catMax).fill(0);
      odds.forEach((p,i)=>{ tiers[Math.min(cap,i+1)-1] += p; });
      const commonTier = tiers.indexOf(Math.max(...tiers)) + 1;
      table.set(n,{count, exact:stock.filter(m=>m===n).length, commonTier,
        effort:amount=>units(n)*amount/yieldPerTap,
        need:amount=>Math.max(0,units(n)*amount-have)/yieldPerTap});
    }
    return table;
  }

  function choose(pool) {
    const top = pool.sort((a,b)=>b.score-a.score).slice(0,5);
    let roll = Math.random()*top.length*(top.length+1)/2;
    return top.find((_,i)=>(roll-=top.length-i)<0);
  }
  // Sepetler hücre dizisi dışında. Kilitli kareler kapasiteye dahil değil.
  function reliefChance(percent) {
    return percent<50 ? 0 : percent<65 ? .05 : percent<75 ? .15 :
      percent<85 ? .35 : percent<95 ? .60 : .90;
  }
  function fillOrders(s) {
    const stamp = [s.level,s.dogBasket!=null,s.mouseBasket!=null,s.rabbitBasket!=null,...s.delivered].join("/");
    if (s.orderStamp===stamp) return s;
    const stock = inventory(s), used = new Set(), ids = new Set();
    const next = {...s,orderStamp:stamp};
    const quota = plan(s);
    const lv = s.level, count = Object.keys(s.collection).length;
    const normal = lv<3 ? 2 : 3;
    const singleLimit = lv<8 ? normal : lv<18 ? 2 : lv<30 ? 1 : (lv<=32 && s.rabbitBasket!=null) ? 1 : 0;
    const pins = Array(3).fill(null), amounts = Array(3).fill(1), rewards = Array(3).fill(null);
    const claimed = ns=>ns.some(n=>used.has(n)||!stock.has(n));
    const take = (r, consumeQuota=true)=>{
      parents(r).forEach(n=>used.add(n));
      ids.add(r.id);
      const i = quota.indexOf(family(r));
      if (consumeQuota && i>=0) quota.splice(i,1);
    };
    // Eski kayıtların üretimdeki parçalarını her koşulda koru.
    const busy = j=>Boolean(j && (j.startedAt!==null || j.merged));
    for (const key of hybridFields.slice().sort((a,b)=>Number(busy(s[b]))-Number(busy(s[a])))) {
      const job=s[key], r=byId.get(job?.id), i=hybridFields.indexOf(key);
      if (!r || (!busy(job) && (s.collection[r.id] || ids.has(r.id) || claimed(parents(r)) || lv<2))) {
        next[key]=null;
        continue;
      }
      next[key]={...job,slot:3+i};
      take(r);
    }
    // Yeni birleştirme siparişlerinde yürüyen üretim ve sabit tarif korunur.
    for (const [i,key] of extraOrderFields.entries()) {
      const job=s[key], r=byId.get(job?.id);
      if (!job) continue;
      if (!r || (!busy(job) && (s.collection[r.id] || ids.has(r.id) || claimed(parents(r)) || lv<8))) {
        next[key]=null;
        continue;
      }
      next[key]={...job,slot:i,normal:true};
      take(r,false);
    }
    for (let i=0;i<normal;i++) {
      const n = s.pinnedOrders?.[i];
      if (!next[extraOrderFields[i]] && !(lv>=8 && s.pinnedAmounts?.[i]===2) && !claimed([n])) {
        pins[i]=n;
        amounts[i]=s.pinnedAmounts?.[i]===2 ? 2 : 1;
        const old = s.pinnedRewards?.[i];
        // Eski açık siparişlerin ödülünü ve bir patisini koru.
        rewards[i] = old && old.animal===n && old.amount===amounts[i] &&
          Number.isSafeInteger(old.coins) && old.coins>=0 && Number.isSafeInteger(old.points) && old.points>=0 &&
          Number.isInteger(old.xp) && old.xp>=0 && old.xp<=2 ? old :
          {animal:n,amount:amounts[i],...reward(levelOf(n),amounts[i]),
            coins:i===s.reliefSlot?Math.round(reward(levelOf(n),amounts[i]).coins*.7):reward(levelOf(n),amounts[i]).coins,xp:1,legacy:true};
        used.add(n);
      }
    }
    const free = s.cells.filter((n,i)=>!n&&!working(s,i)&&!lockedAt(s,i)).length;
    const tight = free<=5;
    const capacity = s.cells.filter((_,i)=>!lockedAt(s,i)).length;
    const load = 100*(capacity-free)/Math.max(1,capacity);
    next.reliefSlot = pins[s.reliefSlot] ? s.reliefSlot : null;
    next.reliefWait = Number.isInteger(s.reliefWait) && s.reliefWait>=0 && s.reliefWait<=3 ? s.reliefWait : 0;
    const cap = Math.min(9,lv<5 ? 2+Math.floor(lv/3) : 4+Math.floor((lv-5)/5));
    const limit = lv<5 ? 10 : lv<9 ? 30 : lv<18 ? 75 : lv<25 ? 150 : lv<35 ? 350 : Infinity;
    const recent = s.recentSheets ?? [];
    const last = count>=recipes.length-20;
    const target = plan(s).length;
    const recipeUnlocked = r => {
      if (r.sheet === "ri") return lv >= 33;
      if (r.sheet === "cr" || r.sheet === "dr" || r.sheet === "mr") return lv >= 35;
      if (r.sheet === "cdr" || r.sheet === "cmr" || r.sheet === "dmr") return lv >= 40;
      if (r.prismatic) return lv >= prismaticLevel;
      return r.item || (r.triple ? lv >= 20 : lv >= 9);
    };
    const pending = recipes.filter(r=>!s.collection[r.id] && !ids.has(r.id) &&
      recipeUnlocked(r) && parents(r).every(n=>stock.has(n)));
    const cost = r=>{
      const needs = parents(r).map(n=>stock.get(n).need(1));
      return r.item ? Math.max(...needs) : needs.reduce((a,b)=>a+b,0);
    };
    let hard = jobs(next).some(j=>!j.startedAt && parents(byId.get(j.id)).every(n=>stock.has(n)) && cost(byId.get(j.id))>50);
    for (const [i,key] of hybridFields.entries()) {
      if (next[key] || hybridFields.filter(k=>next[k]).length>=target) continue;
      const pool=[];
      const hasPrismatic = jobs(next).some(j => byId.get(j.id)?.prismatic);
      for (const r of pending) {
        if (r.prismatic && hasPrismatic) continue;
        const ns=parents(r);
        if (claimed(ns)) continue;
        const energy=cost(r);
        if (!last && lv<35 && (energy>limit || ns.some(n=>levelOf(n)>cap && !stock.get(n).count))) continue;
        const aim=tight ? 0 : Math.min(limit/2,[4,14,45][i]);
        const ready=ns.filter(n=>stock.get(n).count).length;
        const age=Math.min(20,count-(s.lastSheet?.[r.sheet]??0));
        const score=(quota.includes(family(r))?120:0)+ready*(tight?45:10)
          -Math.abs(Math.log2((1+energy)/(1+aim)))*9 + age - recent.filter(k=>k===r.sheet).length*6
          -(hard && energy>50 ? 40 : 0);
        pool.push({r,energy,score,deferred:(s.deferred?.[r.id]??0)>count});
      }
      if (!pool.length) break;
      const fresh=pool.filter(x=>!x.deferred);
      const candidates=fresh.length?fresh:pool;
      const preferred=candidates.filter(x=>quota.includes(family(x.r)));
      const {r,energy}=choose(preferred.length?preferred:candidates);
      hard ||= energy>50;
      const firstPurple = family(r)==="purple" && !recipes.some(x=>family(x)==="purple" && s.collection[x.id]);
      next[key]={id:r.id,slot:3+i,orderId:r.id+"-"+(hybridCount(s)+1),startedAt:null,endsAt:null,
        seconds:firstPurple?10:r.seconds};
      take(r);
    }
    // Son tarifin iki malzemesini sırayla normal kartlara kilitleme.
    // Tüm alternatifler normal kartlarla çakışırsa bir tarifi sıraya al.
    // Çakışan normal kart teslim edildikçe malzemesini yeniden talep etme.
    const blocked = ids.size===0 && target>0 && pending.filter(r=>parents(r).some(n=>pins.includes(n)) &&
      (last || lv>=35 || (cost(r)<=limit && parents(r).every(n=>levelOf(n)<=cap || stock.get(n).count))));
    const queued = blocked && (blocked.find(r=>r.id===s.queuedRecipe) ||
      blocked.sort((a,b)=>cost(a)-cost(b))[0]);
    next.queuedRecipe = queued?.id ?? null;
    const reserved = new Set(queued ? parents(queued) : last ? pending.flatMap(parents) : []);
    // Bir dolumda tek kura. Kayıt yüklemek sabit kartları değiştirmez.
    const chance = reliefChance(load);
    let allowRelief = lv>1 && pins.slice(0,normal).includes(null) && next.reliefSlot===null &&
      (!next.reliefWait || load>=90) && chance>0 && Math.random()<chance;
    for (let i=0;i<normal;i++) {
      if (pins[i] || next[extraOrderFields[i]]) continue;
      if (pins.filter(Boolean).length>=singleLimit) continue;
      if (lv===1 && !used.has([2,21][i])) {
        pins[i]=[2,21][i]; amounts[i]=1; used.add(pins[i]); continue;
      }
      const pool=[], relief=[], overflow=[];
      for (const [n,entry] of stock) {
        if (used.has(n)) continue;
        const tier=levelOf(n);
        const singleAllowed = lv < 18 || (lv < 30 && tier > entry.commonTier);
        if (!singleAllowed) continue;
        if (allowRelief && entry.count && !reserved.has(n)) {
          relief.push({n,amount:1,score:Math.min(5,entry.count)*5-(s.lastNormal===n?20:0)});
        }
        // Boşaltma dışında kendiliğinden hazır kart oluşturma.
        if (entry.exact>=1) continue;
        const amount = 1;
        const energy=entry.need(amount);
        const aim=[2,Math.min(18,lv*1.3),Math.min(hard?25:90,lv*3)][i];
        const score= -12*Math.abs(Math.log2((1+energy)/(1+aim)))
          -(s.lastNormal===n?20:0) - (lv>=12 && tier<=2 ? 30 : 0);
        (tier<=cap ? pool : overflow).push({n,amount,score,energy});
      }
      const unreserved=pool.filter(x=>!reserved.has(x.n));
      const candidates=unreserved;
      const affordable=candidates.filter(x=>x.energy<=Math.min(limit,[8,25,100][i]));
      let choice;
      if (allowRelief && relief.length) {
        choice=choose(relief);
        next.reliefSlot=i;
        allowRelief=false;
      } else {
        choice=affordable.length ? choose(affordable) :
          (candidates.length ? candidates : overflow.filter(x=>!reserved.has(x.n))).sort((a,b)=>a.energy-b.energy)[0];
      }
      if (choice) {
        pins[i]=choice.n; amounts[i]=choice.amount; used.add(choice.n);
      }
    }
    // Tekli siparişlerden boş kalan yuvalara farklı parçalı tarifler yerleştir.
    // Elde hazır parça olması yeni kartın sabit ödülünü azaltmaz.
    if (lv>=8) for (const [i,key] of extraOrderFields.entries()) {
      if (next[key] || pins[i]) continue;
      const pool=[];
      for (const r of pending) {
        if (r.triple || r.prismatic || ids.has(r.id) || claimed(parents(r))) continue;
        const ns=parents(r), energy=cost(r);
        if (!last && lv<35 && (energy>limit || ns.some(n=>levelOf(n)>cap && !stock.get(n).count))) continue;
        const full=ns.map(n=>stock.get(n).effort(1));
        const effort=r.item ? Math.max(...full) : full.reduce((a,b)=>a+b,0);
        const aim=tight ? 0 : Math.min(limit/2,[4,14,45][i]);
        const ready=ns.filter(n=>stock.get(n).count).length;
        const score=ready*(tight?45:10)-Math.abs(Math.log2((1+energy)/(1+aim)))*9;
        pool.push({r,effort,score,deferred:(s.deferred?.[r.id]??0)>count});
      }
      const available=pool.filter(x=>!x.deferred), candidates=available.length?available:pool;
      if (!candidates.length) continue;
      const preferred=candidates.filter(x=>family(x.r)===(i%2 ? "purple" : "pink"));
      const {r,effort}=choose(preferred.length?preferred:candidates);
      const xp=lv<18 ? 1 : effort<=8 ? 0 : effort<=30 ? 1 : 2;
      const firstPurple = family(r)==="purple" && !recipes.some(x=>family(x)==="purple" && s.collection[x.id]);
      next[key]={id:r.id,slot:i,normal:true,xp,orderId:r.id+"-"+(hybridCount(s)+1),startedAt:null,endsAt:null,seconds:firstPurple?10:r.seconds};
      take(r,false);
    }
    for (let i=0;i<normal;i++) {
      const n=pins[i];
      if (!n || rewards[i]) continue;
      const amount=amounts[i], base=reward(levelOf(n),amount);
      const effort=stock.get(n)?.effort(amount) ?? Infinity;
      const xp=lv<18 ? 1 : effort<=8 ? 0 : effort<=30 ? 1 : 2;
      rewards[i]={animal:n,amount,coins:i===next.reliefSlot?Math.round(base.coins*.7):base.coins,
        points:lv<18?base.points:xp,xp};
    }
    return {...next,pinnedOrders:pins,pinnedAmounts:amounts,pinnedRewards:rewards};
  }

  function refreshPrice(s,now=Date.now()) {
    return s.refreshDay===todayKey(now) && s.refreshUsed>=2 ? 5 : 0;
  }
  function refreshSpecial(s,slot,now=Date.now()) {
    const key=allJobFields.find(k=>s[k]?.slot===slot), j=s[key], price=refreshPrice(s,now);
    if (!j || j.merged || j.startedAt!==null || s.gems<price) return null;
    const count=Object.keys(s.collection).length;
    const deferred={...s.deferred,[j.id]:count+10};
    const next=fillOrders({...s,orderStamp:null,[key]:null,deferred});
    if (!next[key] || next[key].id===j.id || (deferred[next[key].id]??0)>count) return null;
    return {...next,gems:s.gems-price,refreshDay:todayKey(now),
      refreshUsed:(s.refreshDay===todayKey(now)?s.refreshUsed:0)+1};
  }


  function hybridOrder(s, job = s.hybrid) {
    if (!job) return null;
    const r = byId.get(job.id);
    const first = !s.collection[r.id];
    const bonus = first ? discoveryBonus : { coins: 0 };
    const xp = job.normal ? (job.xp ?? 1) : 1;
    const countsForLevel = xp > 0;
    if (r.prismatic) {
      const a = reward(levelOf(r.parentA)), b = reward(levelOf(r.parentB)), c = reward(levelOf(r.parentC)), d = reward(levelOf(r.parentD));
      const merged = job.merged ?? [];
      const hasA = merged.includes(r.parentA) || s.cells.includes(r.parentA);
      const hasB = merged.includes(r.parentB) || s.cells.includes(r.parentB);
      const hasC = merged.includes(r.parentC) || s.cells.includes(r.parentC);
      const hasD = merged.includes(r.parentD) || s.cells.includes(r.parentD);
      const sumLv = levelOf(r.parentA) + levelOf(r.parentB) + levelOf(r.parentC) + levelOf(r.parentD);
      const gems = Math.max(8, Math.ceil(sumLv * 0.6)) + (first ? 8 : 0);
      return {
        ...r, ...job, kind: "hybrid", first, producing: job.startedAt !== null,
        hasCat: hasA, hasDog: hasB, hasA, hasB, hasC, hasD,
        coins: Math.ceil((a.coins + b.coins + c.coins + d.coins) * 2.5) + bonus.coins,
        points: countsForLevel ? Math.ceil((a.points + b.points + c.points + d.points) * 2.5) : 0,
        gems, countsForLevel
      };
    }
    if (r.triple) {
      const a = reward(levelOf(r.parentA)), b = reward(levelOf(r.parentB)), c = reward(levelOf(r.parentC));
      const merged = job.merged ?? [];
      const hasA = merged.includes(r.parentA) || s.cells.includes(r.parentA);
      const hasB = merged.includes(r.parentB) || s.cells.includes(r.parentB);
      const hasC = merged.includes(r.parentC) || s.cells.includes(r.parentC);
      const sumLv = levelOf(r.parentA) + levelOf(r.parentB) + levelOf(r.parentC);
      const gems = Math.max(5, Math.ceil(sumLv / 2)) + (first ? 5 : 0);
      return {
        ...r, ...job, kind: "hybrid", first, producing: job.startedAt !== null,
        hasCat: hasA, hasDog: hasB, hasA, hasB, hasC,
        coins: Math.ceil((a.coins + b.coins + c.coins) * 2) + bonus.coins,
        points: countsForLevel ? Math.ceil((a.points + b.points + c.points) * 2) : 0,
        gems, countsForLevel
      };
    }
    const a = reward(levelOf(r.parentA)), b = reward(levelOf(r.parentB));
    const hasA = s.cells.includes(r.parentA), hasB = s.cells.includes(r.parentB);
    return {
      ...r, ...job, kind: "hybrid", first, producing: job.startedAt !== null,
      hasCat: hasA, hasDog: hasB, hasA, hasB, gems: 0,
      coins: Math.ceil((a.coins + b.coins) * 1.5) + bonus.coins,
      points: job.normal ? xp : (countsForLevel ? Math.ceil((a.points + b.points) * 1.5) : 0),
      xp, countsForLevel
    };
  }

  function matchesHybrid(job, a, b) {
    if (job.startedAt !== null || job.merged) return false;
    const r = byId.get(job.id);
    if (r.triple || r.prismatic) {
      const need = parents(r);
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
    const unclaimed = (s.unclaimed ?? []).slice();
    if (!s.collection[order.id] && !unclaimed.includes(order.id)) unclaimed.push(order.id);
    const gemGifts = order.gems ? [gemChest] : [];
    const hKind = order.prismatic ? "prismatic" : order.triple ? "legendary" : order.item ? "combos" : "hybrids";
    const next = { ...s, [field]:null, collection, unclaimed, recentSheets:[order.sheet,...(s.recentSheets??[])].slice(0,4),
      lastSheet:{...s.lastSheet,[order.sheet]:Object.keys(collection).length},
      coins:s.coins+order.coins, points:orderPoints(s)+order.points,
      gifts: [...(s.gifts ?? []), ...gemGifts],
      stats: bumpStats(s, { coins: order.coins }, now),
      daily: bumpDailyMany(s, { orders: 1, specials: 1, coins: order.coins, [hKind]: 1 }, now),
      ...(job.normal ? {delivered:s.delivered.map((n,i)=>i===job.slot?n+1:n),
        reliefWait:Math.max(0,(s.reliefWait??0)-1),reliefSlot:null} : {}) };
    return advanceWave(next, order.xp ?? 1);
  }

  function validHybrids(s) {
    if (!s.collection || typeof s.collection !== "object" || Array.isArray(s.collection)) return false;
    const entries = Object.entries(s.collection);
    const pieceKnown = n => isCat(n) ? levelOf(n) <= s.discovered : isDog(n) ? levelOf(n) <= s.dogDiscovered : isMouse(n) ? levelOf(n) <= (s.mouseDiscovered ?? 0) : isRabbit(n) ? levelOf(n) <= (s.rabbitDiscovered ?? 0) : isCatItem(n) ? levelOf(n) <= (s.catItemDiscovered ?? 0) : isDogItem(n) ? levelOf(n) <= (s.dogItemDiscovered ?? 0) : isMouseItem(n) ? levelOf(n) <= (s.mouseItemDiscovered ?? 0) : isRabbitItem(n) ? levelOf(n) <= (s.rabbitItemDiscovered ?? 0) : false;
    const known = r => r && parents(r).every(pieceKnown);
    if (!entries.every(([id, n]) => known(byId.get(id)) && counter(n) && n > 0) || !counter(hybridCount(s))) return false;
    const job = s.hybrid;
    if (job === null) return true;
    const r = byId.get(job?.id);
    if (!r || !counter(job.slot) || job.slot > 3 || typeof job.orderId!=="string" ||
        !job.orderId.startsWith(r.id+"-") || (job.seconds!=null && !counter(job.seconds))) return false;
    if (job.merged && (!(r.triple || r.prismatic) || !Array.isArray(job.merged) ||
        job.merged.length < 2 || job.merged.length >= parents(r).length ||
        new Set(job.merged).size !== job.merged.length || !job.merged.every(n=>parents(r).includes(n)) ||
        !s.cells.some((n,i)=>!n && position(s,i)===job.pos))) return false;
    if (job.startedAt === null) return job.endsAt === null;
    return known(r) && counter(job.startedAt) && counter(job.endsAt) && job.endsAt >= job.startedAt;
  }
  const baseSlots = 3;
  const newOrders = () => ({ level: 1, coins: 100, points: 0, delivered: Array(baseSlots).fill(0), waveDone: [], hybridWaveDone: [] });
  const newDogs = () => ({ dogDiscovered: 0, dogBasket: null, mouseDiscovered: 0, mouseBasket: null, rabbitDiscovered: 0, rabbitBasket: null, catItemDiscovered: 0, dogItemDiscovered: 0, mouseItemDiscovered: 0, rabbitItemDiscovered: 0, rotations: Array(baseSlots).fill(0) });
  const counter = n => Number.isSafeInteger(n) && n >= 0;
  const validIndex = i => Number.isInteger(i) && i >= 0 && i <= size;
  // Tüm tahta çevresine dağınık 22 kilitli kare (içte kolay Lv.2/Lv.5, köşelerde Lv.8).
  const defaultLocked = {
    0: 8, 1: 22, 5: 25, 6: 18,
    7: -5, 9: 2, 13: 32,
    20: 82,
    21: 42, 27: -2,
    35: 92, 41: 45,
    42: 35, 48: 15,
    49: 5, 50: 12, 54: 83, 55: 38,
    56: -8, 57: 48, 61: 93, 62: 28
  };
  const guideLevels={combo:2,garden:3,quest:4,storage:5,shop:6,dog:8,hybrid:9,mouse:18,legend:20,rabbit:30,prismatic:45,upgrader:2};
  function pastGuides(level) {
    const t={step:99,done:true,queue:[],page:0};
    for(const [id,min] of Object.entries({...guideLevels,comboCelebrate:2,upgraderCelebrate:2,dogPaw:8,hybridProd:9,legendCelebrate:20}))
      if(level>=min)t[id+"Done"]=true;
    return t;
  }
  const initial = (now = Date.now()) => {
    const cells = Array(size).fill(0);
    // Kedi sepeti ortada (pos 31), iki Uykucu yanında (pos 30, 32), 1 Yün Yumağı üstünde (pos 24), Kasaba alt sırada.
    cells[30] = cells[31] = 1;
    cells[24] = 21;
    return fillOrders({ version: 5, cells, basket: 31, discovered: 1, sound: true,
      energy: economy.startEnergy, nextEnergyAt: economy.startEnergy >= maxEnergy ? null : now + rechargeMs,
      gems: startGems, locked: { ...defaultLocked }, gifts: [], unclaimed: [], claimedCollections: [], basketLevels: { cat: 1, dog: 1, mouse: 1, rabbit: 1 }, loginBonus: { day: 0, lastDay: "" }, storage: [], storageCap: 3, town: emptyTown(), residents: {}, townJob: null, townScroll: 0, hybrid: null, collection: {},
      tutorial: { step: 0, done: false, queue: [], page: 0 },
      ...newOrders(), ...newDogs(), catItemDiscovered: 1 });
  };

  function parse(raw) {
    try {
      const s = JSON.parse(raw);
      if (![1, 2, 3, 4, 5].includes(s?.version) || !Array.isArray(s.cells) ||
          !Number.isInteger(s.discovered) || s.discovered < 1 || s.discovered > catMax ||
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
            !s.floors.every(n => Number.isInteger(n) && n >= 1 && n <= 9)) return null;
        if (s.floors.length > baseSlots) s.floors = s.floors.slice(0, baseSlots);
      }
      if (s.hybrid && s.hybrid.slot >= baseSlots) s.hybrid = { ...s.hybrid, slot: baseSlots };
      if (s.second && s.second.slot >= baseSlots) s.second = { ...s.second, slot: baseSlots + 1 };
      if (s.third && s.third.slot >= baseSlots) s.third = { ...s.third, slot: baseSlots + 2 };
      if (s.mouseDiscovered === undefined) s.mouseDiscovered = 0;
      if (s.mouseBasket === undefined) s.mouseBasket = null;
      if (s.rabbitDiscovered === undefined) s.rabbitDiscovered = 0;
      if (s.rabbitBasket === undefined) s.rabbitBasket = null;
      if (s.catItemDiscovered === undefined) s.catItemDiscovered = 0;
      if (s.dogItemDiscovered === undefined) s.dogItemDiscovered = 0;
      if (s.mouseItemDiscovered === undefined) s.mouseItemDiscovered = 0;
      if (s.rabbitItemDiscovered === undefined) s.rabbitItemDiscovered = 0;
      if (!counter(s.dogDiscovered) || s.dogDiscovered > dogMax ||
          !counter(s.mouseDiscovered) || s.mouseDiscovered > mouseMax ||
          !counter(s.rabbitDiscovered) || s.rabbitDiscovered > rabbitMax ||
          !counter(s.catItemDiscovered) || s.catItemDiscovered > max ||
          !counter(s.dogItemDiscovered) || s.dogItemDiscovered > max ||
          !counter(s.mouseItemDiscovered) || s.mouseItemDiscovered > max ||
          !counter(s.rabbitItemDiscovered) || s.rabbitItemDiscovered > max ||
          !s.cells.every(n => Number.isInteger(n) && (n === 0 || isGem(n) || n === gemChest || isEnergy(n) || n === energyChest || n === townHall || n === storageBox || n === basketUpgrader || (n < 0 && -n <= s.dogDiscovered) || (isCat(n) && levelOf(n) <= s.discovered) || (isMouse(n) && levelOf(n) <= s.mouseDiscovered) || (isRabbit(n) && levelOf(n) <= s.rabbitDiscovered) || (isCatItem(n) && n - 20 <= s.catItemDiscovered) || (isDogItem(n) && n - 30 <= s.dogItemDiscovered) || (isMouseItem(n) && n - 40 <= s.mouseItemDiscovered) || (isRabbitItem(n) && n - 120 <= s.rabbitItemDiscovered))) ||
          !Array.isArray(s.rotations) || s.rotations.length !== s.delivered.length ||
          !s.rotations.every((n, i) => counter(n) && n <= s.delivered[i])) return null;
      if (!dogsUnlocked(s) && (s.dogDiscovered || s.rotations.some(Boolean) || s.dogBasket !== null)) return null;
      if (!validIndex(s.basket)) delete s.basket;
      const basketCount = 1 + Number(s.dogBasket !== null) + Number(s.mouseBasket !== null) + Number(s.rabbitBasket !== null);
      if (s.dogBasket === null && s.mouseBasket === null && s.rabbitBasket === null) {
        if (![size, size + 1].includes(s.cells.length)) return null;
      } else if (s.cells.length !== size + 1 - basketCount) return null;
      // Son hayvan teslim edildiğinde boş bir tahta da geçerli bir kayıttır.
      if (s.bubble) {
        const b=s.bubble;
        delete s.bubble;
        if (bubbleAnimal(b.animal) && Number.isSafeInteger(b.endsAt) && b.endsAt>0 &&
            !s.locked?.[b.pos] && s.cells.some((v,i)=>!v && position(s,i)===b.pos && !working(s,i))) s.bubble=b;
      }
      if (!validHybrids(s)) return null;
      for (const [key, offset] of [["second", 1], ["third", 2], ["normal0", -3], ["normal1", -2], ["normal2", -1]]) {
        const extra = s[key];
        if (!extra) continue;
        const others = allJobFields.filter(k => k !== key).map(k => s[k]).filter(Boolean);
        if (extra.slot !== baseSlots + offset || (key.startsWith("normal") && (extra.normal!==true || !Number.isInteger(extra.xp) || extra.xp<0 || extra.xp>2)) || others.some(o => o.id === extra.id) ||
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
      if (!s.cells.some(Boolean) && !s.delivered.some(Boolean) && !jobs(s).some(j=>j.endsAt || j.merged) && !hybridCount(s)) return null;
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
      else if (!Array.isArray(s.gifts) || !s.gifts.every(n => n === "dogBasket" || n === "mouseBasket" || n === "rabbitBasket" || n === gemChest || isGem(n) || n === energyChest || isEnergy(n) || n === storageBox || n === basketUpgrader || (Number.isInteger(n) && n !== 0 && levelOf(n) <= maxLevelOf(n)))) return null;
      if (s.unclaimed === undefined) s.unclaimed = [];
      else if (!Array.isArray(s.unclaimed) || !s.unclaimed.every(k => typeof k === "string")) return null;
      if (s.claimedCollections === undefined) s.claimedCollections = [];
      else if (!Array.isArray(s.claimedCollections) || !s.claimedCollections.every(k => typeof k === "string")) return null;
      if (s.claimedRoad === undefined) s.claimedRoad = [];
      else if (!Array.isArray(s.claimedRoad) || !s.claimedRoad.every(n => Number.isInteger(n) && n > 0)) return null;
      if (s.claimedAchievements === undefined) s.claimedAchievements = [];
      else if (!Array.isArray(s.claimedAchievements) || !s.claimedAchievements.every(k => typeof k === "string")) return null;
      if (s.stats !== undefined && (typeof s.stats !== "object" || s.stats === null || Array.isArray(s.stats))) return null;
      if (s.profile !== undefined && (typeof s.profile !== "object" || s.profile === null || Array.isArray(s.profile))) return null;
      if (!s.tutorial || typeof s.tutorial!=="object" || Array.isArray(s.tutorial)) s.tutorial=pastGuides(s.level);
      const t=s.tutorial;
      if (!Array.isArray(t.queue)) {
        if(t.done || !Number.isInteger(t.step)) Object.assign(t,pastGuides(s.level));
        else {t.queue=[];t.page=0;}
      }
      if(!Number.isInteger(t.step) || t.step<0 || t.step>8) {t.step=99;t.done=true;}
      if(!Number.isInteger(t.page) || t.page<0 || t.page>4)t.page=0;
      const known=new Set([...Object.keys(guideLevels),"comboCelebrate","hybridProd","legendCelebrate","prismaticCelebrate","upgraderCelebrate"]);
      t.queue=[...new Set(t.queue.filter(k=>known.has(k)&&!t[k+"Done"]))];
      if (s.dailyShop !== undefined && (typeof s.dailyShop !== "object" || s.dailyShop === null || Array.isArray(s.dailyShop))) return null;
      if (s.basketLevels === undefined) s.basketLevels = { cat: 1, dog: 1, mouse: 1, rabbit: 1 };
      else if (!s.basketLevels || typeof s.basketLevels !== "object") return null;
      else {
        for (const k of ["cat", "dog", "mouse", "rabbit"]) {
          const lv = s.basketLevels[k] ?? 1;
          if (!Number.isInteger(lv) || lv < 1 || lv > 10) return null;
          s.basketLevels[k] = lv;
        }
      }
      if (s.loginBonus === undefined) s.loginBonus = { day: 0, lastDay: "" };
      else if (!s.loginBonus || typeof s.loginBonus !== "object" ||
          !Number.isInteger(s.loginBonus.day) || s.loginBonus.day < 0 || s.loginBonus.day > 6 ||
          typeof s.loginBonus.lastDay !== "string") return null;
      if (s.storage === undefined) s.storage = [];
      else if (!Array.isArray(s.storage) || !s.storage.every(n => Number.isInteger(n) && n !== 0 && levelOf(n) <= maxLevelOf(n))) return null;
      if (s.storageCap === undefined) s.storageCap = 3;
      else if (!Number.isInteger(s.storageCap) || s.storageCap < 3 || s.storageCap > maxStorage) return null;
      if (s.town === undefined) s.town = emptyTown();
      else if (Array.isArray(s.town) && (s.town.length === 5 || s.town.length === 81) && s.town.every(n => Number.isInteger(n) && n >= 0 && n <= 5)) {
        if (s.town.length === 5) s.town = [...s.town, ...Array(76).fill(0)];
      } else return null;
      restoreTown(s);
      if (s.townScroll === undefined || !Number.isFinite(s.townScroll) || s.townScroll < 0) s.townScroll = 0;
      if (s.paws!=null && !counter(s.paws)) return null;
      if (!Array.isArray(s.recentSheets)) s.recentSheets=[];
      if (!Array.isArray(s.waveDone) || !Array.isArray(s.hybridWaveDone)) return null;
      return fillOrders(reserveBasket({...s,orderStamp:null}));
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
    if (rabbitsUnlocked(s) && s.rabbitBasket === null && !(s.gifts ?? []).includes("rabbitBasket")) {
      s = { ...s, gifts: ["rabbitBasket", ...(s.gifts ?? [])] };
    }
    if (storageUnlocked(s) && !s.cells.includes(storageBox) && !(s.gifts ?? []).includes(storageBox)) {
      s = { ...s, gifts: [storageBox, ...(s.gifts ?? [])] };
    }
    if (s.cells.includes(townHall)) {
      s = { ...s, cells: s.cells.map(n => n === townHall ? 0 : n) };
    }
    const earnedUpg = Math.min(36, Math.floor((s.level ?? 1) / 2));
    const bl = s.basketLevels ?? { cat: 1, dog: 1, mouse: 1, rabbit: 1 };
    const usedUpg = ((bl.cat ?? 1) - 1) + ((bl.dog ?? 1) - 1) + ((bl.mouse ?? 1) - 1) + ((bl.rabbit ?? 1) - 1);
    const onBoardUpg = s.cells.filter(n => n === basketUpgrader).length;
    const inGiftsUpg = (s.gifts ?? []).filter(n => n === basketUpgrader).length;
    const missingUpg = earnedUpg - (usedUpg + onBoardUpg + inGiftsUpg);
    if (missingUpg > 0) {
      s = { ...s, gifts: [...(s.gifts ?? []), ...Array(missingUpg).fill(basketUpgrader)] };
    }
    return s;
  }

  // cells sepetleri içermez. Görsel sırada tüm açık sepetleri sırayla atla.
  function basketPositions(s) {
    return [s.basket ?? size, s.dogBasket, s.mouseBasket, s.rabbitBasket].filter(p => p !== null && p !== undefined).sort((a, b) => a - b);
  }
  function position(s, i) {
    if (s.cells.length > size) return i;
    for (const bp of basketPositions(s)) {
      if (i >= bp) i++;
    }
    return i;
  }

  // Sepetler taşındığında hücre dizisi kayar. Üretimi veya üçlü ara ürünü görünen kareye sabitle.
  const bubbleAt=(s,i)=>!!s.bubble && i>=0 && i<s.cells.length && position(s,i)===s.bubble.pos;
  const bubblePrice=n=>economy.bubble.prices[levelOf(n)];
  const bubbleAnimal=n=>basics.includes(n) && !isItem(n) && levelOf(n)>=2;
  // move() ayrıca hamle önizlemelerinde çağrılır. Kurayı yalnızca gerçek hamlede yap.
  function offerBubble(before,next,from,to,now=Date.now()) {
    if (next.bubble || before.level<3 || !before.tutorial?.done || before.cells.length!==next.cells.length) return next;
    const a=before.cells[from], n=next.cells[to];
    if (!bubbleAnimal(n) || a!==(before.cells[to] || lockedAt(before,to)) ||
        n!==nextPiece(a) || next.cells[from]!==0) return next;
    if (!next.cells.some((v,i)=>i!==from && !v && !lockedAt(next,i) && !working(next,i)) ||
        Math.random()>=economy.bubble.chance) return next;
    return {...next,bubble:{animal:n,pos:position(next,from),endsAt:now+economy.bubble.lifetime}};
  }
  function resolveBubble(s,action,now=Date.now()) {
    const b=s.bubble;
    if (!b) return null;
    if (action==="buy") {
      const price=bubblePrice(b.animal), i=s.cells.findIndex((_,i)=>bubbleAt(s,i));
      if (now>=b.endsAt || i<0 || s.cells[i] || lockedAt(s,i) || s.gems<price) return null;
      const cells=s.cells.slice();
      cells[i]=b.animal;
      return {...s,cells,gems:s.gems-price,bubble:null};
    }
    if (action!=="pop" && !(action==="expire" && now>=b.endsAt)) return null;
    const coins=economy.bubble.coins;
    return {...s,bubble:null,coins:s.coins+coins,stats:bumpStats(s,{coins},now),daily:bumpDaily(s,"coins",now,coins)};
  }
  function working(s,i) {
    if (bubbleAt(s,i)) return true;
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
  function freeSlot(s, kind = null) {
    if (kind === null) return s.cells.findIndex((n, i) => !n && !working(s, i) && !lockedAt(s, i));
    const bPos = kind === "rabbit" ? s.rabbitBasket
      : kind === "mouse" ? s.mouseBasket
      : (kind === true || kind === "dog") ? s.dogBasket
      : (s.basket ?? size);
    if (bPos === null || bPos === undefined) return s.cells.findIndex((n, i) => !n && !working(s, i) && !lockedAt(s, i));
    const br = Math.floor(bPos / 7), bc = bPos % 7;
    let best = -1, bestDist = Infinity;
    for (let i = 0; i < s.cells.length; i++) {
      if (s.cells[i] || working(s, i) || lockedAt(s, i)) continue;
      const p = position(s, i);
      const r = Math.floor(p / 7), c = p % 7;
      const d = (r - br) * (r - br) + (c - bc) * (c - bc);
      if (d < bestDist) { bestDist = d; best = i; if (d === 1) break; }
    }
    return best;
  }
  function moveBasket(s, to, kind = false) {
    if (s.cells.length > size || s.cells[to] !== 0 || working(s,to) || lockedAt(s,to) || !validIndex(to)) return null;
    const key = kind === "rabbit" ? "rabbitBasket" : kind === "mouse" ? "mouseBasket" : (kind === true || kind === "dog") ? "dogBasket" : "basket";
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
    const prefix = animal < 0 ? "d" : isRabbitItem(animal) ? "v" : isRabbit(animal) ? "r" : isMouseItem(animal) ? "f" : isDogItem(animal) ? "k" : isCatItem(animal) ? "i" : isMouse(animal) ? "m" : "c";
    const album = animal < 0 ? "dogDiscovered" : isRabbitItem(animal) ? "rabbitItemDiscovered" : isRabbit(animal) ? "rabbitDiscovered" : isMouseItem(animal) ? "mouseItemDiscovered" : isDogItem(animal) ? "dogItemDiscovered" : isCatItem(animal) ? "catItemDiscovered" : isMouse(animal) ? "mouseDiscovered" : "discovered";
    if (lv <= (s[album] ?? 0)) return {};
    const unclaimed = (s.unclaimed ?? []).slice();
    for (let n = (s[album] ?? 0) + 1; n <= lv; n++) {
      const k = prefix + n;
      if (!unclaimed.includes(k)) unclaimed.push(k);
    }
    return { [album]: lv, unclaimed };
  }

  function discoveryTab(key) {
    if (key.startsWith("cdmr_")) return "prismatic";
    if (/^(triple|cdr|cmr|dmr)_/.test(key)) return "legendary";
    if (/^(ci|di|mi|ri)_/.test(key)) return "combos";
    if (/^(hybrid|cm|dm|cr|dr|mr)_/.test(key)) return "hybrids";
    return {c:"cats", d:"dogs", m:"mice", r:"rabbits", i:"catItems", k:"catItems", f:"catItems", v:"catItems"}[key[0]];
  }

  function discoveryEnergy(key) {
    const tab = discoveryTab(key);
    return economy.discoveryEnergy[tab] ?? economy.discoveryEnergy.normal;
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
    if (bubbleAt(s,from)) {
      if (s.cells[to] || lockedAt(s,to) || working(s,to)) return null;
      return { ...s, bubble: { ...s.bubble, pos: position(s,to) } };
    }
    const a = s.cells[from], b = s.cells[to];
    if (a === basketUpgrader || a === storageBox || a === townHall || a === energyChest || a === gemChest) {
      if (b !== 0 || lockedAt(s, to) || working(s, to)) return null;
      const cells = s.cells.slice();
      cells[to] = a;
      cells[from] = 0;
      return { ...s, cells };
    }
    if (isGem(a)) {
      const lockG = lockedAt(s, to);
      if (lockG) {
        if (!lockedVisible(s, to) || a !== lockG || a >= gemMax) return null;
        const cells = s.cells.slice();
        cells[to] = a + 1;
        cells[from] = 0;
        const locked = { ...s.locked };
        delete locked[position(s, to)];
        const d = ensureDaily(s, now);
        return { ...s, cells, locked, daily: { ...d, merges: (d.merges ?? 0) + 1, specials: (d.specials ?? 0) + 1 } };
      }
      if (working(s, to)) return null;
      if (b === 0) {
        const cells = s.cells.slice();
        cells[to] = a;
        cells[from] = 0;
        return { ...s, cells };
      }
      if (b === a && a < gemMax) {
        const cells = s.cells.slice();
        cells[to] = a + 1;
        cells[from] = 0;
        return { ...s, cells, daily: bumpDaily(s, "merges", now) };
      }
      return null;
    }
    if (isEnergy(a)) {
      const lockE = lockedAt(s, to);
      if (lockE) {
        if (!lockedVisible(s, to) || lockE !== a || a >= energyMax) return null;
        const cells = s.cells.slice();
        cells[to] = a + 1;
        cells[from] = 0;
        const locked = { ...s.locked };
        delete locked[position(s, to)];
        return { ...s, cells, locked, daily: { ...bumpDaily(s, "merges", now), specials: (ensureDaily(s, now).specials ?? 0) + 1 } };
      }
      if (working(s, to)) return null;
      if (b === 0) {
        const cells = s.cells.slice();
        cells[to] = a;
        cells[from] = 0;
        return { ...s, cells };
      }
      if (b === a && a < energyMax) {
        const cells = s.cells.slice();
        cells[to] = a + 1;
        cells[from] = 0;
        return { ...s, cells, daily: bumpDaily(s, "merges", now) };
      }
      return null;
    }
    if (b === storageBox) {
      if (!a || working(s, from)) return null;
      return storeAnimal(s, from);
    }
    // Üçlü efsanevi veya dörtlü prizmatik ara ürününün üstüne sıradaki doğru hayvan sürüklenince ilerler.
    const waitingJob = jobs(s).find(j => j.merged && j.startedAt === null && position(s, to) === j.pos);
    if (waitingJob) {
      if (!a || working(s, from)) return null;
      const r = byId.get(waitingJob.id);
      const missing = parents(r).filter(p => !waitingJob.merged.includes(p));
      if (!missing.includes(a)) return null;
      const cells = s.cells.slice();
      cells[from] = 0;
      if (missing.length > 1) {
        const updated = { ...waitingJob, merged: [...waitingJob.merged, a] };
        return { ...s, cells, [fieldOf(s, waitingJob)]: updated };
      }
      const endsAt = now + (waitingJob.seconds ?? r.seconds) * 1000;
      const updated = { ...waitingJob, startedAt: now, endsAt };
      delete updated.merged;
      return { ...s, cells, [fieldOf(s, waitingJob)]: updated };
    }
    if (working(s, to)) return null;
    // Kilitli kareye yalnızca aynı tür ve seviyedeki hayvan bırakılabilir; doğrudan birleşir ve kilidi açar.
    const lock = lockedAt(s, to);
    if (lock) {
      if (!lockedVisible(s, to) || working(s, from) || !a || a !== lock || levelOf(a) === maxLevelOf(a)) return null;
      const cells = s.cells.slice();
      cells[from] = 0;
      cells[to] = nextPiece(a);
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
    const spCode = n => n < 0 ? 1 : isRabbitItem(n) ? 7 : isRabbit(n) ? 6 : isMouseItem(n) ? 5 : isDogItem(n) ? 4 : isCatItem(n) ? 3 : isMouse(n) ? 2 : n > 0 ? 0 : -1;
    const spA = spCode(a), spB = spCode(b);
    if (spA >= 0 && spB >= 0 && spA !== spB) {
      const job = jobs(s).find(j=>matchesHybrid(j,a,b));
      if (!job) return null;
      const r = byId.get(job.id);
      const cells = s.cells.slice();
      cells[from] = cells[to] = 0;
      if (r.triple || r.prismatic) {
        return { ...s, cells, [fieldOf(s, job)]: { ...job, pos: position(s, to), merged: [a, b] } };
      }
      const endsAt = now + (job.seconds ?? r.seconds) * 1000;
      const started = { ...s, cells, [fieldOf(s, job)]: { ...job, pos: position(s,to), startedAt: now, endsAt } };
      return r.item ? finishHybrid(started,now,job.slot) : started;
    }
    if (!a || (b && (a !== b || levelOf(a) === maxLevelOf(a)))) return null;
    const cells = s.cells.slice();
    cells[from] = 0;
    cells[to] = b ? nextPiece(a) : a;
    const merged = cells[to];
    return reserveBasket({ ...s, cells, ...markDiscovered(s, merged),
      ...(b ? { daily: bumpDailyMany(s, { merges: 1, ...(isItem(merged) ? {} : { ["lv" + levelOf(merged)]: 1 }) }, now) } : {}) });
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
  const basketOdds = [
    null,
    [100],
    [92, 8],
    [85, 13, 2],
    [78, 17, 5],
    [70, 21, 7, 2],
    [63, 24, 9, 3, 1],
    [56, 26, 12, 4, 2],
    [50, 27, 14, 6, 2, 1],
    [44, 28, 16, 7, 3, 2],
    [38, 28, 18, 9, 4, 3]
  ];

  function upgradeBasket(s, kind) {
    if (!["cat", "dog", "mouse", "rabbit"].includes(kind)) return null;
    if (kind === "dog" && !dogsUnlocked(s)) return null;
    if (kind === "mouse" && !miceUnlocked(s)) return null;
    if (kind === "rabbit" && !rabbitsUnlocked(s)) return null;
    const levels = { cat: 1, dog: 1, mouse: 1, rabbit: 1, ...(s.basketLevels ?? {}) };
    const lv = levels[kind];
    if (lv >= 10) return null;
    const cost = basketUpgradeCosts[lv];
    if (s.coins < cost) return null;
    levels[kind] = lv + 1;
    return { ...s, coins: s.coins - cost, basketLevels: levels };
  }

  function spawn(s, now = Date.now(), kind = false) {
    const rabbit = kind === "rabbit", mouse = kind === "mouse", dog = kind === true || kind === "dog";
    if (dog && (!dogsUnlocked(s) || s.dogBasket === null)) return null;
    if (mouse && (!miceUnlocked(s) || s.mouseBasket === null)) return null;
    if (rabbit && (!rabbitsUnlocked(s) || s.rabbitBasket === null)) return null;
    const slot = freeSlot(s, kind);
    if (slot === -1) return null;
    const ready = recharge(s, now);
    if (ready.energy === 0) return null;
    const k = rabbit ? "rabbit" : mouse ? "mouse" : dog ? "dog" : "cat";
    const lv = ready.basketLevels?.[k] ?? 1;
    const odds = basketOdds[lv] ?? [100];
    const roll = Math.random() * 100;
    let tier = 1, acc = 0;
    for (let idx = 0; idx < odds.length; idx++) {
      acc += odds[idx];
      if (roll < acc) { tier = idx + 1; break; }
    }
    const itemDrop = Math.random() < 0.30;
    const catItemDrop = !dog && !mouse && !rabbit && itemDrop;
    const dogItemDrop = dog && itemDrop;
    const mouseItemDrop = mouse && itemDrop;
    const rabbitItemDrop = rabbit && itemDrop;
    const disc = rabbitItemDrop ? (ready.rabbitDiscovered ?? 1) : mouseItemDrop ? (ready.mouseDiscovered ?? 1) : dogItemDrop ? (ready.dogDiscovered ?? 1) : catItemDrop ? (ready.discovered ?? 1) : rabbit ? (ready.rabbitDiscovered ?? 0) : mouse ? (ready.mouseDiscovered ?? 0) : dog ? (ready.dogDiscovered ?? 0) : (ready.discovered ?? 1);
    tier = Math.min(tier, Math.max(1, disc));
    const cells = s.cells.slice();
    const born = rabbitItemDrop ? 120 + tier : mouseItemDrop ? 40 + tier : dogItemDrop ? 30 + tier : catItemDrop ? 20 + tier : rabbit ? 100 + tier : mouse ? 10 + tier : dog ? -tier : tier;
    cells[slot] = born;
    const energy = ready.energy - 1;
    const spField = itemDrop ? "spawnItem" : rabbit ? "spawnRabbit" : mouse ? "spawnMouse" : dog ? "spawnDog" : "spawnCat";
    return { ...ready, cells, ...((dog || mouse || rabbit || itemDrop) ? markDiscovered(ready, born) : {}),
      daily: bumpDailyMany(ready, { energy: 1, [spField]: 1 }, now),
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

  function order(s, slot) {
    const job = jobs(s).find(j=>j.slot===slot);
    if (job) return hybridOrder(s,job);
    const animal = s.pinnedOrders?.[slot];
    if (!animal || !Number.isInteger(slot) || slot>=baseSlots) return null;
    const level=levelOf(animal), amount=s.pinnedAmounts?.[slot]??1;
    const available=s.cells.filter(n=>n===animal).length;
    const relief=s.reliefSlot===slot;
    const saved=s.pinnedRewards?.[slot];
    const valid=saved && saved.animal===animal && saved.amount===amount &&
      Number.isSafeInteger(saved.coins) && saved.coins>=0 && Number.isSafeInteger(saved.points) && saved.points>=0 &&
      Number.isInteger(saved.xp) && saved.xp>=0 && saved.xp<=2;
    const payout=valid ? saved : {...reward(level,amount),xp:1};
    const coins=valid ? payout.coins : relief ? Math.round(payout.coins*.7) : payout.coins;
    return {slot, relief, serial:s.delivered[slot], animal, level, amount, available,
      ready:available>=amount, opensRecipe:!!s.queuedRecipe && parents(byId.get(s.queuedRecipe)).includes(animal),
      coins, points:payout.points, xp:payout.xp, countsForLevel:payout.xp>0};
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
      while (delivered.length < baseSlots) { delivered.push(0); rotations.push(0); }
    }
    delivered[slot]++;
    const pinnedOrders = Array.isArray(s.pinnedOrders) ? s.pinnedOrders.slice() : Array(baseSlots).fill(null);
    pinnedOrders[slot] = null;
    const pinnedRewards = Array.isArray(s.pinnedRewards) ? s.pinnedRewards.slice() : Array(baseSlots).fill(null);
    pinnedRewards[slot] = null;
    const next = { ...s, cells, delivered, rotations, lastNormal:current.animal, pinnedOrders, pinnedRewards,
      reliefSlot:current.relief ? null : s.reliefSlot,
      reliefWait:current.relief ? 3 : Math.max(0,(s.reliefWait??0)-1),
      coins: s.coins + current.coins, points: orderPoints(s) + current.points,
      stats: bumpStats(s, { coins: current.coins }),
      daily: bumpDailyMany(s, { orders: 1, coins: current.coins }) };
    if (dogsUnlocked(next)) next.rotations[slot]++;
    return advanceWave(reserveBasket(next), current.xp);
  }

  function skipCost(job, now = Date.now()) {
    if (!job || job.startedAt === null || job.endsAt <= now) return 0;
    return Math.max(1, Math.ceil((job.endsAt - now) / 60000));
  }

  function skipHybrid(s, slot, now = Date.now()) {
    const field = allJobFields.find(k => s[k]?.slot === slot);
    if (!field) return null;
    const job = s[field];
    if (!job || job.startedAt === null || job.endsAt <= now) return null;
    const cost = skipCost(job, now);
    if ((s.gems ?? 0) < cost) return null;
    return { ...s, gems: s.gems - cost, [field]: { ...job, endsAt: now } };
  }

  function pair(s) {
    const first = new Map();
    for (const [i,n] of s.cells.entries()) {
      if (!n) continue;
      if (first.has(n) && move(s, first.get(n), i)) return [first.get(n),i];
      first.set(n,i);
    }
    for (const job of jobs(s)) {
      if (job.startedAt!==null) continue;
      const r = byId.get(job.id);
      if (job.merged) {
        const dst = s.cells.findIndex((_, i) => position(s, i) === job.pos);
        if (dst >= 0) {
          for (const p of parents(r).filter(n => !job.merged.includes(n))) {
            const src = s.cells.indexOf(p);
            if (src >= 0 && move(s, src, dst)) return [src, dst];
          }
        }
        continue;
      }
      const indices=parents(r).map(n=>s.cells.indexOf(n)).filter(i=>i>=0);
      if (indices.length>=2 && move(s,indices[0],indices[1])) return indices.slice(0,2);
    }
    return null;
  }

  function spaceCandidate(s) {
    if (freeSlot(s)>=0 || pair(s)) return null;
    const wanted=new Set([...(s.pinnedOrders??[]),...jobs(s).flatMap(j=>parents(byId.get(j.id)))]);
    const cost=n=>units(n)+(wanted.has(n)?1000:0);
    return s.cells.filter(n=>basics.includes(n)).sort((a,b)=>cost(a)-cost(b))[0]??null;
  }

  function openEnergyChest(s, at) {
    if (!validIndex(at) || at >= s.cells.length || s.cells[at] !== energyChest) return null;
    const slot = freeSlot(s);
    if (slot === -1) return null;
    const pos = position(s, at);
    const charges = { ...(s.chestCharges ?? {}) };
    const left = charges[pos] ?? (economy.chestMinDrops + Math.floor(Math.random() * (economy.chestMaxDrops - economy.chestMinDrops + 1)));
    const cells = s.cells.slice();
    cells[slot] = Math.random() < economy.chestLv2Chance ? 92 : 91;
    if (left <= 1) {
      cells[at] = 0;
      delete charges[pos];
    } else {
      charges[pos] = left - 1;
    }
    return { state: { ...s, cells, chestCharges: charges }, placed: [slot], left: left - 1 };
  }

  function collectEnergyItem(s, at, now = Date.now()) {
    if (!validIndex(at) || at >= s.cells.length) return null;
    const item = s.cells[at];
    if (!isEnergy(item)) return null;
    const gain = energyValues[item] ?? 2;
    const ready = recharge(s, now);
    const cells = ready.cells.slice();
    cells[at] = 0;
    const energy = ready.energy + gain;
    return { state: { ...ready, cells, energy, nextEnergyAt: energy >= maxEnergy ? null : ready.nextEnergyAt }, gain };
  }

  function openGemChest(s, at) {
    if (!validIndex(at) || at >= s.cells.length || s.cells[at] !== gemChest) return null;
    const slot = freeSlot(s);
    if (slot === -1) return null;
    const pos = position(s, at);
    const charges = { ...(s.chestCharges ?? {}) };
    const left = charges[pos] ?? (economy.chestMinDrops + Math.floor(Math.random() * (economy.chestMaxDrops - economy.chestMinDrops + 1)));
    const cells = s.cells.slice();
    cells[slot] = Math.random() < economy.chestLv2Chance ? 82 : 81;
    if (left <= 1) {
      cells[at] = 0;
      delete charges[pos];
    } else {
      charges[pos] = left - 1;
    }
    return { state: { ...s, cells, chestCharges: charges }, placed: [slot], left: left - 1 };
  }

  function collectGemItem(s, at) {
    if (!validIndex(at) || at >= s.cells.length) return null;
    const item = s.cells[at];
    if (!isGem(item)) return null;
    const gain = gemValues[item] ?? 2;
    const cells = s.cells.slice();
    cells[at] = 0;
    return { state: { ...s, cells, gems: (s.gems ?? 0) + gain }, gain };
  }

  function sortBoard(s) {
    const isFixed = n => n === townHall || n === storageBox || n === basketUpgrader || n === energyChest || isEnergy(n) || n === gemChest || isGem(n);
    const group = n => isRabbitItem(n) ? 7 : isMouseItem(n) ? 6 : isDogItem(n) ? 5 : isCatItem(n) ? 4 : isRabbit(n) ? 3 : isMouse(n) ? 2 : n < 0 ? 1 : 0;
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
    { day: 1, chests: 1, label: "1 Enerji Sandığı" },
    { day: 2, coins: 250, label: "250 Altın" },
    { day: 3, gemChests: 1, label: "1 Elmas Sandığı" },
    { day: 4, chests: 1, label: "1 Enerji Sandığı" },
    { day: 5, coins: 750, label: "750 Altın" },
    { day: 6, gemChests: 1, label: "1 Elmas Sandığı" },
    { day: 7, chests: 2, gemChests: 2, label: "2 Enerji + 2 Elmas Sandığı" }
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
    const nextDay = (st.day + 1) % loginRewards.length;
    const addGifts = [
      ...(reward.chests ? Array(reward.chests).fill(energyChest) : []),
      ...(reward.gemChests ? Array(reward.gemChests).fill(gemChest) : [])
    ];
    return {
      ...ready,
      coins: ready.coins + (reward.coins ?? 0),
      gems: (ready.gems ?? 0) + (reward.gems ?? 0),
      gifts: [...(ready.gifts ?? []), ...addGifts],
      loginBonus: { day: nextDay, lastDay: todayKey(now) }
    };
  }

  const todayKey = (now = Date.now()) => {
    const d = new Date(now);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  };
  function remainingRecipes(s, sheets) {
    const col = s.collection ?? {};
    let rem = 0;
    for (const r of allRecipesList) {
      if (sheets.includes(r.sheet) && !col[r.id]) rem++;
    }
    return rem;
  }
  const allRecipesList = [...recipes, ...catItemRecipes, ...dogItemRecipes, ...mouseItemRecipes, ...tripleRecipes];
  function buildDailyPools(s) {
    const lv = Math.max(1, s.level ?? 1);
    const scale = 1 + Math.min(2.5, (lv - 1) * 0.08);
    const rInt = (base, step = 1) => Math.max(1, Math.round((base * scale) / step) * step);
    const hasDog = dogsUnlocked(s) && s.dogBasket !== null;
    const hasMouse = miceUnlocked(s) && s.mouseBasket !== null;
    const hasRabbit = rabbitsUnlocked(s) && s.rabbitBasket !== null && s.rabbitBasket !== undefined;
    const hasPrismatic = prismaticUnlocked(s) && hasRabbit && hasMouse;
    const remCombo = remainingRecipes(s, ["ci", "di", "mi", ...(hasRabbit ? ["ri"] : [])]);
    const remHybrid = hasDog ? remainingRecipes(s, ["cd", "cm", "dm", ...(hasRabbit ? ["cr", "dr", "mr"] : [])]) : 0;
    const remLeg = hasMouse ? remainingRecipes(s, ["tr", ...(hasRabbit ? ["cdr", "cmr", "dmr"] : [])]) : 0;
    const remPrism = hasPrismatic ? remainingRecipes(s, ["cdmr"]) : 0;
    const targetLv = Math.min(max, Math.max(3, Math.min(6, s.discovered ?? 1)));
    return {
      easy: [
        { kind: "merges", field: "merges", diff: "easy", label: `${rInt(6)} birleştirme yap`, goal: rInt(6), reward: { gifts: [92] }, text: "Lv.2 Enerji" },
        { kind: "energy", field: "energy", diff: "easy", label: `${rInt(10, 5)} enerji harca`, goal: rInt(10, 5), reward: { coins: rInt(50, 10) }, text: `+${rInt(50, 10)} Altın` },
        { kind: "orders", field: "orders", diff: "easy", label: `${rInt(2)} sipariş teslim et`, goal: rInt(2), reward: { coins: rInt(60, 10) }, text: `+${rInt(60, 10)} Altın` },
        { kind: "spawnCat", field: "spawnCat", diff: "easy", label: `${rInt(5)} kedi üret`, goal: rInt(5), reward: { gifts: [92] }, text: "Lv.2 Enerji" },
        { kind: "spawnItem", field: "spawnItem", diff: "easy", label: `${rInt(3)} eşya üret`, goal: rInt(3), reward: { gifts: [82] }, text: "Lv.2 Elmas" },
        ...(hasDog ? [{ kind: "spawnDog", field: "spawnDog", diff: "easy", label: `${rInt(4)} köpek üret`, goal: rInt(4), reward: { coins: rInt(60, 10) }, text: `+${rInt(60, 10)} Altın` }] : []),
        ...(hasMouse ? [{ kind: "spawnMouse", field: "spawnMouse", diff: "easy", label: `${rInt(4)} fare üret`, goal: rInt(4), reward: { gifts: [82] }, text: "Lv.2 Elmas" }] : []),
        ...(hasRabbit ? [{ kind: "spawnRabbit", field: "spawnRabbit", diff: "easy", label: `${rInt(4)} tavşan üret`, goal: rInt(4), reward: { gifts: [92] }, text: "Lv.2 Enerji" }] : []),
        { kind: "coins", field: "coins", diff: "easy", label: `${rInt(60, 20)} altın kazan`, goal: rInt(60, 20), reward: { gifts: [92] }, text: "Lv.2 Enerji" }
      ],
      medium: [
        { kind: "merges", field: "merges", diff: "medium", label: `${rInt(16, 2)} birleştirme yap`, goal: rInt(16, 2), reward: { gifts: [93] }, text: "Lv.3 Enerji" },
        { kind: "energy", field: "energy", diff: "medium", label: `${rInt(25, 5)} enerji harca`, goal: rInt(25, 5), reward: { coins: rInt(120, 20) }, text: `+${rInt(120, 20)} Altın` },
        { kind: "orders", field: "orders", diff: "medium", label: `${rInt(5)} sipariş teslim et`, goal: rInt(5), reward: { coins: rInt(140, 20) }, text: `+${rInt(140, 20)} Altın` },
        { kind: "coins", field: "coins", diff: "medium", label: `${rInt(180, 20)} altın kazan`, goal: rInt(180, 20), reward: { gifts: [93] }, text: "Lv.3 Enerji" },
        { kind: "spawnItem", field: "spawnItem", diff: "medium", label: `${rInt(7)} eşya üret`, goal: rInt(7), reward: { gifts: [82] }, text: "Lv.2 Elmas" },
        { kind: "reachLevel", field: "lv" + targetLv, diff: "medium", label: `Lv.${targetLv} hayvan oluştur`, goal: 1, reward: { gifts: [93] }, text: "Lv.3 Enerji" },
        ...(remCombo > 0 ? [{ kind: "combos", field: "combos", diff: "medium", label: "1 pembe kombin teslim et", goal: 1, reward: { gemChests: 1 }, text: "1 Elmas Sandığı" }] : []),
        ...(remHybrid > 0 ? [{ kind: "hybrids", field: "hybrids", diff: "medium", label: "1 mor melez teslim et", goal: 1, reward: { gemChests: 1 }, text: "1 Elmas Sandığı" }] : [])
      ],
      hard: [
        { kind: "merges", field: "merges", diff: "hard", label: `${rInt(32, 5)} birleştirme yap`, goal: rInt(32, 5), reward: { chests: 1 }, text: "1 Enerji Sandığı" },
        { kind: "energy", field: "energy", diff: "hard", label: `${rInt(50, 10)} enerji harca`, goal: rInt(50, 10), reward: { chests: 1 }, text: "1 Enerji Sandığı" },
        { kind: "orders", field: "orders", diff: "hard", label: `${rInt(10)} sipariş teslim et`, goal: rInt(10), reward: { coins: rInt(280, 20) }, text: `+${rInt(280, 20)} Altın` },
        { kind: "coins", field: "coins", diff: "hard", label: `${rInt(400, 50)} altın kazan`, goal: rInt(400, 50), reward: { gemChests: 1 }, text: "1 Elmas Sandığı" },
        { kind: "spawnCat", field: "spawnCat", diff: "hard", label: `${rInt(18, 2)} kedi üret`, goal: rInt(18, 2), reward: { chests: 1 }, text: "1 Enerji Sandığı" },
        { kind: "spawnItem", field: "spawnItem", diff: "hard", label: `${rInt(12, 2)} eşya üret`, goal: rInt(12, 2), reward: { gemChests: 1 }, text: "1 Elmas Sandığı" },
        ...(remCombo >= 2 ? [{ kind: "combos", field: "combos", diff: "hard", label: "2 pembe kombin teslim et", goal: 2, reward: { gemChests: 1 }, text: "1 Elmas Sandığı" }] : []),
        ...(remHybrid >= 2 ? [{ kind: "hybrids", field: "hybrids", diff: "hard", label: "2 mor melez teslim et", goal: 2, reward: { gemChests: 1 }, text: "1 Elmas Sandığı" }] : []),
        ...(remLeg > 0 ? [{ kind: "legendary", field: "legendary", diff: "hard", label: "1 efsanevi teslim et", goal: 1, reward: { gemChests: 1 }, text: "1 Elmas Sandığı" }] : []),
        ...(remPrism > 0 ? [{ kind: "prismatic", field: "prismatic", diff: "hard", label: "1 prizmatik teslim et", goal: 1, reward: { gemChests: 1 }, text: "1 Elmas Sandığı" }] : [])
      ]
    };
  }
  function buildDailyQuests(s, now = Date.now()) {
    const lv = Math.max(1, s.level ?? 1);
    const dayStr = todayKey(now);
    let seed = lv * 31;
    for (let i = 0; i < dayStr.length; i++) seed = (seed * 33 + dayStr.charCodeAt(i)) >>> 0;
    const rand = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const shuffle = arr => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    const pools = buildDailyPools(s);
    const used = new Set();
    const pickFrom = (pool, count) => {
      const out = [];
      for (const q of shuffle(pool)) {
        if (used.has(q.kind)) continue;
        used.add(q.kind);
        out.push({ ...q, id: `${q.diff}_${q.kind}` });
        if (out.length === count) break;
      }
      return out;
    };
    return [...pickFrom(pools.easy, 3), ...pickFrom(pools.medium, 3), ...pickFrom(pools.hard, 2)];
  }
  function rerollDailyQuest(s, id, now = Date.now()) {
    const d = ensureDaily(s, now);
    if ((d.rerollUsed ?? 0) >= 1) return null;
    const quests = (d.quests ?? []).slice();
    const idx = quests.findIndex(x => x.id === id);
    if (idx < 0) return null;
    const cur = quests[idx];
    if (d.claimed.includes(cur.id) || (d[cur.field ?? cur.id] ?? 0) >= cur.goal) return null;
    const usedKinds = new Set(quests.map(x => x.kind));
    const usedIds = new Set(quests.map(x => x.id));
    const sameDiff = buildDailyPools(s)[cur.diff] ?? [];
    const strict = sameDiff.filter(x => !usedKinds.has(x.kind));
    const pool = strict.length ? strict : sameDiff.filter(x => !usedIds.has(`${x.diff}_${x.kind}`));
    if (!pool.length) return null;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    quests[idx] = { ...pick, id: `${pick.diff}_${pick.kind}` };
    return { ...s, daily: { ...d, quests, rerollUsed: (d.rerollUsed ?? 0) + 1 } };
  }
  const dailyMilestones = [
    { goal: 2, energy: scalePos(10, economy.dailyEnergyScale), ico: "energy" },
    { goal: 4, coins: 100, ico: "coin" },
    { goal: 6, gems: scalePos(5, economy.dailyGemScale), ico: "gem" },
    { goal: 8, gemChests: 1, ico: "gem" }
  ].map(m => ({
    ...m,
    label: m.energy ? `+${m.energy} Enerji` : m.coins ? `+${m.coins} Altın` : m.gems ? `+${m.gems} Elmas` : `${m.gemChests} Elmas Sandığı`
  }));
  const dailyQuests = [];
  function ensureDaily(s, now = Date.now()) {
    const day = todayKey(now);
    if (s.daily?.day === day && Array.isArray(s.daily.quests) && s.daily.quests.length === 8) return s.daily;
    return { day, merges: 0, orders: 0, specials: 0, energy: 0, coins: 0, spawnCat: 0, spawnDog: 0, spawnMouse: 0, spawnRabbit: 0, spawnItem: 0, combos: 0, hybrids: 0, legendary: 0, prismatic: 0, claimed: [], claimedMilestones: [], quests: buildDailyQuests(s, now) };
  }
  function claimDailyMilestone(s, goal, now = Date.now()) {
    const m = dailyMilestones.find(x => x.goal === goal);
    if (!m) return null;
    const d = ensureDaily(s, now);
    const done = d.claimed.length;
    const cm = d.claimedMilestones ?? [];
    if (done < m.goal || cm.includes(goal)) return null;
    const ready = recharge(s, now);
    const energy = ready.energy + (m.energy ?? 0);
    return {
      ...ready,
      energy,
      nextEnergyAt: energy >= maxEnergy ? null : ready.nextEnergyAt,
      coins: ready.coins + (m.coins ?? 0),
      gems: ready.gems + (m.gems ?? 0),
      gifts: [...(ready.gifts ?? []), ...(m.gemChests ? Array(m.gemChests).fill(gemChest) : [])],
      daily: { ...d, claimedMilestones: [...cm, goal] }
    };
  }
  function bumpDaily(s, field, now = Date.now(), amount = 1) {
    const d = ensureDaily(s, now);
    return { ...d, [field]: (d[field] ?? 0) + amount };
  }
  function bumpDailyMany(s, map, now = Date.now()) {
    const d = { ...ensureDaily(s, now) };
    for (const [k, v] of Object.entries(map)) if (v) d[k] = (d[k] ?? 0) + v;
    return d;
  }
  function claimDaily(s, id, now = Date.now()) {
    const d = ensureDaily(s, now);
    const q = (d.quests ?? []).find(x => x.id === id);
    if (!q) return null;
    if ((d[q.field ?? q.id] ?? 0) < q.goal || d.claimed.includes(id)) return null;
    const ready = recharge(s, now);
    const addGifts = [
      ...(q.reward.chests ? Array(q.reward.chests).fill(energyChest) : []),
      ...(q.reward.gemChests ? Array(q.reward.gemChests).fill(gemChest) : []),
      ...(q.reward.gifts ?? [])
    ];
    return {
      ...ready,
      coins: ready.coins + (q.reward.coins ?? 0),
      gems: ready.gems + (q.reward.gems ?? 0),
      gifts: [...(ready.gifts ?? []), ...addGifts],
      daily: { ...d, claimed: [...d.claimed, id] }
    };
  }

  const townRegions = [
    {id:0, name:"Pati Köyü", theme:"pati", art:0, places:[
      "Kedi Kafe","Köpek Parkı","Peynir Fırını","Çiçek Bahçesi","Melez Evi","Kırmızı Kulübe","Turkuaz Ev","Meyve Tezgâhı","Saat Kulesi"]},
    {id:1, name:"Mercan Sahili", theme:"sahil", art:27, places:[
      "Hindistan Cevizi Barı","Sörf Kulübesi","Dondurmacı","Mavi Tekne Evi","Yengeç Lokantası","İskele Evi","Akvaryum Kubbesi","Deniz Feneri","Sahil Villası"]},
    {id:2, name:"Ayışığı Krallığı", theme:"ay", art:72, places:[
      "Bulut Evi","Ay Kafesi","Gözlemevi","Gökkuşağı Şelalesi","Melek Tapınağı","Kristal Katedral","Yıldız Kulesi","Kozmik Küre","Ayışığı Sarayı"]}
  ];
  // Kayıttaki 81 satın alma, görev ve komşu anahtarı aynı kalır.
  // Aynı bölgedeki k, k+9 ve k+18 tek arsanın üç kademesidir.
  const townBuildings = Array.from({length:81},(_,id)=>{
    const region=Math.floor(id/27), slot=id%9, tier=Math.floor(id/9)%3+1;
    const cost=[50,80,120,150,220][id] ?? 60+id*35+Math.floor(id/9)*90;
    return {id,region,slot,tier,name:townRegions[region].places[slot],art:townRegions[region].art+slot,
      costs:[cost],energy:economy.townBuildingEnergy,gems:economy.townBuildingGems};
  });
  const emptyTown=()=>Array(81).fill(0);
  const townNeeds=[0,0,0,2,2,2,5,5,8];
  function townLot(s, region, slot) {
    const id=region*27+slot, ids=[id,id+9,id+18];
    const built=ids.filter(i=>s.town?.[i]>0);
    const occupied=built.filter(i=>s.residents?.[i]);
    return {id,ids,built,occupied,tier:built.length,next:ids.find(i=>!s.town?.[i]),
      vacancy:built.find(i=>!s.residents?.[i]),active:ids.includes(s.townJob?.id)};
  }
  function townDistrict(s,region){
    let built=0, stages=0, settled=0;
    for(let id=region*27;id<region*27+27;id++){
      if(s.town?.[id]>0){ stages++; if(id%27<9) built++; }
      if(s.residents?.[id])settled++;
    }
    return {built,stages,settled};
  }
  function regionUnlocked(s, region) {
    return Number.isInteger(region) && region>=0 && region<townRegions.length &&
      (region===0 || townDistrict(s,region-1).stages===27 || townDistrict(s,region).stages>0);
  }
  function buildingUnlocked(s,id) {
    if(!Number.isInteger(id)||!townBuildings[id])return false;
    const {region,tier,slot}=townBuildings[id];
    if(s.town?.[id])return true;
    if(!regionUnlocked(s,region))return false;
    return tier===1 ? townDistrict(s,region).built>=townNeeds[slot] : s.town?.[id-9]>0;
  }
  function townStats(s){
    const districts=townRegions.map(r=>townDistrict(s,r.id));
    const active=districts.findIndex(d=>d.stages<27);
    const activeRegion=active<0?townRegions.length-1:active;
    return {built:districts.reduce((v,d)=>v+d.built,0),total:27,
      stages:districts.reduce((v,d)=>v+d.stages,0),maxStages:81,activeRegion,regionBuilt:districts[activeRegion].built};
  }

  function townAnimals(s) {
    return [
      ...Array.from({length: Math.min(catMax, s.discovered)}, (_, i) => catCode(i+1)),
      ...Array.from({length: Math.min(dogMax, s.dogDiscovered ?? 0)}, (_, i) => -i-1),
      ...Array.from({length: Math.min(mouseMax, s.mouseDiscovered ?? 0)}, (_, i) => mouseCode(i+1)),
      ...Array.from({length: Math.min(rabbitMax, s.rabbitDiscovered ?? 0)}, (_, i) => rabbitCode(i+1))
    ];
  }
  const townCounter = (s, kind) => kind === "merge" ? (s.stats?.merges ?? 0) : totalDelivered(s);
  function townGoal(id, kind) {
    const tier = Math.floor(id / 18) + (id % 9 === 8 ? 1 : 0);
    return kind === "merge" ? 3 + tier * 2 : 1 + Math.ceil(tier / 2);
  }
  // Bina seviyesi eski kayıtlarda 1–5 olabilir. Yeni görevler ayrı tutulur.
  function restoreTown(s) {
    const animals = townAnimals(s);
    const residents = {};
    for (let id = 0; id < 81; id++) {
      if (s.town[id] && animals.includes(s.residents?.[id])) residents[id] = s.residents[id];
    }
    s.residents = residents;
    const j = s.townJob;
    if (!j || !Number.isInteger(j.id) || !s.town[j.id] || residents[j.id] || !animals.includes(j.animal) ||
        !["merge","order"].includes(j.kind) || !Number.isSafeInteger(j.start) || j.start < 0 ||
        j.start > townCounter(s, j.kind)) s.townJob = null;
  }
  function townJobStatus(s) {
    const j = s.townJob;
    if (!j) return null;
    const goal = townGoal(j.id, j.kind);
    const count = Math.max(0, Math.min(goal, townCounter(s,j.kind) - j.start));
    return { ...j, count, goal, ready: count === goal };
  }
  function startTownJob(s, id, animal, kind) {
    if (s.townJob || !Number.isInteger(id) || !s.town?.[id] || s.residents?.[id] ||
        !townAnimals(s).includes(animal) || !["merge","order"].includes(kind)) return null;
    return { ...s, townJob: { id, animal, kind, start: townCounter(s,kind) } };
  }
  function finishTownJob(s) {
    const j = townJobStatus(s);
    if (!j?.ready || !s.town[j.id] || s.residents?.[j.id]) return null;
    const next = { ...s, residents: { ...s.residents, [j.id]: j.animal }, townJob: null };
    if (townDistrict(next, townBuildings[j.id].region).settled % 3 === 0)
      next.gifts = [...(s.gifts ?? []), energyChest];
    return next;
  }
  function changeResident(s, id, animal) {
    if (!Number.isInteger(id) || !s.residents?.[id] || !townAnimals(s).includes(animal)) return null;
    return { ...s, residents: { ...s.residents, [id]: animal } };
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

  function levelAnimals(s, level, random = Math.random) {
    // Yalnızca keşfedilmiş hayvanları sırayla ver. Sepeti bekleyen türü atla.
    const kinds = [[s.discovered, catCode]];
    if (s.dogBasket != null && s.dogDiscovered > 0) kinds.push([s.dogDiscovered, lv => -lv]);
    if (s.mouseBasket != null && s.mouseDiscovered > 0) kinds.push([s.mouseDiscovered, mouseCode]);
    if (s.rabbitBasket != null && s.rabbitDiscovered > 0) kinds.push([s.rabbitDiscovered, rabbitCode]);
    const [cap, code] = kinds[(level - 1) % kinds.length];
    const [otherCap, otherCode] = kinds[level % kinds.length];
    const limit = Math.min(6, Math.floor(level / 2) + 1);
    const first = Math.max(1, Math.min(cap, limit));
    // Tek sepet varsa bir alt kademeden ver. İlk keşifte aynı hayvandan iki tane gelir.
    const second = kinds.length === 1 ? Math.max(1, first - 1) : Math.min(otherCap, limit - 1);
    const animals = [code(first), otherCode(second)];
    const odds = economy.levelAnimalOdds;
    const roll = random() * (odds.two + odds.three + odds.four);
    const count = roll < odds.two ? 2 : roll < odds.two + odds.three ? 3 : 4;
    // Tek çekiliş, yalnız seviye kazanıldığında. Bonuslar daha düşük kademelerden.
    while (animals.length < count) {
      const [known, encode] = kinds[Math.floor(random() * kinds.length)];
      const high = Math.min(known, limit, 4);
      animals.push(encode(Math.max(1, high - Math.floor(random() * Math.min(3, high)))));
    }
    return animals;
  }

  function levelChests(level) {
    const step = economy.levelChestInterval;
    if (level % step !== 0) return [];
    return level % (step * 2) === 0 ? [energyChest, gemChest] : [energyChest];
  }

  // Sepetler ve depo başa, diğer ödüller sona eklenir. Aynı türün her kopyasını ayrı say.
  function levelGiftsSince(previous, current, orderChest = false) {
    const existing = new Map();
    for (const g of previous) existing.set(g, (existing.get(g) ?? 0) + 1);
    if (orderChest) existing.set(gemChest, (existing.get(gemChest) ?? 0) + 1);
    return current.filter(g => {
      if (!existing.get(g)) return true;
      existing.set(g, existing.get(g) - 1);
      return false;
    });
  }

  function basketStage(level) {
    const lv = Math.max(1, Math.min(10, Number(level) || 1));
    return lv <= 2 ? 1 : lv <= 4 ? 2 : lv <= 7 ? 3 : lv <= 9 ? 4 : 5;
  }

  function basketSprite(kind, level) {
    const k = ["cat", "dog", "mouse", "rabbit"].includes(kind) ? kind : "cat";
    return "gorseller/sepetler/" + k + "-" + basketStage(level) + ".webp";
  }

  function basketUpgradeBlockReason(s, kind) {
    if (!["cat", "dog", "mouse", "rabbit"].includes(kind)) return "Geçersiz sepet.";
    const levels = { cat: 1, dog: 1, mouse: 1, rabbit: 1, ...(s.basketLevels ?? {}) };
    const lv = levels[kind];
    if (lv >= 10) return "Bu sepet zaten maksimum seviyede (Lv.10).";
    // Yeni açılan tavşan sepeti mevcut yüksek seviyeli sepetleri gereksiz yere kilitlemesin.
    const openKinds = ["cat", ...(dogsUnlocked(s) ? ["dog"] : []), ...(miceUnlocked(s) ? ["mouse"] : []), ...(kind === "rabbit" && rabbitsUnlocked(s) ? ["rabbit"] : [])];
    if (openKinds.length <= 1) return null;
    const minLv = Math.min(...openKinds.map(k => levels[k]));
    if ((lv + 1) - minLv <= 2) return null;
    const lowKind = openKinds.find(k => levels[k] === minLv);
    const names = { cat: "Kedi Sepetini", dog: "Köpek Sepetini", mouse: "Fare Sepetini", rabbit: "Tavşan Sepetini" };
    return `Önce ${names[lowKind]} (Lv.${minLv}) geliştir! Açık sepetler arasında en fazla 2 seviye fark olabilir.`;
  }

  function useBasketUpgrader(s, from, kind) {
    if (!["cat", "dog", "mouse", "rabbit"].includes(kind)) return null;
    if (!validIndex(from) || from >= s.cells.length || s.cells[from] !== basketUpgrader) return null;
    if (kind === "dog" && !dogsUnlocked(s)) return null;
    if (kind === "mouse" && !miceUnlocked(s)) return null;
    if (kind === "rabbit" && !rabbitsUnlocked(s)) return null;
    if (basketUpgradeBlockReason(s, kind)) return null;
    const levels = { cat: 1, dog: 1, mouse: 1, rabbit: 1, ...(s.basketLevels ?? {}) };
    const lv = levels[kind];
    if (lv >= 10) return null;
    const cells = s.cells.slice();
    cells[from] = 0;
    levels[kind] = lv + 1;
    return { ...s, cells, basketLevels: levels };
  }

  function addLevelGifts(s, beforeLevel, afterLevel) {
    if (afterLevel <= beforeLevel) return s;
    const gifts = (s.gifts ?? []).slice();
    for (let lv = beforeLevel + 1; lv <= afterLevel; lv++) {
      const upgrade = lv % 2 === 0 && lv <= 72;
      gifts.push(upgrade ? basketUpgrader : energyMin, ...levelAnimals(s, lv));
      const guaranteed = levelChests(lv);
      gifts.push(...guaranteed);
      if (!guaranteed.includes(energyChest) && Math.random() < economy.levelEnergyChestChance) gifts.push(energyChest);
      if (!guaranteed.includes(gemChest) && Math.random() < economy.levelGemChestChance) gifts.push(gemChest);
    }
    return { ...s, gifts };
  }

  function claimGift(s) {
    if (!s.gifts?.length) return null;
    const slot = freeSlot(s);
    if (slot === -1) return null;
    const [head, ...gifts] = s.gifts;
    if (head === "dogBasket" || head === "mouseBasket" || head === "rabbitBasket") {
      if (s[head] !== null && s[head] !== undefined) return { ...s, gifts };
      const cells = s.cells.slice();
      const pos = position(s, slot);
      cells.splice(slot, 1);
      return fillOrders(reserveBasket({ ...s, cells, gifts, [head]: pos }));
    }
    const cells = s.cells.slice();
    cells[slot] = head;
    if (head === basketUpgrader || head === storageBox || head === energyChest || isEnergy(head) || head === gemChest || isGem(head)) return reserveBasket({ ...s, cells, gifts });
    return reserveBasket({ ...s, cells, gifts, ...markDiscovered(s, head) });
  }

  function storeAnimal(s, from) {
    if (!storageUnlocked(s) || !validIndex(from) || from >= s.cells.length) return null;
    if (working(s, from) || lockedAt(s, from)) return null;
    const animal = s.cells[from];
    if (!animal || animal === townHall || animal === storageBox || animal === basketUpgrader || animal === energyChest || isEnergy(animal) || animal === gemChest || isGem(animal)) return null;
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

  const collectionRewards = Object.fromEntries(Object.entries({
    cats: { coins: 300, gems: 25, energy: 20 },
    catItems: { coins: 350, gems: 25, energy: 25 },
    dogs: { coins: 400, gems: 30, energy: 25 },
    mice: { coins: 500, gems: 40, energy: 30 },
    rabbits: { coins: 650, gems: 50, energy: 35 },
    hybrids: { coins: 2500, gems: 150, energy: 60 },
    combos: { coins: 1500, gems: 80, energy: 45 },
    legendary: { coins: 5000, gems: 300, energy: 100 },
    prismatic: { coins: 8000, gems: 450, energy: 120 }
  }).map(([k, r]) => [k, {
    coins: r.coins,
    gems: scalePos(r.gems, economy.collectionGemScale),
    energy: scalePos(r.energy, economy.collectionEnergyScale)
  }]));

  function collectionProgress(s, key) {
    const reward = collectionRewards[key];
    if (!reward) return null;
    let current = 0, total = max;
    if (key === "cats") { total = catMax; current = s.discovered ?? 0; }
    else if (key === "catItems") { total = max * 4; current = (s.catItemDiscovered ?? 0) + (s.dogItemDiscovered ?? 0) + (s.mouseItemDiscovered ?? 0) + (s.rabbitItemDiscovered ?? 0); }
    else if (key === "dogs") { total = dogMax; current = s.dogDiscovered ?? 0; }
    else if (key === "mice") { total = mouseMax; current = s.mouseDiscovered ?? 0; }
    else if (key === "rabbits") { total = rabbitMax; current = s.rabbitDiscovered ?? 0; }
    else if (key === "hybrids") {
      const list = recipes.filter(r => !r.triple && !r.prismatic && !r.item);
      total = list.length;
      current = list.filter(r => s.collection[r.id]).length;
    } else if (key === "combos") {
      const list = [...catItemRecipes, ...dogItemRecipes, ...mouseItemRecipes, ...rabbitItemRecipes];
      total = list.length;
      current = list.filter(r => s.collection[r.id]).length;
    } else if (key === "legendary") {
      total = allTripleRecipes.length;
      current = allTripleRecipes.filter(r => s.collection[r.id]).length;
    } else if (key === "prismatic") {
      total = prismaticRecipes.length;
      current = prismaticRecipes.filter(r => s.collection[r.id]).length;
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

  const collectionRoad = [
    { goal: 10, energy: scalePos(25, economy.collectionEnergyScale), ico: "energy" },
    { goal: 25, gems: scalePos(10, economy.collectionGemScale), ico: "gem" },
    { goal: 50, chests: 1, ico: "echest" },
    { goal: 75, coins: 500, ico: "coin" },
    { goal: 100, gemChests: 2, ico: "gchest" },
    { goal: 150, energy: scalePos(100, economy.collectionEnergyScale), ico: "energy" },
    { goal: 200, gems: scalePos(50, economy.collectionGemScale), ico: "gem" },
    { goal: 250, chests: 3, ico: "echest" },
    { goal: 300, coins: 5000, ico: "coin" },
    { goal: 400, gems: scalePos(100, economy.collectionGemScale), ico: "gem" },
    { goal: 500, gemChests: 5, ico: "gchest" },
    { goal: 600, gems: scalePos(200, economy.collectionGemScale), ico: "gem" },
    { goal: 900, chests: 4, ico: "echest" },
    { goal: 1200, gemChests: 4, ico: "gchest" },
    { goal: 1600, gems: scalePos(300, economy.collectionGemScale), ico: "gem" },
    { goal: maxDiscoveries, gems: 500, title: "Purrtopia Ustası", ico: "master" }
  ].map(r => ({
    ...r,
    label: r.title ? `+${r.gems} Elmas · ${r.title}`
      : r.energy ? `+${r.energy} Enerji`
      : r.gems ? `+${r.gems} Elmas`
      : r.coins ? `+${r.coins.toLocaleString("tr-TR")} Altın`
      : r.chests ? `${r.chests} Enerji Sandığı`
      : `${r.gemChests} Elmas Sandığı`
  }));

  function totalDiscoveries(s) {
    return (s.discovered ?? 0) + (s.dogDiscovered ?? 0) + (s.mouseDiscovered ?? 0) + (s.rabbitDiscovered ?? 0) +
      (s.catItemDiscovered ?? 0) + (s.dogItemDiscovered ?? 0) + (s.mouseItemDiscovered ?? 0) + (s.rabbitItemDiscovered ?? 0) +
      Object.keys(s.collection ?? {}).length;
  }

  function claimRoadReward(s, goal, now = Date.now()) {
    const step = collectionRoad.find(r => r.goal === goal);
    if (!step) return null;
    if (totalDiscoveries(s) < goal) return null;
    const claimed = s.claimedRoad ?? [];
    if (claimed.includes(goal)) return null;
    const ready = recharge(s, now);
    const nextEnergy = ready.energy + (step.energy ?? 0);
    const addGifts = [
      ...(step.chests ? Array(step.chests).fill(energyChest) : []),
      ...(step.gemChests ? Array(step.gemChests).fill(gemChest) : [])
    ];
    return {
      ...ready,
      coins: ready.coins + (step.coins ?? 0),
      gems: (ready.gems ?? 0) + (step.gems ?? 0),
      energy: nextEnergy,
      nextEnergyAt: nextEnergy >= maxEnergy ? null : ready.nextEnergyAt,
      gifts: [...(ready.gifts ?? []), ...addGifts],
      claimedRoad: [...claimed, goal],
      ...(step.title ? { masterTitle: step.title } : {})
    };
  }

  const localDayKey = (now = Date.now()) => {
    const d = new Date(now);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  };
  const msUntilMidnight = (now = Date.now()) => {
    const d = new Date(now);
    const next = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0);
    return Math.max(0, next.getTime() - now);
  };

  const shopAnimalPrices = [0, 20, 40, 80, 160, 320, 640];
  const shopItemPrices = [0, 35, 70, 140, 280, 560, 1120];
  const refreshShopCosts = [0, 5, 10];

  function buildShopOffers(s, seed = 0, prevItems = []) {
    const needAnimals = [], needItems = [];
    for (let slot = 0; slot < baseSlots; slot++) {
      const o = order(s, slot);
      if (!o || o.kind === "hybrid" || o.ready) continue;
      const a = o.animal;
      if (isItem(a)) needItems.push(a);
      else needAnimals.push(a);
    }
    for (const j of jobs(s)) {
      if (j.startedAt !== null) continue;
      const ho = hybridOrder(s, j);
      if (!ho) continue;
      for (const p of parents(ho)) {
        if (s.cells.includes(p) || (j.merged && j.merged.includes(p))) continue;
        if (isItem(p)) needItems.push(p);
        else needAnimals.push(p);
      }
    }
    const clampTier = n => {
      const lv = Math.max(1, Math.min(6, levelOf(n)));
      return n < 0 ? -lv : isRabbitItem(n) ? 120 + lv : isRabbit(n) ? 100 + lv : isMouseItem(n) ? 40 + lv : isDogItem(n) ? 30 + lv : isCatItem(n) ? 20 + lv : isMouse(n) ? mouseCode(lv) : lv;
    };
    const animalPool = [];
    const maxCat = Math.max(2, Math.min(6, s.discovered ?? 2));
    for (let lv = 1; lv <= maxCat; lv++) animalPool.push(lv);
    if (dogsUnlocked(s) && s.dogBasket !== null) {
      const maxDog = Math.max(2, Math.min(6, s.dogDiscovered || 2));
      for (let lv = 1; lv <= maxDog; lv++) animalPool.push(-lv);
    }
    if (miceUnlocked(s) && s.mouseBasket !== null) {
      const maxMouse = Math.max(2, Math.min(6, s.mouseDiscovered || 2));
      for (let lv = 1; lv <= maxMouse; lv++) animalPool.push(10 + lv);
    }
    if (rabbitsUnlocked(s) && s.rabbitBasket !== null) {
      const maxRabbit = Math.max(2, Math.min(6, s.rabbitDiscovered || 2));
      for (let lv = 1; lv <= maxRabbit; lv++) animalPool.push(100 + lv);
    }
    const itemPool = [];
    const maxCI = Math.max(2, Math.min(6, s.catItemDiscovered || 2));
    for (let lv = 1; lv <= maxCI; lv++) itemPool.push(20 + lv);
    if (dogItemsUnlocked(s) && s.dogBasket !== null) {
      const maxDI = Math.max(2, Math.min(6, s.dogItemDiscovered || 2));
      for (let lv = 1; lv <= maxDI; lv++) itemPool.push(30 + lv);
    }
    if (miceUnlocked(s) && s.mouseBasket !== null) {
      const maxMI = Math.max(2, Math.min(6, s.mouseItemDiscovered || 2));
      for (let lv = 1; lv <= maxMI; lv++) itemPool.push(40 + lv);
    }
    if (rabbitsUnlocked(s) && s.rabbitBasket !== null) {
      const maxRI = Math.max(2, Math.min(6, s.rabbitItemDiscovered || 2));
      for (let lv = 1; lv <= maxRI; lv++) itemPool.push(120 + lv);
    }
    const prevSet = new Set(prevItems);
    const pick = (preferred, pool, exclude, salt) => {
      for (const c of preferred) {
        const v = clampTier(c);
        if (!exclude.has(v) && (!seed || !prevSet.has(v))) return v;
      }
      const avail = pool.filter(v => !exclude.has(v) && (!seed || !prevSet.has(v)));
      const list = avail.length ? avail : pool.filter(v => !exclude.has(v));
      if (!list.length) return pool[0];
      const idx = Math.abs((seed * 7 + salt * 13 + (s.level ?? 1) * 3)) % list.length;
      return list[idx];
    };
    const used = new Set();
    const a1 = pick(needAnimals, animalPool, used, 1); used.add(a1);
    const a2 = pick(needAnimals.slice(1), animalPool, used, 2); used.add(a2);
    const it1 = pick(needItems, itemPool, used, 3);
    const priceAnimal = n => shopAnimalPrices[Math.max(1, Math.min(6, levelOf(n)))];
    const priceItem = n => shopItemPrices[Math.max(1, Math.min(6, levelOf(n)))];
    return [
      { id: "a1", kind: "gift", item: a1, costType: "coins", cost: priceAnimal(a1), help: needAnimals.some(x => clampTier(x) === a1) },
      { id: "a2", kind: "gift", item: a2, costType: "coins", cost: priceAnimal(a2), help: needAnimals.some(x => clampTier(x) === a2) },
      { id: "it1", kind: "gift", item: it1, costType: "coins", cost: priceItem(it1), help: needItems.some(x => clampTier(x) === it1) }
    ];
  }

  function buildDailyShopItems(s, dayKey) {
    const offers = buildShopOffers(s, 0, []);
    const dayHash = dayKey.split("").reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
    const freeItem = dayHash % 2 === 0 ? 92 : 82;
    const chestItem = dayHash % 2 === 0 ? energyChest : gemChest;
    return [
      { id: "free", kind: "gift", item: freeItem, costType: "free", cost: 0, tag: "ÜCRETSİZ" },
      offers[0],
      offers[1],
      offers[2],
      { id: "chest", kind: "gift", item: chestItem, costType: "gems", cost: chestItem === energyChest ? 18 : 22, tag: "SANDIK" },
      { id: "epack", kind: "energyPack", amount: economy.dailyDiscountEnergy.amount, costType: "gems", oldCost: economy.dailyDiscountEnergy.oldCost, cost: economy.dailyDiscountEnergy.cost, tag: "%25 İNDİRİM" }
    ];
  }

  function ensureDailyShop(s, now = Date.now()) {
    const day = localDayKey(now);
    if (s.dailyShop?.day === day && Array.isArray(s.dailyShop.items) && s.dailyShop.items.length === 6) {
      return { refreshes: 0, ...s.dailyShop };
    }
    return { day, items: buildDailyShopItems(s, day), bought: [], refreshes: 0 };
  }

  function refreshDailyShop(s, now = Date.now()) {
    const shop = ensureDailyShop(s, now);
    const used = shop.refreshes ?? 0;
    if (used >= refreshShopCosts.length) return null;
    const cost = refreshShopCosts[used];
    if ((s.gems ?? 0) < cost) return null;
    const prevOffers = [shop.items[1]?.item, shop.items[2]?.item, shop.items[3]?.item].filter(Boolean);
    const offers = buildShopOffers(s, used + 1, prevOffers);
    const items = shop.items.slice();
    items[1] = offers[0];
    items[2] = offers[1];
    items[3] = offers[2];
    const bought = (shop.bought ?? []).filter(i => i === 0 || i === 4 || i === 5);
    return {
      ...s,
      gems: (s.gems ?? 0) - cost,
      dailyShop: { ...shop, items, bought, refreshes: used + 1 }
    };
  }

  function buyDailyShop(s, idx, now = Date.now(), expected = null) {
    const shop = ensureDailyShop(s, now);
    const item = shop.items[idx];
    if (!item || (shop.bought ?? []).includes(idx)) return null;
    if (expected && (expected.day !== shop.day || expected.id !== item.id || expected.cost !== item.cost || expected.item !== item.item)) return null;
    const ready = recharge(s, now);
    if (item.costType === "coins" && ready.coins < item.cost) return null;
    if (item.costType === "gems" && (ready.gems ?? 0) < item.cost) return null;
    const coins = item.costType === "coins" ? ready.coins - item.cost : ready.coins;
    const gems = item.costType === "gems" ? (ready.gems ?? 0) - item.cost : (ready.gems ?? 0);
    const nextShop = { ...shop, bought: [...(shop.bought ?? []), idx] };
    if (item.kind === "energyPack") {
      const energy = ready.energy + item.amount;
      return { ...ready, coins, gems, energy, nextEnergyAt: energy >= maxEnergy ? null : ready.nextEnergyAt, dailyShop: nextShop };
    }
    return { ...ready, coins, gems, gifts: [...(ready.gifts ?? []), item.item], dailyShop: nextShop };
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
    cells[cells.indexOf(animal)] = 0;
    return reserveBasket({ ...s, cells });
  }

  function bumpStats(s, delta = {}, now = Date.now()) {
    const prev = s.stats ?? {};
    const day = todayKey(now);
    const sameDay = prev.lastLoginDay === day;
    const baseDays = Math.max(prev.loginDays ?? 0, s.loginBonus?.day ?? 0);
    return {
      ...prev,
      merges: (prev.merges ?? 0) + (delta.merges ?? 0),
      coinsEarned: Math.max(prev.coinsEarned ?? 0, s.coins ?? 0) + (delta.coins ?? 0),
      loginDays: sameDay ? Math.max(1, baseDays) : baseDays + 1,
      lastLoginDay: day
    };
  }

  const achievementTracks = [
    { cat: "merges", icon: "paw", tiers: [
      { id: "m1", name: "İlk Birleştirmeler", goal: 10, energy: 15 },
      { id: "m2", name: "Hünerli Patiler", goal: 100, coins: 200 },
      { id: "m3", name: "Birleştirme Ustası", goal: 500, chests: 1 },
      { id: "m4", name: "Tahta Sihirbazı", goal: 2500, coins: 900 },
      { id: "m5", name: "Efsane Birleştirici", goal: 10000, gemChests: 2 }
    ]},
    { cat: "orders", icon: "coin", tiers: [
      { id: "o1", name: "Hızlı Kurye", goal: 10, coins: 120 },
      { id: "o2", name: "Mahalle Esnafı", goal: 50, energy: 30 },
      { id: "o3", name: "Altın Tezgah", goal: 250, chests: 1 },
      { id: "o4", name: "Kasaba Tedarikçisi", goal: 1000, coins: 1500 },
      { id: "o5", name: "Purrtopia Tüccarı", goal: 5000, gems: 150 }
    ]},
    { cat: "combos", icon: "combo", tiers: [
      { id: "c1", name: "Oyuncak Meraklısı", goal: 5, energy: 20 },
      { id: "c2", name: "Pembe Koleksiyoncu", goal: 25, coins: 350 },
      { id: "c3", name: "Kombin Sanatçısı", goal: 100, energy: 60 },
      { id: "c4", name: "Pembe Efsane", goal: 243, gemChests: 2 }
    ]},
    { cat: "hybrids", icon: "hybrid", tiers: [
      { id: "h1", name: "Melez Kaşifi", goal: 5, energy: 25 },
      { id: "h2", name: "Mor Simyacı", goal: 25, gemChests: 1 },
      { id: "h3", name: "Melez Bilgini", goal: 100, coins: 1200 },
      { id: "h4", name: "Mor Hükümdar", goal: 243, gems: 150 }
    ]},
    { cat: "legendary", icon: "star", tiers: [
      { id: "l1", name: "İlk Efsanevi", goal: 1, gems: 15 },
      { id: "l2", name: "Altın Dokunuş", goal: 5, chests: 2 },
      { id: "l3", name: "Efsane Avcısı", goal: 10, coins: 1500 },
      { id: "l4", name: "Taçlı Koleksiyon", goal: 25, gemChests: 2 },
      { id: "l5", name: "Gökyüzü Muhafızı", goal: 50, coins: 3500 },
      { id: "l6", name: "Efsaneler Efendisi", goal: 81, gems: 250 }
    ]},
    { cat: "prismatic", icon: "star", tiers: [
      { id: "p1", name: "İlk Prizmatik", goal: 1, gems: 25 },
      { id: "p2", name: "Işık Dokumacısı", goal: 10, gemChests: 2 },
      { id: "p3", name: "Prizma Ustası", goal: 50, coins: 5000 },
      { id: "p4", name: "Dörtlü Efsane", goal: 144, gems: 350 }
    ]},
    { cat: "coinsEarned", icon: "coin", tiers: [
      { id: "g1", name: "Kumbara Doluyor", goal: 1000, energy: 20 },
      { id: "g2", name: "Altın Kesesi", goal: 10000, chests: 1 },
      { id: "g3", name: "Hazine Avcısı", goal: 100000, gems: 50 },
      { id: "g4", name: "Purrtopia Milyoneri", goal: 1000000, gemChests: 3 }
    ]},
    { cat: "loginDays", icon: "cal", tiers: [
      { id: "d1", name: "Düzenli Ziyaretçi", goal: 3, energy: 20 },
      { id: "d2", name: "Haftalık Dost", goal: 7, coins: 400 },
      { id: "d3", name: "Sadık Misafir", goal: 15, chests: 1 },
      { id: "d4", name: "Aylık Müdavim", goal: 30, gems: 40 },
      { id: "d5", name: "Bahçe Bekçisi", goal: 60, gemChests: 2 },
      { id: "d6", name: "Yüz Günlük Efsane", goal: 100, gems: 150 }
    ]},
    { cat: "maxAnimals", icon: "crown", tiers: [
      { id: "x1", name: "İlk Zirve (Lv.9)", goal: 1, gemChests: 1 },
      { id: "x2", name: "İki Krallık (Lv.9)", goal: 2, chests: 2 },
      { id: "x3", name: "Üçlü Zirve (Lv.9)", goal: 3, gems: 100 },
      { id: "x4", name: "Dörtlü Zirve (Lv.9)", goal: 4, gems: 180 }
    ]},
    { cat: "basketUpgrades", icon: "up", tiers: [
      { id: "b1", name: "Sepet Çırağı", goal: 1, energy: 20 },
      { id: "b2", name: "Usta Dokumacı", goal: 5, coins: 450 },
      { id: "b3", name: "Altın Sepetler", goal: 12, chests: 1 },
      { id: "b4", name: "Sepet Mimarı", goal: 20, gemChests: 2 },
      { id: "b5", name: "Kusursuz Sepetler", goal: 27, gems: 150 },
      { id: "b6", name: "Dört Sepet Ustası", goal: 36, gems: 220 }
    ]}
  ].map(tr => ({
    ...tr,
    tiers: tr.tiers.map(t => ({
      ...t,
      ...(t.gems ? { gems: scalePos(t.gems, economy.achievementGemScale) } : {}),
      ...(t.energy ? { energy: scalePos(t.energy, economy.achievementEnergyScale) } : {})
    }))
  }));

  function achievementValue(s, cat) {
    const col = s.collection ?? {};
    if (cat === "merges") return Math.max(s.stats?.merges ?? 0, s.daily?.merges ?? 0);
    if (cat === "orders") return totalDelivered(s);
    if (cat === "combos") return Object.keys(col).filter(id => Boolean(byId.get(id)?.item)).length;
    if (cat === "hybrids") return Object.keys(col).filter(id => { const r = byId.get(id); return r && !r.item && !r.triple && !r.prismatic; }).length;
    if (cat === "legendary") return Object.keys(col).filter(id => Boolean(byId.get(id)?.triple)).length;
    if (cat === "prismatic") return Object.keys(col).filter(id => Boolean(byId.get(id)?.prismatic)).length;
    if (cat === "coinsEarned") return Math.max(s.stats?.coinsEarned ?? 0, s.coins ?? 0);
    if (cat === "loginDays") return Math.max(1, s.stats?.loginDays ?? 0, s.loginBonus?.day ?? 0);
    if (cat === "maxAnimals") return Number((s.discovered ?? 0) >= max) + Number((s.dogDiscovered ?? 0) >= max) + Number((s.mouseDiscovered ?? 0) >= max) + Number((s.rabbitDiscovered ?? 0) >= max);
    if (cat === "basketUpgrades") {
      const bl = s.basketLevels ?? { cat: 1, dog: 1, mouse: 1, rabbit: 1 };
      return Math.max(0, (bl.cat ?? 1) - 1) + Math.max(0, (bl.dog ?? 1) - 1) + Math.max(0, (bl.mouse ?? 1) - 1) + Math.max(0, (bl.rabbit ?? 1) - 1);
    }
    return 0;
  }

  function achievementList(s) {
    const claimed = new Set(s.claimedAchievements ?? []);
    const list = [];
    for (const tr of achievementTracks) {
      const val = achievementValue(s, tr.cat);
      const next = tr.tiers.find(t => !claimed.has(t.id));
      const tier = next ?? tr.tiers[tr.tiers.length - 1];
      const done = !next;
      const ready = !done && val >= tier.goal;
      list.push({ ...tier, cat: tr.cat, icon: tr.icon, val, ready, done, tierIdx: tr.tiers.indexOf(tier) + 1, tierTotal: tr.tiers.length });
    }
    return list.sort((a, b) => Number(b.ready) - Number(a.ready) || Number(a.done) - Number(b.done));
  }

  function claimAchievement(s, id, now = Date.now()) {
    const claimed = s.claimedAchievements ?? [];
    if (claimed.includes(id)) return null;
    const item = achievementList(s).find(a => a.id === id && a.ready);
    if (!item) return null;
    const ready = recharge(s, now);
    const energy = ready.energy + (item.energy ?? 0);
    const extraGifts = [
      ...(item.chests ? Array(item.chests).fill(energyChest) : []),
      ...(item.gemChests ? Array(item.gemChests).fill(gemChest) : [])
    ];
    return {
      ...ready,
      energy,
      nextEnergyAt: energy >= maxEnergy ? null : ready.nextEnergyAt,
      gems: ready.gems + (item.gems ?? 0),
      coins: ready.coins + (item.coins ?? 0),
      gifts: extraGifts.length ? [...(ready.gifts ?? []), ...extraGifts] : ready.gifts,
      claimedAchievements: [...claimed, id]
    };
  }

  function unlockedTitles(s) {
    const claimed = new Set(s.claimedAchievements ?? []);
    const titles = [];
    for (const tr of achievementTracks) {
      for (const t of tr.tiers) if (claimed.has(t.id)) titles.push(t.name);
    }
    if ((s.claimedRoad ?? []).includes(maxDiscoveries) || (s.claimedRoad ?? []).includes(861) || (s.claimedRoad ?? []).includes(825) || (s.claimedRoad ?? []).includes(732) || (s.claimedRoad ?? []).includes(621) || s.masterTitle) titles.push("Purrtopia Ustası");
    return titles;
  }

  function unlockedBadges(s) {
    const claimed = new Set(s.claimedAchievements ?? []);
    const out = [];
    for (const tr of achievementTracks) {
      let tierIdx = 0;
      tr.tiers.forEach((t, i) => { if (claimed.has(t.id)) tierIdx = i + 1; });
      if (tierIdx > 0) out.push({ cat: tr.cat, tierIdx });
    }
    return out;
  }

  function avatarPrice(id) {
    const i = Number(id) || 0;
    if (i <= 1) return 0;
    if (i < 6) return 150;
    if (i < 12) return 250;
    if (i < 18) return 350;
    if (i < 24) return 500;
    return 1000;
  }

  function isAvatarUnlocked(s, id) {
    const i = Number(id) || 0;
    if (i <= 1) return true;
    const prof = s?.profile ?? {};
    if (prof.avatar?.kind === "cust" && (Math.abs(Math.floor(Number(prof.avatar.id) || 0)) % 30) === i) return true;
    return Array.isArray(prof.unlockedAvatars) && prof.unlockedAvatars.includes(i);
  }

  function unlockAvatar(s, id) {
    const i = Math.max(0, Math.min(29, Number(id) || 0));
    if (isAvatarUnlocked(s, i)) return updateProfile(s, { avatar: { kind: "cust", id: i } });
    const cost = avatarPrice(i);
    if ((s.coins ?? 0) < cost) return null;
    const cur = s.profile ?? {};
    const list = Array.isArray(cur.unlockedAvatars) ? cur.unlockedAvatars : [];
    const unlockedAvatars = [...new Set([...list, i])];
    return {
      ...s,
      coins: s.coins - cost,
      profile: { ...cur, unlockedAvatars, avatar: { kind: "cust", id: i } }
    };
  }

  function updateProfile(s, patch) {
    const cur = s.profile ?? {};
    const next = { ...cur, ...patch };
    if (Array.isArray(next.badges)) next.badges = [...new Set(next.badges)].slice(0, 3);
    return { ...s, profile: next };
  }

  function updateTutorial(s, patch) {
    return { ...s, tutorial: { ...(s.tutorial ?? { step: 0, done: false }), ...patch } };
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

  return { economy, bubbleAt, bubblePrice, offerBubble, resolveBubble, guideLevels, pastGuides, jobs, refreshPrice, refreshSpecial, fillOrders, orderCount: baseSlots, totalDelivered, orderPoints, waveProgress, dailyQuests, dailyMilestones, ensureDaily, claimDaily, claimDailyMilestone, rerollDailyQuest, loginRewards, loginStatus, claimLoginReward, claimGift, discoveryTab, discoveryEnergy, claimDiscovery, townRegions, townBuildings, townLot, townNeeds, townGoal, townDistrict, townAnimals, townJobStatus, startTownJob, finishTownJob, changeResident, buildingUnlocked, regionUnlocked, townStats, upgradeTown, working, lockedAt, lockedVisible, freeSlot, progress, position, moveBasket, reserveBasket, sortBoard, columns, size, max, maxEnergy, rechargeMs, startGems, energyPacks, buyEnergy, initial, parse, move, recharge, spawn,
    levelAnimals, levelChests, levelGiftsSince,
    recipes, catItemRecipes, dogItemRecipes, mouseItemRecipes, rabbitItemRecipes, tripleRecipes: allTripleRecipes, prismaticRecipes, hybridLevel, hybridOrder, hybridCount, discoveryBonus, finishHybrid, skipCost, skipHybrid,
    order, deliver, pair, spaceCandidate, makeSpace, load, save, dogLevel, dogsUnlocked, dogItemLevel, dogItemsUnlocked, storageLevel, storageUnlocked, storageCosts, maxStorage, gemMin, gemMax, gemChest, gemValues, isGem, openGemChest, collectGemItem, energyMin, energyMax, energyChest, energyValues, isEnergy, openEnergyChest, collectEnergyItem, townHall, storageBox, storeAnimal, retrieveAnimal, expandStorage, collectionRewards, collectionProgress, claimCollectionReward, collectionRoad, totalDiscoveries, claimRoadReward, ensureDailyShop, buyDailyShop, refreshDailyShop, refreshShopCosts, msUntilMidnight, bumpStats, achievementList, claimAchievement, unlockedTitles, unlockedBadges, updateProfile, avatarPrice, isAvatarUnlocked, unlockAvatar, updateTutorial, basketStage, basketSprite, basketUpgradeBlockReason, basketUpgradeCosts, basketOdds, upgradeBasket, basketUpgrader, useBasketUpgrader, mouseLevel, miceUnlocked, isMouse, rabbitLevel, rabbitsUnlocked, isRabbit, rabbitCode, rabbitMax, rabbitMin, rabbitItemMin, rabbitItemMax, isRabbitItem, prismaticLevel, prismaticUnlocked, parents, catItemMin, catItemMax, isCatItem, dogItemMin, dogItemMax, isDogItem, mouseItemMin, mouseItemMax, isMouseItem, catMax, isCat, dogMax, isDog, mouseMax, mouseCode, catCode, maxLevelOf, nextPiece, prevPiece, maxDiscoveries, levelOf };
})();
if (typeof module !== "undefined") module.exports = Tahta;
