// ===== 1. הגדרות, ענן ומשתמש מחובר =====
// החיבור ל-Supabase (המפתח הזה ציבורי ובטוח - ההרשאות נאכפות בשרת)
const SUPABASE_URL = "https://fzvvwmhlgxdfmivfsjki.supabase.co";
const SUPABASE_KEY = "sb_publishable_ohHtg61qPFmAzW86O2o4ZA_DPmi4V1q";
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let USER = null;          // המשתמש שהאפליקציה מציגה עכשיו (id)
let MY_ID = null;         // המשתמש המחובר. כשמאסטר צופה במשתמש אחר - USER שונה ממנו
let MY_PROFILE = null;    // { name, role, blocked }
let USERS = {};           // שמות לתצוגה
let currentTab = "workout";

// ===== 2. רשימת התרגילים (ברירת המחדל של עומרי) =====
// min = מינימום חזרות, max = מקסימום חזרות, step = בכמה ק״ג להעלות
// null = אין מספר קבוע (כמה שיותר)
const DEFAULT_EXERCISES = {
  "מתח רחב":                  { min: null, max: 12, step: 2.5 },
  "מתח צר":                   { min: 10, max: 12, step: 2.5 },
  "חתירה בעמידה":             { min: 8,  max: 10, step: 2 },
  "פשיטות גב בכיסא רומי":     { min: 12, max: 15, step: 2 },
  "לחיצת חזה בשיפוע נייטרלי": { min: 10, max: 12, step: 2 },
  "לחיצת חזה בשיפוע חיובי":   { min: 10, max: 12, step: 2 },
  "לחיצת חזה בשיפוע שלילי":   { min: 10, max: 12, step: 2 },
  "פרפר בשיפוע נייטרלי":      { min: 10, max: 12, step: 1 },
  "שכיבות סמיכה":             { min: null, max: null, step: 0 },
  "לאנצים (לכל רגל)":         { min: 10, max: 12, step: 2 },
  "תאומים במדרגה":            { min: 15, max: 20, step: 2 },
  "לחיצת כתף":                { min: 8,  max: 10, step: 2 },
  "הרחקה לצדדים":             { min: 10, max: 12, step: 1 },
  "כתף אחורית על ספסל":       { min: 10, max: 12, step: 1 },
  "כפיפת מרפקים":             { min: 10, max: 12, step: 1 },
  "פטישים":                   { min: 10, max: 12, step: 1 },
  "לחיצה צרפתית":             { min: 10, max: 12, step: 1 },
  "משקולת מאחורי הראש":       { min: 10, max: 12, step: 1 },
  "פלנק סטטי":                { sets: 1, unit: "sec", min: null, max: null, step: 0, group: "בטן", note: "אפשר להוסיף משקל" }
};

// ===== 3. התוכנית (ברירת המחדל של עומרי) =====
const DEFAULT_PROGRAM = {
  A: ["מתח רחב", "לחיצת חזה בשיפוע נייטרלי", "חתירה בעמידה", "פרפר בשיפוע נייטרלי",
      "לאנצים (לכל רגל)", "לחיצת כתף", "הרחקה לצדדים", "תאומים במדרגה",
      "כפיפת מרפקים", "לחיצה צרפתית", "פלנק סטטי"],
  B: ["מתח צר", "לחיצת חזה בשיפוע חיובי", "פשיטות גב בכיסא רומי", "שכיבות סמיכה",
      "לאנצים (לכל רגל)", "הרחקה לצדדים", "כתף אחורית על ספסל", "תאומים במדרגה",
      "פטישים", "משקולת מאחורי הראש", "פלנק סטטי"],
  C: ["מתח רחב", "לחיצת חזה בשיפוע שלילי", "חתירה בעמידה", "שכיבות סמיכה",
      "לאנצים (לכל רגל)", "לחיצת כתף", "כתף אחורית על ספסל", "תאומים במדרגה",
      "כפיפת מרפקים", "לחיצה צרפתית", "פלנק סטטי"]
};

// ===== 3ב. התוכנית של איליי =====
// group = קבוצת שרירים (להחלפת תרגילים), sets = מספר סטים, unit: "sec" = שניות
// start = משקל התחלתי, note = הערה שמופיעה ליד התרגיל
const ILAY_EXERCISES = {
  "היפטרסט בסמית משין":           { group: "ישבן ורגליים", min: 8,  max: 10, step: 2.5,  start: 15,   note: "משקל לכל צד" },
  "הרחקת ירכיים במכונה":          { group: "ישבן ורגליים", min: 12, max: 15, step: 2.5,  start: 57.5 },
  "לחיצת רגליים":                 { group: "ישבן ורגליים", min: 8,  max: 10, step: 2.5,  start: 20,   note: "משקל לכל צד" },
  "פשיטות גב בכיסא רומי":         { group: "ישבן ורגליים", min: 10, max: 12, step: 2.5,  start: 10,   note: "משקל בידיים" },
  "פשיטת מרפקים עם כבל בעמידה":   { group: "יד אחורית",    min: 10, max: 12, step: 1.25, start: 8.75 },
  "פשיטת מרפק מעל הראש":          { group: "יד אחורית",    min: 10, max: 12, step: 1,    start: 4 },
  "פולדאון בסופינציה":            { group: "גב",           min: 10, max: 12, step: 2.5,  start: 27.5 },
  "פולדאון רחב / משולש צר":       { group: "גב",           min: 8,  max: 10, step: 2.5,  start: 27.5 },
  "חתירה בהישענות במכונה":        { group: "גב",           min: 9,  max: 11, step: 2.5,  start: 25 },
  "פרפר הפוך":                    { group: "כתף אחורית",   min: 7,  max: 10, step: 2.5,  start: 17.5 },
  "פרפר בישיבה במכונה":           { group: "חזה",          min: 10, max: 12, step: 2.5,  start: 20 },
  "כפיפות בטן":                   { group: "בטן", sets: 2, min: 25, max: 27, step: 0 },
  "אלכסונים – מרפקים לברכיים":    { group: "בטן", sets: 1, unit: "sec", min: null, max: null, step: 0, note: "יעד 90 שניות" },
  "פלנק":                         { group: "בטן", sets: 1, unit: "sec", min: null, max: null, step: 0, note: "יעד 55 שניות" },
  "אלכסונים עם משקל":             { group: "בטן", sets: 2, min: 30, max: 30, step: 1,    start: 8 }
};

const ILAY_PROGRAM = {
  A: ["היפטרסט בסמית משין", "הרחקת ירכיים במכונה", "פשיטת מרפקים עם כבל בעמידה",
      "פולדאון בסופינציה", "פשיטת מרפק מעל הראש"],
  B: ["לחיצת רגליים", "פשיטות גב בכיסא רומי", "פולדאון רחב / משולש צר",
      "פרפר הפוך", "פרפר בישיבה במכונה", "חתירה בהישענות במכונה"],
  "בטן": ["כפיפות בטן", "אלכסונים – מרפקים לברכיים", "פלנק", "אלכסונים עם משקל"]
};

// תוכנית ברירת המחדל של כל משתמש
const DEFAULTS = {
  omri: { program: DEFAULT_PROGRAM, exercises: DEFAULT_EXERCISES },
  wife: { program: ILAY_PROGRAM, exercises: ILAY_EXERCISES }
};

// למי יש אימון גמיש: 🔄 החלפה, ➖ הסרה ו-➕ הוספה של תרגילים לאותו יום
// ההגדרות של המשתמש (נשמרות עם הנתונים שלו):
// template = התוכנית ההתחלתית ("omri" / "wife"), simple = בלי טיימר/סטטיסטיקות, flex = החלפת תרגילים
function userSettings() {
  return loadData().settings || {};
}

function isFlex() {
  return !!userSettings().flex;
}

function isSimple() {
  return !!userSettings().simple;
}

function hasTimer() {
  return !isSimple();
}

function hasSupersets() {
  return !isSimple();
}

function copy(obj) {
  return JSON.parse(JSON.stringify(obj));
}

// ===== 4. שמירה וטעינה מהזיכרון של הדפדפן =====
function loadData() {
  return JSON.parse(localStorage.getItem("fitness_" + USER)) || { logs: {} };
}

function saveData(data) {
  data.savedAt = Date.now();
  localStorage.setItem("fitness_" + USER, JSON.stringify(data));
  schedulePush();   // שמירה גם בענן
}

// התוכנית של המשתמש: אם נערכה - מהזיכרון, אחרת ברירת המחדל
function getProgram() {
  const data = loadData();
  if (data.program) return data.program;
  const t = (data.settings || {}).template;
  return DEFAULTS[t] ? copy(DEFAULTS[t].program) : {};
}

function getExercises() {
  const data = loadData();
  if (data.exercises) return data.exercises;
  const t = (data.settings || {}).template;
  return DEFAULTS[t] ? copy(DEFAULTS[t].exercises) : {};
}

function saveProgram(program, exList) {
  const data = loadData();
  data.program = program;
  data.exercises = exList;
  saveData(data);
}

// התאריך של היום כמו שהוא נשמר ברישומים (26.11.2026)
function todayHe() {
  return new Date().toLocaleDateString("he-IL");
}

function getLogs(name) {
  return loadData().logs[name] || [];
}

// הפעם האחרונה שעשית את התרגיל - לפני היום
function getLastLog(name) {
  const logs = getLogs(name).filter(l => l.date !== todayHe());
  if (!logs.length) return null;
  const last = logs[logs.length - 1];
  if (!last.deload) return last;
  // אחרי Deload: מצרפים את האימון האחרון שלפניו (סוף הבלוק הקודם)
  const before = logs.filter(l => !l.deload).pop() || null;
  return Object.assign({}, last, { before: before });
}

// מה שכבר נשמר היום (אם יש)
function getTodayLog(name) {
  return getLogs(name).find(l => l.date === todayHe()) || null;
}

// ===== 5. היעד לאימון של היום =====
function setsOf(ex) {
  return ex.sets || 3;
}

function unitOf(ex) {
  return ex.unit === "sec" ? "שניות" : "חזרות";
}

// הקושי של כל סט (ברישומים ישנים יש רק קושי אחד לכל התרגיל)
function diffsOf(log, sets) {
  const list = [];
  for (let s = 0; s < sets; s++) {
    list.push((log.diffs && log.diffs[s]) || log.difficulty || 0);
  }
  return list;
}

// מחשב כמה לעשות היום לפי הפעם הקודמת.
// posToday = המקום של התרגיל באימון של היום (1 = ראשון)
function nextTarget(ex, last, posToday) {
  if (!last) return null;
  const sets = setsOf(ex);
  const add = ex.unit === "sec" ? 5 : 1;   // בשניות מוסיפים 5, בחזרות 1
  const lastReps = [];
  for (let s = 0; s < sets; s++) lastReps.push(last.reps[s] || 0);
  const lastDiffs = diffsOf(last, sets);
  const best = Math.max(...lastReps);

  // 📦 אחרי Deload מתחיל בלוק חדש: ממשקל העבודה שהגעת אליו בסוף הבלוק הקודם,
  // עם מינימום החזרות (בתרגילי "כמה שיותר" - החזרות מאותו אימון)
  if (last.deload) {
    const end = last.before || last;
    const reps = [];
    for (let s = 0; s < sets; s++) reps.push(ex.min || end.reps[s] || Math.max(...end.reps));
    return { weight: end.weight, reps: reps, afterDeload: true, from: end };
  }

  // היום התרגיל מגיע מאוחר יותר באימון (3 מקומות ומעלה) - כבר עייפים
  const later = !!(posToday && last.pos && posToday - last.pos >= 3);
  const earlier = !!(posToday && last.pos && last.pos - posToday >= 3);

  // הגעת למקסימום בכל הסטים (ולא הכול היה על 10) - עולים במשקל
  if (ex.max && lastReps.every(r => r >= ex.max) && !lastDiffs.every(d => d >= 10)) {
    return { weight: last.weight + ex.step, reps: lastReps.map(() => ex.min || "מקס׳"), up: ex.step > 0 };
  }

  // כל סט לפי הקושי שלו: קל (6 ומטה) +2, בינוני +1, קשה מאוד (10) - אותו דבר
  let allSame = true;
  const reps = lastReps.map((r, s) => {
    const base = r || best;
    const d = lastDiffs[s];
    let plus = add;
    if (later || d >= 10) plus = 0;
    else if (d && d <= 6) plus = add * 2;
    if (plus > 0) allSame = false;
    const next = base + plus;
    return ex.max ? Math.min(next, ex.max) : next;
  });

  return { weight: last.weight, reps: reps, later: later, earlier: earlier, same: allSame && !later };
}

function recommendation(ex, last, posToday) {
  if (!last) {
    if (ex.min) return "🎯 פעם ראשונה: התחל ב-" + ex.min + " " + unitOf(ex) + " בכל סט";
    return "🎯 פעם ראשונה: כמה שיותר " + unitOf(ex) + " בכל סט";
  }
  const t = nextTarget(ex, last, posToday);
  const w = t.weight > 0 ? t.weight + " ק״ג × " : "";
  const u = ex.unit === "sec" ? " שנ׳" : "";
  const diffs = diffsOf(last, setsOf(ex)).filter(d => d);

  let text = "📋 פעם קודמת (" + last.date + (last.deload ? ", 🔻 Deload" : "") +
             (last.pos ? ", תרגיל #" + last.pos : "") + (last.superset ? " 🔗" : "") + "): " +
             logText(last) + u + (diffs.length ? " · קושי " + diffs.join("/") : "");
  if (last.note) text += "<br>📝 " + last.note;
  text += "<br><b>🎯 היום: " + w + t.reps.join(" / ") + u + "</b>";
  if (t.up) text += " 🔥 עולים במשקל!";
  if (t.afterDeload) text += "<br>📦 בלוק חדש – מתחילים ממשקל העבודה של סוף הבלוק הקודם (" + t.from.date + ")";
  if (t.later) text += "<br>🕐 היום התרגיל מאוחר יותר באימון (#" + posToday + " במקום #" + last.pos + ") – מספיק לשמור על אותו דבר";
  else if (t.earlier) text += "<br>⚡ היום התרגיל מוקדם יותר באימון – הזדמנות לשבור שיא";
  if (t.same) text += " (היה קשה – חוזרים על אותו דבר)";
  return text;
}

// השיא בתרגיל
function recordText(name, ex) {
  const logs = getLogs(name);
  if (!logs.length) return "";
  if (ex.unit === "sec") {
    let best = logs[0];
    logs.forEach(l => { if (Math.max(...l.reps) > Math.max(...best.reps)) best = l; });
    return "🏆 שיא: " + Math.max(...best.reps) + " שנ׳" + (best.weight > 0 ? " עם " + best.weight + " ק״ג" : "");
  }
  const maxW = Math.max(...logs.map(l => l.weight));
  if (maxW > 0) return "🏆 שיא: " + maxW + " ק״ג";
  return "🏆 שיא: " + Math.max(...logs.map(l => Math.max(...l.reps))) + " חזרות בסט";
}

function targetText(ex) {
  const sets = setsOf(ex) === 1 ? "סט אחד" : setsOf(ex) + " סטים";
  let t;
  if (!ex.max) t = sets + " × מקסימום " + unitOf(ex);
  else if (!ex.min) t = sets + " × מקסימום (יעד " + ex.max + ")";
  else if (ex.min === ex.max) t = sets + " × " + ex.max + " " + unitOf(ex);
  else t = sets + " × " + ex.min + "–" + ex.max + " " + unitOf(ex);
  return t + (ex.note ? " · " + ex.note : "");
}

function suggestedWeight(ex, last, posToday) {
  if (!last) return ex.start || "";
  return nextTarget(ex, last, posToday).weight;
}

// ===== 6. הצגת התרגילים של אימון =====
// האימון של היום: אם שינית משהו היום (החלפה/הסרה/הוספה) - הרשימה ששונתה,
// אחרת - התוכנית הרגילה. כל פריט: name = מה שעושים, orig = מה שהיה בתוכנית
function getTodayList(letter) {
  const data = loadData();
  const s = data.session;
  if (s && s.date === todayHe() && s.lists && s.lists[letter]) return s.lists[letter];
  return (getProgram()[letter] || []).map(n => ({ name: n, orig: n }));
}

// שמירת השינויים של היום (מחר האימון חוזר לתוכנית הרגילה)
function saveTodayList(letter, list) {
  const data = loadData();
  if (!data.session || data.session.date !== todayHe()) data.session = { date: todayHe(), lists: {} };
  data.session.lists[letter] = list;
  saveData(data);
  renderWorkout(letter);
}

function isTodayChanged(letter) {
  const data = loadData();
  const s = data.session;
  return !!(s && s.date === todayHe() && s.lists && s.lists[letter]);
}

// איזה תרגיל עושים בפועל במקום הזה
function slotName(letter, i) {
  return getTodayList(letter)[i].name;
}

// ההגדרות של התרגיל. בהחלפה - מספר הסטים נשאר של התרגיל המקורי (שומר על הנפח)
function slotSettings(letter, i) {
  const exList = getExercises();
  const item = getTodayList(letter)[i];
  const original = exList[item.orig] || {};
  const actual = exList[item.name] || { min: null, max: null, step: 2 };
  let sets = setsOf(original);
  if (isDeload(letter)) sets = Math.min(2, sets);   // 🔻 Deload: 2 סטים
  return Object.assign({}, actual, { sets: sets });
}

// 🔄 חלופות: התרגילים החלופיים שהוגדרו לתרגיל (alts),
// ותרגילים מאותה קבוצת שרירים מהאימונים האחרים - שעוד לא נמצאים באימון של היום
function swapOptions(letter, i) {
  const program = getProgram();
  const exList = getExercises();
  const list = getTodayList(letter);
  const original = exList[list[i].orig] || {};
  const used = list.map(x => x.name);
  const options = [];

  (original.alts || []).forEach(n => {
    if (!used.includes(n) && !options.includes(n)) options.push(n);
  });

  if (original.group) {
    Object.keys(program).forEach(k => {
      if (k === letter) return;
      program[k].forEach(n => {
        const sameGroup = (exList[n] || {}).group === original.group;
        if (sameGroup && !used.includes(n) && !options.includes(n)) options.push(n);
      });
    });
  }
  return options;
}

function toggleSwapList(i) {
  document.getElementById("swap" + i).classList.toggle("show");
}

// בחירת חלופה (index = -1 חוזר לתרגיל המקורי)
function pickSwap(letter, i, index) {
  const list = getTodayList(letter);
  list[i].name = index < 0 ? list[i].orig : swapOptions(letter, i)[index];
  saveTodayList(letter, list);
}

// ➖ הסרת תרגיל מהאימון של היום
function removeFromToday(letter, i) {
  const list = getTodayList(letter);
  if (!confirm("להסיר את " + list[i].name + " מהאימון של היום?")) return;
  list.splice(i, 1);
  saveTodayList(letter, list);
}

// ➕ הוספת תרגיל: מהמאגר או תרגיל חדש לגמרי. permanent = גם לתוכנית הקבועה
function addToToday(letter, permanent) {
  const msg = document.getElementById("addMsg");
  let name = document.getElementById("addExSelect").value;
  if (!name) {
    msg.textContent = "⚠️ בחר תרגיל";
    return;
  }
  const exList = getExercises();

  // ✏️ תרגיל חדש שלא במאגר - נשמר במאגר של המתאמן
  if (name === "__new") {
    name = document.getElementById("customExName").value.trim();
    if (!name) {
      msg.textContent = "⚠️ צריך לכתוב שם לתרגיל";
      return;
    }
    if (!exList[name]) {
      exList[name] = {
        group: document.getElementById("customExGroup").value || null,
        sets: 3,
        min: Number(document.getElementById("customExMin").value) || 8,
        max: Number(document.getElementById("customExMax").value) || 12,
        step: Number(document.getElementById("customExStep").value) || 2.5,
        warmup: document.getElementById("customExWarm").checked,
        custom: true
      };
    }
    const data = loadData();
    data.exercises = exList;
    saveData(data);
  }

  // לתוכנית הקבועה
  if (permanent) {
    const program = getProgram();
    if (!program[letter].includes(name)) program[letter].push(name);
    saveProgram(program, exList);
  }

  // לאימון של היום
  const list = getTodayList(letter);
  if (!list.some(x => x.name === name)) list.push({ name: name, orig: name });
  if (permanent && !isTodayChanged(letter)) {
    renderWorkout(letter);   // אין שינויים להיום - התוכנית החדשה כבר כוללת אותו
  } else {
    saveTodayList(letter, list);
  }
}

// ↩️ חזרה לאימון הרגיל
function resetToday(letter) {
  const data = loadData();
  if (data.session && data.session.lists) delete data.session.lists[letter];
  saveData(data);
  renderWorkout(letter);
}

