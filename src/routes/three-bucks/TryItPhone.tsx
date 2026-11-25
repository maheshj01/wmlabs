import { BarChart3, Delete, Home, Plus, ReceiptText, Sparkles, Users, X } from "lucide-react";
import React, { useMemo, useState } from "react";
import { money, moneyWhole, useTween } from "./demos";

/* ------------------------------------------------------------------ */
/* A small, working Three Bucks: demo data only, nothing leaves the    */
/* page. Add an entry and the totals update like they do in the app.   */
/* ------------------------------------------------------------------ */

type Kind = "spending" | "investing" | "income";
type CatId = "food" | "housing" | "car" | "fun" | "bills" | "shopping" | "savings" | "invest" | "salary" | "misc";

const CATS: Record<CatId, { name: string; emoji: string; tile: string; kind: Kind }> = {
  food: { name: "Food", emoji: "🛒", tile: "#E8F3E4", kind: "spending" },
  housing: { name: "Housing", emoji: "🏠", tile: "#EDE9FB", kind: "spending" },
  car: { name: "Car", emoji: "🚗", tile: "#E3EEFB", kind: "spending" },
  fun: { name: "Entertainment", emoji: "🎬", tile: "#F3E9FA", kind: "spending" },
  bills: { name: "Bills", emoji: "⚡", tile: "#FFF4D6", kind: "spending" },
  shopping: { name: "Shopping", emoji: "🛍️", tile: "#FBE7EE", kind: "spending" },
  misc: { name: "Misc", emoji: "📦", tile: "#F1EEE8", kind: "spending" },
  savings: { name: "Savings", emoji: "🐷", tile: "#E4F4EC", kind: "investing" },
  invest: { name: "Investment", emoji: "📈", tile: "#E7EBFF", kind: "investing" },
  salary: { name: "Salary", emoji: "💼", tile: "#FBF0DC", kind: "income" },
};

/** Words the demo recognises, like the app learning from past notes. */
const LEARNED: Array<[RegExp, CatId]> = [
  [/costco|kroger|walmart|grocer|trader|dinner|lunch|pizza|coffee|domino|food|tacos?/, "food"],
  [/rent|mortgage|water/, "housing"],
  [/gas|fuel|uber|lyft|parking|car/, "car"],
  [/movie|netflix|spotify|concert|game/, "fun"],
  [/electric|wifi|internet|verizon|phone|power/, "bills"],
  [/amazon|target|shoes|shirt|ikea/, "shopping"],
  [/saving|emergency|rainy/, "savings"],
  [/voo|qqq|vti|stock|etf|index|401k|ira|invest/, "invest"],
  [/pay ?check|salary|bonus/, "salary"],
];

interface Entry {
  id: number;
  note: string;
  cat: CatId;
  cents: number;
  split: number;
  back: boolean;
  day: number;
}

/** Newest first, like the app's lists. */
const newestFirst = (a: Entry, b: Entry) => b.day - a.day || b.id - a.id;

const share = (e: Entry) => Math.round(e.cents / e.split) * (e.back ? -1 : 1);

function parse(text: string) {
  const lower = text.toLowerCase();
  const amount = lower.match(/\$?(\d+(?:\.\d{1,2})?)(?!.*\d)/);
  const splitMatch = lower.match(/\bsplit(?:\s+(\d))?\b/);
  const back = /\b(back|refund)\b/.test(lower);
  const words = text
    .replace(/\$?\d+(?:\.\d{1,2})?/g, "")
    .replace(/\bsplit(\s+\d)?\b/gi, "")
    .trim()
    .replace(/\s+/g, " ");
  const cat = LEARNED.find(([re]) => re.test(lower))?.[1];
  return {
    cents: amount ? Math.round(parseFloat(amount[1]) * 100) : null,
    split: splitMatch ? Math.min(6, Math.max(2, Number(splitMatch[1] ?? 2))) : null,
    back,
    note: words ? words[0].toUpperCase() + words.slice(1) : "",
    cat,
  };
}

