import React, { memo, useEffect, useId, useReducer, useRef, useState } from "react";
import { App as NativeApp } from '@capacitor/app';
import { initialNavigation, navigate, type Tab, type Modal } from './navigation';
import { createRoot } from "react-dom/client";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { Preferences } from "@capacitor/preferences";
import { Haptics } from "@capacitor/haptics";
import {
  ArrowRight,
  Pencil,
  Menu,
  BookOpen,
  Check,
  ChevronRight,
  CircleHelp,
  History,
  ListRestart,
  Minus,
  Moon,
  Plus,
  Settings2,
  ShieldCheck,
  Sun,
  Trophy,
  Vibrate,
  X,
} from "lucide-react";
import {
  addPoints,
  clearHistory,
  initialState,
  restore,
  scores,
  startNext,
  winner,
  type Goal,
  type State,
  type Team,
} from "./game";
import "./style.css";
import "./gaucho.css";
import "./themes.css";
import "./fileteado.css";
import "./illustrated-themes.css";
import "./seasons.css";
import "./responsive.css";
import { ThemeTally } from './ThemeTally';
import { touchPoints } from './touch';
import { MatchFire, MatchAsh } from './MatchFire';
import './shared-controls.css';
import { checkForUpdate, NativeUpdates } from './updates';