// ----- סופר-סט 🔗 -----
// קבוע: data.links = { A: ["לחיצת כתף"] } = התרגיל מחובר לתרגיל שאחריו
// להיום בלבד: data.todayLinks = { date, map: { A: { "לחיצת כתף": true/false } } }
function getLinks() {
  return loadData().links || {};
}

function isLinked(letter, i) {
  const list = getTodayList(letter);
  if (i >= list.length - 1) return false;
  const data = loadData();
  const t = data.todayLinks;
  const name = list[i].name;
  if (t && t.date === todayHe() && t.map[letter] && name in t.map[letter]) return t.map[letter][name];
  return (getLinks()[letter] || []).includes(list[i].orig);
}

// חיבור/ניתוק להיום בלבד
function toggleTodayLink(letter, i) {
  const data = loadData();
  if (!data.todayLinks || data.todayLinks.date !== todayHe()) data.todayLinks = { date: todayHe(), map: {} };
  if (!data.todayLinks.map[letter]) data.todayLinks.map[letter] = {};
  const now = isLinked(letter, i);
  data.todayLinks.map[letter][getTodayList(letter)[i].name] = !now;
  saveData(data);
  renderWorkout(letter);
}

// ----- סטופר לתרגילים בזמן (פלנק) -----
let sw = null;

function toggleStopwatch(i, best) {
  if (sw && sw.i === i) {
    stopStopwatch();
    return;
  }
  if (sw) stopStopwatch();
  unlockAudio();
  sw = { i: i, start: Date.now(), best: best || 0, beeped: false };
  document.getElementById("swBtn" + i).textContent = "⏹️ עצור";
  sw.interval = setInterval(() => {
    const sec = Math.floor((Date.now() - sw.start) / 1000);
    if (sw.best && sec > sw.best && !sw.beeped) {
      sw.beeped = true;
      beep();   // צפצוף כשעוברים את השיא
    }
    document.getElementById("sw" + i).textContent = timeText(sec) + (sw.beeped ? " 🏆" : "");
  }, 200);
}

function stopStopwatch() {
  if (!sw) return;
  const i = sw.i;
  const sec = Math.floor((Date.now() - sw.start) / 1000);
  clearInterval(sw.interval);
  sw = null;
  // הזמן נכנס לסט הראשון שעוד ריק
  for (let s = 0; ; s++) {
    const input = document.getElementById("r" + i + "-" + s);
    if (!input) break;
    if (!input.value) {
      input.value = sec;
      break;
    }
  }
  const btn = document.getElementById("swBtn" + i);
  if (btn) btn.textContent = "⏱️ התחל";
}

// ----- הערות לאימון -----
function noteKey(letter) {
  return todayHe() + " · אימון " + letter;
}

function saveWorkoutNote(letter) {
  const data = loadData();
  if (!data.workoutNotes) data.workoutNotes = {};
  const text = document.getElementById("workoutNote").value.trim();
  if (text) data.workoutNotes[noteKey(letter)] = text;
  else delete data.workoutNotes[noteKey(letter)];
  saveData(data);
  document.getElementById("workoutNoteMsg").textContent = "✅ ההערה נשמרה";
}

// 🔥 שורת סט החימום: "סט חימום: 70 ק״ג × 10 חזרות"
function warmLine(ex) {
  if (!ex.warmW && !ex.warmR && !ex.warmup) return "";
  let t = "🔥 סט חימום";
  if (ex.warmW || ex.warmR) t += ": ";
  if (ex.warmW) t += ex.warmW + " ק״ג";
  if (ex.warmW && ex.warmR) t += " × ";
  if (ex.warmR) t += ex.warmR + " חזרות";
  return t;
}

function toggleExEdit(i) {
  const box = document.getElementById("exEdit" + i);
  box.style.display = box.style.display === "none" ? "" : "none";
}

// ✏️ המתאמן משנה בעצמו את טווח החזרות ואת סט החימום של תרגיל
function saveExSettings(letter, i) {
  const name = slotName(letter, i);
  const exList = getExercises();
  const old = exList[name] || {};
  const min = Number(document.getElementById("em" + i).value) || null;
  const max = Number(document.getElementById("ex" + i).value) || null;
  if (min && max && min > max) {
    alert("⚠️ המינימום גדול מהמקסימום");
    return;
  }
  const warmW = Number(document.getElementById("ewk" + i).value) || null;
  const warmR = Number(document.getElementById("ewr" + i).value) || null;
  exList[name] = Object.assign({}, old, {
    min: min,
    max: max,
    warmW: warmW,
    warmR: warmR,
    warmup: !!(warmW || warmR)
  });
  const data = loadData();
  data.exercises = exList;
  saveData(data);
  renderWorkout(letter);
}

// תרגילים ישנים שבהם החימום נכתב בהערה ("🔥 סט חימום: 70 ק״ג") - מעבירים לשדות מסודרים
function normalizeWarmups() {
  const data = loadData();
  if (!data.exercises) return;
  let changed = false;
  Object.values(data.exercises).forEach(ex => {
    if (!ex.note || !/חימום/.test(ex.note)) return;
    const m = ex.note.match(/חימום:?\s*([\d.]+)/);
    if (m && !ex.warmW) ex.warmW = Number(m[1]);
    ex.warmup = true;
    // מוחקים את החלק של החימום מההערה
    ex.note = ex.note.split("·").map(x => x.trim()).filter(x => !/חימום/.test(x)).join(" · ") || null;
    changed = true;
  });
  if (changed) saveData(data);
}

function renderWorkout(letter) {
  if (sw) {
    clearInterval(sw.interval);
    sw = null;
  }
  const list = document.getElementById("exerciseList");
  list.innerHTML = "";
  const flex = isFlex();
  const supersets = hasSupersets();
  const today = getTodayList(letter);

  // סיכום הנפח של היום
  let totalSets = 0;
  today.forEach((x, i) => totalSets += setsOf(slotSettings(letter, i)));
  const planned = (getProgram()[letter] || []).reduce((sum, n) => sum + setsOf(getExercises()[n] || {}), 0);
  const summary = document.createElement("div");
  summary.className = "result-box volume-box";
  summary.innerHTML = (hasStats() ? sessionHtml(letter) : "") + deloadHtml(letter) +
    `<p>📊 היום: <b>${today.length} תרגילים · ${totalSets} סטים</b>` +
    (totalSets !== planned ? ` <span class="target">(בתוכנית: ${planned})</span>` : "") + "</p>";
  list.appendChild(summary);

  today.forEach((item, i) => {
    const name = item.name;
    const ex = slotSettings(letter, i);
    const pos = i + 1;                      // המקום של התרגיל באימון של היום
    const last = getLastLog(name);
    const todayLog = getTodayLog(name);    // אם כבר שמרת היום - הנתונים חוזרים לשדות
    const deload = isDeload(letter);
    const t = deload ? deloadTarget(name, ex) : nextTarget(ex, last, pos);    // היעד להיום
    const swapped = name !== item.orig;
    const inSuperset = supersets && (isLinked(letter, i) || (i > 0 && isLinked(letter, i - 1)));

    // 🔄 החלפה ו-➖ הסרה (אימון גמיש)
    let swapHtml = "";
    let buttons = "";
    if (flex) {
      const options = swapOptions(letter, i);
      let chips = options.map((o, k) =>
        `<button class="chip" onclick="pickSwap('${letter}', ${i}, ${k})">${o}</button>`).join("");
      if (swapped) chips += `<button class="chip" onclick="pickSwap('${letter}', ${i}, -1)">↩️ חזרה ל${item.orig}</button>`;
      if (!chips) chips = "<p class='target'>אין חלופה מאותה קבוצת שרירים באימון השני. אפשר להסיר ➖ ולהוסיף תרגיל אחר למטה</p>";
      swapHtml = `<div class="swap-list chips" id="swap${i}">${chips}</div>`;
      buttons = `<button class="swap-btn" onclick="toggleSwapList(${i})">🔄 החלף</button>
        <button class="swap-btn" onclick="removeFromToday('${letter}', ${i})">➖</button>`;
    }

    // שורת הסטים + שורת קושי לכל סט
    const startW = todayLog ? todayLog.weight : (deload ? t.weight : suggestedWeight(ex, last, pos));
    // 🔥 סט חימום - שורת טקסט בתחילת התרגיל
    const warmText = warmLine(ex);

    let repInputs = `<input type="number" id="w${i}" placeholder="ק״ג" value="${startW}">`;
    let diffInputs = `<span class="diff-label">קושי</span>`;
    const todayDiffs = todayLog ? diffsOf(todayLog, setsOf(ex)) : [];
    for (let s = 0; s < setsOf(ex); s++) {
      const value = todayLog ? (todayLog.reps[s] || "") : "";
      const hint = (t && typeof t.reps[s] === "number") ? "יעד " + t.reps[s] : "סט " + (s + 1);
      repInputs += `<input type="number" id="r${i}-${s}" placeholder="${hint}" value="${value}">`;
      diffInputs += `<input type="number" id="q${i}-${s}" min="1" max="10" placeholder="1-10" value="${todayDiffs[s] || ""}">`;
    }

    // 🔺 פירמידה הפוכה: משקל נפרד לכל סט + עמודת חימום
    const pyramid = isPyramid(ex) && !deload;
    const pyrTarget = pyramid ? pyramidTarget(ex, last) : null;

    // סטופר לתרגילים בזמן
    let stopwatch = "";
    if (ex.unit === "sec") {
      const best = getLogs(name).reduce((m, l) => Math.max(m, ...l.reps), 0);
      stopwatch = `<div class="stopwatch">
        <b id="sw${i}">0:00</b>
        <button class="swap-btn" id="swBtn${i}" onclick="toggleStopwatch(${i}, ${best})">⏱️ התחל</button>
      </div>`;
    }

    const card = document.createElement("div");
    card.className = "exercise-card" + (inSuperset ? " in-superset" : "");
    card.innerHTML = `
      <div class="ex-head">
        <h3>${pos}. ${name}</h3>
        <span>
          <button class="swap-btn" onclick="toggleExEdit(${i})">✏️</button>
          ${buttons}
        </span>
      </div>
      ${swapped ? `<p class="target">🔄 במקום: ${item.orig}</p>` : ""}
      ${swapHtml}
      <p class="target">${targetText(ex)}</p>
      ${warmText && !pyramid ? `<p class="warm-line">${warmText}</p>` : ""}
      <div class="ex-edit" id="exEdit${i}" style="display: none">
        <div class="ex-edit-grid">
          <label>מינימום חזרות<input type="number" id="em${i}" value="${ex.min || ""}" placeholder="כמה שיותר"></label>
          <label>מקסימום חזרות<input type="number" id="ex${i}" value="${ex.max || ""}" placeholder="בלי יעד"></label>
          <label>🔥 חימום – ק״ג<input type="number" id="ewk${i}" value="${ex.warmW || ""}" placeholder="בלי חימום"></label>
          <label>🔥 חימום – חזרות<input type="number" id="ewr${i}" value="${ex.warmR || ""}" placeholder="-"></label>
        </div>
        <button onclick="saveExSettings('${letter}', ${i})">שמור</button>
      </div>
      <p class="target">${recordText(name, ex)}</p>
      ${hasStats() && stuckText(name) ? `<p class="stuck">${stuckText(name)}</p>` : ""}
      <p class="tip">${deload ? deloadText(ex, t) : (pyramid ? pyramidText(last, pyrTarget) : recommendation(ex, last, pos))}</p>
      ${stopwatch}
      ${pyramid ? pyramidGrid(i, ex, todayLog, last, pyrTarget) : `<div class="sets">${repInputs}</div>
      <div class="sets diffs">${diffInputs}</div>`}
      <input type="text" id="n${i}" placeholder="📝 הערה לתרגיל (לא חובה)" value="${todayLog && todayLog.note ? todayLog.note : ""}">
      <button onclick="saveExercise('${letter}', ${i})">שמור תרגיל</button>
      <p class="msg" id="m${i}"></p>
    `;
    list.appendChild(card);

    // 🔗 חיבור לסופר-סט עם התרגיל הבא
    if (supersets && i < today.length - 1) {
      const linked = isLinked(letter, i);
      const linkBar = document.createElement("button");
      linkBar.className = "link-bar" + (linked ? " linked" : "");
      linkBar.textContent = linked ? "🔗 סופר-סט עם התרגיל הבא · לחץ לניתוק" : "🔗 חבר לסופר-סט";
      linkBar.addEventListener("click", () => toggleTodayLink(letter, i));
      list.appendChild(linkBar);
    }
  });

  // ➕ הוספת תרגיל: מהמאגר (לפי קבוצות שרירים) או תרגיל חדש
  {
    const exList = getExercises();
    const used = today.map(x => x.name);
    const byGroup = {};
    Object.keys(exList).filter(n => !used.includes(n)).forEach(n => {
      const g = exList[n].group || "אחר";
      if (!byGroup[g]) byGroup[g] = [];
      byGroup[g].push(n);
    });
    let options = "<option value=''>בחר תרגיל...</option>";
    Object.keys(byGroup).forEach(g => {
      options += `<optgroup label="${g}">` + byGroup[g].map(n => `<option>${n}</option>`).join("") + "</optgroup>";
    });
    options += `<option value="__new">✏️ תרגיל חדש שלא ברשימה...</option>`;

    const groups = ["חזה", "גב", "רגליים", "ישבן ורגליים", "כתפיים", "יד קדמית", "יד אחורית", "בטן"];
    [...new Set(Object.values(exList).map(e => e.group).filter(g => g))].forEach(g => {
      if (!groups.includes(g)) groups.push(g);
    });

    const addBox = document.createElement("div");
    addBox.className = "exercise-card";
    addBox.innerHTML = `
      <h3>➕ הוספת תרגיל</h3>
      <select id="addExSelect" onchange="document.getElementById('newExBox').style.display = this.value === '__new' ? '' : 'none'">${options}</select>
      <div id="newExBox" style="display: none">
        <input type="text" id="customExName" placeholder="שם התרגיל">
        <select id="customExGroup">
          <option value="">קבוצת שרירים...</option>
          ${groups.map(g => `<option>${g}</option>`).join("")}
        </select>
        <div class="sets">
          <input type="number" id="customExMin" placeholder="מינ׳ חזרות (8)">
          <input type="number" id="customExMax" placeholder="מקס׳ חזרות (12)">
          <input type="number" id="customExStep" step="0.25" placeholder="עלייה בק״ג (2.5)">
        </div>
        <label class="check"><input type="checkbox" id="customExWarm" checked> 🔥 עם סט חימום</label>
        <p class="target">3 סטים + קושי לכל סט, כמו כל התרגילים. התרגיל נשמר במאגר שלך.</p>
      </div>
      <button onclick="addToToday('${letter}', false)">הוסף לאימון של היום</button>
      <button class="secondary-btn" onclick="addToToday('${letter}', true)">הוסף לתוכנית הקבועה (אימון ${letter})</button>
      <p class="msg" id="addMsg"></p>
      ${isTodayChanged(letter) ? `<button class="danger" onclick="resetToday('${letter}')">↩️ חזרה לאימון ${letter} הרגיל</button>` : ""}
    `;
    list.appendChild(addBox);
  }

  // 📝 הערות לאימון של היום
  const notes = loadData().workoutNotes || {};
  const noteBox = document.createElement("div");
  noteBox.className = "exercise-card";
  noteBox.innerHTML = `
    <h3>📝 הערות לאימון</h3>
    <textarea id="workoutNote" rows="3" placeholder="למשל: ישנתי רע, התחלתי מתח בסוף, חדר כושר עמוס...">${notes[noteKey(letter)] || ""}</textarea>
    <button onclick="saveWorkoutNote('${letter}')">שמור הערה</button>
    <p class="msg" id="workoutNoteMsg"></p>
  `;
  list.appendChild(noteBox);
}

// ===== 7. שמירת תרגיל =====
// שמירת רישום אחד. אם כבר שמרת את התרגיל היום - הרישום מתעדכן (לא נוצרת שורה חדשה)
// diffs = קושי לכל סט, extra = { note, superset, noRest }
function addLog(name, weight, reps, diffs, extra) {
  extra = extra || {};
  if (typeof diffs === "number") diffs = diffs ? [diffs] : [];   // אימון חופשי: קושי אחד
  const data = loadData();
  if (!data.logs[name]) data.logs[name] = [];
  const logs = data.logs[name];
  const today = todayHe();
  const existing = (logs.length && logs[logs.length - 1].date === today) ? logs[logs.length - 1] : null;

  // המקום של התרגיל באימון: כמה תרגילים אחרים כבר נשמרו היום + 1
  let pos = existing && existing.pos;
  if (!pos) {
    pos = Object.keys(data.logs).filter(n => n !== name && data.logs[n].some(l => l.date === today)).length + 1;
  }

  const entry = {
    date: today,
    time: Date.now(),
    weight: weight,
    reps: reps,
    diffs: diffs,
    difficulty: diffs.length ? Math.max(...diffs) : 0,
    pos: pos,
    note: extra.note || "",
    superset: !!extra.superset,
    warmup: extra.warmup || null,
    deload: !!extra.deload
  };
  if (extra.weights) entry.weights = extra.weights;   // 🔺 פירמידה: משקל לכל סט

  if (existing) {
    logs[logs.length - 1] = entry;   // מעדכנים את הרישום של היום
  } else {
    logs.push(entry);                // יום חדש - רישום חדש
  }
  saveData(data);
  if (!extra.noRest) startRest(getRestSeconds());   // טיימר מנוחה (לא באמצע סופר-סט)
}

// ניקוי: אם יש כמה רישומים באותו יום - נשאר רק האחרון
function cleanDuplicates() {
  const data = loadData();
  if (!data.logs) return;
  Object.keys(data.logs).forEach(name => {
    const byDate = {};
    data.logs[name].forEach(l => byDate[l.date] = l);
    data.logs[name] = Object.values(byDate);
  });
  localStorage.setItem("fitness_" + USER, JSON.stringify(data));
}

function saveExercise(letter, i) {
  const name = slotName(letter, i);
  const ex = slotSettings(letter, i);
  const pyramid = !!document.getElementById("pw" + i + "-0");   // 🔺 פירמידה הפוכה
  const reps = [];
  const diffs = [];
  const weights = [];
  for (let s = 0; s < setsOf(ex); s++) {
    reps.push(Number(document.getElementById("r" + i + "-" + s).value) || 0);
    diffs.push(Number(document.getElementById("q" + i + "-" + s).value) || 0);
    if (pyramid) weights.push(Number(document.getElementById("pw" + i + "-" + s).value) || 0);
  }
  // בפירמידה: המשקל הראשי של התרגיל = הכבד ביותר (בשביל שיאים וגרפים)
  const weight = pyramid ? Math.max(0, ...weights) : (Number(document.getElementById("w" + i).value) || 0);
  const note = document.getElementById("n" + i).value.trim();
  const msg = document.getElementById("m" + i);

  if (reps.every(r => r === 0)) {
    msg.textContent = "⚠️ צריך למלא לפחות סט אחד";
    return;
  }

  // סופר-סט: אם התרגיל מחובר לבא אחריו - בלי מנוחה, ישר לתרגיל הבא
  const supersets = hasSupersets();
  const linkedNext = supersets && isLinked(letter, i);
  const linkedPrev = supersets && i > 0 && isLinked(letter, i - 1);

  // שיא חדש?
  const before = getLogs(name).filter(l => l.date !== todayHe());
  const oldBest = before.reduce((m, l) => Math.max(m, ex.unit === "sec" ? Math.max(...l.reps) : l.weight), 0);
  const nowBest = ex.unit === "sec" ? Math.max(...reps) : weight;

  // סט החימום (אם יש)
  let warmup = null;
  const ww = document.getElementById("ww" + i);
  if (ww) {
    const w = Number(ww.value) || 0;
    const r = Number(document.getElementById("wr" + i).value) || 0;
    if (w || r) warmup = { w: w, r: r };
  }

  const deload = isDeload(letter);
  addLog(name, weight, reps, diffs, { note: note, superset: linkedNext || linkedPrev, noRest: linkedNext, warmup: warmup, deload: deload, weights: pyramid ? weights : null });
  if (deload) markDeloadDay();
  if (hasStats()) recordSession(letter);

  let text = linkedNext ? "✅ נשמר – ישר לתרגיל הבא 🔗" : "✅ נשמר!";
  if (before.length && nowBest > oldBest && !deload) text += " 🏆 שיא חדש!";
  msg.textContent = text;
}

// ===== 8. מעבר בין הלשוניות =====
function showTab(id) {
  currentTab = id;
  document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
  document.getElementById(id).classList.add("active");
  if (id === "history") renderHistory();
  if (id === "body") renderBody();
  if (id === "nutrition") showNutrition();
    if (id === "nutrition") renderMenu();
    if (id === "diary") showDiary();
  document.querySelectorAll(".menu button").forEach(b => {
    b.classList.toggle("active", b.dataset.tab === id);
  });
}