const NOW = new Date();
const TODAY = NOW.getDate();
const MONTH = NOW.toLocaleString("en-US", { month: "long" });
const MONTH_SHORT = NOW.toLocaleString("en-US", { month: "short" });
const DAYS_IN_MONTH = new Date(NOW.getFullYear(), NOW.getMonth() + 1, 0).getDate();
const BUDGET = 273000;

const day = (d: number) => Math.min(d, TODAY);

/** A made-up month, the same one the app's screenshots show. */
const SEED: Entry[] = [
  { id: 1, note: "Rent", cat: "housing", cents: 145000, split: 1, back: false, day: day(1) },
  { id: 2, note: "Paycheck", cat: "salary", cents: 210000, split: 1, back: false, day: day(1) },
  { id: 3, note: "Internet", cat: "bills", cents: 5500, split: 1, back: false, day: day(2) },
  { id: 4, note: "Savings", cat: "savings", cents: 40000, split: 1, back: false, day: day(3) },
  { id: 5, note: "Utilities share back", cat: "bills", cents: 4500, split: 1, back: true, day: day(5) },
  { id: 6, note: "Costco", cat: "food", cents: 5280, split: 2, back: false, day: day(6) },
  { id: 7, note: "Electricity", cat: "bills", cents: 6125, split: 1, back: false, day: day(8) },
  { id: 8, note: "Thai takeout", cat: "food", cents: 1475, split: 1, back: false, day: day(9) },
  { id: 9, note: "Gas", cat: "car", cents: 3860, split: 1, back: false, day: day(11) },
  { id: 10, note: "Trader Joe’s", cat: "food", cents: 2380, split: 1, back: false, day: day(13) },
  { id: 11, note: "Phone plan", cat: "bills", cents: 3200, split: 1, back: false, day: day(14) },
  { id: 12, note: "Movie", cat: "fun", cents: 1800, split: 1, back: false, day: day(15) },
  { id: 13, note: "Paycheck", cat: "salary", cents: 210000, split: 1, back: false, day: day(16) },
];

const TRY = ["costco 52 split", "tacos 18", "savings 250", "uber 23.40", "paycheck 2100"];

type Tab = "home" | "activity" | "people" | "history";

/* ------------------------------------------------------------------ */