const STORAGE_KEY = "truco-state-v1";
document.documentElement.toggleAttribute('data-glow-preview', import.meta.env.DEV && new URLSearchParams(location.search).has('preview-glow'));
const firePreview = import.meta.env.DEV && new URLSearchParams(location.search).has('preview-fire');
const finishPreview = firePreview && new URLSearchParams(location.search).has('preview-finish');
const AndroidHaptics = registerPlugin<{ vibrate(options: { duration: number }): Promise<void> }>('TrucoHaptics');
let saveQueue = Promise.resolve();
const arcadeDigits = [
  ['01110','11011','11011','11011','11011','11011','01110'],
  ['00100','01100','00100','00100','00100','00100','01110'],
  ['01110','10001','00001','00010','00100','01000','11111'],
  ['11110','00001','00001','01110','00001','00001','11110'],
  ['00010','00110','01010','10010','11111','00010','00010'],
  ['11111','10000','10000','11110','00001','00001','11110'],
  ['01110','10000','10000','11110','10001','10001','01110'],
  ['11111','00001','00010','00100','01000','01000','01000'],
  ['01110','10001','10001','01110','10001','10001','01110'],
  ['01110','10001','10001','01111','00001','00001','01110'],
];
function ArcadeScore({value}:{value:number}) {
  const digits=String(value).split('');
  return <><span className="sr-only">{value}</span><svg className="arcade-digits" viewBox={`0 0 ${digits.length*6-1} 7`} aria-hidden="true">
    {digits.flatMap((digit,index)=>arcadeDigits[Number(digit)].flatMap((row,y)=>row.split('').map((pixel,x)=>pixel==='1'?<rect key={`${index}-${x}-${y}`} x={index*6+x} y={y} width="1" height="1"/>:null)))}
  </svg></>;
}
const Matches = memo(function Matches({ count, design }: { count: number; design: State['design'] }) {
  const id = useId().replaceAll(":", "");
  if (design !== 'fileteado') {
    return <ThemeTally count={count} design={design} />;
  }
  const lines = [
    [12, 10, 44, 10],
    [48, 12, 48, 44],
    [44, 48, 12, 48],
    [8, 44, 8, 12],
    [7, 50, 49, 7],
  ];
  return (
    <div className="matches" aria-hidden="true">
      {[0, 1, 2].map((group) => (
        <svg key={group} viewBox="0 0 58 58">
          <defs>
            <linearGradient id={`${id}-wood-${group}`} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#9a6532" />
              <stop offset=".17" stopColor="#e5c38b" />
              <stop offset=".36" stopColor="#fff0c8" />
              <stop offset=".62" stopColor="#e8c590" />
              <stop offset=".85" stopColor="#c69b61" />
              <stop offset="1" stopColor="#8c5b30" />
            </linearGradient>
            <radialGradient id={`${id}-head-${group}`} cx=".32" cy=".28" r=".75">
              <stop stopColor="#df806c" />
              <stop offset=".35" stopColor="#b64d3d" />
              <stop offset=".72" stopColor="#843126" />
              <stop offset="1" stopColor="#45231d" />
            </radialGradient>
          </defs>
          {lines.map(([x1, y1, x2, y2], i) => (
            <g key={i} className={count > group * 5 + i ? "lit" : "unlit"}>
              {count > group * 5 + i ? (
                <g className="real-match" transform={`translate(${x1} ${y1}) rotate(${Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI})`}>
                  <rect className="match-shadow" x="0" y="-1" width={Math.hypot(x2 - x1, y2 - y1)} height="4.6" rx=".8" />
                  <rect x="0" y="-2.2" width={Math.hypot(x2 - x1, y2 - y1)} height="4.2" rx=".35" fill={`url(#${id}-wood-${group})`} stroke="#885b35" strokeWidth=".18" />
                  <path d={`M1 -1.4 Q10 -1.7 19 -1.3 T${Math.hypot(x2 - x1, y2 - y1) - 3} -1.5 M3 -.15 Q12 .35 23 -.1 T${Math.hypot(x2 - x1, y2 - y1) - 3} .1 M8 1.25 Q18 .8 27 1.3`} fill="none" stroke="#936032" strokeWidth=".2" opacity=".5" />
                  <path d={`M1 -1.75 H${Math.hypot(x2 - x1, y2 - y1) - 4}`} stroke="#fff7dc" strokeWidth=".35" opacity=".8" />
                  <path d="M.3 -1.7 L1.3 -.7 L.5 .4 L1.4 1.6" fill="none" stroke="#bc915d" strokeWidth=".3" />
                  <g transform={`translate(${Math.hypot(x2 - x1, y2 - y1) - 1} 0)`}>
                    <path d="M-3 -1.8 Q-2.8 -3.1 -.7 -3.2 Q1.8 -3.4 3.2 -1.5 Q4 .1 2.8 1.9 Q1.7 3.1 -.4 2.9 Q-2.7 2.8 -3 1.2 Q-3.6 -.2 -3 -1.8Z" fill={`url(#${id}-head-${group})`} stroke="#6d3025" strokeWidth=".2" />
                    <path d="M-2 -1.3 Q-.5 -2.6 1.1 -1.9" fill="none" stroke="#f2ad91" strokeWidth=".5" strokeLinecap="round" opacity=".65" />
                    {[[-1.7,.3],[-.5,-1],[.8,.3],[1.7,-.7],[-.4,1.5],[2,1.2]].map(([cx,cy],dot)=><circle key={dot} cx={cx} cy={cy} r=".24" fill={dot%2?'#f0a58a':'#52251e'} opacity=".5"/>)}
                  </g>
                </g>
              ) : <line x1={x1} y1={y1} x2={x2} y2={y2} />}
            </g>
          ))}
        </svg>
      ))}
    </div>
  );
});
function App({ saved, warning }: { saved: State; warning: boolean }) {
  const [state, setState] = useState(saved);
  const touchEnabled = !!state.classic || !!state.touchOnly;
  const [fireEvents, setFireEvents] = useState<[number, number]>([0, 0]);
  const [navigation, dispatchNavigation] = useReducer(navigate, initialNavigation);
  const tab = navigation.tabs.at(-1)!;
  const modal = navigation.modals.at(-1) ?? null;
  const setTab = (tab: Tab) => dispatchNavigation({ type: 'tab', tab });
  const setModal = (modal: Modal | null) => dispatchNavigation({ type: 'modal', modal });
  useEffect(() => {
    if (Capacitor.getPlatform() !== 'android') return;
    const listener = NativeApp.addListener('backButton', () => {
      dispatchNavigation({ type: 'back' });
    });
    return () => { void listener.then(handle => handle.remove()); };
  }, []);
  const [customTeam, setCustomTeam] = useState<Team>(0);
  const [notice, setNotice] = useState(
    warning ? "No pudimos recuperar la partida guardada." : "",
  );
  const [saveError, setSaveError] = useState(false);
  const [updateBusy, setUpdateBusy] = useState(false);
  const [updateMessage, setUpdateMessage] = useState('Consultá si hay una versión nueva');
  const [updateUrl, setUpdateUrl] = useState<string | null>(null);
  const androidUpdates = Capacitor.getPlatform() === 'android';
  const [declinedRematch, setDeclinedRematch] = useState<string | null>(null);
  const nativeHaptics = Capacitor.isNativePlatform();
  const webHaptics = typeof navigator.vibrate === "function";
  const vibrationAvailable = nativeHaptics || webHaptics;
  const dialog = useRef<HTMLDialogElement>(null);
  const latest = useRef(state);
  const gesture = useRef<{ id: number; team: Team; x: number; y: number; travel: number } | null>(null);
  const suppressTouchClick = useRef(false);
  const suppressResetTimer = useRef<number | undefined>(undefined);
  const total = scores(state.match);
  const won = winner(state.match);
  useEffect(() => {
    suppressTouchClick.current = false;
    clearTimeout(suppressResetTimer.current);
  }, [touchEnabled]);
  useEffect(() => {
    const active = fireEvents.map((ts, idx) => (ts > 0 ? { ts, idx } : null)).filter(Boolean) as { ts: number; idx: number }[];
    if (active.length === 0) return;
    const timers = active.map(({ ts, idx }) => {
      const remaining = Math.max(0, 2800 - (Date.now() - ts));
      return setTimeout(() => {
        setFireEvents((events) => {
          if (events[idx] !== ts) return events;
          const next: [number, number] = [...events];
          next[idx] = 0;
          return next;
        });
      }, remaining);
    });
    return () => timers.forEach(clearTimeout);
  }, [fireEvents]);
  useEffect(() => {
    latest.current = state;
    if (firePreview) return;
    saveQueue = saveQueue
      .then(() =>
        Preferences.set({ key: STORAGE_KEY, value: JSON.stringify(state) }),
      )
      .then(() => setSaveError(false))
      .catch(() => setSaveError(true));
  }, [state]);
  useEffect(() => {
    document.documentElement.dataset.theme = state.dark ? "dark" : "light";
    document.documentElement.dataset.design = state.classic ? "fileteado" : state.design;
    document.documentElement.toggleAttribute("data-classic", !!state.classic);
  }, [state.dark, state.design, state.classic]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    if (modal) {
      if (!dialog.current?.open) dialog.current?.showModal();
      if (modal === "names")
        dialog.current
          ?.querySelector<HTMLInputElement>(`[name="name${customTeam}"]`)
          ?.focus();
    } else if (dialog.current?.open) {
      dialog.current.close();
    }
  }, [modal, customTeam]);
  async function vibrate(duration = 100, isTest = false) {
    try {
      if (!nativeHaptics) {
        if (!webHaptics || !navigator.vibrate(duration)) {
          if (isTest) setNotice("Este navegador no permite vibrar. Probá la app instalada en Android.");
        }
        return;
      }
      if (Capacitor.getPlatform() === 'android' && Capacitor.isPluginAvailable('TrucoHaptics')) {
        try {
          await AndroidHaptics.vibrate({ duration });
          return;
        } catch (error) {
          if (['NO_VIBRATOR', 'VIBRATION_DISABLED'].includes((error as { code?: string }).code ?? '')) throw error;
          // Compatibilidad con instalaciones donde falla el módulo propio.
        }
      }
      await Haptics.vibrate({ duration });
    } catch (error) {
      if (isTest) {
        setNotice((error as { code?: string }).code === 'VIBRATION_DISABLED'
          ? 'Android tiene desactivada la vibración táctil. Activala en Ajustes del celular → Sonido y vibración.'
          : (error as { code?: string }).code === 'NO_VIBRATOR'
          ? 'Este dispositivo no tiene vibrador.'
          : 'No se pudo vibrar. Activá la vibración táctil del celular y actualizá la app.');
      }
    }
  }
  function score(team: Team, amount: number) {
    const current = latest.current;
    const next = addPoints(current.match, team, amount);
    if (next === current.match) return;
    if (current.match.goal === 30 && scores(current.match)[team] < 15 && scores(next)[team] >= 15) {
      setFireEvents(events => {
        const updated: [number, number] = [...events];
        updated[team] = Date.now();
        return updated;
      });
    }
    if (winner(next) === null) setDeclinedRematch(null);
    latest.current = { ...current, match: next };
    setState(latest.current);
    if (current.haptics) void vibrate(amount > 0 ? 100 : 70);
  }
  const wins = [0, 1].map(
    (i) =>
      state.finished.filter(
        (m) =>
          m.names[0] === state.match.names[0] &&
          m.names[1] === state.match.names[1] &&
          winner(m) === i,
      ).length + (won === i && state.clearedMatchId !== state.match.id ? 1 : 0),
  );
  const last = state.match.moves.at(-1);
  const completedMatches = (won === null || state.clearedMatchId === state.match.id
    ? state.finished
    : [...state.finished.filter((m) => m.id !== state.match.id), state.match]
  ).slice(-100);
  return (
    <div className={"shell " + (tab === "board" ? "board-mode " : "") + (state.touchOnly && !state.classic ? "touch-only" : "")}>
      <header className="header">
        <div className="brand">
          <img src={state.design === "fileteado" ? "./artesanal/mate.webp" : "./mate-criollo.svg"} alt="" />
          <span className="brand-title">Tru-Co</span>
            <img className="brand-flag" src={`./bandera-${state.country}.svg`} alt={`Bandera de ${state.country === "argentina" ? "Argentina" : state.country === "paraguay" ? "Paraguay" : "Uruguay"}`} />
        </div>
        <button
          className="icon-button"
          aria-label="Abrir menú"
          onClick={() => setModal("menu")}
        >
          <Menu size={24} />
        </button>
      </header>
      <main>
        {tab === "board" && (
          <>
            <div className="mesa-heading">
              <span>{
                state.design === "primavera" ? "Obelisco, Rosedal y jacarandás"
                : state.design === "verano" ? "Cataratas del Iguazú · Tierra colorada"
                : state.design === "otono" ? "Fitz Roy, cóndor y lengas"
                : state.design === "invierno" ? "Glaciar Perito Moreno y cordillera"
                : "Entre mates y cantos"
              }</span>
              <img className="criollo-hat" src={state.design === "fileteado" ? "./artesanal/mate.webp" : "./sombrero-criollo.svg"} alt="" />
              <span className="mesa-edition">ANOTADOR CRIOLLO</span>
            </div>
            <section className="scoreboard" aria-label="Marcador de la partida">
              <div className="score-columns">
                {([0, 1] as Team[]).map((team) => {
                  const phase = state.match.goal === 30 && total[team] >= 15;

                  return (
                    <section
                      className={"team team-" + team}
                      key={team}
                      aria-label={state.match.names[team]}
                    >
                      <span className="team-caption">{team === 0 ? "DE ESTE LADO" : "DEL OTRO LADO"}</span>
                      <h2 className="team-name">
                        <button
                          aria-label={`Editar nombre de ${state.match.names[team]}`}
                          onClick={() => {
                            setCustomTeam(team);
                            setModal("names");
                          }}
                        >
                          <span>{state.match.names[team]}</span>
                          <Pencil size={16} aria-hidden="true" />
                        </button>
                      </h2>
                      <div
                        className="score"
                        aria-live="polite"
                        aria-atomic="true"
                      >
                        <span className="sr-only">
                          {state.match.names[team]}:{" "}
                        </span>
                        {state.design === 'retro' ? <ArcadeScore value={total[team]}/> : total[team]}
                        <span className="sr-only"> tantos</span>
                      </div>
                      <div
                        className={"tally-phases touch-tally " + (state.match.goal === 15 ? "short-game" : "")}
                        role="button"
                        tabIndex={touchEnabled || won === null ? 0 : -1}
                        aria-label={`Sumar un tanto a ${state.match.names[team]} tocando ${
                          state.design === "primavera" ? "las flores de jacarandá"
                          : state.design === "verano" ? "los soles de verano"
                          : state.design === "otono" ? "las hojas de otoño"
                          : state.design === "invierno" ? "los cristales de nieve"
                          : state.design === "sakura" ? "las flores"
                          : state.design === "retro" ? "las monedas"
                          : state.design === "cyberpunk" ? "las fichas"
                          : "los fósforos"
                        }`}
                        aria-disabled={!touchEnabled && won !== null}
                        aria-description={touchEnabled ? "Tocá para sumar. Deslizá hacia abajo para restar. Con teclado, flecha abajo para restar." : undefined}
                        onPointerDown={(event) => {
                          if (!touchEnabled || !event.isPrimary || event.button !== 0) return;
                          clearTimeout(suppressResetTimer.current);
                          suppressTouchClick.current = true;
                          gesture.current = { id: event.pointerId, team, x: event.clientX, y: event.clientY, travel: 0 };
                          try { event.currentTarget.setPointerCapture(event.pointerId); } catch {}
                        }}
                        onPointerMove={(event) => {
                          const start = gesture.current;
                          if (start?.id === event.pointerId) {
                            start.travel = Math.max(start.travel, Math.hypot(event.clientX - start.x, event.clientY - start.y));
                          }
                        }}
                        onPointerUp={(event) => {
                          const start = gesture.current;
                          if (!start || start.id !== event.pointerId || start.team !== team) return;
                          gesture.current = null;
                          suppressResetTimer.current = window.setTimeout(() => { suppressTouchClick.current = false; }, 350);
                          const dx = event.clientX - start.x;
                          const dy = event.clientY - start.y;
                          const amount = touchPoints(dx, dy, Math.max(start.travel, Math.hypot(dx, dy)));
                          if (amount) score(team, amount);
                        }}
                        onPointerCancel={(event) => {
                          if (gesture.current?.id === event.pointerId) {
                            gesture.current = null;
                            suppressResetTimer.current = window.setTimeout(() => { suppressTouchClick.current = false; }, 350);
                          }
                        }}
                        onLostPointerCapture={(event) => {
                          if (gesture.current?.id === event.pointerId) {
                            gesture.current = null;
                            suppressResetTimer.current = window.setTimeout(() => { suppressTouchClick.current = false; }, 350);
                          }
                        }}
                        onClick={(event) => {
                          if (suppressTouchClick.current) {
                            clearTimeout(suppressResetTimer.current);
                            suppressTouchClick.current = false;
                            return;
                          }
                          if (touchEnabled && event.detail !== 0) return;
                          if (won === null) score(team, 1);
                        }}
                        onKeyDown={(event) => {
                          if (touchEnabled && event.key === "ArrowDown") {
                            event.preventDefault();
                            if (!event.repeat) score(team, -1);
                          } else if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            if (!event.repeat && won === null) score(team, 1);
                          }
                        }}
                      >
                        <section className="tally-phase" aria-label={`${state.match.names[team]}: ${Math.min(total[team],15)} malas de 15`}>
                          <h3>{state.match.goal === 30 ? "Malas" : "Tantos"}<span>{Math.min(total[team],15)}/15</span></h3>
                          <div className={"match-fire-stage " + (!state.classic && won !== null && won !== team ? "burn-to-ash" : "")} key={`${state.match.id}-${won ?? "playing"}-malas`}>
                            <Matches count={Math.min(total[team],15)} design={state.design}/>
                            {!state.classic && won !== null && <><MatchFire preview={firePreview} persistent={won === team} count={Math.min(total[team],15)} caption="" />{won !== team && <MatchAsh count={Math.min(total[team],15)} />}</>}
                            {!state.classic && won === null && phase && fireEvents[team] > 0 && <MatchFire preview={firePreview} key={`${state.match.id}-${fireEvents[team]}`} />}
                          </div>
                        </section>
                        {state.match.goal === 30 && <section className={"tally-phase buenas " + (phase ? "active" : "")} aria-label={`${state.match.names[team]}: ${Math.max(total[team]-15,0)} buenas de 15`}>
                          <h3>Buenas<span>{Math.max(total[team]-15,0)}/15</span></h3>
                          <div className={"match-fire-stage " + (!state.classic && won !== null && won !== team ? "burn-to-ash" : "")} key={`${state.match.id}-${won ?? "playing"}-buenas`}> <Matches count={Math.max(total[team]-15,0)} design={state.design}/>
                            {!state.classic && won !== null && <><MatchFire preview={firePreview} persistent={won === team} count={Math.max(total[team]-15,0)} caption="" />{won !== team && <MatchAsh count={Math.max(total[team]-15,0)} />}</>}
                          </div>
                        </section>}
                      </div>
                      <div className="distance">
                        {won === team
                          ? "¡La mesa es suya!"
                          : `A ${state.match.goal - total[team]} de ganar`}
                      </div>
                      {touchEnabled && <p className="touch-hint">Tocá +1 · Deslizá abajo −1</p>}
                      <div className="main-controls">
                        <button
                          className="subtract"
                          aria-label={`Restar un tanto a ${state.match.names[team]}`}
                          disabled={total[team] === 0}
                          onClick={() => score(team, -1)}
                        >
                          <Minus size={20} />
                        </button>
                        <button
                          className="add"
                          aria-label={`Sumar un tanto a ${state.match.names[team]}`}
                          disabled={won !== null}
                          onClick={() => score(team, 1)}
                        >
                          <Plus size={24} />

                        </button>
                      </div>
                    </section>
                  );
                })}
              </div>
            </section>
            {won !== null && declinedRematch !== state.match.id && (
              <section className="victory" role="status">
                <Trophy />
                <div>
                  <strong>¡Ganó {state.match.names[won]}!</strong>
                  <p>
                    {total[0]} a {total[1]}. ¿Sale revancha?
                  </p>
                </div>
                <div className="rematch-actions">
                <button
                  className="primary-button"
                  onClick={() => {
                    setFireEvents([0, 0]);
                    setState((s) => startNext(s, s.match.names, s.match.goal));
                    setNotice("¡Arrancó la revancha!");
                  }}
                >
                  Sí
                </button>
                <button
                  className="secondary-button"
                  onClick={() => setDeclinedRematch(state.match.id)}
                >
                  No
                </button>
                </div>
              </section>
            )}
            <div className="actions">
              <button
                className="primary-button"
                onClick={() => setModal("new")}
              >
                <Plus size={18} />
                Nueva partida
              </button>
            </div>
            <div className="saved">
              <ShieldCheck size={14} />
              {saveError
                ? "No se pudo guardar. Mantené la app abierta."
                : "Guardado · Que siga la ronda"}
            </div>
          </>
        )}
        {tab === "history" && (
          <section className="page">
            <span className="eyebrow">CADA TANTO CUENTA</span>
            <h1>
              La historia
              <br />
              de la mesa.
            </h1>
            <h2>Partidas terminadas</h2>
            <button className="secondary-button" disabled={completedMatches.length === 0} onClick={() => setModal('clear-history')}>Borrar historial</button>
            {completedMatches.length === 0 ? (
              <div className="empty">
                <History />
                <h3>Todavía no hay partidas terminadas</h3>
                <p>Cuando un equipo llegue a 15 o 30, vas a ver acá el resultado final.</p>
              </div>
            ) : (
              <div className="past-matches">
                {[...completedMatches].reverse().map((m) => (
                  <article key={m.id}>
                    <Trophy size={20} />
                    <div>
                      <strong>Ganó {m.names[winner(m)!]}</strong>
                      <p>
                        {m.names.join(" vs. ")} · A {m.goal}
                      </p>
                      <small>
                        {new Date(m.moves.at(-1)?.at ?? m.startedAt).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}
                      </small>
                    </div>
                    <b>{scores(m).join(" : ")}</b>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
        {tab === "settings" && (
          <section className="page">
            <span className="eyebrow">A TU MANERA</span>
            <h1>
              Tu mesa,
              <br />
              tus costumbres.
            </h1>
            <fieldset className="country-picker">
              <legend>Elegí tu país</legend>
              <p className="muted">La bandera de arriba acompaña tu elección.</p>
              <div className="country-options">
                {([['argentina', 'Argentina'], ['paraguay', 'Paraguay'], ['uruguay', 'Uruguay']] as const).map(([value, name]) => (
                  <label className="country-option" key={value}>
                    <input type="radio" name="country" value={value} checked={state.country === value} onChange={() => setState(s => ({ ...s, country: value }))}/>
                    <img src={`./bandera-${value}.svg`} alt="" width="40" height="27"/>
                    <span>{name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="settings-card">
              <button className="setting-row" aria-pressed={!!state.classic} onClick={() => {
                gesture.current = null;
                suppressTouchClick.current = false;
                setFireEvents([0, 0]);
                setState(s => ({ ...s, classic: !s.classic, design: 'fileteado', touchOnly: false }));
              }}>
                <BookOpen />
                <span><strong>Anotador clásico</strong><small>Fileteado sin animaciones. Botones + y −, toque para sumar y deslizamiento para restar, juntos.</small></span>
                <span className={"switch " + (state.classic ? "on" : "")}><i /></span>
              </button>
            </div>
            <fieldset className="design-picker" disabled={!!state.classic}>
              <legend>Elegí tu mesa</legend>
              <p className="muted">Elegí un estilo, de día o de noche.</p>
              <div className="design-options">
                {([
                  ["fileteado", "Fileteado · Original", "Cuero, madera y detalles dorados"],
                  ["primavera", "Primavera · Buenos Aires en flor", "Obelisco, Rosedal de Palermo y jacarandás"],
                  ["verano", "Verano · Cataratas del Iguazú", "Selva misionera, tucán, arcoíris y tierra colorada"],
                  ["otono", "Otoño · Patagonia", "Cerro Fitz Roy, cóndor andino y bosques de lengas"],
                  ["invierno", "Invierno · Cordillera", "Glaciar Perito Moreno, nieve y aire patagónico"],
                  ["sakura", "Sakura", "Flores de cerezo, rosa y delicadeza"],
                  ["retro", "Retro · Arcade", "Máquina recreativa, botones y monedas pixeladas"],
                  ["cyberpunk", "Cyberpunk", "Neón, circuitos y contraste"],
                ] as const).map(([value, name, description]) => (
                  <label className="design-option" key={value}>
                    <input type="radio" name="design" value={value} checked={state.design === value} onChange={() => setState(s => ({ ...s, design: value }))} />
                    <span className={`design-swatch swatch-${value}`} aria-hidden="true"><i /><i /><i /></span>
                    <span><strong>{name}</strong><small>{description}</small></span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="settings-card">
              <button
                className="setting-row"
                disabled={!!state.classic}
                aria-pressed={!!state.touchOnly && !state.classic}
                onClick={() => {
                  gesture.current = null;
                  suppressTouchClick.current = false;
                  setState(s => ({ ...s, touchOnly: !s.touchOnly }));
                }}
              >
                <Plus />
                <span><strong>Solo touch</strong><small>Tocá para sumar y deslizá hacia abajo para restar. Oculta los botones + y −.</small></span>
                <span className={"switch " + (state.touchOnly ? "on" : "")}><i /></span>
              </button>
              <button
                className="setting-row"
                aria-pressed={state.dark}
                onClick={() => setState((s) => ({ ...s, dark: !s.dark }))}
              >
                {state.dark ? <Moon /> : <Sun />}
                <span>
                  <strong>Modo oscuro</strong>
                  <small>Para el truco después del asado</small>
                </span>
                <span className={"switch " + (state.dark ? "on" : "")}>
                  <i />
                </span>
              </button>
              <button
                className="setting-row"
                aria-pressed={vibrationAvailable && state.haptics}
                disabled={!vibrationAvailable}
                onClick={() => {
                  if (!state.haptics) vibrate(180, true);
                  setState((s) => ({ ...s, haptics: !s.haptics }));
                }}
              >
                <Vibrate />
                <span>
                  <strong>Vibración al anotar</strong>
                  <small>{vibrationAvailable ? "Vibra al sumar o restar tantos" : "Este navegador no admite vibración; usá la app del celular"}</small>
                </span>
                <span className={"switch " + (vibrationAvailable && state.haptics ? "on" : "")}>
                  <i />
                </span>
              </button>
              {vibrationAvailable && <button className="setting-row" onClick={() => vibrate(180, true)}>
                <Vibrate />
                <span><strong>Probar vibración</strong><small>Un pulso de prueba, sin cambiar tu preferencia</small></span>
                <ChevronRight />
              </button>}
              <button className="setting-row" onClick={() => setModal("new")}>
                <ListRestart />
                <span>
                  <strong>Puntaje de la partida</strong>
                  <small>Elegí 15 o 30 al empezar</small>
                </span>
                <ChevronRight />
              </button>
            </div>
            <div className="note">
              <ShieldCheck />
              <h2>
                Lo que pasa en la mesa,
                <br />
                queda en tu celu.
              </h2>
              <p>
                Sin cuenta, sin anuncios y sin enviar tus partidas a ningún
                servidor. Guardamos la partida actual y las últimas 100
                terminadas en este dispositivo.
              </p>
            </div>
            {androidUpdates ? (
              <>
                <button className="setting-row" disabled={updateBusy} onClick={async () => {
                  setUpdateBusy(true);
                  try {
                    if (updateUrl) {
                      await NativeUpdates.openDownload({ url: updateUrl });
                      setUpdateMessage('Abrí el APK descargado y confirmá Actualizar en Android');
                    } else {
                      const update = await checkForUpdate();
                      setUpdateUrl(update?.url ?? null);
                      setUpdateMessage(update ? 'Hay una versión nueva lista para descargar' : 'Tu app está actualizada');
                    }
                  } catch {
                    setUpdateMessage('No pudimos comprobar o abrir la actualización. Revisá tu conexión y volvé a intentar.');
                  } finally { setUpdateBusy(false); }
                }}>
                  <ArrowRight />
                  <span><strong>{updateBusy ? 'Comprobando…' : updateUrl ? 'Descargar actualización' : 'Buscar actualización'}</strong>
                  <small role="status">{updateMessage}</small></span>
                  <ChevronRight />
                </button>
                <p className="muted">Android te pedirá confirmar la instalación. Actualizar conserva tus partidas.</p>
              </>
            ) : !Capacitor.isNativePlatform() && (
              <a
                className="setting-row"
                href="https://github.com/Xaoxay/truco/releases/latest/download/truco.apk"
                target="_blank"
                rel="noreferrer"
              >
                <ArrowRight />
                <span>
                  <strong>Descargar para Android (APK)</strong>
                  <small>Instalador directo desde GitHub Releases (Android 10+)</small>
                </span>
                <ChevronRight />
              </a>
            )}
            <button
              className="secondary-button"
              onClick={() => setModal("help")}
            >
              <CircleHelp size={18} />
              Cómo usar e instalar
            </button>
            <p className="version">
              TRU-CO · VERSIÓN 1.2.0
              <br />
              Hecho para una mano más.
            </p>
          </section>
        )}
      </main>
      {tab !== "board" && (
        <nav className="bottom-nav" aria-label="Navegación principal">
          {(
            [
              { key: "board", label: "Anotador", Icon: ListRestart },
              { key: "history", label: "Historial", Icon: History },
              { key: "settings", label: "Ajustes", Icon: Settings2 },
            ] as const
          ).map(({ key, label, Icon }) => (
            <button
              key={key}
              aria-current={tab === key ? "page" : undefined}
              onClick={() => setTab(key)}
            >
              <Icon size={21} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      )}
      <div className={"toast " + (notice ? "visible" : "")} role="status">
        {notice && (
          <>
            <Check size={16} />
            {notice}
          </>
        )}
      </div>
      <dialog
        ref={dialog}
        aria-label={
          modal === "clear-history" ? "Borrar historial de partidas" : modal === "names"
            ? "Nombres de los equipos"
            : modal === "menu"
              ? "Menú de la mesa"
              : modal === "new"
                ? "Nueva partida"
                : modal === "calls" ? "Valor de los cantos" : modal === "cards"
                  ? "Valor de las cartas"
                  : "Cómo usar el anotador"
        }
        onCancel={(event) => {
          event.preventDefault();
          dispatchNavigation({ type: 'back' });
        }}
        onClose={() => {
          if (modal !== null) setModal(null);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) setModal(null);
        }}
      >
        <div className="dialog-head">
          <span className="eyebrow">TRU-CO · EL ANOTADOR</span>
          <button
            className="icon-button"
            aria-label="Cerrar"
            onClick={() => setModal(null)}
          >
            <X />
          </button>
        </div>
        {modal === "clear-history" && <section>
          <h2>¿Borrar el historial?</h2>
          <p className="muted">Se borrarán las partidas terminadas y las victorias de la serie. La partida del anotador conserva sus tantos. Esta acción no se puede deshacer.</p>
          <div className="actions">
            <button className="secondary-button" autoFocus onClick={() => setModal(null)}>Cancelar</button>
            <button className="primary-button" onClick={() => {
              setState(s => clearHistory(s));
              setModal(null);
              setNotice('Historial borrado');
            }}>Sí, borrar historial</button>
          </div>
        </section>}
        {modal === "names" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              const names = [
                String(data.get("name0") ?? "").trim().slice(0, 24) || "Nosotros",
                String(data.get("name1") ?? "").trim().slice(0, 24) || "Ellos",
              ] as [string, string];
              setState((s) => ({ ...s, match: { ...s.match, names } }));
              setModal(null);
              setNotice("Nombres guardados. Los tantos siguen igual.");
            }}
          >
            <h2>¿Cómo se llaman?</h2>
            <p className="muted">
              Poné el nombre o apodo que quieras. Los puntos se mantienen.
            </p>
            <label>
              Nosotros
              <input
                name="name0"
                defaultValue={state.match.names[0]}
                maxLength={24}
                autoFocus={customTeam === 0}
                autoComplete="off"
              />
            </label>
            <label>
              Ellos
              <input
                name="name1"
                defaultValue={state.match.names[1]}
                maxLength={24}
                autoFocus={customTeam === 1}
                autoComplete="off"
              />
            </label>
            <button className="primary-button full" type="submit">
              <Check size={18} />
              Guardar nombres
            </button>
          </form>
        )}
        {modal === "menu" && (
          <section className="mesa-menu">
            <h2>La mesa está servida.</h2>
            <p className="menu-series">
              <Trophy size={18} /> La serie{" "}
              <strong>
                {wins[0]} : {wins[1]}
              </strong>
            </p>
            <button className="setting-row" onClick={() => setModal("new")}>
              <Plus />
              <span>Nueva partida</span>
              <ChevronRight />
            </button>
            <button
              className="setting-row"
              onClick={() => {
                setTab("history");
                setModal(null);
              }}
            >
              <History />
              <span>Historial de partidas</span>
              <ChevronRight />
            </button>
            <button
              className="setting-row"
              onClick={() => {
                setTab("settings");
                setModal(null);
              }}
            >
              <Settings2 />
              <span>Ajustes</span>
              <ChevronRight />
            </button>
            <button className="setting-row" onClick={() => setModal("cards")}><BookOpen/><span>Valor de las cartas en el truco</span><ChevronRight/></button>
            <button className="setting-row" onClick={() => setModal("calls")}><Trophy/><span>Valor de los cantos</span><ChevronRight/></button>
            <button className="setting-row" onClick={() => setModal("help")}>
              <CircleHelp />
              <span>Cómo se usa</span>
              <ChevronRight />
            </button>
          </section>
        )}
        {modal === "new" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const d = new FormData(e.currentTarget);
              setFireEvents([0, 0]);
              setState((s) =>
                startNext(
                  s,
                  [String(d.get("team0") ?? ""), String(d.get("team1") ?? "")],
                  Number(d.get("goal")) as Goal,
                ),
              );
              setTab("board");
              setModal(null);
              setNotice("¡Todo listo, a repartir!");
            }}
          >
            <h2>
              ¿Quién se sienta
              <br />a la mesa?
            </h2>
            <p className="muted">Poneles nombre a los equipos y arranquen.</p>
            <label>
              Equipo 1
              <input
                name="team0"
                defaultValue="Nosotros"
                maxLength={24}
                required
                autoComplete="off"
              />
            </label>
            <label>
              Equipo 2
              <input
                name="team1"
                defaultValue="Ellos"
                maxLength={24}
                required
                autoComplete="off"
              />
            </label>
            <fieldset>
              <legend>¿A cuántos tantos?</legend>
              <div className="goal-options">
                {[15, 30].map((n) => (
                  <label key={n}>
                    <input
                      type="radio"
                      name="goal"
                      value={n}
                      defaultChecked={state.match.goal === n}
                    />
                    <span>
                      <b>{n}</b>
                      {n === 30 ? "Malas y buenas" : "Partida corta"}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            {last && won === null && (
              <p className="warning">
                Al empezar, se descarta la partida en curso ({total.join(" a ")}
                ). Si querés seguirla, tocá Cerrar.
              </p>
            )}
            <button className="primary-button full" type="submit">
              Empezar partida <ArrowRight size={18} />
            </button>
          </form>
        )}
        {modal === "calls" && <section className="calls-guide">
          <span className="eyebrow">CADA CANTO TIENE SU TANTO</span>
          <h2>Valor de los cantos</h2>
          <p className="muted">Los puntos son para el equipo que gana la mano o cuyo canto no se acepta.</p>
          <div className="calls-table"><table><thead><tr><th>Canto</th><th>Quiero</th><th>No quiero</th></tr></thead><tbody>
            <tr><th>Sin cantar truco</th><td>1</td><td>—</td></tr>
            <tr><th>Truco</th><td>2</td><td>1</td></tr>
            <tr><th>Retruco</th><td>3</td><td>2</td></tr>
            <tr><th>Vale cuatro</th><td>4</td><td>3</td></tr>
          </tbody></table></div>
          <p>Son tantos totales, no se suman entre sí. Si se acepta vale cuatro, la mano vale 4, no 2 + 3 + 4. El retruco sube el truco aceptado; vale cuatro sube el retruco aceptado.</p>
          <h3>Envido</h3>
          <div className="calls-table"><table><thead><tr><th>Canto</th><th>Quiero</th><th>No quiero</th></tr></thead><tbody>
            <tr><th>Envido</th><td>2</td><td>1</td></tr>
            <tr><th>Real envido</th><td>3</td><td>1</td></tr>
            <tr><th>Envido + envido</th><td>4</td><td>2</td></tr>
            <tr><th>Envido + real envido</th><td>5</td><td>2</td></tr>
            <tr><th>Envido + envido + real envido</th><td>7</td><td>4</td></tr>
            <tr><th>Falta envido directa</th><td>Según tanteador*</td><td>1</td></tr>
            <tr><th>Subir a falta envido</th><td>Según tanteador*</td><td>Lo anterior</td></tr>
          </tbody></table></div>
          <p>En el envido, las subidas aceptadas se acumulan. Si no se acepta una subida, se cobra lo apostado antes de esa subida.</p>
          <h3>¿Cuánto vale la falta envido?</h3>
          <p>* No tiene un valor fijo. En la variante al resto, vale lo que le falta al equipo que va adelante para llegar al objetivo. Por ejemplo, a 30, si van 24 a 20, la falta vale 6. Otras mesas distinguen malas y buenas; acuerden la variante antes de jugar.</p>
          <p>Si no se quiere una falta directa, se cobra 1. Si llega después de otros cantos, se cobra lo aceptado antes: 2 tras envido, 4 tras envido + envido y 7 tras envido + envido + real envido. Si se quiere, vale la falta acordada, sin sumarle los cantos anteriores.</p>
          <h3>Flor</h3>
          <p>Flor vale 3 si juegan con flor; contraflor y contraflor al resto se rigen por lo acordado en la mesa.</p>
          <a className="rules-source" href="https://www.casi.com.ar/sites/default/files/Reglamento%20Truco.pdf" target="_blank" rel="noreferrer">Consultar reglamento de referencia</a>
          <button className="primary-button full" onClick={()=>setModal("menu")}>Volver al menú</button>
        </section>}
        {modal === "cards" && <section className="cards-guide"><h2>Valor de las cartas<br/>en el truco</h2><p className="muted">De mayor a menor. Cada carta le gana a las que están debajo.</p>
          <ol className="card-ranking">{[
            ["1", "Espada", "Ancho de espada"], ["1", "Basto", "Ancho de basto"], ["7", "Espada", "Siete bravo"], ["7", "Oro", "Siete bravo"],
            ["3", "Todos los palos", ""], ["2", "Todos los palos", ""], ["1", "Copa y oro", "Anchos falsos"],
            ["12", "Todos los palos", "Reyes"], ["11", "Todos los palos", "Caballos"], ["10", "Todos los palos", "Sotas"],
            ["7", "Copa y basto", "Sietes falsos"], ["6", "Todos los palos", ""], ["5", "Todos los palos", ""], ["4", "Todos los palos", ""]
          ].map(([number,suit,nickname],i) => {
            const suits = suit === "Todos los palos" ? ["espada", "basto", "oro", "copa"]
              : suit === "Copa y oro" ? ["copa", "oro"]
              : suit === "Copa y basto" ? ["copa", "basto"] : [suit.toLowerCase()];
            return <li key={i}>
              <div className="rank-heading"><span className="rank">{i+1}.</span><div><strong>{nickname || `Los ${number}`}</strong><small>{number} · {suit}</small></div></div>
              <div className="rank-cards">{suits.map(palo => <img key={palo} src={`./cards/${number}-${palo}.jpg`} alt={`${number} de ${palo}`} width="200" height="321" loading="lazy" />)}</div>
            </li>;
          })}</ol>
          <p className="muted">Las cartas de la misma fila empatan: hacen parda. Se usa el mazo español de 40 cartas, sin 8, 9 ni comodines.</p>
          <h3>Para el envido</h3><p>Del 1 al 7 valen su número. El 10, 11 y 12 valen 0. Con dos cartas del mismo palo, sumá sus valores y 20; sin dos del mismo palo, cuenta la de mayor valor. El máximo es 33.</p>
          <button className="primary-button full" onClick={()=>setModal("menu")}>Volver al menú</button>
        </section>}
        {modal === "help" && (
          <div className="help">
            <h2>
              Menos cuentas.
              <br />
              Más truco.
            </h2>
            <h3>Así se anota</h3>
            <p>
              Elegí 15 o 30 tantos. A 30, los primeros 15 son las malas y los
              siguientes 15 son las buenas. Los fósforos forman cuadrados de
              cinco.
            </p>
            <p>
              Sumá de a un tanto con + y usá el botón − para restar un tanto
              mientras la partida esté en curso.
            </p>
            <h3>¿Sale revancha?</h3>
            <p>
              Al llegar al objetivo aparece el ganador. Tocá «Sí» para
              jugar de nuevo con los mismos equipos o «No» para cerrar el cartel
              y conservar el resultado. Las victorias se acumulan
              en la serie.
            </p>
            <h3>Siempre a mano</h3>
            <p>
              La app nativa funciona sin internet desde el primer uso. En la
              versión web, abrila una vez con conexión antes de usarla sin
              internet.
            </p>
            <h3>Instalar desde el navegador</h3>
            <p>
              <b>Android:</b> en Chrome, abrí el menú y elegí «Agregar a la
              pantalla principal» o «Instalar app».
              {!Capacitor.isNativePlatform() && (
                <> También podés <a href="https://github.com/Xaoxay/truco/releases/latest/download/truco.apk" target="_blank" rel="noreferrer">descargar el APK para Android</a>.</>
              )}
            </p>
            <p>
              <b>iPhone:</b> en Safari, tocá Compartir → «Agregar a inicio».
              Necesitás abrir una dirección HTTPS.
            </p>
            <button
              className="primary-button full"
              onClick={() => setModal(null)}
            >
              Listo, a jugar <ArrowRight size={18} />
            </button>
          </div>
        )}
      </dialog>
    </div>
  );
}
let root: ReturnType<typeof createRoot> | undefined;
let disposed = false;
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    disposed = true;
    root?.unmount();
  });
}
async function boot() {
  let state = initialState();
  let warning = false;
  try {
    const { value } = await Preferences.get({ key: STORAGE_KEY });
    if (value) {
      const recovered = restore(value);
      if (recovered) state = recovered;
      else warning = true;
    }
  } catch {
    warning = true;
  }
  if (disposed) return;
  if (firePreview) {
    state = initialState();
    state.match = addPoints(state.match, 0, finishPreview ? 29 : 14);
    if (finishPreview) state.match = addPoints(state.match, 1, 23);
  }
  document.documentElement.dataset.design = state.classic ? "fileteado" : state.design;
    document.documentElement.toggleAttribute("data-classic", !!state.classic);
  document.documentElement.dataset.theme = state.dark ? 'dark' : 'light';
  root = createRoot(document.getElementById("root")!);
  root.render(
    <React.StrictMode>
      <App saved={state} warning={warning} />
    </React.StrictMode>,
  );
  if (
    "serviceWorker" in navigator &&
    import.meta.env.PROD &&
    !Capacitor.isNativePlatform()
  )
    navigator.serviceWorker.register("./sw.js").catch(() => {});
}
void boot();