document.querySelectorAll(".menu button").forEach(b => {
  b.addEventListener("click", () => showTab(b.dataset.tab));
});

// ===== 9. בחירת אימון (A / B / C ...) =====
let currentWorkout = null;

function renderPicker() {
  const box = document.getElementById("workoutPicker");
  box.innerHTML = "";
  Object.keys(getProgram()).forEach(letter => {
    const b = document.createElement("button");
    b.className = "pick" + (letter === currentWorkout ? " active" : "");
    b.textContent = "אימון " + letter;
    b.addEventListener("click", () => {
      currentWorkout = letter;
      renderPicker();
      renderWorkout(letter);
    });
    box.appendChild(b);
  });
}

// ===== 10. היסטוריה והתקדמות =====
let historyCharts = [];   // הגרפים שמוצגים כרגע

function score(log) {
  const total = log.reps.reduce((a, b) => a + b, 0);
  return log.weight > 0 ? log.weight * total : total;
}

function logText(log) {
  if (log.weights) return pairsText(log);
  return (log.weight > 0 ? log.weight + " ק״ג × " : "") + log.reps.join("/");
}

// אחוז שינוי בין שני ערכים
function pct(before, now) {
  return before > 0 ? Math.round((now - before) / before * 100) : 0;
}
function pctText(p) {
  return (p > 0 ? "+" : "") + p + "%";
}
function pctClass(p) {
  return p > 0 ? "up" : p < 0 ? "down" : "";
}

// תאריך קצר לגרף (24.11)
function shortDate(d) {
  return d.split(".").slice(0, 2).join(".");
}

function renderHistory() {
  renderDashboard();
  const data = loadData();
  const box = document.getElementById("historyContent");
  const names = Object.keys(data.logs);

  historyCharts.forEach(c => c.destroy());
  historyCharts = [];

  if (names.length === 0) {
    box.innerHTML = "<p class='target'>עוד אין אימונים שמורים</p>";
    return;
  }

  const twoWeeksAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;
  let rows = "";
  let details = "";

  const groups = deloadGroups(data);   // 📦 הבלוקים (נפרדים ע״י אימוני Deload)

  names.forEach((name, n) => {
    const allLogs = data.logs[name];
    let logs = allLogs.filter(l => !l.deload);   // אימוני Deload לא נכנסים לחישובי ההתקדמות
    if (!logs.length) logs = allLogs;
    const now = logs[logs.length - 1];
    const before = logs.filter(l => l.time && l.time <= twoWeeksAgo).pop() || logs[0];
    const twoWeeks = pct(score(before), score(now));

    rows += `<tr>
      <td>${name}</td>
      <td>${logText(before)}</td>
      <td>${logText(now)}</td>
      <td class="${pctClass(twoWeeks)}">${pctText(twoWeeks)}</td>
    </tr>`;

    // אחוזים: מההתחלה ומהפעם הקודמת + שיא
    const fromStart = pct(score(logs[0]), score(now));
    const prev = logs.length > 1 ? logs[logs.length - 2] : null;
    const fromPrev = prev ? pct(score(prev), score(now)) : 0;
    const maxWeight = Math.max(...logs.map(l => l.weight));
    const best = maxWeight > 0
      ? maxWeight + " ק״ג"
      : Math.max(...logs.map(l => l.reps.reduce((a, b) => a + b, 0))) + " חזרות";

    // כל שורה מקבלת כפתור מחיקה. החדשה ביותר מופיעה למעלה.
    // אחרי ה-Deload הראשון - השורות מחולקות לבלוקים
    const byBlock = {};
    allLogs.forEach((l, index) => {
      const b = groups.length ? blockOf(parseHe(l.date), groups) : 0;
      if (!byBlock[b]) byBlock[b] = { rows: "", first: l, peak: 0, count: 0 };
      const blk = byBlock[b];
      if (!l.deload) { blk.peak = Math.max(blk.peak, l.weight); blk.count++; }
      const d = (l.diffs && l.diffs.some(x => x)) ? l.diffs.join("/") : (l.difficulty || "-");
      blk.rows = `<tr${l.deload ? ' class="deload-row"' : ""}>
        <td>${l.date}${l.deload ? " 🔻" : ""}</td>
        <td>${l.weights ? l.weights.join("/") : l.weight}</td>
        <td>${l.reps.join("/")}${l.warmup ? `<br><small class="target">🔥 ${l.warmup.w}×${l.warmup.r}</small>` : ""}</td>
        <td>${d}</td>
        <td>${l.pos ? "#" + l.pos : "-"}${l.superset ? " 🔗" : ""}</td>
        <td><button class="del" onclick="deleteLog('${name}', ${index})">🗑</button></td>
      </tr>` + (l.note ? `<tr class="note-row"><td colspan="6">📝 ${l.note}</td></tr>` : "") + blk.rows;
    });
    let logRows = "";
    Object.keys(byBlock).map(Number).sort((a, b) => b - a).forEach(b => {
      const blk = byBlock[b];
      const head = b ? `<tr class="block-row"><td colspan="6">📦 בלוק ${b} · מ-${blk.first.date} · ${blk.count} אימונים` +
        (blk.peak > 0 ? ` · שיא ${blk.peak} ק״ג` : "") + `</td></tr>` : "";
      logRows += head + blk.rows;
    });

    details += `<details data-ex="${n}">
      <summary>${name}</summary>
      <div class="progress-row">
        <div class="progress-pill">מההתחלה<b class="${pctClass(fromStart)}">${pctText(fromStart)}</b></div>
        <div class="progress-pill">מהפעם הקודמת<b class="${pctClass(fromPrev)}">${prev ? pctText(fromPrev) : "-"}</b></div>
        <div class="progress-pill">שיא<b>${best}</b></div>
      </div>
      <canvas class="ex-chart"></canvas>
      <table>
        <tr><th>תאריך</th><th>ק״ג</th><th>חזרות</th><th>קושי</th><th>מיקום</th><th></th></tr>
        ${logRows}
      </table>
    </details>`;
  });

  box.innerHTML = `
    <h3>סיכום התקדמות</h3>
    <div class="table-wrap">
      <table>
        <tr><th>תרגיל</th><th>לפני שבועיים</th><th>עכשיו</th><th>התקדמות</th></tr>
        ${rows}
      </table>
    </div>
    <p class="target">* ההתקדמות מחושבת לפי משקל × סך החזרות. אם עוד לא עברו שבועיים, מוצג האימון הראשון.</p>
    <h3>היסטוריה מלאה</h3>
    ${details}
    ${workoutNotesHtml(data)}
  `;

  // הגרף של כל תרגיל נבנה רק כשפותחים אותו
  box.querySelectorAll("details[data-ex]").forEach(d => {
    d.addEventListener("toggle", () => {
      if (d.open && !d.dataset.drawn) {
        d.dataset.drawn = "1";
        const chartLogs = data.logs[names[d.dataset.ex]].filter(l => !l.deload);
        drawExerciseChart(d.querySelector("canvas"), chartLogs.length ? chartLogs : data.logs[names[d.dataset.ex]]);
      }
    });
  });
}

// 📝 הערות האימונים (מהחדש לישן)
function workoutNotesHtml(data) {
  const notes = data.workoutNotes || {};
  const keys = Object.keys(notes).reverse();
  if (!keys.length) return "";
  return `<details><summary>📝 הערות אימונים</summary>
    <ul class="notes-list">${keys.map(k => `<li><b>${k}</b><br>${notes[k]}</li>`).join("")}</ul>
  </details>`;
}

// גרף התקדמות של תרגיל
function drawExerciseChart(canvas, logs) {
  const base = score(logs[0]);
  const chart = new Chart(canvas, {
    type: "line",
    data: {
      labels: logs.map(l => shortDate(l.date)),
      datasets: [{
        data: logs.map(l => score(l)),
        borderColor: "#f2dec3",
        backgroundColor: "rgba(242, 222, 195, 0.15)",
        fill: true,
        tension: 0.3,
        pointRadius: 4
      }]
    },
    options: {
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            // בלחיצה על נקודה: משקל × חזרות + אחוז מההתחלה
            label: ctx => {
              const l = logs[ctx.dataIndex];
              return logText(l) + " (" + pctText(pct(base, score(l))) + ")";
            }
          }
        }
      },
      scales: {
        x: { ticks: { color: "#9ca3af" } },
        y: { ticks: { color: "#9ca3af" } }
      }
    }
  });
  historyCharts.push(chart);
}

// מחיקת רישום של תרגיל
function deleteLog(name, index) {
  if (!confirm("למחוק את הרישום הזה?")) return;
  const data = loadData();
  data.logs[name].splice(index, 1);
  if (data.logs[name].length === 0) delete data.logs[name];
  saveData(data);
  renderHistory();
}

// ===== 11. משקל גוף =====
// התאריך של היום בפורמט שהשדה מבין (2026-11-23)
function todayISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

// תאריך יפה לתצוגה (23/11/2026)
function niceDate(iso) {
  return iso.split("-").reverse().join("/");
}

document.getElementById("bodyDate").value = todayISO();

document.getElementById("saveBody").addEventListener("click", () => {
  const date = document.getElementById("bodyDate").value;
  const weight = Number(document.getElementById("bodyWeight").value);
  const msg = document.getElementById("bodyMsg");

  if (!date || !weight) {
    msg.textContent = "⚠️ צריך למלא תאריך ומשקל";
    return;
  }

  const data = loadData();
  if (!data.body) data.body = [];
  data.body = data.body.filter(b => b.date !== date); // שקילה אחת ליום - החדשה מחליפה
  data.body.push({ date: date, weight: weight });
  data.body.sort((a, b) => a.date.localeCompare(b.date));
  saveData(data);

  msg.textContent = "✅ נשמר!";
  document.getElementById("bodyWeight").value = "";
  document.getElementById("bodyDate").value = todayISO();
  renderBody();
});

let bodyChart = null;

function renderBody() {
  const body = loadData().body || [];
  const stats = document.getElementById("bodyStats");
  const list = document.getElementById("bodyHistory");

  if (bodyChart) {
    bodyChart.destroy();
    bodyChart = null;
  }

  if (body.length === 0) {
    stats.innerHTML = "<p class='target'>עוד אין שקילות</p>";
    list.innerHTML = "";
    return;
  }

  // נתונים וקצב
  const first = body[0];
  const last = body[body.length - 1];
  const days = (new Date(last.date) - new Date(first.date)) / 86400000;
  const change = last.weight - first.weight;

  let rate = "<p class='target'>הקצב יוצג אחרי שבוע של שקילות</p>";
  if (days >= 7) {
    const perMonth = change / days * 30;
    const perWeekPct = change / first.weight / days * 7 * 100;
    rate = `<p>קצב: <b>${perMonth > 0 ? "+" : ""}${perMonth.toFixed(2)} ק״ג לחודש</b>
            (${perWeekPct > 0 ? "+" : ""}${perWeekPct.toFixed(2)}% בשבוע)</p>`;
  }

  stats.innerHTML = `
    <p>משקל נוכחי: <b>${last.weight} ק״ג</b></p>
    <p>שינוי מההתחלה: ${change > 0 ? "+" : ""}${change.toFixed(1)} ק״ג</p>
    ${weeklyWeightHtml(body)}
    ${rate}
  `;

  // גרף
  bodyChart = new Chart(document.getElementById("bodyChart"), {
    type: "line",
    data: {
      labels: body.map(b => niceDate(b.date).slice(0, 5)),
      datasets: [{
        data: body.map(b => b.weight),
        borderColor: "#f2dec3",
        backgroundColor: "rgba(242, 222, 195, 0.15)",
        fill: true,
        tension: 0.3
      }].concat(hasStats() ? [{
        data: movingAverage(body),          // קו ממוצע 7 ימים
        borderColor: "#9ca3af",
        borderDash: [6, 4],
        pointRadius: 0,
        fill: false,
        tension: 0.3
      }] : [])
    },
    options: {
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: "#9ca3af" } },
        y: { ticks: { color: "#9ca3af" } }
      }
    }
  });

  // רשימת שקילות עם מחיקה
  list.innerHTML = "";
  body.slice().reverse().forEach(b => {
    list.innerHTML += `<li>
      <span>${niceDate(b.date)}</span>
      <span>${b.weight} ק״ג</span>
      <button class="del" onclick="deleteBody('${b.date}')">🗑</button>
    </li>`;
  });
}

function deleteBody(date) {
  if (!confirm("למחוק את השקילה הזאת?")) return;
  const data = loadData();
  data.body = data.body.filter(b => b.date !== date);
  saveData(data);
  renderBody();
}

// ===== 12. תזונה =====
const nutritionFields = ["sex", "age", "height", "nWeight", "activity", "goal"];

// כשנכנסים ללשונית: ממלאים את מה ששמרת, והמשקל נלקח מהשקילה האחרונה
function showNutrition() {
  const data = loadData();
  const p = data.profile;
  if (p) {
    nutritionFields.forEach(f => {
      if (p[f]) document.getElementById(f).value = p[f];
    });
  }
  else {
    // משתמש חדש - מנקים את השדות
    ["age", "height", "nWeight"].forEach(f => document.getElementById(f).value = "");
    document.getElementById("calResult").innerHTML = "";
  }
  const body = data.body || [];
  if (body.length > 0) {
    document.getElementById("nWeight").value = body[body.length - 1].weight;
  }
  if (p) calculateNutrition();
}

document.getElementById("calcBtn").addEventListener("click", calculateNutrition);

function calculateNutrition() {
  const p = {};
  nutritionFields.forEach(f => p[f] = document.getElementById(f).value);

  const age = Number(p.age);
  const height = Number(p.height);
  const weight = Number(p.nWeight);
  const activity = Number(p.activity);
  const box = document.getElementById("calResult");

  if (!age || !height || !weight) {
    box.innerHTML = "<p class='msg'>⚠️ צריך למלא גיל, גובה ומשקל</p>";
    return;
  }

  // שומרים את התשובות לשאלון
  const data = loadData();
  data.profile = p;
  saveData(data);

  // BMI
  const bmi = weight / Math.pow(height / 100, 2);
  let bmiText = "השמנה";
  if (bmi < 18.5) bmiText = "תת משקל";
  else if (bmi < 25) bmiText = "תקין";
  else if (bmi < 30) bmiText = "עודף משקל";

  // BMR - נוסחת Mifflin-St Jeor
  const bmr = 10 * weight + 6.25 * height - 5 * age + (p.sex === "male" ? 5 : -161);

  // קלוריות נטרליות (שמירה על המשקל)
  const tdee = bmr * activity;

  // 1 ק״ג במשקל הגוף ≈ 7,700 קלוריות
  let change, target, processText, protein, fat;

  if (p.goal === "bulk") {
    const minSurplus = 0.5 * 7700 / 30;   // 0.5 ק״ג בחודש
    const maxSurplus = 1.5 * 7700 / 30;   // 1.5 ק״ג בחודש
    change = 1 * 7700 / 30;               // אמצע הטווח: 1 ק״ג בחודש
    target = tdee + change;
    processText = `
      <p>💪 <b>מסה</b>: עודף קלורי של <b>${Math.round(minSurplus)}–${Math.round(maxSurplus)}</b> קלוריות ביום
      (עלייה של 0.5–1.5 ק״ג בחודש)</p>
      <p>מומלץ להתחיל באמצע: <b>+${Math.round(change)}</b> קלוריות ביום (כ-1 ק״ג בחודש)</p>`;
    protein = 2 * weight;
    fat = 1 * weight;
  } else {
    change = weight * 0.005 * 7700 / 7;   // 0.5% ממשקל הגוף בשבוע
    target = tdee - change;
    processText = `
      <p>🔥 <b>חיטוב</b>: גירעון קלורי של <b>${Math.round(change)}</b> קלוריות ביום</p>
      <p>ירידה של 0.5% ממשקל הגוף בשבוע (כ-${(weight * 0.005).toFixed(2)} ק״ג)</p>`;
    protein = 2.2 * weight;
    fat = 0.8 * weight;
  }

  // פחמימות = מה שנשאר (חלבון ופחמימה 4 קל׳ לגרם, שומן 9)
  const carbs = (target - protein * 4 - fat * 9) / 4;

  box.innerHTML = `
    <div class="result-box">
      <p>BMI: <b>${bmi.toFixed(1)}</b> (${bmiText})</p>
      <p class="target">* BMI לא מבדיל בין שריר לשומן, ולכן הוא רק מידע כללי</p>
      <p>BMR (מנוחה מלאה): <b>${Math.round(bmr)}</b> קלוריות</p>
      <p>קלוריות נטרליות (שמירה על המשקל): <b>${Math.round(tdee)}</b></p>
    </div>

    <div class="result-box">
      ${processText}
      <p>היעד היומי שלך:</p>
      <p class="big">${Math.round(target)} קלוריות</p>
      <div class="macros">
        <div class="macro"><b>${Math.round(protein)} ג׳</b><br>חלבון</div>
        <div class="macro"><b>${Math.round(carbs)} ג׳</b><br>פחמימה</div>
        <div class="macro"><b>${Math.round(fat)} ג׳</b><br>שומן</div>
      </div>
    </div>

    ${rateCheck(p.goal)}
  `;
}

// בדיקה: האם הקצב האמיתי מהשקילות מתאים ליעד
function rateCheck(goal) {
  const body = loadData().body || [];
  if (body.length < 2) return "";

  const first = body[0];
  const last = body[body.length - 1];
  const days = (new Date(last.date) - new Date(first.date)) / 86400000;

  if (days < 14) {
    return "<div class='result-box'><p class='target'>אחרי שבועיים של שקילות האפליקציה תבדוק אם הקצב שלך מתאים ליעד</p></div>";
  }

  const change = last.weight - first.weight;
  const perMonth = change / days * 30;
  const perWeekPct = change / first.weight / days * 7 * 100;
  let advice;

  if (goal === "bulk") {
    if (perMonth < 0.5) advice = "🐢 עולה לאט מדי – הוסף 100–150 קלוריות ביום";
    else if (perMonth > 1.5) advice = "🚀 עולה מהר מדי – הורד 100–150 קלוריות ביום";
    else advice = "✅ הקצב מצוין, תמשיך ככה";
    return `<div class="result-box"><p>הקצב שלך בפועל: <b>${perMonth > 0 ? "+" : ""}${perMonth.toFixed(2)} ק״ג לחודש</b></p><p>${advice}</p></div>`;
  }

  if (perWeekPct > -0.3) advice = "🐢 יורד לאט מדי – הורד 100–200 קלוריות ביום";
  else if (perWeekPct < -0.8) advice = "🚀 יורד מהר מדי – הוסף 100–200 קלוריות ביום";
  else advice = "✅ הקצב מצוין, תמשיך ככה";
  return `<div class="result-box"><p>הקצב שלך בפועל: <b>${perWeekPct.toFixed(2)}% בשבוע</b></p><p>${advice}</p></div>`;
}

// ===== 13. אימון חופשי (למשתמש בלי תוכנית קבועה) =====
function renderFreeWorkout() {
  const data = loadData();

  // השלמה אוטומטית של שמות תרגילים שכבר נשמרו
  const datalist = document.getElementById("freeNames");
  datalist.innerHTML = "";
  Object.keys(data.logs).forEach(name => {
    datalist.innerHTML += `<option value="${name}">`;
  });

  // מה נשמר היום
  const today = new Date().toLocaleDateString("he-IL");
  const list = document.getElementById("freeToday");
  list.innerHTML = "";
  Object.keys(data.logs).forEach(name => {
    data.logs[name].filter(l => l.date === today).forEach(l => {
      list.innerHTML += `<li><b>${name}</b>: ${logText(l)}</li>`;
    });
  });
  if (list.innerHTML === "") list.innerHTML = "<li class='target'>עוד לא נשמרו תרגילים היום</li>";
}

// כשמקלידים שם תרגיל - מציגים מה היה בפעם הקודמת
document.getElementById("freeName").addEventListener("input", () => {
  const name = document.getElementById("freeName").value.trim();
  const last = getLastLog(name);
  const tip = document.getElementById("freeTip");
  if (last) {
    tip.innerHTML = recommendation({ min: null, max: null }, last);
    document.getElementById("freeW").value = last.weight;
  } else {
    tip.innerHTML = "";
  }
});