export const TryItPhone: React.FC = () => {
  const [entries, setEntries] = useState<Entry[]>(SEED);
  const [tab, setTab] = useState<Tab>("home");
  const [sheet, setSheet] = useState(false);
  const [fresh, setFresh] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const totals = useMemo(() => {
    const t = { lived: 0, invested: 0, earned: 0 };
    for (const e of entries) {
      const kind = CATS[e.cat].kind;
      if (kind === "spending") t.lived += share(e);
      else if (kind === "investing") t.invested += share(e);
      else t.earned += share(e);
    }
    return t;
  }, [entries]);

  const add = (e: Omit<Entry, "id" | "day">) => {
    const id = Date.now();
    const entry = { ...e, id, day: TODAY };
    setEntries((list) => [entry, ...list]);
    setFresh(id);
    setSheet(false);
    setTab("home");
    const kind = CATS[e.cat].kind;
    const label = kind === "spending" ? "Spent" : kind === "investing" ? "Saved" : "Earned";
    setToast(`Added to ${label}. Your budget ${kind === "spending" ? "updated" : "didn’t move"}.`);
    window.setTimeout(() => setToast(null), 2600);
  };

  return (
    <div className="mx-auto w-[320px] max-w-full">
      <div
        role="region"
        aria-label="A working demo of the Three Bucks app with sample data"
        className="relative rounded-[52px] bg-[#15171A] p-[11px] shadow-[0_40px_80px_-30px_rgba(21,23,26,0.55)]"
      >
        <div className="relative h-[660px] overflow-hidden rounded-[42px] bg-tb-paper">
          {/* Status bar and island */}
          <div className="flex h-11 items-center justify-between px-7 pt-1 text-[12px] font-semibold">
            <span className="tb-num">9:41</span>
            <span className="absolute left-1/2 top-[10px] h-[26px] w-[96px] -translate-x-1/2 rounded-full bg-[#15171A]" />
            <span className="flex items-center gap-1" aria-hidden>
              <span className="h-2.5 w-4 rounded-[3px] border border-tb-ink/80" />
            </span>
          </div>

          <div key={tab} className="tb-screen tb-noscroll h-[548px] overflow-y-auto px-4 pb-6">
            {tab === "home" && <HomeScreen entries={entries} totals={totals} fresh={fresh} />}
            {tab === "activity" && <ActivityScreen entries={entries} />}
            {tab === "people" && <PeopleScreen />}
            {tab === "history" && <HistoryScreen lived={totals.lived} invested={totals.invested} earned={totals.earned} />}
          </div>

          <TabBar tab={tab} onTab={setTab} onAdd={() => setSheet(true)} />

          {toast && (
            <div className="tb-pop absolute inset-x-4 top-12 z-30 rounded-[14px] bg-tb-ink px-3.5 py-2.5 text-[12.5px] font-medium text-tb-paper shadow-lg">
              {toast}
            </div>
          )}

          <div
            className={`absolute inset-0 z-20 bg-black/30 transition-opacity duration-300 ${sheet ? "opacity-100" : "pointer-events-none opacity-0"}`}
            onClick={() => setSheet(false)}
            aria-hidden
          />
          <div
            className={`absolute inset-x-0 bottom-0 z-20 rounded-t-[26px] bg-tb-paper transition-transform duration-[420ms] ease-[cubic-bezier(0.16,1,0.3,1)] ${
              sheet ? "translate-y-0" : "translate-y-full"
            }`}
            aria-hidden={!sheet}
          >
            {sheet && <AddSheet onClose={() => setSheet(false)} onSave={add} />}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */

const TabBar: React.FC<{ tab: Tab; onTab: (t: Tab) => void; onAdd: () => void }> = ({ tab, onTab, onAdd }) => {
  const item = (t: Tab, label: string, Icon: typeof Home) => (
    <button
      type="button"
      onClick={() => onTab(t)}
      aria-pressed={tab === t}
      className={`flex flex-1 flex-col items-center gap-0.5 text-[10px] font-medium ${tab === t ? "text-tb-ink" : "text-tb-muted"}`}
    >
      <Icon className="h-[19px] w-[19px]" strokeWidth={tab === t ? 2.4 : 1.8} aria-hidden />
      {label}
    </button>
  );
  return (
    <div className="absolute inset-x-0 bottom-0 z-10 flex h-[68px] items-start border-t border-tb-line bg-tb-card px-2 pt-2.5">
      {item("home", "Home", Home)}
      {item("activity", "Activity", ReceiptText)}
      <div className="flex w-16 justify-center">
        <button
          type="button"
          onClick={onAdd}
          aria-label="Add an entry"
          className="tb-fab -mt-7 grid h-14 w-14 place-items-center rounded-[18px] bg-tb-ink text-tb-paper shadow-lg transition-transform active:scale-95"
        >
          <Plus className="h-7 w-7" aria-hidden />
        </button>
      </div>
      {item("people", "People", Users)}
      {item("history", "History", BarChart3)}
    </div>
  );
};

const Row: React.FC<{ e: Entry; fresh?: boolean }> = ({ e, fresh }) => {
  const cat = CATS[e.cat];
  const s = share(e);
  const color =
    e.back ? "text-tb-lived" : cat.kind === "investing" ? "text-tb-invested" : cat.kind === "income" ? "text-tb-earned" : "";
  return (
    <div className={`flex items-center gap-2.5 py-2 ${fresh ? "tb-pop" : ""}`}>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] text-[16px]" style={{ background: cat.tile }}>
        {cat.emoji}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-medium">{e.note || cat.name}</p>
        <p className="flex items-center gap-1 text-[11px] text-tb-muted">
          {cat.name} · {MONTH_SHORT} {e.day}
          {e.split > 1 && (
            <span className="rounded-[4px] bg-tb-lived-soft px-1 text-[9.5px] font-bold text-tb-lived">
              {e.split === 2 ? "½" : e.split === 3 ? "⅓" : `1/${e.split}`}
            </span>
          )}
        </p>
      </div>
      <div className="text-right">
        <p className={`tb-num text-[13px] font-semibold ${color}`}>{s < 0 || cat.kind === "income" ? "+" : ""}{money(Math.abs(s))}</p>
        {e.split > 1 && <p className="tb-num text-[10px] text-tb-muted">of {money(e.cents)}</p>}
      </div>
    </div>
  );
};

const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
  <div className={`rounded-[18px] border border-tb-line bg-tb-card p-3.5 ${className}`}>{children}</div>
);