document.getElementById("freeSave").addEventListener("click", () => {
  const name = document.getElementById("freeName").value.trim();
  const weight = Number(document.getElementById("freeW").value) || 0;
  const reps = [0, 1, 2].map(s => Number(document.getElementById("freeR" + s).value) || 0);
  const difficulty = Number(document.getElementById("freeD").value) || 0;
  const msg = document.getElementById("freeMsg");

  if (!name) {
    msg.textContent = "⚠️ צריך לכתוב שם תרגיל";
    return;
  }
  if (reps.every(r => r === 0)) {
    msg.textContent = "⚠️ צריך למלא חזרות לפחות בסט אחד";
    return;
  }

  addLog(name, weight, reps, difficulty);
  msg.textContent = "✅ נשמר!";

  // מנקים את הטופס לתרגיל הבא
  ["freeName", "freeW", "freeR0", "freeR1", "freeR2", "freeD"].forEach(id => {
    document.getElementById(id).value = "";
  });
  document.getElementById("freeTip").innerHTML = "";
  renderFreeWorkout();
});

// ===== 14. שורת המשתמש: מי מחובר, יציאה, ניהול =====
function renderUserSwitch() {
  const box = document.getElementById("userSwitch");
  const viewing = USER !== MY_ID;
  box.innerHTML = `
    <div class="account-bar">
      <span>👤 <b>${viewing ? "👀 " + (USERS[USER] || "") : (USERS[MY_ID] || "")}</b>
        <span id="syncState" class="target"></span></span>
      <span class="account-actions">
        ${viewing ? `<button onclick="viewAsUser(MY_ID)">↩️ חזרה אליי</button>
          <button onclick="togglePyramid()">🔺 פירמידה הפוכה: ${userSettings().pyramid ? "פעיל" : "כבוי"}</button>` : ""}
        ${MY_PROFILE && MY_PROFILE.role === "admin" ? `<button onclick="openAdmin()">👑 ניהול${PENDING ? " (" + PENDING + " ⏳)" : ""}</button>` : ""}
        <button onclick="logout()">יציאה</button>
      </span>
    </div>`;
  showSyncState();
}

// מי שיש לו תוכנית - רואה אותה. מי שאין - אימון חופשי
function setupWorkoutTab() {
  const hasProgram = Object.keys(getProgram()).length > 0;
  document.getElementById("programWorkout").style.display = hasProgram ? "block" : "none";
  document.getElementById("freeWorkout").style.display = hasProgram ? "none" : "block";
  document.getElementById("exerciseList").innerHTML = "";
  document.getElementById("editProgramBtn").textContent = hasProgram ? "✏️ עריכת תוכנית" : "✏️ בניית תוכנית קבועה";
  currentWorkout = null;
  renderPlanSwitch();
  renderPicker();
  renderRestPicker();
  closeEditor();
  if (!hasProgram) renderFreeWorkout();

  // עומרי: האימון הבא בתור נפתח לבד
  if (hasProgram && hasStats()) {
    currentWorkout = nextWorkoutLetter();
    renderPicker();
    renderWorkout(currentWorkout);
  }
}

function switchUser(id) {
  stopRest();
  closeRestBanner();
  USER = id;
  initUserView();
}

// ===== 16. מאגר המזונות (ערכים ל-100 גרם) =====
// group: protein / carb / fat / veg   kashrut: meat = בשרי, dairy = חלבי, parve = פרווה
// kcal = קלוריות, p = חלבון, c = פחמימה, f = שומן (בגרמים, ל-100 גרם)
// hint = טיפ שמופיע כשבוחרים את המזון
const foods100 = [
  // --- חלבון ---
  { name: "חזה עוף (מבושל)",       group: "protein", kashrut: "meat",  kcal: 165, p: 31,  c: 0,   f: 3.6 },
  { name: "פרגיות (מבושלות)",      group: "protein", kashrut: "meat",  kcal: 200, p: 27,  c: 0,   f: 10 },
  { name: "בשר אדום טחון (מבושל)", group: "protein", kashrut: "meat",  kcal: 250, p: 26,  c: 0,   f: 15 },
  { name: "טונה במים (מסוננת)",    group: "protein", kashrut: "parve", kcal: 116, p: 26,  c: 0,   f: 1 },
  { name: "ביצה",                  group: "protein", kashrut: "parve", kcal: 143, p: 12.6, c: 0.7, f: 9.5, hint: "ביצה אחת ≈ 50 גרם" },
  { name: "קוטג׳ 5%",              group: "protein", kashrut: "dairy", kcal: 97,  p: 11,  c: 3,   f: 5,   hint: "גביע ≈ 250 גרם" },
  { name: "בולגרית 5%",            group: "protein", kashrut: "dairy", kcal: 110, p: 16,  c: 1,   f: 5 },
  { name: "יוגורט חלבון",          group: "protein", kashrut: "dairy", kcal: 60,  p: 10,  c: 3.5, f: 0.7, hint: "גביע ≈ 200 גרם. כדאי לבדוק בתווית" },
  { name: "משקה חלבון",            group: "protein", kashrut: "dairy", kcal: 46,  p: 7,   c: 3,   f: 0.6, hint: "בקבוק ≈ 350 מ״ל. כדאי לבדוק בתווית" },

  // --- פחמימה ---
  { name: "אורז לבן (מבושל)",      group: "carb",    kashrut: "parve", kcal: 130, p: 2.7, c: 28,  f: 0.3 },
  { name: "פסטה (מבושלת)",         group: "carb",    kashrut: "parve", kcal: 158, p: 5.8, c: 31,  f: 0.9 },
  { name: "תפוח אדמה (מבושל)",     group: "carb",    kashrut: "parve", kcal: 87,  p: 1.9, c: 20,  f: 0.1 },
  { name: "פיתה",                  group: "carb",    kashrut: "parve", kcal: 270, p: 9,   c: 55,  f: 1.2, hint: "פיתה ≈ 100 גרם" },
  { name: "פיתה כוסמין",           group: "carb",    kashrut: "parve", kcal: 250, p: 10,  c: 47,  f: 2,   hint: "פיתה ≈ 90 גרם" },
  { name: "לחם",                   group: "carb",    kashrut: "parve", kcal: 250, p: 8.5, c: 47,  f: 3,   hint: "פרוסה ≈ 30 גרם" },

  // --- שומן ---
  { name: "טחינה גולמית",          group: "fat",     kashrut: "parve", kcal: 640, p: 18,  c: 10,  f: 57,  hint: "כף ≈ 15 גרם" },
  { name: "אבוקדו",                group: "fat",     kashrut: "parve", kcal: 160, p: 2,   c: 8.5, f: 15 },
  { name: "שמן זית",               group: "fat",     kashrut: "parve", kcal: 884, p: 0,   c: 0,   f: 100, hint: "כף ≈ 13 גרם, כפית ≈ 5 גרם" },
  { name: "אגוזי מלך",             group: "fat",     kashrut: "parve", kcal: 654, p: 15,  c: 14,  f: 65 },

  // --- ירקות ---
  { name: "סלט ירקות",             group: "veg",     kashrut: "parve", kcal: 20,  p: 1,   c: 4,   f: 0.2 }
];

const groupNames = {
  protein: "🍗 חלבון",
  carb: "🍚 פחמימה",
  fat: "🥑 שומן",
  veg: "🥗 ירקות",
  custom: "⭐ מזונות שהוספתם"
};
const kashrutLabels = { meat: "🥩", dairy: "🥛", parve: "" };

// מזונות שהוספתם בעצמכם (משותפים לכל המשתמשים)
function loadCustomFoods() {
  return JSON.parse(localStorage.getItem("fitness_custom_foods_" + USER)) || [];
}

function saveCustomFoods(list) {
  localStorage.setItem("fitness_custom_foods_" + USER, JSON.stringify(list));
  schedulePush();
}

function allFoods() {
  return foods100.concat(loadCustomFoods());
}

function findFood(name) {
  return allFoods().find(f => f.name === name);
}

// הצגת המאגר בלשונית התזונה
function renderFoods() {
  const box = document.getElementById("foodList");
  const list = allFoods();
  let html = "";

  Object.keys(groupNames).forEach(g => {
    const items = list.filter(f => f.group === g);
    if (items.length === 0) return;
    let rows = "";
    items.forEach(f => {
      rows += `<tr>
        <td>${f.name} ${kashrutLabels[f.kashrut] || ""}</td>
        <td>${f.kcal}</td>
        <td>${f.p}</td>
        <td>${f.c}</td>
        <td>${f.f}</td>
      </tr>`;
    });

    html += `<details>
      <summary>${groupNames[g]}</summary>
      <div class="table-wrap">
        <table>
          <tr><th>מזון</th><th>קל׳</th><th>חלבון</th><th>פחמ׳</th><th>שומן</th></tr>
          ${rows}
        </table>
      </div>
    </details>`;
  });

  box.innerHTML = html +
    "<p class='target'>🥩 בשרי · 🥛 חלבי<br>* הערכים הם הערכה. במוצרים ארוזים כדאי לבדוק בתווית.</p>";
}

// ===== 17. יומן אכילה =====
const MEALS = ["בוקר", "ביניים", "לפני אימון", "ערב (כולל אחרי אימון)"];

// היעדים היומיים לפי השאלון בלשונית התזונה
function getTargets() {
  const data = loadData();
  const p = data.profile;
  if (!p) return null;

  const body = data.body || [];
  const weight = body.length ? body[body.length - 1].weight : Number(p.nWeight);
  const bmr = 10 * weight + 6.25 * Number(p.height) - 5 * Number(p.age) + (p.sex === "male" ? 5 : -161);
  const tdee = bmr * Number(p.activity);

  let kcal, protein, fat;
  if (p.goal === "bulk") {
    kcal = tdee + 7700 / 30;
    protein = 2 * weight;
    fat = 1 * weight;
  } else {
    kcal = tdee - weight * 0.005 * 7700 / 7;
    protein = 2.2 * weight;
    fat = 0.8 * weight;
  }
  const carbs = (kcal - protein * 4 - fat * 9) / 4;
  return { kcal: kcal, p: protein, c: carbs, f: fat };
}

// חישוב ערכים לפי גרמים
function calcFood(food, grams) {
  const k = grams / 100;
  return { kcal: food.kcal * k, p: food.p * k, c: food.c * k, f: food.f * k };
}

// היום ביומן (אם אין - יוצרים)
function getDay(data, date) {
  if (!data.diary) data.diary = {};
  if (!data.diary[date]) data.diary[date] = { cheat: false, items: [] };
  return data.diary[date];
}

// פס התקדמות
function bar(label, eaten, target, unit) {
  const pct = target > 0 ? Math.min(100, eaten / target * 100) : 0;
  const left = Math.round(target - eaten);
  const over = left < 0;
  return `<div class="bar-row">
    <div class="bar-top"><span>${label}</span><span>${Math.round(eaten)} / ${Math.round(target)} ${unit}</span></div>
    <div class="bar"><div class="bar-fill ${over ? "over" : ""}" style="width: ${pct}%"></div></div>
    <div class="bar-left">${over ? "חריגה של " + (-left) : "נשאר " + left} ${unit}</div>
  </div>`;
}

// כשנכנסים ללשונית היומן
function showDiary() {
  const dateInput = document.getElementById("diaryDate");
  if (!dateInput.value) dateInput.value = todayISO();

  const select = document.getElementById("diaryMeal");
  if (select.options.length === 0) {
    MEALS.forEach(m => select.innerHTML += `<option>${m}</option>`);
  }

  const datalist = document.getElementById("foodNames");
  datalist.innerHTML = "";
  allFoods().forEach(f => datalist.innerHTML += `<option value="${f.name}">`);

  renderDiary();
}
function renderDiary() {
  const date = document.getElementById("diaryDate").value;
  const data = loadData();
  const day = (data.diary && data.diary[date]) || { cheat: false, items: [] };
  const favs = data.favorites || [];
  document.getElementById("cheatDay").checked = day.cheat;

  // סיכום היום
  const total = { kcal: 0, p: 0, c: 0, f: 0 };
  day.items.forEach(i => {
    total.kcal += i.kcal;
    total.p += i.p;
    total.c += i.c;
    total.f += i.f;
  });

  const bars = document.getElementById("diaryBars");
  let target = getTargets();
  // ⌚ קלוריות מהשעון - נוספות ליעד רק אם בחרת בזה
  const watchK = watchKcal(date);
  if (target && watchK && userSettings().watchAdd) {
    target = Object.assign({}, target, { kcal: target.kcal + watchK, c: target.c + watchK / 4 });
  }
  if (day.cheat) {
    bars.innerHTML = "<div class='result-box'><p>🍔 יום צ׳יט – תהנה! היום לא נספר.</p></div>";
  } else if (!target) {
    bars.innerHTML = "<div class='result-box'><p class='target'>כדי לראות יעדים, מלא קודם את השאלון בלשונית 🍽️ תזונה</p></div>";
  } else {
    bars.innerHTML = `<div class="result-box">
      ${bar("קלוריות", total.kcal, target.kcal, "קל׳")}
      ${bar("חלבון", total.p, target.p, "ג׳")}
      ${bar("פחמימה", total.c, target.c, "ג׳")}
      ${bar("שומן", total.f, target.f, "ג׳")}
    </div>`;
  }
  bars.innerHTML += weeklyCaloriesHtml(date, target);
  if (!day.cheat) bars.innerHTML += watchHtml(date);
  loadWatch(date);   // בודק בענן אם הגיע אימון חדש מהשעון

  // הארוחות
  let html = "";
  MEALS.forEach((meal, mealIndex) => {
    const items = day.items
      .map((item, index) => ({ item: item, index: index }))
      .filter(x => x.item.meal === meal);
    const mealKcal = items.reduce((sum, x) => sum + x.item.kcal, 0);

    let rows = "";
    items.forEach(x => {
      const isFav = favs.some(f => f.name === x.item.name);
      rows += `<li>
        <span>${x.item.name} · ${x.item.grams} ג׳</span>
        <span>${Math.round(x.item.kcal)} קל׳</span>
        <span>
          <button class="del" onclick="toggleFav(${x.index})">${isFav ? "⭐" : "☆"}</button>
          <button class="del" onclick="deleteDiaryItem(${x.index})">🗑</button>
        </span>
      </li>`;
    });

    html += `<div class="meal-box">
      <div class="meal-head">
        <b>${meal}</b>
        <span>${Math.round(mealKcal)} קל׳ <button class="copy-btn" onclick="copyMeal(${mealIndex})">📋 מאתמול</button></span>
      </div>
      <ul>${rows || "<li class='target'>ריק</li>"}</ul>
    </div>`;
  });
  document.getElementById("diaryMeals").innerHTML = html;

  renderQuick();
}

// תצוגה מקדימה בזמן ההקלדה
function previewFood() {
  const food = findFood(document.getElementById("diaryFood").value.trim());
  const grams = Number(document.getElementById("diaryGrams").value);
  const box = document.getElementById("diaryPreview");

  if (!food) {
    // לא נמצא במאגר - מציעים להוסיף אותו כמזון חדש
    const typed = document.getElementById("diaryFood").value.trim().replace(/[<>"']/g, "");
    box.innerHTML = typed.length >= 2
      ? `לא נמצא במאגר. <button class="chip" onclick="newFoodFrom()">➕ להוסיף את "${typed}" כמזון חדש</button>`
      : "";
    return;
  }
  if (!grams) {
    box.innerHTML = `ל-100 גרם: ${food.kcal} קל׳ · חלבון ${food.p} · פחמימה ${food.c} · שומן ${food.f}` +
      (food.hint ? "<br>💡 " + food.hint : "");
    return;
  }
  const v = calcFood(food, grams);
  box.innerHTML = `${grams} גרם = <b>${Math.round(v.kcal)} קלוריות</b> · חלבון ${v.p.toFixed(1)} · פחמימה ${v.c.toFixed(1)} · שומן ${v.f.toFixed(1)}`;
}

// פותח את "מזון חדש" עם השם שהוקלד
function newFoodFrom() {
  const box = document.getElementById("newFoodBox");
  document.getElementById("newFoodName").value = document.getElementById("diaryFood").value.trim();
  box.open = true;
  box.scrollIntoView({ behavior: "smooth", block: "center" });
  document.getElementById("newKcal").focus();
}

document.getElementById("diaryFood").addEventListener("input", previewFood);
document.getElementById("diaryGrams").addEventListener("input", previewFood);
document.getElementById("diaryDate").addEventListener("change", renderDiary);

// הוספה ליומן
document.getElementById("diaryAdd").addEventListener("click", () => {
  const food = findFood(document.getElementById("diaryFood").value.trim());
  const grams = Number(document.getElementById("diaryGrams").value);
  const msg = document.getElementById("diaryMsg");

  if (!food) {
    msg.textContent = "⚠️ בחר מזון מהרשימה (או הוסף מזון חדש למטה)";
    return;
  }
  if (!grams) {
    msg.textContent = "⚠️ צריך לכתוב כמות בגרמים";
    return;
  }

  const date = document.getElementById("diaryDate").value;
  const meal = document.getElementById("diaryMeal").value;
  const data = loadData();
  const day = getDay(data, date);
  const v = calcFood(food, grams);
  day.items.push({ meal: meal, name: food.name, grams: grams, kcal: v.kcal, p: v.p, c: v.c, f: v.f });
  saveData(data);

  document.getElementById("diaryFood").value = "";
  document.getElementById("diaryGrams").value = "";
  document.getElementById("diaryPreview").innerHTML = "";
  msg.textContent = "✅ נוסף ליומן";
  renderDiary();
});

// מחיקה מהיומן
function deleteDiaryItem(index) {
  if (!confirm("למחוק את הפריט?")) return;
  const date = document.getElementById("diaryDate").value;
  const data = loadData();
  data.diary[date].items.splice(index, 1);
  saveData(data);
  renderDiary();
}

// יום צ׳יט
document.getElementById("cheatDay").addEventListener("change", () => {
  const date = document.getElementById("diaryDate").value;
  const data = loadData();
  const day = getDay(data, date);
  day.cheat = document.getElementById("cheatDay").checked;
  saveData(data);
  renderDiary();
});

// הוספת מזון חדש למאגר
document.getElementById("newFoodSave").addEventListener("click", () => {
  const name = document.getElementById("newFoodName").value.trim();
  const kcal = Number(document.getElementById("newKcal").value);
  const msg = document.getElementById("newFoodMsg");

  if (!name || !kcal) {
    msg.textContent = "⚠️ צריך לפחות שם וקלוריות";
    return;
  }
  if (findFood(name)) {
    msg.textContent = "⚠️ כבר יש מזון בשם הזה";
    return;
  }

  const custom = loadCustomFoods();
  custom.push({
    name: name,
    group: "custom",
    kashrut: "parve",
    kcal: kcal,
    p: Number(document.getElementById("newP").value) || 0,
    c: Number(document.getElementById("newC").value) || 0,
    f: Number(document.getElementById("newF").value) || 0,
    barcode: document.getElementById("newBarcode").value || null
  });
  saveCustomFoods(custom);

  ["newFoodName", "newKcal", "newP", "newC", "newF", "newBarcode"].forEach(id => {
    document.getElementById(id).value = "";
  });
  msg.textContent = "✅ נשמר במאגר שלך! מעכשיו הוא יופיע בחיפוש";
  showDiary();
  renderFoods();
  // בוחרים אותו מיד, כדי שנשאר רק לכתוב גרמים
  document.getElementById("diaryFood").value = name;
  previewFood();
  document.getElementById("newFoodBox").open = false;
  document.getElementById("diaryGrams").focus();
});// ===== 18. סריקת ברקוד =====
let scanner = null;

document.getElementById("scanBtn").addEventListener("click", () => {
  if (scanner) {
    stopScanner();
  } else {
    startScanner();
  }
});

function startScanner() {
  const msg = document.getElementById("scanMsg");
  msg.textContent = "כוון את המצלמה לברקוד...";
  document.getElementById("scanBtn").textContent = "✖ סגור מצלמה";

  scanner = new Html5Qrcode("reader", {
    formatsToSupport: [
      Html5QrcodeSupportedFormats.EAN_13,
      Html5QrcodeSupportedFormats.EAN_8,
      Html5QrcodeSupportedFormats.UPC_A,
      Html5QrcodeSupportedFormats.UPC_E
    ]
  });

  scanner.start(
    { facingMode: "environment" },          // המצלמה האחורית
    { fps: 10, qrbox: { width: 250, height: 120 } },
    code => {                               // נמצא ברקוד
      stopScanner();
      handleBarcode(code);
    },
    () => {}                                // עדיין מחפש - לא עושים כלום
  ).catch(() => {
    msg.textContent = "⚠️ אין גישה למצלמה. צריך לאשר גישה למצלמה";
    scanner = null;
    document.getElementById("scanBtn").textContent = "📷 סרוק ברקוד";
  });
}

function stopScanner() {
  if (scanner) {
    const s = scanner;
    scanner = null;
    try {
      s.stop().then(() => s.clear()).catch(() => {});
    } catch (e) {}
  }
  document.getElementById("scanBtn").textContent = "📷 סרוק ברקוד";
}

function round1(x) {
  return Math.round(Number(x) * 10) / 10;
}

// בוחר מזון בשדה החיפוש ועובר לשדה הגרמים
function selectFood(name) {
  document.getElementById("diaryFood").value = name;
  previewFood();
  document.getElementById("diaryGrams").focus();
}

async function handleBarcode(code) {
  const msg = document.getElementById("scanMsg");

  // 1. המוצר כבר שמור אצלנו?
  const saved = loadCustomFoods().find(f => f.barcode === code);
  if (saved) {
    selectFood(saved.name);
    msg.textContent = "✅ " + saved.name;
    return;
  }

  // 2. חיפוש במאגר העולמי Open Food Facts
  msg.textContent = "🔍 מחפש את המוצר...";
  try {
    const url = "https://world.openfoodfacts.org/api/v2/product/" + code +
                ".json?fields=product_name,product_name_he,brands,nutriments";
    const res = await fetch(url);
    const json = await res.json();
    const p = json.product;
    const n = p && p.nutriments;

    if (json.status === 1 && n && n["energy-kcal_100g"] !== undefined) {
      let name = p.product_name_he || p.product_name || ("מוצר " + code);
      if (p.brands) name += " - " + p.brands.split(",")[0];
      if (findFood(name)) name += " (" + code.slice(-4) + ")";

      const custom = loadCustomFoods();
      custom.push({
        name: name,
        group: "custom",
        kashrut: "parve",
        barcode: code,
        kcal: round1(n["energy-kcal_100g"]),
        p: round1(n.proteins_100g || 0),
        c: round1(n.carbohydrates_100g || 0),
        f: round1(n.fat_100g || 0)
      });
      saveCustomFoods(custom);

      showDiary();
      renderFoods();
      selectFood(name);
      msg.textContent = "✅ נמצא: " + name + " – כדאי לבדוק שהערכים תואמים לתווית";
      return;
    }
  } catch (e) {
    // אין אינטרנט או שהמאגר לא זמין - ממשיכים להזנה ידנית
  }

  // 3. לא נמצא - פותחים הזנה ידנית עם הברקוד
  msg.textContent = "😕 המוצר לא נמצא. הקלד את הערכים מהתווית פעם אחת, ובפעם הבאה הסריקה תזהה אותו";
  document.getElementById("newBarcode").value = code;
  document.getElementById("newFoodBox").open = true;
  document.getElementById("newFoodName").focus();
}
// ===== 19. גיבוי וייבוא =====
document.getElementById("backupBtn").addEventListener("click", async () => {
  // הגיבוי כולל את הנתונים של המשתמש שמוצג עכשיו
  const backup = {};
  backup["fitness_" + USER] = localStorage.getItem("fitness_" + USER) || "{}";
  backup["fitness_custom_foods"] = JSON.stringify(loadCustomFoods());

  const fileName = "fitness-backup-" + todayISO() + ".json";
  const file = new File([JSON.stringify(backup)], fileName, { type: "application/json" });
  const msg = document.getElementById("backupMsg");

  // באייפון: נפתח חלון שיתוף (שמירה בקבצים, וואטסאפ, מייל...)
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: "גיבוי מעקב אימונים" });
      msg.textContent = "✅ הגיבוי נשמר";
    } catch (e) {
      msg.textContent = "";   // סגרת את החלון בלי לשמור
    }
    return;
  }

  // במחשב: הורדה רגילה
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = fileName;
  link.click();
  msg.textContent = "✅ הגיבוי ירד לתיקיית ההורדות";
});

// ייבוא מגיבוי: בוחרים איזה משתמש מתוך הקובץ להכניס לחשבון שמוצג עכשיו
let importBackup = null;
const OLD_NAMES = { omri: "עומרי", wife: "איליי", chen: "חן" };

document.getElementById("restoreFile").addEventListener("change", e => {
  const file = e.target.files[0];
  if (!file) return;
  const msg = document.getElementById("backupMsg");
  const reader = new FileReader();

  reader.onload = () => {
    try {
      importBackup = JSON.parse(reader.result);
      showImportChoices();
    } catch (err) {
      msg.textContent = "⚠️ לא הצלחתי לקרוא את הקובץ";
    }
  };

  reader.readAsText(file);
  e.target.value = "";
});

// הכפתורים: איזה משתמש מהגיבוי להכניס
function showImportChoices() {
  const msg = document.getElementById("backupMsg");
  const users = Object.keys(importBackup).filter(k =>
    k.startsWith("fitness_") && !k.startsWith("fitness_custom_foods") &&
    !k.startsWith("fitness_pending") && !k.startsWith("fitness_profile") &&
    !["fitness_rest", "fitness_users_extra", "fitness_last_user"].includes(k));
  if (users.length === 0) {
    msg.textContent = "⚠️ לא נמצאו נתונים לייבוא";
    return;
  }
  document.getElementById("importChoose").innerHTML =
    "<p>מה להכניס לחשבון שמוצג עכשיו?</p><div class='chips'>" + users.map(k => {
      const id = k.replace("fitness_", "");
      return `<button class="chip" onclick="doImport('${k}')">${OLD_NAMES[id] || "המשתמש מהגיבוי"}</button>`;
    }).join("") + "</div>";
}

// 📱 ייבוא מהנתונים הישנים שנשארו בטלפון (מלפני ההתחברות)
function importFromDevice() {
  importBackup = {};
  ["omri", "wife"].forEach(id => {
    const v = localStorage.getItem("fitness_" + id);
    if (v) importBackup["fitness_" + id] = v;
  });
  const foods = localStorage.getItem("fitness_custom_foods");
  if (foods) importBackup["fitness_custom_foods"] = foods;
  showImportChoices();
}

async function doImport(key) {
  if (!confirm("הייבוא יחליף את הנתונים של החשבון שמוצג עכשיו. להמשיך?")) return;
  const data = JSON.parse(importBackup[key]);
  const id = key.replace("fitness_", "");

  // התוכנית ההתחלתית וההגדרות לפי המשתמש הישן
  if (!data.settings) {
    if (id === "omri") data.settings = { template: "omri" };
    else if (id === "wife") data.settings = { template: "wife", simple: true, flex: true };
    else data.settings = {};
  }

  // מזונות שהוספתם (בגיבוי הישן הם נשמרו בשם משותף)
  const foods = importBackup["fitness_custom_foods_" + id] || importBackup["fitness_custom_foods"];
  if (foods) localStorage.setItem("fitness_custom_foods_" + USER, foods);

  saveData(data);
  const ok = await pushNow();
  document.getElementById("importChoose").innerHTML = "";
  document.getElementById("backupMsg").textContent = ok
    ? "✅ הייבוא הצליח ונשמר בענן"
    : "✅ הייבוא הצליח. יעלה לענן כשיהיה אינטרנט";
  switchUser(USER);
}

// ===== 20. הוספה מהירה, מועדפים והעתקה מאתמול =====