const HomeScreen: React.FC<{
  entries: Entry[];
  totals: { lived: number; invested: number; earned: number };
  fresh: number | null;
}> = ({ entries, totals, fresh }) => {
  const lived = useTween(totals.lived);
  const invested = useTween(totals.invested);
  const earned = useTween(totals.earned);
  const daysLeft = DAYS_IN_MONTH - TODAY + 1;
  const safe = useTween(Math.max(0, Math.round((BUDGET - totals.lived) / daysLeft)));
  const left = useTween(Math.max(0, BUDGET - totals.lived));
  const pct = Math.min(100, (totals.lived / BUDGET) * 100);
  const hour = NOW.getHours();
  const hello = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const [whole, cents] = money(lived).split(".");

  return (
    <div className="space-y-3 pt-1">
      <div>
        <p className="text-[11px] text-tb-muted">{NOW.toLocaleString("en-US", { weekday: "long", month: "short", day: "numeric" })}</p>
        <p className="text-[21px] font-semibold tracking-tight">{hello}, Maya</p>
      </div>
      <Card>
        <p className="text-[11px] text-tb-muted">Spent · {MONTH}</p>
        <p className="tb-num mt-0.5 text-[34px] font-semibold leading-none tracking-tight">
          {whole}
          <span className="text-[18px] text-tb-muted">.{cents}</span>
        </p>
        <p className="mt-1 text-[11px] text-tb-muted">
          of {moneyWhole(BUDGET)} budget · {daysLeft} days left
        </p>
        <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-tb-sunk">
          <div className="tb-bar h-full rounded-full bg-tb-lived" style={{ width: `${pct}%` }} />
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <div className="rounded-[12px] bg-tb-sunk px-2.5 py-2">
            <p className="text-[10px] text-tb-muted">Safe to spend today</p>
            <p className="tb-num text-[15px] font-semibold">{money(safe)}</p>
          </div>
          <div className="rounded-[12px] bg-tb-sunk px-2.5 py-2">
            <p className="text-[10px] text-tb-muted">Left this month</p>
            <p className="tb-num text-[15px] font-semibold">{moneyWhole(left)}</p>
          </div>
        </div>
      </Card>
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "Spent", v: lived, cls: "bg-tb-lived-soft text-tb-lived" },
          { label: "Saved", v: invested, cls: "bg-tb-invested-soft text-tb-invested" },
          { label: "Earned", v: earned, cls: "bg-tb-earned-soft text-tb-earned" },
        ].map(({ label, v, cls }) => (
          <div key={label} className={`rounded-[14px] px-2.5 py-2 ${cls}`}>
            <p className="text-[10px] font-semibold">{label}</p>
            <p className="tb-num text-[14px] font-semibold text-tb-ink">{moneyWhole(v)}</p>
          </div>
        ))}
      </div>
      <Card className="!py-1">
        <p className="pt-1.5 text-[12px] font-semibold">Recent</p>
        {[...entries].sort(newestFirst).slice(0, 5).map((e, i) => (
          <div key={e.id} className={i > 0 ? "border-t border-tb-line" : ""}>
            <Row e={e} fresh={e.id === fresh} />
          </div>
        ))}
      </Card>
    </div>
  );
};

const FILTERS: Array<[string, (e: Entry) => boolean]> = [
  ["All", () => true],
  ["Spending", (e) => CATS[e.cat].kind === "spending"],
  ["Saving", (e) => CATS[e.cat].kind === "investing"],
  ["Income", (e) => CATS[e.cat].kind === "income"],
  ["Split", (e) => e.split > 1],
];

const ActivityScreen: React.FC<{ entries: Entry[] }> = ({ entries }) => {
  const [filter, setFilter] = useState(0);
  const shown = entries.filter(FILTERS[filter][1]);
  const days = Array.from(new Set(shown.map((e) => e.day))).sort((a, b) => b - a);
  return (
    <div className="pt-1">
      <p className="text-[21px] font-semibold tracking-tight">{MONTH}</p>
      <div className="tb-noscroll -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4 pb-1">
        {FILTERS.map(([label], i) => (
          <button
            key={label}
            type="button"
            onClick={() => setFilter(i)}
            className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
              i === filter ? "border-tb-ink bg-tb-ink text-tb-paper" : "border-tb-line bg-tb-card"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="mt-2 space-y-2">
        {days.map((d) => (
          <Card key={d} className="!py-1">
            <p className="pt-1.5 text-[11px] font-semibold text-tb-muted">
              {MONTH_SHORT} {d}
            </p>
            {shown
              .filter((e) => e.day === d)
              .sort(newestFirst)
              .map((e, i) => (
                <div key={e.id} className={i > 0 ? "border-t border-tb-line" : ""}>
                  <Row e={e} />
                </div>
              ))}
          </Card>
        ))}
        {days.length === 0 && <p className="pt-6 text-center text-[12px] text-tb-muted">Nothing here yet.</p>}
      </div>
    </div>
  );
};

const PeopleScreen: React.FC = () => (
  <div className="space-y-3 pt-1">
    <p className="text-[21px] font-semibold tracking-tight">People</p>
    <Card className="grid grid-cols-2">
      <div>
        <p className="text-[10px] text-tb-muted">Owed to you</p>
        <p className="tb-num text-[18px] font-semibold text-tb-lived">$14.20</p>
      </div>
      <div className="border-l border-tb-line pl-3">
        <p className="text-[10px] text-tb-muted">You owe</p>
        <p className="tb-num text-[18px] font-semibold text-tb-warn">$90.00</p>
      </div>
    </Card>
    <Card className="!py-1">
      {[
        { n: "Ana Ruiz", h: "@ana.ruiz", i: "AR", tint: "#FFF4D6", ink: "#8A6100", t: "you owe", v: "$90.00", c: "text-tb-warn" },
        { n: "Sam Lee", h: "@samlee", i: "SL", tint: "#EDE9FB", ink: "#5B45B0", t: "owes you", v: "$14.20", c: "text-tb-lived" },
      ].map((p, idx) => (
        <div key={p.n} className={`flex items-center gap-2.5 py-2.5 ${idx ? "border-t border-tb-line" : ""}`}>
          <span className="grid h-9 w-9 place-items-center rounded-full text-[11px] font-bold" style={{ background: p.tint, color: p.ink }}>
            {p.i}
          </span>
          <div className="flex-1">
            <p className="text-[13px] font-medium">{p.n}</p>
            <p className="text-[11px] text-tb-muted">{p.h}</p>
          </div>
          <p className={`text-[11.5px] ${p.c}`}>
            {p.t} <span className="font-bold">{p.v}</span>
          </p>
        </div>
      ))}
    </Card>
    <Card>
      <div className="flex items-center justify-between">
        <p className="text-[13px] font-semibold">Dinner at Lupa</p>
        <span className="rounded-[5px] bg-tb-warn-soft px-1.5 py-0.5 text-[10px] font-bold text-tb-warn">Disputed</span>
      </div>
      <p className="text-[11px] text-tb-muted">You paid $126.00 · split 3 ways</p>
      <p className="mt-2 text-[11.5px] text-tb-warn">Ana flagged her share: wrong amount. “I left before dessert.”</p>
      <p className="mt-1 text-[11px] text-tb-muted">Her $42.00 doesn’t count until you edit the bill.</p>
    </Card>
  </div>
);

// Made-up monthly totals in dollars.
const MONTHS = [1520, 1380, 1610, 1450, 1290, 1340, 1705, 1470, 1820, 1560, 1490, 1430];
const INVEST = [400, 400, 600, 400, 900, 400, 1200, 400, 800, 400, 1500, 400];

const HistoryScreen: React.FC<{ lived: number; invested: number; earned: number }> = ({ lived, invested, earned }) => {
  const m = NOW.getMonth();
  const livedYear = MONTHS.slice(0, m).reduce((a, b) => a + b, 0) * 100 + lived;
  const investYear = INVEST.slice(0, m).reduce((a, b) => a + b, 0) * 100 + invested;
  const earnedYear = m * 420000 + earned;
  const max = Math.max(...INVEST, ...MONTHS);
  return (
    <div className="space-y-3 pt-1">
      <p className="text-[21px] font-semibold tracking-tight">History</p>
      <Card>
        <div className="flex items-baseline justify-between">
          <p className="text-[15px] font-semibold">{NOW.getFullYear()}</p>
          <span className="rounded-full bg-tb-lived-soft px-2 py-0.5 text-[10px] font-semibold text-tb-lived">So far</span>
        </div>
        <div className="mt-3 flex h-24 items-end gap-[5px]" aria-hidden>
          {MONTHS.map((v, i) => {
            const future = i > m;
            const livedH = i === m ? lived / 100 : v;
            const investH = i === m ? invested / 100 : INVEST[i];
            return (
              <div key={i} className="flex flex-1 items-end gap-[1.5px]">
                <div className="tb-grow flex-1 rounded-t-[2px] bg-tb-lived" style={{ height: future ? 0 : `${(livedH / max) * 100}%`, animationDelay: `${i * 40}ms` }} />
                <div className="tb-grow flex-1 rounded-t-[2px] bg-tb-invested" style={{ height: future ? 0 : `${(investH / max) * 100}%`, animationDelay: `${i * 40 + 20}ms` }} />
              </div>
            );
          })}
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-[10px]">
          <div>
            <p className="text-tb-lived">Spent</p>
            <p className="tb-num text-[12.5px] font-semibold">{moneyWhole(livedYear)}</p>
          </div>
          <div>
            <p className="text-tb-invested">Saved</p>
            <p className="tb-num text-[12.5px] font-semibold">{moneyWhole(investYear)}</p>
          </div>
          <div>
            <p className="text-tb-earned">Earned</p>
            <p className="tb-num text-[12.5px] font-semibold">{moneyWhole(earnedYear)}</p>
          </div>
        </div>
      </Card>
      <Card>
        <p className="text-[15px] font-semibold">{NOW.getFullYear() - 1}</p>
        <div className="mt-2 grid grid-cols-3 gap-2 text-[10px]">
          <div>
            <p className="text-tb-lived">Spent</p>
            <p className="tb-num text-[12.5px] font-semibold">$18,065</p>
          </div>
          <div>
            <p className="text-tb-invested">Saved</p>
            <p className="tb-num text-[12.5px] font-semibold">$7,800</p>
          </div>
          <div>
            <p className="text-tb-earned">Earned</p>
            <p className="tb-num text-[12.5px] font-semibold">$50,400</p>
          </div>
        </div>
        <p className="mt-2 text-[10.5px] text-tb-muted">Average month this year vs last: ↓ 4% spent</p>
      </Card>
    </div>
  );
};

/* ------------------------------------------------------------------ */

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫"];

const AddSheet: React.FC<{ onClose: () => void; onSave: (e: Omit<Entry, "id" | "day">) => void }> = ({ onClose, onSave }) => {
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("0");
  const [cat, setCat] = useState<CatId | null>(null);
  const [picked, setPicked] = useState(false);
  const [split, setSplit] = useState(1);
  const [back, setBack] = useState(false);

  const cents = Math.round((parseFloat(amount) || 0) * 100);
  const yours = Math.round(cents / split);

  const onNote = (text: string) => {
    setNote(text);
    const p = parse(text);
    if (p.cents !== null) setAmount(String(p.cents / 100));
    if (p.split) setSplit(p.split);
    if (p.back) setBack(true);
    if (!picked && p.cat) setCat(p.cat);
  };

  const key = (k: string) =>
    setAmount((a) => {
      if (k === "⌫") return a.length > 1 ? a.slice(0, -1) : "0";
      if (k === ".") return a.includes(".") ? a : a + ".";
      const dot = a.indexOf(".");
      if (dot >= 0 && a.length - dot > 2) return a;
      if (a.replace(".", "").length >= 7) return a;
      return a === "0" ? k : a + k;
    });

  const save = () => {
    if (!cat || cents <= 0) return;
    const p = parse(note);
    onSave({ note: p.cents !== null || p.split ? p.note : note.trim(), cat, cents, split, back });
  };

  const label = !cents ? "Enter an amount" : !cat ? "Pick a category" : `Save ${money(yours)} · ${CATS[cat].name}`;

  return (
    <div className="px-4 pb-4 pt-2.5">
      <div className="mx-auto mb-2 h-1 w-9 rounded-full bg-tb-line" />
      <div className="flex items-center justify-between">
        <p className="text-[14px] font-semibold">New entry</p>
        <button type="button" onClick={onClose} aria-label="Close" className="grid h-7 w-7 place-items-center rounded-full hover:bg-tb-sunk">
          <X className="h-4 w-4" aria-hidden />
        </button>
      </div>
      <p className={`tb-num mt-1 text-center text-[36px] font-semibold tracking-tight ${back ? "text-tb-lived" : ""}`}>
        <span className="text-[20px] text-tb-muted">{back ? "+$" : "$"}</span>
        {amount}
      </p>
      <p className="h-4 text-center text-[11px] font-semibold text-tb-lived">
        {split > 1 && cents > 0 ? `Your share ${money(yours)}` : ""}
      </p>
      <label className="mt-1.5 flex items-center gap-2 rounded-[12px] border border-tb-line bg-tb-card px-2.5 py-2">
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-tb-lived" aria-hidden />
        <span className="sr-only">Note</span>
        <input
          value={note}
          onChange={(e) => onNote(e.target.value)}
          placeholder="Type it all: costco 52 split"
          className="min-w-0 flex-1 bg-transparent text-[12.5px] outline-none placeholder:text-tb-muted"
        />
      </label>
      <div className="tb-noscroll -mx-4 mt-1.5 flex gap-1.5 overflow-x-auto px-4">
        {TRY.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => onNote(t)}
            className="shrink-0 rounded-full bg-tb-sunk px-2.5 py-1 text-[10.5px] font-medium text-tb-muted hover:text-tb-ink"
          >
            {t}
          </button>
        ))}
      </div>
      <div className="tb-noscroll -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4">
        {(Object.keys(CATS) as CatId[]).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setCat(id);
              setPicked(true);
            }}
            className={`shrink-0 rounded-[10px] border px-2 py-1 text-[11px] font-medium transition-colors ${
              cat === id ? "border-tb-ink bg-tb-ink text-tb-paper" : "border-tb-line bg-tb-card"
            }`}
          >
            {CATS[id].emoji} {CATS[id].name}
          </button>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setSplit((s) => (s >= 4 ? 1 : s + 1))}
          className={`rounded-[11px] border px-2.5 py-1.5 text-left ${split > 1 ? "border-tb-lived bg-tb-lived-soft" : "border-tb-line bg-tb-card"}`}
        >
          <p className="text-[11.5px] font-semibold">{split > 1 ? `Split ${split} ways` : "Split bill"}</p>
          <p className="text-[10px] text-tb-muted">tap to change</p>
        </button>
        <button
          type="button"
          onClick={() => setBack((b) => !b)}
          className={`rounded-[11px] border px-2.5 py-1.5 text-left ${back ? "border-tb-lived bg-tb-lived-soft" : "border-tb-line bg-tb-card"}`}
        >
          <p className="text-[11.5px] font-semibold">Money back</p>
          <p className="text-[10px] text-tb-muted">refund, share paid</p>
        </button>
      </div>
      <div className="mt-1.5 grid grid-cols-3">
        {KEYS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => key(k)}
            aria-label={k === "⌫" ? "Backspace" : k}
            className="grid h-9 place-items-center rounded-[10px] text-[17px] font-medium hover:bg-tb-sunk active:bg-tb-line"
          >
            {k === "⌫" ? <Delete className="h-4 w-4" aria-hidden /> : k}
          </button>
        ))}
      </div>
      <button
        type="button"
        disabled={!cat || cents <= 0}
        onClick={save}
        className="mt-1.5 w-full rounded-[14px] bg-tb-ink py-2.5 text-[13px] font-semibold text-tb-paper transition-opacity disabled:opacity-40"
      >
        {label}
      </button>
    </div>
  );
};