// תאריך לפני/אחרי מספר ימים (למשל אתמול = -1)
function shiftDate(iso, days) {
  const d = new Date(iso + "T12:00:00");
  d.setDate(d.getDate() + days);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

// המזונות האחרונים שהוזנו (בלי כפילויות, עד 8)
function getRecent(data) {
  const dates = Object.keys(data.diary || {}).sort().reverse();
  const seen = {};
  const list = [];
  dates.forEach(d => {
    data.diary[d].items.slice().reverse().forEach(it => {
      if (!seen[it.name] && list.length < 8) {
        seen[it.name] = true;
        list.push({ name: it.name, grams: it.grams });
      }
    });
  });
  return list;
}

// הכפתורים של ההוספה המהירה
function renderQuick() {
  const data = loadData();
  const favs = data.favorites || [];
  const recent = getRecent(data).filter(r => !favs.some(f => f.name === r.name));
  const box = document.getElementById("quickFoods");

  let chips = "";
  favs.forEach(f => chips += chip(f, true));
  recent.forEach(r => chips += chip(r, false));

  box.innerHTML = chips
    ? "<p class='target'>⚡ לחיצה אחת = הוספה לארוחה שנבחרה</p><div class='chips'>" + chips + "</div>"
    : "";
}

function chip(item, isFav) {
  const safeName = item.name.replace(/"/g, "&quot;");
  return `<button class="chip" data-name="${safeName}" data-grams="${item.grams}">
    ${isFav ? "⭐ " : ""}${item.name} · ${item.grams} ג׳
  </button>`;
}

// לחיצה על כפתור מהיר - מוסיף ישר ליומן
document.getElementById("quickFoods").addEventListener("click", e => {
  const btn = e.target.closest(".chip");
  if (!btn) return;
  quickAdd(btn.dataset.name, Number(btn.dataset.grams));
});

function quickAdd(name, grams) {
  const msg = document.getElementById("diaryMsg");
  const food = findFood(name);
  if (!food) {
    msg.textContent = "⚠️ המזון הזה כבר לא קיים במאגר";
    return;
  }
  const date = document.getElementById("diaryDate").value;
  const meal = document.getElementById("diaryMeal").value;
  const data = loadData();
  const day = getDay(data, date);
  const v = calcFood(food, grams);
  day.items.push({ meal: meal, name: food.name, grams: grams, kcal: v.kcal, p: v.p, c: v.c, f: v.f });
  saveData(data);
  msg.textContent = "✅ " + food.name + " נוסף ל" + meal;
  renderDiary();
}

// הוספה/הסרה ממועדפים
function toggleFav(index) {
  const date = document.getElementById("diaryDate").value;
  const data = loadData();
  const item = data.diary[date].items[index];
  if (!data.favorites) data.favorites = [];

  const exists = data.favorites.some(f => f.name === item.name);
  if (exists) {
    data.favorites = data.favorites.filter(f => f.name !== item.name);
  } else {
    data.favorites.push({ name: item.name, grams: item.grams });
  }
  saveData(data);
  renderDiary();
}

// העתקת ארוחה מאתמול
function copyMeal(mealIndex) {
  const meal = MEALS[mealIndex];
  const date = document.getElementById("diaryDate").value;
  const yesterday = shiftDate(date, -1);
  const data = loadData();
  const msg = document.getElementById("diaryMsg");

  const old = (data.diary && data.diary[yesterday]) ? data.diary[yesterday].items : [];
  const toCopy = old.filter(it => it.meal === meal);
  if (toCopy.length === 0) {
    msg.textContent = "⚠️ אתמול לא נרשם כלום ב" + meal;
    return;
  }

  const day = getDay(data, date);
  toCopy.forEach(it => day.items.push(Object.assign({}, it)));
  saveData(data);
  msg.textContent = "✅ הועתקו " + toCopy.length + " פריטים מאתמול";
  renderDiary();
}
// ===== 21. תפריט גמיש =====
// איזה חלק מהיעד היומי הולך לכל ארוחה (בוקר, ביניים, לפני אימון, ערב)
// יותר פחמימות סביב האימון, פחות שומן לפני האימון
const MEAL_SHARE = {
  protein: [0.25, 0.20, 0.25, 0.30],
  carb:    [0.20, 0.15, 0.30, 0.35],
  fat:     [0.30, 0.25, 0.15, 0.30]
};
const MENU_GROUPS = { protein: "🍗", carb: "🍚", fat: "🥑" };
const VEG_GRAMS = 150;   // סלט ירקות בכל ארוחה

// אילו מזונות מותרים בארוחה (בשרי / חלבי + פרווה)
function menuOptions(group, type) {
  return foods100.filter(f => f.group === group && (f.kashrut === "parve" || f.kashrut === type));
}

function randomItem(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// בחירה אקראית של מאכלים לארוחה
function randomPicks(type) {
  return {
    protein: randomItem(menuOptions("protein", type)).name,
    carb: randomItem(menuOptions("carb", type)).name,
    fat: randomItem(menuOptions("fat", type)).name
  };
}

// התפריט השמור (אם אין - יוצרים חדש)
function getMenu(data) {
  if (!data.menu) {
    const types = ["dairy", "dairy", "meat", "meat"];
    data.menu = { types: types, picks: types.map(t => randomPicks(t)) };
  }
  return data.menu;
}

function round5(x) {
  return Math.max(0, Math.round(x / 5) * 5);
}

// חישוב הכמויות של ארוחה אחת
function buildMeal(mealIndex, target, type, picks) {
  const P = target.p * MEAL_SHARE.protein[mealIndex];
  const C = target.c * MEAL_SHARE.carb[mealIndex];
  const F = target.f * MEAL_SHARE.fat[mealIndex];

  const veg = findFood("סלט ירקות");
  const pf = findFood(picks.protein);
  const cf = findFood(picks.carb);
  const ff = findFood(picks.fat);

  // מחשבים כמה סבבים: כל סבב מתחשב גם במה ששאר המאכלים כבר נותנים
  let gP = 0, gC = 0, gF = 0;
  for (let i = 0; i < 6; i++) {
    gC = Math.max(0, (C - (pf.c * gP + ff.c * gF + veg.c * VEG_GRAMS) / 100) / (cf.c / 100));
    gP = Math.max(0, (P - (cf.p * gC + ff.p * gF + veg.p * VEG_GRAMS) / 100) / (pf.p / 100));
    gF = Math.max(0, (F - (pf.f * gP + cf.f * gC + veg.f * VEG_GRAMS) / 100) / (ff.f / 100));
  }
  gP = round5(gP);
  gC = round5(gC);
  gF = round5(gF);

  return [
    { group: "protein", food: pf, grams: gP },
    { group: "carb", food: cf, grams: gC },
    { group: "fat", food: ff, grams: gF },
    { group: "veg", food: veg, grams: VEG_GRAMS }
  ];
}

function renderMenu() {
  const box = document.getElementById("menuBox");
  const target = getTargets();
  if (!target) {
    box.innerHTML = "<p class='target'>מלא קודם את השאלון ולחץ חשב</p>";
    return;
  }

  const data = loadData();
  const menu = getMenu(data);
  saveData(data);

  const dayTotal = { kcal: 0, p: 0, c: 0, f: 0 };
  let html = "";

  MEALS.forEach((meal, mi) => {
    const type = menu.types[mi];
    const items = buildMeal(mi, target, type, menu.picks[mi]);
    const mealTotal = { kcal: 0, p: 0, c: 0, f: 0 };

    let rows = "";
    items.forEach(it => {
      const v = calcFood(it.food, it.grams);
      ["kcal", "p", "c", "f"].forEach(k => {
        mealTotal[k] += v[k];
        dayTotal[k] += v[k];
      });
      if (it.grams === 0) return;
      const swap = it.group === "veg"
        ? ""
        : `<button class="del" onclick="swapFood(${mi}, '${it.group}')">🔄</button>`;
      rows += `<li>
        <span>${MENU_GROUPS[it.group] || "🥗"} ${it.food.name} · <b>${it.grams} ג׳</b></span>
        <span>${Math.round(v.kcal)} קל׳</span>
        <span>${swap}</span>
      </li>`;
    });

    html += `<div class="meal-box">
      <div class="meal-head">
        <b>${meal}</b>
        <button class="copy-btn" onclick="toggleMealType(${mi})">${type === "meat" ? "🥩 בשרי" : "🥛 חלבי"}</button>
      </div>
      <ul>${rows}</ul>
      <p class="target">${Math.round(mealTotal.kcal)} קל׳ · חלבון ${Math.round(mealTotal.p)} · פחמימה ${Math.round(mealTotal.c)} · שומן ${Math.round(mealTotal.f)}</p>
      <button class="copy-btn" onclick="menuToDiary(${mi})">➕ הוסף ליומן של היום</button>
    </div>`;
  });

  box.innerHTML = `<div class="result-box">
      <p>סה״כ בתפריט: <b>${Math.round(dayTotal.kcal)}</b> מתוך ${Math.round(target.kcal)} קל׳</p>
      <p class="target">חלבון ${Math.round(dayTotal.p)}/${Math.round(target.p)} · פחמימה ${Math.round(dayTotal.c)}/${Math.round(target.c)} · שומן ${Math.round(dayTotal.f)}/${Math.round(target.f)}</p>
    </div>` + html;
}

// 🔄 החלפת מאכל באחר מאותה קבוצה
function swapFood(mealIndex, group) {
  const data = loadData();
  const menu = getMenu(data);
  const list = menuOptions(group, menu.types[mealIndex]);
  const current = list.findIndex(f => f.name === menu.picks[mealIndex][group]);
  menu.picks[mealIndex][group] = list[(current + 1) % list.length].name;
  saveData(data);
  renderMenu();
}

// 🥛/🥩 החלפת סוג הארוחה
function toggleMealType(mealIndex) {
  const data = loadData();
  const menu = getMenu(data);
  const type = menu.types[mealIndex] === "meat" ? "dairy" : "meat";
  menu.types[mealIndex] = type;

  // אם מאכל כבר לא מתאים לסוג החדש - מחליפים אותו
  ["protein", "carb", "fat"].forEach(g => {
    const list = menuOptions(g, type);
    if (!list.some(f => f.name === menu.picks[mealIndex][g])) {
      menu.picks[mealIndex][g] = list[0].name;
    }
  });
  saveData(data);
  renderMenu();
}

// 🎲 תפריט חדש
document.getElementById("newMenuBtn").addEventListener("click", () => {
  const data = loadData();
  const menu = getMenu(data);
  menu.picks = menu.types.map(t => randomPicks(t));
  saveData(data);
  renderMenu();
});

// אחרי לחיצה על "חשב" - מעדכנים גם את התפריט
document.getElementById("calcBtn").addEventListener("click", renderMenu);

// ➕ הוספת ארוחה מהתפריט ליומן של היום
function menuToDiary(mealIndex) {
  const target = getTargets();
  if (!target) return;
  const data = loadData();
  const menu = getMenu(data);
  const items = buildMeal(mealIndex, target, menu.types[mealIndex], menu.picks[mealIndex]);
  const day = getDay(data, todayISO());

  items.filter(it => it.grams > 0).forEach(it => {
    const v = calcFood(it.food, it.grams);
    day.items.push({
      meal: MEALS[mealIndex], name: it.food.name, grams: it.grams,
      kcal: v.kcal, p: v.p, c: v.c, f: v.f
    });
  });
  saveData(data);
  alertMsg("✅ " + MEALS[mealIndex] + " נוספה ליומן של היום");
}

function alertMsg(text) {
  document.getElementById("menuMsg").textContent = text;
}
// ===== 22. טיימר מנוחה =====
const REST_OPTIONS = [60, 90, 120, 180];   // אפשרויות בשניות
let restEnd = 0;
let restInterval = null;
let audioCtx = null;

function getRestSeconds() {
  return Number(localStorage.getItem("fitness_rest")) || 90;
}

function timeText(sec) {
  return Math.floor(sec / 60) + ":" + String(sec % 60).padStart(2, "0");
}

// כפתורי בחירת זמן המנוחה בלשונית האימון
function renderRestPicker() {
  const box = document.getElementById("restPicker");
  const timerOn = hasTimer();
  box.style.display = timerOn ? "" : "none";
  document.getElementById("quickTimer").style.display = timerOn ? "" : "none";
  box.innerHTML = "⏱️";
  REST_OPTIONS.forEach(sec => {
    const b = document.createElement("button");
    b.className = "rest-btn" + (sec === getRestSeconds() ? " active" : "");
    b.textContent = timeText(sec);
    b.addEventListener("click", () => {
      localStorage.setItem("fitness_rest", sec);
      renderRestPicker();
      startRest(sec);
    });
    box.appendChild(b);
  });
  document.getElementById("quickTimer").textContent = "⏱️ " + timeText(getRestSeconds());
}

// כפתור טיימר קבוע (בפינה) - מפעיל לפי הזמן שנבחר
document.getElementById("quickTimer").addEventListener("click", () => {
  startRest(getRestSeconds());
});

// באייפון צריך "להפעיל" את הצליל בלחיצה של המשתמש
function unlockAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
}

// צפצוף: 3 ביפים
function beep() {
  if (!audioCtx) return;
  [0, 0.4, 0.8].forEach(t => {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.frequency.value = 880;
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    const start = audioCtx.currentTime + t;
    gain.gain.setValueAtTime(0.4, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
    osc.start(start);
    osc.stop(start + 0.3);
  });
}

function startRest(seconds) {
  if (!hasTimer()) return;   // משתמש בלי טיימר
  unlockAudio();
  restEnd = Date.now() + seconds * 1000;
  document.getElementById("restTimer").classList.add("show");
  clearInterval(restInterval);
  restInterval = setInterval(tickRest, 250);
  tickRest();
}

function tickRest() {
  const left = Math.max(0, Math.round((restEnd - Date.now()) / 1000));
  document.getElementById("restTime").textContent = timeText(left);

  if (left === 0) {
    clearInterval(restInterval);
    restInterval = null;
    beep();
    showRestBanner();
    document.getElementById("restTime").textContent = "💪 סט הבא!";
    setTimeout(() => {
      if (!restInterval) document.getElementById("restTimer").classList.remove("show");
    }, 4000);
  }
}

// הוספה/הורדה של 15 שניות
function addRest(sec) {
  if (!restInterval) {
    if (sec > 0) startRest(sec);   // הטיימר נגמר? +15 מתחיל אותו מחדש
    return;
  }
  restEnd = Math.max(Date.now(), restEnd + sec * 1000);
  tickRest();
}

function stopRest() {
  clearInterval(restInterval);
  restInterval = null;
  document.getElementById("restTimer").classList.remove("show");
}

// הודעה מתפרצת בסוף המנוחה
const REST_MESSAGES = [
  "המנוחה נגמרה – יאללה לסט הבא!",
  "סט נוסף מחכה 💪",
  "הגוף מוכן – ממשיכים!",
  "עוד סט אחד קרוב יותר ליעד 🔥"
];

function showRestBanner() {
  const text = REST_MESSAGES[Math.floor(Math.random() * REST_MESSAGES.length)];
  document.getElementById("restBannerText").textContent = text;
  document.getElementById("restBanner").classList.add("show");
}

function closeRestBanner() {
  document.getElementById("restBanner").classList.remove("show");
}

// ===== 23. עריכת התוכנית מתוך האפליקציה =====
let editWorkout = null;
let editorOpen = false;

document.getElementById("editProgramBtn").addEventListener("click", () => {
  if (editorOpen) {
    setupWorkoutTab();   // סוגר את העריכה ומרענן את האימונים
  } else {
    openEditor();
  }
});

function openEditor() {
  editorOpen = true;
  editWorkout = Object.keys(getProgram())[0] || null;
  document.getElementById("editProgramBtn").textContent = "✅ סיום עריכה";
  renderEditor();
}

function closeEditor() {
  editorOpen = false;
  document.getElementById("programEditor").innerHTML = "";
}

function renderEditor() {
  const box = document.getElementById("programEditor");
  const program = getProgram();
  const exList = getExercises();

  // לשוניות האימונים + כפתור אימון חדש
  let tabs = "";
  Object.keys(program).forEach(k => {
    tabs += `<button class="pick ${k === editWorkout ? "active" : ""}" onclick="selectEditWorkout('${k}')">${k}</button>`;
  });
  tabs += `<button class="pick" onclick="addWorkout()">➕ אימון</button>`;

  // רשימת התרגילים באימון שנבחר
  let list = "";
  if (editWorkout) {
    const links = getLinks()[editWorkout] || [];
    const canLink = hasSupersets();
    program[editWorkout].forEach((name, i) => {
      const last = i === program[editWorkout].length - 1;
      const linkBtn = (canLink && !last)
        ? `<button class="del" onclick="toggleLinkPermanent(${i})">${links.includes(name) ? "🔗" : "⛓️‍💥"}</button>`
        : "";
      list += `<li>
        <span><b>${i + 1}. ${name}</b>${links.includes(name) && !last ? " 🔗" : ""}<br><small class="target">${targetText(exList[name] || {})}</small></span>
        <span>
          ${linkBtn}
          <button class="del" onclick="moveExercise(${i}, -1)">⬆️</button>
          <button class="del" onclick="moveExercise(${i}, 1)">⬇️</button>
          <button class="del" onclick="removeExercise(${i})">🗑</button>
        </span>
      </li>`;
    });
  }

  let options = "";
  Object.keys(exList).forEach(n => options += `<option value="${n}">`);

  // קבוצות השרירים הקיימות (להשלמה אוטומטית)
  let groups = "";
  [...new Set(Object.values(exList).map(e => e.group).filter(g => g))].forEach(g => groups += `<option value="${g}">`);

  const reset = DEFAULTS[userSettings().template]
    ? `<button class="danger" onclick="resetProgram()">↩️ חזרה לתוכנית המקורית</button>`
    : "";

  if (!editWorkout) {
    box.innerHTML = `<div class="workout-picker">${tabs}</div>
      <p class="target">לחץ ➕ אימון כדי ליצור אימון ראשון</p>${reset}`;
    return;
  }

  box.innerHTML = `
    <div class="workout-picker">${tabs}</div>
    <ul class="edit-list">${list || "<li class='target'>אין עדיין תרגילים באימון הזה</li>"}</ul>

    <h3 class="sub">➕ הוספת תרגיל לאימון ${editWorkout}</h3>
    <input type="text" id="newExName" list="exNames" placeholder="שם התרגיל">
    <datalist id="exNames">${options}</datalist>
    <div class="sets">
      <input type="number" id="newExSets" placeholder="סטים (3)">
      <input type="number" id="newExMin" placeholder="מינימום">
      <input type="number" id="newExMax" placeholder="מקסימום">
      <input type="number" id="newExStep" step="0.25" placeholder="עלייה בק״ג">
    </div>
    <select id="newExUnit">
      <option value="">נמדד בחזרות</option>
      <option value="sec">נמדד בשניות</option>
    </select>
    <input type="text" id="newExGroup" list="exGroups" placeholder="קבוצת שרירים (בשביל 🔄 החלפה)">
    <datalist id="exGroups">${groups}</datalist>
    <input type="text" id="newExNote" placeholder="הערה (לא חובה), למשל: משקל לכל צד">
    <label class="check"><input type="checkbox" id="newExWarm"> 🔥 עם סט חימום</label>
    <p class="target">מינימום ריק = "כמה שיותר עד היעד". שניהם ריקים = מקסימום חזרות בלי יעד.<br>
    בחירת תרגיל קיים מהרשימה ממלאת את הנתונים שלו, ואפשר לשנות אותם.</p>
    <button onclick="addExercise()">שמור תרגיל באימון</button>
    <p class="msg" id="editMsg"></p>

    <button class="danger" onclick="deleteWorkout()">🗑 מחק את אימון ${editWorkout}</button>
    ${reset}
  `;

  // בחירת תרגיל קיים - ממלאים את הנתונים שלו
  document.getElementById("newExName").addEventListener("input", () => {
    const ex = exList[document.getElementById("newExName").value.trim()];
    if (!ex) return;
    document.getElementById("newExSets").value = ex.sets || "";
    document.getElementById("newExMin").value = ex.min || "";
    document.getElementById("newExMax").value = ex.max || "";
    document.getElementById("newExStep").value = ex.step || "";
    document.getElementById("newExUnit").value = ex.unit || "";
    document.getElementById("newExGroup").value = ex.group || "";
    document.getElementById("newExNote").value = ex.note || "";
    document.getElementById("newExWarm").checked = !!ex.warmup || /חימום/.test(ex.note || "");
  });
}

// 🔗 סופר-סט קבוע בתוכנית: התרגיל מחובר לתרגיל שאחריו
function toggleLinkPermanent(i) {
  const data = loadData();
  if (!data.links) data.links = {};
  if (!data.links[editWorkout]) data.links[editWorkout] = [];
  const name = getProgram()[editWorkout][i];
  const list = data.links[editWorkout];
  if (list.includes(name)) data.links[editWorkout] = list.filter(n => n !== name);
  else list.push(name);
  saveData(data);
  renderEditor();
}

function selectEditWorkout(k) {
  editWorkout = k;
  renderEditor();
}

function addWorkout() {
  const program = getProgram();
  const exList = getExercises();
  const next = "ABCDEFGH".split("").find(l => !program[l]);
  if (!next) return;
  program[next] = [];
  saveProgram(program, exList);
  editWorkout = next;
  renderEditor();
}

function deleteWorkout() {
  if (!confirm("למחוק את אימון " + editWorkout + "? (ההיסטוריה של התרגילים נשמרת)")) return;
  const program = getProgram();
  const exList = getExercises();
  delete program[editWorkout];
  saveProgram(program, exList);
  editWorkout = Object.keys(program)[0] || null;
  renderEditor();
}

function moveExercise(i, dir) {
  const program = getProgram();
  const exList = getExercises();
  const list = program[editWorkout];
  const j = i + dir;
  if (j < 0 || j >= list.length) return;
  const temp = list[i];
  list[i] = list[j];
  list[j] = temp;
  saveProgram(program, exList);
  renderEditor();
}

function removeExercise(i) {
  const program = getProgram();
  const exList = getExercises();
  program[editWorkout].splice(i, 1);
  saveProgram(program, exList);
  renderEditor();
}

function addExercise() {
  const name = document.getElementById("newExName").value.trim();
  const min = Number(document.getElementById("newExMin").value) || null;
  const max = Number(document.getElementById("newExMax").value) || null;
  const step = Number(document.getElementById("newExStep").value) || 0;
  const sets = Number(document.getElementById("newExSets").value) || 3;
  const unit = document.getElementById("newExUnit").value || null;
  const group = document.getElementById("newExGroup").value.trim() || null;
  const note = document.getElementById("newExNote").value.trim() || null;
  const msg = document.getElementById("editMsg");

  if (!name) {
    msg.textContent = "⚠️ צריך לכתוב שם תרגיל";
    return;
  }
  if (min && max && min > max) {
    msg.textContent = "⚠️ המינימום גדול מהמקסימום";
    return;
  }

  const program = getProgram();
  const exList = getExercises();
  // שומרים על נתונים קיימים (כמו משקל התחלתי) ומעדכנים את מה ששונה
  const warmup = document.getElementById("newExWarm").checked;
  exList[name] = Object.assign({}, exList[name], {
    warmup: warmup,
    min: min, max: max, step: step, sets: sets, unit: unit, group: group, note: note
  });
  if (!program[editWorkout].includes(name)) program[editWorkout].push(name);
  saveProgram(program, exList);
  renderEditor();
  document.getElementById("editMsg").textContent = "✅ " + name + " נשמר באימון " + editWorkout;
}

function resetProgram() {
  if (!confirm("לחזור לתוכנית המקורית? השינויים בתוכנית יימחקו (ההיסטוריה נשמרת)")) return;
  const data = loadData();
  delete data.program;
  delete data.exercises;
  saveData(data);
  editWorkout = Object.keys(getProgram())[0];
  renderEditor();
}

// ===== 24. הוספת פלנק סטטי לתוכנית של עומרי (פעם אחת) =====
function ensurePlank() {
  const data = loadData();
  if ((data.settings || {}).template !== "omri" || !data.program || data.plankAdded) return;
  if (!data.exercises) data.exercises = copy(DEFAULT_EXERCISES);
  data.exercises["פלנק סטטי"] = copy(DEFAULT_EXERCISES["פלנק סטטי"]);
  Object.keys(data.program).forEach(k => {
    if (!data.program[k].includes("פלנק סטטי")) data.program[k].push("פלנק סטטי");
  });
  data.plankAdded = true;
  saveData(data);
}

// ===== 25. סטטיסטיקות ומעקב (רק לעומרי) =====
// האימון הבא, זמן אימון, לוח שנה ורצף, נפח שבועי, זיהוי תקיעות,
// ממוצע משקל שבועי וסיכום קלוריות שבועי
function hasStats() {
  return !isSimple();
}

// "1.12.2026" -> תאריך
function parseHe(d) {
  const p = d.split(".").map(Number);
  return new Date(p[2], p[1] - 1, p[0]);
}

// תאריך -> "1.12.2026"
function toHe(date) {
  return date.getDate() + "." + (date.getMonth() + 1) + "." + date.getFullYear();
}

// תחילת השבוע (יום ראשון)
function weekStart(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - d.getDay());
  return d;
}

// כל הימים שבהם התאמנת
function workoutDays(data) {
  const days = new Set();
  Object.values(data.logs).forEach(logs => logs.forEach(l => days.add(l.date)));
  return days;
}

// ----- 👉 האימון הבא -----
function nextWorkoutLetter() {
  const data = loadData();
  const keys = Object.keys(getProgram()).filter(k => k !== "בטן");
  if (!keys.length) return null;
  const lw = data.lastWorkout;
  if (!lw || !keys.includes(lw.letter)) return keys[0];
  if (lw.date === todayHe()) return lw.letter;            // באמצע האימון של היום
  return keys[(keys.indexOf(lw.letter) + 1) % keys.length];
}

// ----- ⏱️ זמן אימון -----
let sessionInterval = null;

function getSession() {
  return (loadData().sessions || {})[todayHe()] || null;
}

function startSession(letter) {
  const data = loadData();
  if (!data.sessions) data.sessions = {};
  data.sessions[todayHe()] = { letter: letter, start: Date.now(), end: null };
  saveData(data);
  renderWorkout(letter);
}

function finishSession(letter) {
  const data = loadData();
  const s = data.sessions && data.sessions[todayHe()];
  if (!s) return;
  s.end = Date.now();
  s.done = true;
  saveData(data);
  renderWorkout(letter);
}

// בכל שמירה: האימון האחרון + זמן הסיום מתעדכנים
function recordSession(letter) {
  const data = loadData();
  data.lastWorkout = { letter: letter, date: todayHe() };
  if (!data.sessions) data.sessions = {};
  const s = data.sessions[todayHe()];
  if (!s) data.sessions[todayHe()] = { letter: letter, start: Date.now(), end: Date.now() };
  else if (!s.done) s.end = Date.now();
  saveData(data);
}

function minutesText(ms) {
  return Math.max(1, Math.round(ms / 60000)) + " דק׳";
}

// השורה שמופיעה בראש האימון
function sessionHtml(letter) {
  clearInterval(sessionInterval);
  const next = nextWorkoutLetter();
  const lw = loadData().lastWorkout;
  let html = "";
  if (next && lw && lw.date !== todayHe()) {
    html += `<p>👉 האימון הבא בתור: <b>${next}</b> <span class="target">(אחרון: ${lw.letter} ב-${lw.date})</span></p>`;
  }

  const s = getSession();
  if (!s) {
    html += `<button class="swap-btn" onclick="startSession('${letter}')">▶️ התחלתי אימון</button>`;
  } else if (s.done) {
    html += `<p>✅ האימון הסתיים: <b>${minutesText(s.end - s.start)}</b></p>`;
  } else {
    html += `<p>⏱️ באימון: <b id="sessionTime">${minutesText(Date.now() - s.start)}</b>
      <button class="swap-btn" onclick="finishSession('${letter}')">⏹️ סיימתי</button></p>`;
    sessionInterval = setInterval(() => {
      const el = document.getElementById("sessionTime");
      if (el) el.textContent = minutesText(Date.now() - s.start);
    }, 30000);
  }
  return html;
}

// ----- ⚠️ זיהוי תקיעות -----
function stuckText(name) {
  const logs = getLogs(name).filter(l => !l.deload);
  if (logs.length < 3) return "";
  const last3 = logs.slice(-3);
  const noProgress = score(last3[2]) <= score(last3[0]);
  const allHard = last3.every(l => (l.difficulty || 0) >= 9);
  if (noProgress && allHard) {
    return "⚠️ תקוע: 3 אימונים בלי התקדמות ועם קושי גבוה. הצעה: להוריד כ-10% במשקל ולבנות מחדש, או שבוע קל";
  }
  if (noProgress) {
    return "⚠️ אין התקדמות ב-3 האימונים האחרונים. הצעה: להוריד כ-10% במשקל ולטפס שוב, או לשנות סדר תרגילים";
  }
  return "";
}

// ----- 📅 לוח שנה, רצף ונפח שבועי (בלשונית ההיסטוריה) -----
let calOffset = 0;   // 0 = החודש הנוכחי, -1 = חודש קודם

function moveCalendar(dir) {
  calOffset += dir;
  renderDashboard();
}

// כמה שבועות ברצף עם 3 אימונים ומעלה
function streakWeeks(days) {
  const count = {};
  days.forEach(d => {
    const k = weekStart(parseHe(d)).getTime();
    count[k] = (count[k] || 0) + 1;
  });
  let streak = 0;
  let week = weekStart(new Date());
  if ((count[week.getTime()] || 0) < 3) week.setDate(week.getDate() - 7);   // השבוע עוד לא נגמר
  while ((count[week.getTime()] || 0) >= 3) {
    streak++;
    week.setDate(week.getDate() - 7);
  }
  return streak;
}

// סטים לכל קבוצת שרירים בשבוע מסוים
function weeklyVolume(data, start) {
  const end = new Date(start);
  end.setDate(end.getDate() + 7);
  const exList = getExercises();
  const vol = {};
  Object.keys(data.logs).forEach(name => {
    const group = (exList[name] || {}).group || "אחר";
    data.logs[name].forEach(l => {
      const d = parseHe(l.date);
      if (d >= start && d < end) vol[group] = (vol[group] || 0) + l.reps.filter(r => r > 0).length;
    });
  });
  return vol;
}

function renderDashboard() {
  const box = document.getElementById("weekDashboard");
  if (!hasStats()) {
    box.innerHTML = "";
    return;
  }
  const data = loadData();
  const days = workoutDays(data);
  const thisWeek = weekStart(new Date());
  const lastWeek = new Date(thisWeek);
  lastWeek.setDate(lastWeek.getDate() - 7);

  // השבוע: אימונים וזמן
  const weekDays = [...days].filter(d => parseHe(d) >= thisWeek);
  const sessions = data.sessions || {};
  const weekMinutes = weekDays.reduce((sum, d) => {
    const s = sessions[d];
    return sum + (s && s.end ? (s.end - s.start) / 60000 : 0);
  }, 0);

  // לוח שנה
  const ref = new Date();
  ref.setDate(1);
  ref.setMonth(ref.getMonth() + calOffset);
  const monthName = ref.toLocaleDateString("he-IL", { month: "long", year: "numeric" });
  let cells = "";
  ["א", "ב", "ג", "ד", "ה", "ו", "ש"].forEach(d => cells += `<div class="cal-head">${d}</div>`);
  for (let i = 0; i < ref.getDay(); i++) cells += "<div></div>";
  const daysInMonth = new Date(ref.getFullYear(), ref.getMonth() + 1, 0).getDate();
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(ref.getFullYear(), ref.getMonth(), d);
    const key = toHe(date);
    const cls = (days.has(key) ? " done" : "") + (key === todayHe() ? " today" : "");
    const s = sessions[key];
    cells += `<div class="cal-day${cls}" title="${s ? s.letter : ""}">${d}</div>`;
  }

  // נפח שבועי
  const volNow = weeklyVolume(data, thisWeek);
  const volPrev = weeklyVolume(data, lastWeek);
  const groups = [...new Set(Object.keys(volNow).concat(Object.keys(volPrev)))];
  const volRows = groups.map(g => `<tr><td>${g}</td><td><b>${volNow[g] || 0}</b></td><td>${volPrev[g] || 0}</td></tr>`).join("");

  // תקיעות
  const stuck = Object.keys(data.logs)
    .map(n => ({ n: n, t: stuckText(n) }))
    .filter(x => x.t)
    .map(x => `<li><b>${x.n}</b><br>${x.t}</li>`).join("");

  box.innerHTML = `
    <div class="result-box">
      <p>📅 השבוע: <b>${weekDays.length}/3 אימונים</b>${weekMinutes ? " · " + Math.round(weekMinutes) + " דק׳" : ""}</p>
      <p>🔥 רצף: <b>${streakWeeks(days)} שבועות</b> עם 3 אימונים ומעלה</p>
      <div class="cal-nav">
        <button class="swap-btn" onclick="moveCalendar(-1)">▶</button>
        <b>${monthName}</b>
        <button class="swap-btn" onclick="moveCalendar(1)">◀</button>
      </div>
      <div class="calendar">${cells}</div>
    </div>
    <div class="result-box">
      <h3 class="sub">💪 סטים לכל שריר</h3>
      <table>
        <tr><th>שריר</th><th>השבוע</th><th>שבוע שעבר</th></tr>
        ${volRows || "<tr><td colspan='3' class='target'>עוד אין אימונים</td></tr>"}
      </table>
    </div>
    ${stuck ? `<div class="result-box"><h3 class="sub">⚠️ תרגילים תקועים</h3><ul class="notes-list">${stuck}</ul></div>` : ""}
  `;
}

// ----- ⚖️ ממוצע משקל שבועי -----
function avgWeight(body, fromIso, toIso) {
  const list = body.filter(b => b.date >= fromIso && b.date <= toIso);
  if (!list.length) return null;
  return list.reduce((s, b) => s + b.weight, 0) / list.length;
}

function weeklyWeightHtml(body) {
  if (!hasStats() || body.length < 2) return "";
  const today = todayISO();
  const now = avgWeight(body, shiftDate(today, -6), today);
  const prev = avgWeight(body, shiftDate(today, -13), shiftDate(today, -7));
  if (now === null) return "";
  let text = `<p>📊 ממוצע 7 ימים: <b>${now.toFixed(1)} ק״ג</b>`;
  if (prev !== null) {
    const diff = now - prev;
    text += ` (שבוע שעבר: ${prev.toFixed(1)}, <b class="${diff > 0 ? "up" : diff < 0 ? "down" : ""}">${diff > 0 ? "+" : ""}${diff.toFixed(2)}</b>)`;
  }
  return text + "</p>";
}

// קו ממוצע נע לגרף (ממוצע 7 הימים שלפני כל שקילה)
function movingAverage(body) {
  return body.map(b => {
    const v = avgWeight(body, shiftDate(b.date, -6), b.date);
    return Math.round(v * 10) / 10;
  });
}

// ----- 🍽️ סיכום קלוריות שבועי -----
function weeklyCaloriesHtml(dateIso, target) {
  if (!hasStats() || !target) return "";
  const data = loadData();
  const start = weekStart(new Date(dateIso + "T12:00:00"));
  const names = ["א", "ב", "ג", "ד", "ה", "ו", "ש"];
  let cells = "";
  let sumK = 0, sumP = 0, count = 0;

  for (let i = 0; i < 7; i++) {
    const d = new Date(start);
    d.setDate(d.getDate() + i);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    const iso = d.toISOString().slice(0, 10);
    const day = data.diary && data.diary[iso];
    let label = "-";
    let cls = "";
    if (day && day.cheat) {
      label = "🍔";
    } else if (day && day.items.length) {
      const k = day.items.reduce((s, it) => s + it.kcal, 0);
      sumK += k;
      sumP += day.items.reduce((s, it) => s + it.p, 0);
      count++;
      label = Math.round(k);
      cls = Math.abs(k - target.kcal) <= target.kcal * 0.1 ? " ok" : " off";
    }
    cells += `<div class="week-cell${cls}"><span>${names[i]}</span><b>${label}</b></div>`;
  }

  return `<div class="result-box">
    <p>📊 השבוע: ${count ? `ממוצע <b>${Math.round(sumK / count)}</b> קל׳ ביום (יעד ${Math.round(target.kcal)}) · חלבון ${Math.round(sumP / count)} ג׳` : "עוד אין ימים רשומים"}</p>
    <div class="week-row">${cells}</div>
    <p class="target">בצבע = עד 10% מהיעד · 🍔 = יום צ׳יט (לא נספר)</p>
  </div>`;
}

// ----- קבוצות שרירים לתרגילים של עומרי (בשביל הנפח השבועי) -----
const OMRI_GROUPS = {
  "מתח רחב": "גב", "מתח צר": "גב", "חתירה בעמידה": "גב", "פשיטות גב בכיסא רומי": "גב",
  "לחיצת חזה בשיפוע נייטרלי": "חזה", "לחיצת חזה בשיפוע חיובי": "חזה", "לחיצת חזה בשיפוע שלילי": "חזה",
  "פרפר בשיפוע נייטרלי": "חזה", "שכיבות סמיכה": "חזה",
  "לאנצים (לכל רגל)": "רגליים", "תאומים במדרגה": "רגליים",
  "לחיצת כתף": "כתפיים", "הרחקה לצדדים": "כתפיים", "כתף אחורית על ספסל": "כתפיים",
  "כפיפת מרפקים": "יד קדמית", "פטישים": "יד קדמית",
  "לחיצה צרפתית": "יד אחורית", "משקולת מאחורי הראש": "יד אחורית",
  "פלנק סטטי": "בטן"
};

// קבוצות השרירים: בתוכנית ההתחלתית, ובתרגילים השמורים של המשתמש
function ensureGroups() {
  Object.keys(OMRI_GROUPS).forEach(n => {
    if (DEFAULT_EXERCISES[n]) DEFAULT_EXERCISES[n].group = OMRI_GROUPS[n];
  });
  if (!USER) return;
  const data = loadData();
  if (!data.exercises) return;
  let changed = false;
  Object.keys(data.exercises).forEach(n => {
    if (!data.exercises[n].group && OMRI_GROUPS[n]) {
      data.exercises[n].group = OMRI_GROUPS[n];
      changed = true;
    }
  });
  if (changed) saveData(data);
}

// ----- ✈️ עבודה בלי אינטרנט -----
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

// ===== 26. כמה תוכניות: פול באדי / פיצול לפי שרירים (רק לעומרי) =====
// התוכניות נבנות מהתרגילים שכבר יש במאגר, לפי קבוצת השרירים של כל תרגיל.
// בכל רגע יש תוכנית פעילה אחת. עריכת תוכנית משנה את התוכנית הפעילה.
const PLAN_FULL = "פול באדי";

// תבניות פיצול: אילו קבוצות שרירים בכל אימון. בטן נכנסת לסוף כל אימון.
// moves = תרגיל שעובר לאימון אחר מהקבוצה שלו (כתף אחורית היא שריר "משיכה", לכן עוברת לגב)
// האימונים מתחלפים לבד: שבוע אחד A-B-A, והשבוע שאחריו B-A-B
const SPLIT_TEMPLATES = {
  "פיצול A/B": {
    workouts: [
      { letter: "A", groups: ["חזה", "כתפיים", "יד אחורית"] },   // דחיפה
      { letter: "B", groups: ["גב", "רגליים", "יד קדמית"] }      // משיכה + רגליים
    ],
    moves: { "כתף אחורית על ספסל": { to: "B", after: "גב" } }
  }
};

function planNames() {
  return [PLAN_FULL].concat(Object.keys(SPLIT_TEMPLATES));
}

function activePlan() {
  return loadData().activePlan || PLAN_FULL;
}

// בונה תוכנית פיצול מהתרגילים שבמאגר
function buildSplit(name) {
  const exList = getExercises();
  const template = SPLIT_TEMPLATES[name];

  // הסדר: לפי המקום של התרגיל באימון בפול באדי - מה שהיה ראשון באימון (הכבד) נשאר ראשון
  const data = loadData();
  const full = (data.plans && data.plans[PLAN_FULL]) ? data.plans[PLAN_FULL].program : getProgram();
  const place = {};
  Object.values(full).forEach(list => list.forEach((n, i) => {
    if (!(n in place) || i < place[n]) place[n] = i;
  }));
  const order = Object.keys(exList).sort((a, b) => (a in place ? place[a] : 99) - (b in place ? place[b] : 99));

  const abs = order.filter(n => (exList[n] || {}).group === "בטן");
  const moves = template.moves || {};
  const program = {};
  template.workouts.forEach(w => {
    program[w.letter] = [];
    w.groups.forEach(g => {
      // התרגילים של הקבוצה (חוץ ממה שעבר לאימון אחר)
      order.filter(n => (exList[n] || {}).group === g && !moves[n]).forEach(n => program[w.letter].push(n));
      // תרגילים שעברו לאימון הזה - אחרי הקבוצה שנקבעה להם
      Object.keys(moves).forEach(n => {
        if (exList[n] && moves[n].to === w.letter && moves[n].after === g) program[w.letter].push(n);
      });
    });
    abs.forEach(n => program[w.letter].push(n));
  });
  if ((loadData().settings || {}).template === "omri") trimLegs(program);
  return program;
}

// מעבר לתוכנית אחרת
function switchPlan(name) {
  if (name === activePlan()) return;
  const data = loadData();
  if (!data.plans) data.plans = {};

  // שומרים את התוכנית הנוכחית כמו שהיא (כולל שינויים מעריכת התוכנית)
  data.plans[activePlan()] = { program: getProgram(), links: data.links || {} };
  if (!data.exercises) data.exercises = getExercises();
  saveData(data);

  // טוענים את התוכנית החדשה (או בונים אותה בפעם הראשונה)
  const fresh = loadData();
  const saved = fresh.plans[name];
  fresh.program = saved ? copy(saved.program) : buildSplit(name);
  fresh.links = saved ? copy(saved.links || {}) : {};
  fresh.activePlan = name;
  fresh.lastWorkout = null;   // בתוכנית חדשה מתחילים מ-A
  saveData(fresh);
  setupWorkoutTab();
}

// בונה מחדש את הפיצול מהמאגר (למשל אחרי שהוספת תרגילים חדשים)
function rebuildPlan() {
  const name = activePlan();
  if (!SPLIT_TEMPLATES[name]) return;
  if (!confirm("לבנות מחדש את \"" + name + "\" מכל התרגילים שבמאגר? שינויים שעשית בתוכנית הזאת יימחקו")) return;
  const data = loadData();
  data.program = buildSplit(name);
  data.links = {};
  saveData(data);
  setupWorkoutTab();
}

function renderPlanSwitch() {
  const box = document.getElementById("planSwitch");
  if (!hasStats() || !Object.keys(getProgram()).length) {
    box.innerHTML = "";
    return;
  }
  const active = activePlan();
  const exList = getExercises();
  const program = getProgram();

  const chips = planNames().map(n =>
    `<button class="chip ${n === active ? "active" : ""}" onclick="switchPlan('${n}')">${n}</button>`).join("");

  // מה יש בכל אימון בתוכנית הפעילה
  const info = Object.keys(program).map(k => {
    const groups = [...new Set(program[k].map(n => (exList[n] || {}).group).filter(g => g))];
    const sets = program[k].reduce((s, n) => s + setsOf(exList[n] || {}), 0);
    return `<li><b>${k}:</b> ${groups.join(" · ")} <span class="target">(${program[k].length} תרגילים · ${sets} סטים)</span></li>`;
  }).join("");

  const unassigned = Object.keys(exList).filter(n => !exList[n].group);
  const letters = Object.keys(program).filter(k => k !== "בטן");
  const rotation = letters.length === 2
    ? `<p class="target">🔁 מתחלף לבד: שבוע אחד ${letters[0]}-${letters[1]}-${letters[0]}, ושבוע אחרי ${letters[1]}-${letters[0]}-${letters[1]}</p>`
    : "";

  box.innerHTML = `
    <p class="target">📋 התוכנית שלי:</p>
    <div class="chips">${chips}</div>
    <ul class="plan-info">${info}</ul>
    ${rotation}
    ${SPLIT_TEMPLATES[active] ? `<button class="swap-btn" onclick="rebuildPlan()">🔄 בנה מחדש מהמאגר</button>` : ""}
    ${SPLIT_TEMPLATES[active] && unassigned.length ? `<p class="target">לא נכנסו (אין קבוצת שרירים): ${unassigned.join(", ")}</p>` : ""}
  `;
}

// ===== 28. ענן: התחברות, סנכרון וניהול =====

// ----- ☁️ סנכרון -----
// הנתונים נשמרים קודם בטלפון (עובד גם בלי אינטרנט), ואחרי שנייה וחצי עולים לענן
let pushTimer = null;
let syncState = "ok";   // ok / saving / offline

function showSyncState() {
  const el = document.getElementById("syncState");
  if (!el) return;
  const texts = { ok: "☁️ נשמר", saving: "☁️ שומר...", offline: "☁️ ממתין לאינטרנט" };
  el.textContent = texts[syncState] || "";
}

function setSync(state) {
  syncState = state;
  showSyncState();
}

function schedulePush() {
  if (!USER) return;
  localStorage.setItem("fitness_pending_" + USER, "1");   // יש שינויים שעוד לא עלו
  setSync("saving");
  clearTimeout(pushTimer);
  pushTimer = setTimeout(pushNow, 1500);
}

async function pushNow() {
  clearTimeout(pushTimer);
  if (!USER) return false;
  const id = USER;
  const payload = {
    app: JSON.parse(localStorage.getItem("fitness_" + id) || "{}"),
    customFoods: JSON.parse(localStorage.getItem("fitness_custom_foods_" + id) || "[]")
  };
  try {
    const { error } = await sb.from("user_data")
      .update({ data: payload, updated_at: new Date().toISOString() })
      .eq("user_id", id);
    if (error) throw error;
    localStorage.removeItem("fitness_pending_" + id);
    if (id === USER) setSync("ok");
    return true;
  } catch (e) {
    setSync("offline");
    return false;
  }
}

// כשהאינטרנט חוזר - מעלים מה שחיכה
window.addEventListener("online", () => {
  if (USER && localStorage.getItem("fitness_pending_" + USER)) pushNow();
});

// מורידים מהענן את הנתונים של משתמש (אם בטלפון יש גרסה חדשה יותר שעוד לא עלתה - היא נשארת)
async function pullUser(id) {
  const { data, error } = await sb.from("user_data").select("data").eq("user_id", id).maybeSingle();
  if (error || !data) return false;
  const cloud = data.data || {};
  const cloudApp = cloud.app || null;
  const local = JSON.parse(localStorage.getItem("fitness_" + id) || "null");
  const pending = localStorage.getItem("fitness_pending_" + id);

  if (pending && local && (!cloudApp || (local.savedAt || 0) >= (cloudApp.savedAt || 0))) return true;
  if (cloudApp) localStorage.setItem("fitness_" + id, JSON.stringify(cloudApp));
  else if (!local) localStorage.setItem("fitness_" + id, JSON.stringify({ logs: {} }));
  if (cloud.customFoods) localStorage.setItem("fitness_custom_foods_" + id, JSON.stringify(cloud.customFoods));
  return true;
}

// ----- 🔐 התחברות והרשמה -----
let authMode = "login";

function showAuth(mode) {
  authMode = mode || "login";
  const register = authMode === "register";
  document.getElementById("authTitle").textContent = register ? "📝 הרשמה" : "🔐 התחברות";
  document.getElementById("authName").style.display = register ? "" : "none";
  document.getElementById("authPending").style.display = "none";
  document.getElementById("authGo").textContent = register ? "הרשמה" : "כניסה";
  document.getElementById("authSwitch").textContent = register ? "כבר יש לי חשבון – התחברות" : "אין לך חשבון? הרשמה";
  document.getElementById("authMsg").textContent = "";
  document.getElementById("authForm").style.display = "";
  document.getElementById("authBlocked").style.display = "none";
  document.getElementById("authScreen").classList.add("show");
}

function toggleAuthMode() {
  showAuth(authMode === "login" ? "register" : "login");
}

// הודעות שגיאה בעברית
function authError(error) {
  const m = (error && error.message) || "";
  if (m.includes("Invalid login")) return "❌ מייל או סיסמה שגויים";
  if (m.includes("already registered")) return "❌ המייל הזה כבר רשום – נסה להתחבר";
  if (m.includes("at least 6")) return "❌ הסיסמה צריכה להיות לפחות 6 תווים";
  if (m.includes("Database error")) return "❌ שם המשתמש תפוס – בחר שם אחר";
  if (m.includes("email")) return "❌ כתובת המייל לא תקינה";
  return "❌ משהו השתבש. בדוק את החיבור לאינטרנט ונסה שוב";
}

async function authSubmit() {
  const email = document.getElementById("authEmail").value.trim();
  const password = document.getElementById("authPass").value;
  const name = document.getElementById("authName").value.trim();
  const msg = document.getElementById("authMsg");

  if (!email || !password) {
    msg.textContent = "⚠️ צריך למלא מייל וסיסמה";
    return;
  }
  msg.textContent = "⏳ רגע...";

  if (authMode === "register") {
    // שם משתמש: 3-20 תווים, אותיות (עברית/אנגלית), מספרים, נקודה או קו תחתון
    if (!/^[\p{L}\p{N}_.]{3,20}$/u.test(name)) {
      msg.textContent = "⚠️ שם משתמש: 3-20 תווים, אותיות ומספרים בלבד (בלי רווחים)";
      return;
    }
    const taken = await sb.rpc("username_taken", { uname: name });
    if (taken.data === true) {
      msg.textContent = "❌ שם המשתמש תפוס – בחר שם אחר";
      return;
    }
    const { data, error } = await sb.auth.signUp({
      email: email,
      password: password,
      options: { data: { username: name, name: name } }
    });
    if (error) {
      msg.textContent = authError(error);
      return;
    }
    if (!data.session) {
      msg.textContent = "📧 נשלח אליך מייל אישור. אשר אותו ואז התחבר";
      return;
    }
  } else {
    const { error } = await sb.auth.signInWithPassword({ email: email, password: password });
    if (error) {
      msg.textContent = authError(error);
      return;
    }
  }
  location.reload();
}

async function logout() {
  if (!confirm("לצאת מהחשבון?")) return;
  await pushNow();
  await sb.auth.signOut();
  localStorage.removeItem("fitness_last_user");
  location.reload();
}

// חשבון חדש שעוד לא אושר
function showPending() {
  document.getElementById("authForm").style.display = "none";
  document.getElementById("authBlocked").style.display = "none";
  document.getElementById("authPending").style.display = "";
  document.getElementById("authScreen").classList.add("show");
}

function showBlocked() {
  document.getElementById("authForm").style.display = "none";
  document.getElementById("authPending").style.display = "none";
  document.getElementById("authBlocked").style.display = "";
  document.getElementById("authScreen").classList.add("show");
}

// ----- 🚀 פתיחת האפליקציה -----
async function startApp() {
  let session = null;
  try {
    session = (await sb.auth.getSession()).data.session;
  } catch (e) {}

  if (session) {
    MY_ID = session.user.id;
  } else {
    // בלי אינטרנט (למשל בחדר כושר בלי קליטה) - ממשיכים עם המשתמש האחרון
    const last = localStorage.getItem("fitness_last_user");
    if (last && !navigator.onLine) {
      MY_ID = last;
    } else {
      showAuth("login");
      return;
    }
  }
  USER = MY_ID;
  localStorage.setItem("fitness_last_user", MY_ID);

  // הפרופיל (אם אין אינטרנט - מהזיכרון של הטלפון)
  let profile = null;
  try {
    const res = await sb.from("profiles").select("name, username, role, blocked, approved").eq("id", MY_ID).single();
    profile = res.data;
  } catch (e) {}
  if (profile) {
    localStorage.setItem("fitness_profile_" + MY_ID, JSON.stringify(profile));
  } else {
    profile = JSON.parse(localStorage.getItem("fitness_profile_" + MY_ID) || "null") ||
      { name: session ? session.user.email : "", role: "user", blocked: false, approved: false };
  }
  MY_PROFILE = profile;
  USERS[MY_ID] = profile.username || profile.name || (session ? session.user.email : "");

  if (profile.blocked) {
    showBlocked();
    return;
  }
  if (!profile.approved && profile.role !== "admin") {
    showPending();
    return;
  }
  if (profile.role === "admin") countPending();

  try {
    await pullUser(MY_ID);
  } catch (e) {}
  if (localStorage.getItem("fitness_pending_" + MY_ID)) pushNow();

  initUserView();
}

// מציג את האפליקציה של המשתמש הנוכחי
function initUserView() {
  ensureGroups();
  trimOmriB();
  normalizeWarmups();
  ensurePlank();
  cleanDuplicates();
  renderUserSwitch();
  setupWorkoutTab();
  renderFoods();
  renderRestPicker();
  showTab(currentTab);
}

// ----- 👑 פאנל מאסטר -----
let PENDING = 0;   // כמה משתמשים מחכים לאישור

async function countPending() {
  try {
    const { count } = await sb.from("profiles").select("id", { count: "exact", head: true }).eq("approved", false);
    PENDING = count || 0;
    renderUserSwitch();
  } catch (e) {}
}

function adminUserHtml(u) {
  const me = u.id === MY_ID;
  const shown = u.username || u.name || "(בלי שם)";
  const safeName = shown.replace(/'/g, "");
  USERS[u.id] = shown;
  let buttons = "";
  if (!u.approved && u.role !== "admin") {
    buttons = `<button onclick="adminApprove('${u.id}', true)">✅ אישור</button>
      <button class="danger-btn" onclick="adminDelete('${u.id}', '${safeName}')">❌ דחייה</button>`;
  } else {
    buttons = `<button onclick="viewAsUser('${u.id}')">👀 כניסה</button>
      <button onclick="adminRename('${u.id}', '${safeName}')">✏️ שם</button>
      ${me ? "" : `<button onclick="adminBlock('${u.id}', ${!u.blocked})">${u.blocked ? "✅ שחרור" : "🚫 חסימה"}</button>`}
      ${me ? "" : `<button class="danger-btn" onclick="adminDelete('${u.id}', '${safeName}')">🗑 מחיקה</button>`}`;
  }
  return `<div class="admin-user ${u.blocked ? "blocked" : ""} ${!u.approved && u.role !== "admin" ? "pending" : ""}">
    <div>
      <b>${shown}</b> ${u.role === "admin" ? "👑" : ""} ${u.blocked ? "🚫 חסום" : ""}
      <br><span class="target">${u.email || ""} · נרשם ${new Date(u.created_at).toLocaleDateString("he-IL")}</span>
    </div>
    <div class="admin-actions">${buttons}</div>
  </div>`;
}

async function openAdmin() {
  const panel = document.getElementById("adminPanel");
  const list = document.getElementById("adminList");
  panel.classList.add("show");
  list.innerHTML = "<p class='target'>⏳ טוען...</p>";

  const { data, error } = await sb.from("profiles")
    .select("id, name, username, email, role, blocked, approved, created_at")
    .order("created_at");
  if (error) {
    list.innerHTML = "<p class='msg'>⚠️ אין חיבור לאינטרנט</p>";
    return;
  }

  const pending = data.filter(u => !u.approved && u.role !== "admin");
  const active = data.filter(u => u.approved || u.role === "admin");
  PENDING = pending.length;
  renderUserSwitch();

  list.innerHTML =
    (pending.length ? `<h3 class="sub">⏳ ממתינים לאישור (${pending.length})</h3>` + pending.map(adminUserHtml).join("") : "") +
    `<h3 class="sub">👥 משתמשים (${active.length})</h3>` + active.map(adminUserHtml).join("");
}

async function adminApprove(id, value) {
  const { error } = await sb.rpc("admin_set_approved", { target: id, value: value });
  if (error) alert("⚠️ הפעולה נכשלה");
  openAdmin();
}

function closeAdmin() {
  document.getElementById("adminPanel").classList.remove("show");
}

// המאסטר נכנס לאפליקציה של משתמש אחר (או חוזר לעצמו)
async function viewAsUser(id) {
  closeAdmin();
  if (USER && localStorage.getItem("fitness_pending_" + USER)) await pushNow();
  if (id !== MY_ID) {
    const ok = await pullUser(id);
    if (!ok) {
      alert("⚠️ לא הצלחתי לטעון את המשתמש. בדוק את החיבור לאינטרנט");
      return;
    }
  }
  switchUser(id);
}

async function adminBlock(id, value) {
  const { error } = await sb.rpc("admin_set_blocked", { target: id, value: value });
  if (error) alert("⚠️ הפעולה נכשלה");
  openAdmin();
}

async function adminRename(id, oldName) {
  const name = prompt("שם חדש:", oldName);
  if (!name) return;
  const { error } = await sb.rpc("admin_rename", { target: id, new_name: name });
  if (error) alert("⚠️ הפעולה נכשלה");
  if (id === MY_ID) MY_PROFILE.name = name;
  USERS[id] = name;
  openAdmin();
  renderUserSwitch();
}

async function adminDelete(id, name) {
  if (!confirm("למחוק את " + name + " ואת כל הנתונים שלו? אי אפשר לבטל את זה")) return;
  const { error } = await sb.rpc("admin_delete_user", { target: id });
  if (error) {
    alert("⚠️ המחיקה נכשלה");
    return;
  }
  localStorage.removeItem("fitness_" + id);
  localStorage.removeItem("fitness_custom_foods_" + id);
  openAdmin();
}

// ===== 29. בלוקים ואימון Deload - הורדת עומסים (עומרי) =====
// בלוק = כל התקופה שבין Deload ל-Deload. אתה מחליט מתי לעשות Deload (שבוע 4, 6 - מתי שבא לך).
// Deload: אותם תרגילים, 2 סטים, מינימום חזרות, המשקל מהאימון הראשון בבלוק.
// אחרי ה-Deload מתחיל בלוק חדש: ממשיכים ממשקל ה-Deload עם חזרה אחת יותר.
function hasDeload() {
  return userSettings().template === "omri";
}

function isDeload(letter) {
  const d = loadData().deloadDay;
  return !!(d && d.date === todayHe() && d.letters.includes(letter));
}

function toggleDeload(letter) {
  const data = loadData();
  if (!data.deloadDay || data.deloadDay.date !== todayHe()) data.deloadDay = { date: todayHe(), letters: [] };
  const list = data.deloadDay.letters;
  if (list.includes(letter)) data.deloadDay.letters = list.filter(x => x !== letter);
  else list.push(letter);
  saveData(data);
  renderWorkout(letter);
}

const DAY_MS = 24 * 60 * 60 * 1000;

function todayDate() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

// ימי ה-Deload, מקובצים: Deload של A ושל B באותו שבוע (עד 10 ימים) = אותו סוף בלוק.
// נספרים רק ימים שבאמת נשמר בהם תרגיל Deload (אם מחקת אותו מההיסטוריה - הוא לא נספר)
function deloadGroups(data) {
  const real = new Set();
  Object.values(data.logs || {}).forEach(logs => logs.forEach(l => { if (l.deload) real.add(l.date); }));
  const dates = [...new Set(data.deloads || [])].filter(d => real.has(d)).map(parseHe).sort((a, b) => a - b);
  const groups = [];
  dates.forEach(d => {
    const g = groups[groups.length - 1];
    if (g && d - g.end <= 10 * DAY_MS) g.end = d;
    else groups.push({ start: d, end: d });
  });
  return groups;
}

// באיזה בלוק נמצא תאריך מסוים (1 = הבלוק הראשון). אימון Deload שייך לבלוק שהוא מסיים
function blockOf(date, groups) {
  return 1 + groups.filter(g => g.end < date).length;
}

// הבלוק של היום: מספר, מתי התחיל ובאיזה שבוע אנחנו
function blockInfo() {
  const data = loadData();
  const groups = deloadGroups(data);
  const today = todayDate();
  let before = groups.filter(g => g.end < today);
  // היום Deload, וכבר עשית Deload לאימון השני בימים האחרונים - זה עדיין אותו סוף בלוק
  const last = before[before.length - 1];
  const deloadToday = Object.keys(getProgram()).some(k => isDeload(k));
  if (deloadToday && last && today - last.end <= 10 * DAY_MS) before = before.slice(0, -1);

  const startAfter = before.length ? before[before.length - 1].end : null;
  let first = null;
  Object.values(data.logs || {}).forEach(logs => logs.forEach(l => {
    if (l.deload) return;
    const d = parseHe(l.date);
    if ((!startAfter || d > startAfter) && (!first || d < first)) first = d;
  }));
  const week = first ? Math.floor((today - first) / (7 * DAY_MS)) + 1 : 1;
  return { num: before.length + 1, week: week, startAfter: startAfter };
}

// היעד ל-Deload: המשקל מהאימון הראשון בבלוק, מינימום חזרות
function deloadTarget(name, ex) {
  const data = loadData();
  const logs = (data.logs[name] || []).filter(l => !l.deload && l.date !== todayHe());
  const info = blockInfo();
  const limit = todayDate() - 8 * 7 * DAY_MS;   // לא לוקחים משקל מלפני יותר מ-8 שבועות
  const inBlock = logs.filter(l => {
    const d = parseHe(l.date);
    return (!info.startAfter || d > info.startAfter) && d >= limit;
  });
  const base = inBlock[0] || logs[logs.length - 1] || null;

  let reps = ex.min || null;
  if (!reps && base) reps = Math.min(...base.reps.filter(r => r > 0));   // "כמה שיותר": הנמוך מהאימון ההוא
  return {
    weight: base ? base.weight : (ex.start || ""),
    reps: Array(setsOf(ex)).fill(reps || "מעט"),
    base: base
  };
}

function deloadText(ex, t) {
  if (!t.base && !ex.start) return "🔻 <b>Deload:</b> אין עדיין נתונים לתרגיל הזה – משקל קל ומעט חזרות";
  const w = t.weight > 0 ? t.weight + " ק״ג × " : "";
  const u = ex.unit === "sec" ? " שנ׳" : "";
  return `<b>🔻 Deload היום: ${w}${t.reps.join(" / ")}${u}</b>` +
    (t.base ? `<br><span class="target">המשקל מהאימון הראשון בבלוק (${t.base.date})</span>` : "");
}

// השורה בראש האימון
function deloadHtml(letter) {
  if (!hasDeload()) return "";
  const b = blockInfo();
  if (isDeload(letter)) {
    return `<div class="deload-on">🔻 <b>אימון Deload – סיום בלוק ${b.num}</b><br>
      2 סטים · מינימום חזרות · המשקל מתחילת הבלוק
      <button class="swap-btn" onclick="toggleDeload('${letter}')">ביטול</button></div>`;
  }
  const week = b.week <= 12 ? ` · שבוע ${b.week}` : "";
  return `<p class="target">📦 בלוק ${b.num}${week} – Deload מתי שתחליט</p>
    <button class="swap-btn" onclick="toggleDeload('${letter}')">🔻 להפוך לאימון Deload</button>`;
}

// רושמים שהיום היה Deload (בשביל הבלוק הבא)
function markDeloadDay() {
  const data = loadData();
  if (!data.deloads) data.deloads = [];
  if (!data.deloads.includes(todayHe())) data.deloads.push(todayHe());
  saveData(data);
}

// ===== 29ב. רגליים אצל עומרי: בלי לאנצים, וסקוואט ותאומים רק פעם אחת =====
// רץ בכל פתיחה של האפליקציה, על כל האימונים ועל כל התוכניות (פול באדי ופיצול)
const isLunge = n => /לאנצ|לאצנ|לנאצ|לאנג/.test(n);
const isSquat = n => /סקוו|סקוט/.test(n);
const isCalf = n => /תאומים/.test(n);

function trimLegs(program) {
  if (!program) return false;
  let changed = false;
  const seen = { squat: false, calf: false };
  Object.keys(program).forEach(k => {
    const before = program[k].length;
    program[k] = program[k].filter(n => {
      if (isLunge(n)) return false;
      if (isSquat(n)) { if (seen.squat) return false; seen.squat = true; }
      if (isCalf(n)) { if (seen.calf) return false; seen.calf = true; }
      return true;
    });
    if (program[k].length !== before) changed = true;
  });
  return changed;
}

function trimOmriB() {
  const data = loadData();
  if ((data.settings || {}).template !== "omri" || !data.program) return;
  let changed = trimLegs(data.program);
  Object.values(data.plans || {}).forEach(plan => { if (trimLegs(plan.program)) changed = true; });
  // סופר-סטים ושינויים של היום - בלי התרגילים שהורדו
  const kept = new Set(Object.values(data.program).flat());
  Object.keys(data.links || {}).forEach(k => {
    const list = data.links[k].filter(n => kept.has(n));
    if (list.length !== data.links[k].length) { data.links[k] = list; changed = true; }
  });
  if (data.session && data.session.lists) {
    Object.keys(data.session.lists).forEach(k => {
      const inProgram = new Set(data.program[k] || []);
      const list = data.session.lists[k].filter(x => inProgram.has(x.orig) || !(isLunge(x.orig) || isSquat(x.orig) || isCalf(x.orig)));
      if (list.length !== data.session.lists[k].length) { data.session.lists[k] = list; changed = true; }
    });
  }
  if (changed) saveData(data);
}

// ===== 30. ⌚ שעון אפל - קלוריות מהאימון =====
// קיצור באייפון שולח לענן בסוף כל אימון בשעון: קלוריות פעילות ומשך האימון.
// כל משתמש מזוהה בקיצור לפי "קוד שעון" אישי.
let WATCH = {};       // המשתמש+התאריך -> רשימת אימונים מהשעון
let WATCH_AT = {};    // מתי בדקנו בפעם האחרונה
let WATCH_TOKEN = null;
let watchSetupOpen = false;

function watchList(dateISO) {
  return WATCH[USER + dateISO] || [];
}

function watchKcal(dateISO) {
  return watchList(dateISO).reduce((sum, w) => sum + Number(w.active_kcal || 0), 0);
}

async function loadWatch(dateISO, force) {
  const key = USER + dateISO;
  if (!force && WATCH_AT[key] && Date.now() - WATCH_AT[key] < 60 * 1000) return;   // פעם בדקה מספיק
  WATCH_AT[key] = Date.now();
  try {
    const { data: rows, error } = await sb.from("watch_workouts")
      .select("id, active_kcal, minutes, created_at").eq("user_id", USER).eq("day", dateISO).order("created_at");
    if (error) return;
    const before = JSON.stringify(WATCH[key] || []);
    WATCH[key] = rows || [];
    if (JSON.stringify(WATCH[key]) !== before && currentTab === "diary") renderDiary();
  } catch (e) {}
}

function watchHtml(date) {
  const list = watchList(date);
  const total = watchKcal(date);
  const s = userSettings();
  const p = loadData().profile;

  const rows = list.map(w => {
    const time = new Date(w.created_at).toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit" });
    return `<li>🏋️ ${time} · ${Math.round(w.minutes)} דק׳ · <b>${Math.round(w.active_kcal)} קל׳</b>
      <button class="del" onclick="deleteWatch(${w.id}, '${date}')">🗑</button></li>`;
  }).join("");

  const warn = (s.watchAdd && p && Number(p.activity) > 1.2)
    ? `<p class="deload-hint">⚠️ כדי לא לספור את האימונים פעמיים: בלשונית 🍽️ תזונה שנה את רמת הפעילות ל"יושבני"</p>`
    : "";

  const mine = USER === MY_ID;
  return `<div class="result-box watch-box">
    <p><b>⌚ מהשעון:</b> ${total ? `שרפת באימונים <b>${Math.round(total)} קל׳</b> פעילות` : "אין אימון מהשעון ביום הזה"}</p>
    ${rows ? `<ul class="watch-list">${rows}</ul>` : ""}
    <label class="check"><input type="checkbox" ${s.watchAdd ? "checked" : ""} onchange="setWatchAdd(this.checked)">
      להוסיף את הקלוריות מהשעון ליעד היומי</label>
    ${warn}
    ${mine ? `<details ${watchSetupOpen ? "open" : ""} ontoggle="watchSetupOpen = this.open">
      <summary>🔗 חיבור השעון</summary>
      <div id="watchSetup">${watchSetupHtml()}</div>
    </details>` : ""}
  </div>`;
}

function watchSetupHtml() {
  if (!WATCH_TOKEN) {
    return `<p class="target">הקוד האישי שלך נכנס לקיצור באייפון, ככה האימונים מהשעון מגיעים רק אליך.</p>
      <button class="swap-btn" onclick="showWatchToken(false)">📟 הצג את הקוד שלי</button>`;
  }
  return `<p class="target">הקוד האישי שלך (לא לשתף אותו עם אחרים):</p>
    <p class="watch-token">${WATCH_TOKEN}</p>
    <button class="swap-btn" onclick="copyWatchToken()">📋 העתק</button>
    <button class="swap-btn" onclick="showWatchToken(true)">🔄 קוד חדש</button>
    <p class="msg" id="watchMsg"></p>`;
}

async function showWatchToken(fresh) {
  if (fresh && !confirm("ליצור קוד חדש? הקוד הישן יפסיק לעבוד, ותצטרך להחליף אותו בקיצור באייפון")) return;
  try {
    const { data, error } = await sb.rpc("get_watch_token", { p_new: !!fresh });
    if (error || !data) throw error;
    WATCH_TOKEN = data;
  } catch (e) {
    alert("לא הצלחתי להביא את הקוד. בדוק שיש אינטרנט ושהרצת את קוד ה-SQL של השעון ב-Supabase");
    return;
  }
  const box = document.getElementById("watchSetup");
  if (box) box.innerHTML = watchSetupHtml();
}

async function copyWatchToken() {
  const msg = document.getElementById("watchMsg");
  try {
    await navigator.clipboard.writeText(WATCH_TOKEN);
    if (msg) msg.textContent = "✅ הועתק";
  } catch (e) {
    if (msg) msg.textContent = "לחץ לחיצה ארוכה על הקוד כדי להעתיק";
  }
}

function setWatchAdd(on) {
  const data = loadData();
  if (!data.settings) data.settings = {};
  data.settings.watchAdd = on;
  saveData(data);
  renderDiary();
}

async function deleteWatch(id, date) {
  if (!confirm("למחוק את האימון הזה מהשעון?")) return;
  try {
    await sb.from("watch_workouts").delete().eq("id", id);
  } catch (e) {}
  loadWatch(date, true);
}

// ===== 31. 🔺 פירמידה הפוכה (כרגע אצל חן) =====
// סט חימום עם משקל חופשי, ואז: סט 1 הכי כבד ומעט חזרות, ובכל סט הבא פחות משקל ויותר חזרות.
// לכל סט יש ריבוע משקל משלו.
function isPyramid(ex) {
  return !!userSettings().pyramid && (!ex || ex.unit !== "sec");
}

// המאסטר מדליק/מכבה למשתמש שהוא צופה בו
function togglePyramid() {
  const data = loadData();
  if (!data.settings) data.settings = {};
  data.settings.pyramid = !data.settings.pyramid;
  saveData(data);
  renderUserSwitch();
  if (currentWorkout) renderWorkout(currentWorkout);
}

// המשקל של סט מסוים ברישום (רישום רגיל = אותו משקל בכל הסטים)
function setWeight(log, s) {
  return log.weights ? (log.weights[s] || 0) : log.weight;
}

// "20×6 · 17.5×8 · 15×10"
function pairsText(log) {
  return log.reps.map((r, s) => {
    const w = setWeight(log, s);
    return (w > 0 ? w + "×" : "") + (r || 0);
  }).join(" · ");
}

// היעד לכל סט: אם הסט היה קל (קושי 7 ומטה) או שהגעת למקסימום החזרות - עולים במשקל,
// אחרת - אותו משקל וחזרה אחת יותר
function pyramidTarget(ex, last) {
  if (!last) return null;
  const sets = setsOf(ex);
  const diffs = diffsOf(last, sets);
  const step = ex.step || 2.5;
  const out = [];
  for (let s = 0; s < sets; s++) {
    const w = setWeight(last, s);
    const r = last.reps[s] || 0;
    if (!r) {
      out.push({ w: w, r: null });
      continue;
    }
    const easy = diffs[s] && diffs[s] <= 7;
    const top = ex.max && r >= ex.max;
    if (w > 0 && (easy || top)) out.push({ w: Math.round((w + step) * 100) / 100, r: r, up: true });
    else out.push({ w: w, r: r + 1 });
  }
  return out;
}

function pyramidText(last, t) {
  if (!last) {
    return "🎯 פעם ראשונה: אחרי החימום – סט 1 הכי כבד עם מעט חזרות, ובכל סט הבא פחות משקל ויותר חזרות";
  }
  let text = "📋 פעם קודמת (" + last.date + "): " + pairsText(last);
  if (last.warmup && (last.warmup.w || last.warmup.r)) {
    text += " <span class='target'>(🔥 " + (last.warmup.w || "-") + "×" + (last.warmup.r || "-") + ")</span>";
  }
  if (t) {
    const goal = t.map(x => (x.w > 0 ? x.w + "×" : "") + (x.r || "?") + (x.up ? "⬆️" : "")).join(" · ");
    text += "<br><b>🎯 היום: " + goal + "</b>";
    if (t.some(x => x.up)) text += "<br><span class='target'>⬆️ = עולים במשקל באותו סט</span>";
  }
  return text;
}

// הטבלה: עמודת חימום + עמודה לכל סט. שורות: ק״ג, חזרות, קושי
function pyramidGrid(i, ex, todayLog, last, t) {
  const sets = setsOf(ex);
  const warm = todayLog && todayLog.warmup ? todayLog.warmup : null;
  const lastWarm = last && last.warmup ? last.warmup : null;
  const todayDiffs = todayLog ? diffsOf(todayLog, sets) : [];

  let head = `<span></span><span class="pyr-head warm">🔥 חימום</span>`;
  let wRow = `<span class="pyr-label">ק״ג</span>
    <input type="number" class="warm" id="ww${i}" value="${warm && warm.w ? warm.w : ""}"
      placeholder="${ex.warmW || (lastWarm && lastWarm.w) || "חופשי"}">`;
  let rRow = `<span class="pyr-label">חזרות</span>
    <input type="number" class="warm" id="wr${i}" value="${warm && warm.r ? warm.r : ""}"
      placeholder="${ex.warmR || (lastWarm && lastWarm.r) || "-"}">`;
  let qRow = `<span class="pyr-label">קושי</span><span></span>`;

  for (let s = 0; s < sets; s++) {
    let w = "";
    if (todayLog) w = setWeight(todayLog, s) || "";
    else if (t) w = t[s].w || "";
    const r = todayLog ? (todayLog.reps[s] || "") : "";
    const hint = t && t[s].r ? t[s].r : "סט " + (s + 1);
    head += `<span class="pyr-head">סט ${s + 1}</span>`;
    wRow += `<input type="number" id="pw${i}-${s}" step="0.25" placeholder="ק״ג" value="${w}">`;
    rRow += `<input type="number" id="r${i}-${s}" placeholder="${hint}" value="${r}">`;
    qRow += `<input type="number" id="q${i}-${s}" min="1" max="10" placeholder="1-10" value="${todayDiffs[s] || ""}">`;
  }
  return `<div class="pyr-grid" style="grid-template-columns: 46px repeat(${sets + 1}, 1fr)">
    ${head}${wRow}${rRow}${qRow}</div>`;
}

// ===== 15. הפעלה כשהאפליקציה נפתחת =====
ensureGroups();   // קבוצות השרירים של התוכנית ההתחלתית
startApp();
