import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import unknown from "../../../assets/games/fossil-frights/tournament/unknown.png";
import versus from "../../../assets/games/fossil-frights/tournament/versus.png";
import trophy from "../../../assets/games/fossil-frights/tournament/trophy.png";
import arrow from "../../../assets/sprites/arrow_down.png";
import { gameAsset, type TournamentData } from "../../../lib/games";
import { DEEPSLATE, fieldStyle } from "../../../components/sections/section";
import PlayerHead from "../../../components/ui/player-head";
import "../../../components/sections/game/hero.css";
import "../../../components/sections/game/faq.css";
import "./tournament.css";

type Side = { team: number | null; score: number | null };
const isWinner = (side: Side, opponent: Side) =>
  side.score !== -1 && side.score! >= opponent.score!;
const TournamentContext = createContext<TournamentData>(null!);
const team = (data: TournamentData, id: number | null) =>
  id == null ? undefined : data.teams[id - 1];
function Heads({ id }: { id: number | null }) {
  const data = useContext(TournamentContext);
  const players = team(data, id);
  return (
    <span className="tournament__heads">
      {(players ?? [null, null]).map((name, i) =>
        name ? (
          <span key={i} className="hero__credit tournament__player" tabIndex={0}>
            <PlayerHead name={name} resolution={64} alt={name} />
            <span className="hero__credit-tip pixel-frame">
              <strong>{name}</strong>
            </span>
          </span>
        ) : (
          <img className="tournament__unknown" key={i} src={unknown} alt="Unknown player" />
        ),
      )}
    </span>
  );
}

function TeamFilter({
  selected,
  saved,
  onSelect,
  onPreview,
  games,
}: {
  selected: number | null;
  saved: number | null;
  onSelect: (id: number | null) => void;
  onPreview: (id: number | null) => void;
  games: Side[][];
}) {
  const data = useContext(TournamentContext);
  const [open, setOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!filterRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
      onPreview(null);
    };
  }, [open, onPreview]);

  const completed =
    selected === null
      ? []
      : games.filter(
          (sides) =>
            sides.length === 2 &&
            sides.every((side) => Number.isInteger(side.score)) &&
            sides.some((side) => side.team === selected),
        );
  const wins = completed.filter((sides) => {
    const own = sides.find((side) => side.team === selected)!;
    const opponent = sides.find((side) => side !== own);
    return opponent !== undefined && isWinner(own, opponent);
  }).length;
  const stolen = completed.reduce(
    (total, sides) => total + Math.max(0, sides.find((side) => side.team === selected)?.score ?? 0),
    0,
  );
  const images = (id: number | null) =>
    (team(data, id) ?? [null, null]).map((name, i) =>
      name ? (
        <PlayerHead key={i} name={name} resolution={64} alt="" />
      ) : (
        <img key={i} src={unknown} alt="" />
      ),
    );

  return (
    <div className="tournament__filter" ref={filterRef}>
      <div className="tournament__filter-controls">
        <button
          type="button"
          className="tournament__filter-toggle"
          aria-expanded={open}
          aria-label={
            selected === null
              ? "Select a team"
              : `Selected team: ${team(data, selected)?.join(" and ")}`
          }
          onClick={() => setOpen(!open)}
        >
          <span className="tournament__filter-heads">{images(selected)}</span>
          {saved === null && <img className="tournament__filter-arrow" src={arrow} alt="" />}
        </button>
        {saved !== null && (
          <button
            type="button"
            className="tournament__filter-clear"
            aria-label="Clear team selection"
            onClick={() => {
              onSelect(null);
              onPreview(null);
              setOpen(false);
            }}
          >
            <img src={versus} alt="" />
          </button>
        )}
      </div>
      <div className="tournament__filter-stats">
        {selected === null ? (
          <span>ɴᴏ ᴛᴇᴀᴍ ꜱᴇʟᴇᴄᴛᴇᴅ</span>
        ) : (
          <>
            <span>
              {wins}/{completed.length} ᴠɪᴄᴛᴏʀɪᴇꜱ
            </span>
            <span>${stolen.toLocaleString("en-US")} ꜱᴛᴏʟᴇɴ</span>
          </>
        )}
      </div>
      {open && (
        <div
          className="ui-filter__menu tournament__filter-menu"
          onMouseLeave={() => onPreview(null)}
        >
          {data.teams.map((players, i) => (
            <button
              type="button"
              className="tournament__filter-option"
              key={i}
              onMouseEnter={() => onPreview(i + 1)}
              onFocus={() => onPreview(i + 1)}
              onBlur={() => onPreview(null)}
              onClick={() => {
                onSelect(i + 1);
                onPreview(null);
                setOpen(false);
              }}
              aria-label={players.join(" and ")}
            >
              <span className="tournament__filter-heads">{images(i + 1)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Countdown() {
  const data = useContext(TournamentContext);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const start = Date.parse(data.start);
  const end = Date.parse(data.end);
  const beforeStart = now < start;
  const hours = Math.floor(Math.max(0, (beforeStart ? start : end) - now) / 3600000);
  const days = Math.floor(hours / 24);
  const hourDigits = String(hours % 24).padStart(2, "0");

  return (
    <div
      className="tournament__countdown"
      aria-label={`${beforeStart ? "Starts" : "Ends"} in ${days} days and ${hours % 24} hours`}
    >
      <span className="tournament__countdown-label">{beforeStart ? "ꜱᴛᴀʀᴛꜱ ɪɴ" : "ᴇɴᴅꜱ ɪɴ"}…</span>
      <div className="tournament__countdown-group">
        <span className="tournament__countdown-digits">
          <span>
            <span>{days}</span>
          </span>
        </span>
        <span>ᴅᴀʏꜱ</span>
      </div>
      <div className="tournament__countdown-group">
        <span className="tournament__countdown-digits">
          {[...hourDigits].map((digit, i) => (
            <span key={i}>
              <span>{digit}</span>
            </span>
          ))}
        </span>
        <span>ʜᴏᴜʀꜱ</span>
      </div>
    </div>
  );
}

function ChampionRays() {
  const data = useContext(TournamentContext);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const panel = canvas?.parentElement;
    const context = canvas?.getContext("2d");
    if (!canvas || !panel || !context) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const trophy = panel.querySelector(".tournament__trophy");
    let centerX = 0;
    let centerY = 0;
    let timer = 0;

    const draw = () => {
      const angle = motion.matches ? 0 : (performance.now() * 2 * Math.PI) / 60000;
      const rays = context.createConicGradient(angle, centerX, centerY);
      for (let i = 0; i < 12; i++) {
        const color = i % 2 ? data.colors.light : data.colors.dark;
        rays.addColorStop(i / 12, color);
        rays.addColorStop((i + 1) / 12, color);
      }
      context.fillStyle = rays;
      context.fillRect(0, 0, canvas.width, canvas.height);
    };

    const resize = new ResizeObserver(() => {
      canvas.width = Math.max(1, Math.ceil(panel.clientWidth / 4));
      canvas.height = Math.max(1, Math.ceil(panel.clientHeight / 4));
      const panelRect = panel.getBoundingClientRect();
      const trophyRect = trophy?.getBoundingClientRect();
      centerX = trophyRect
        ? (trophyRect.left + trophyRect.width / 2 - panelRect.left) / 4
        : canvas.width / 2;
      centerY = trophyRect
        ? (trophyRect.top + trophyRect.height / 2 - panelRect.top) / 4
        : canvas.height / 2;
      draw();
    });
    const updateAnimation = () => {
      window.clearInterval(timer);
      draw();
      if (!motion.matches && !document.hidden) timer = window.setInterval(draw, 50);
    };

    resize.observe(panel);
    if (trophy) resize.observe(trophy);
    motion.addEventListener("change", updateAnimation);
    document.addEventListener("visibilitychange", updateAnimation);
    updateAnimation();
    return () => {
      window.clearInterval(timer);
      resize.disconnect();
      motion.removeEventListener("change", updateAnimation);
      document.removeEventListener("visibilitychange", updateAnimation);
    };
  }, [data.colors]);

  return <canvas ref={canvasRef} className="tournament__rays" aria-hidden="true" />;
}

function Match({
  sides,
  label,
  selected,
}: {
  sides: Side[];
  label: string;
  selected: number | null;
}) {
  const complete = sides.length === 2 && sides.every((side) => Number.isInteger(side.score));
  return (
    <article
      className={`tournament__match${selected !== null && !sides.some((side) => side.team === selected) ? " tournament__match--dimmed" : ""}`}
      aria-label={label}
    >
      {sides.map((side, i) => {
        const other = sides[1 - i];
        const state = complete ? (isWinner(side, other) ? "winner" : "loser") : "pending";
        return (
          <div key={i} className={`tournament__side tournament__side--${state}`}>
            <Heads id={side.team} />
            <span className="tournament__result">
              {complete ? (
                side.score === -1 ? (
                  <span>ꜰᴏʀꜰᴇɪᴛ</span>
                ) : (
                  <>
                    <span>
                      {side.score === other.score
                        ? "ᴛɪᴇ"
                        : state === "winner"
                          ? "ᴠɪᴄᴛᴏʀʏ"
                          : "ᴅᴇꜰᴇᴀᴛ"}
                    </span>
                    <br />
                    <span className="tournament__score">${side.score}</span>
                  </>
                )
              ) : (
                <span>
                  ᴀᴡᴀɪᴛɪɴɢ
                  <br />
                  ʀᴇꜱᴜʟᴛꜱ
                </span>
              )}
            </span>
          </div>
        );
      })}
      {!complete && <img className="tournament__versus" src={versus} alt="" />}
    </article>
  );
}

export default function Tournament({ data, slug }: { data: TournamentData; slug: string }) {
  const background = useMemo(() => {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 16;
    const context = tile.getContext("2d");
    if (context) {
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          context.fillStyle = (x + y + 3) % 8 < 4 ? data.colors.dark : data.colors.light;
          context.fillRect(x, y, 1, 1);
        }
      }
    }
    return {
      ...fieldStyle(DEEPSLATE),
      "--tournament-winner-color": data.colors.dark,
      "--tournament-winner-texture": `url(${tile.toDataURL()})`,
    };
  }, [data.colors]);
  const gridRef = useRef<HTMLElement>(null);
  const previousPositions = useRef<Map<Element, number> | null>(null);
  const capturePositions = () => {
    if (
      !window.matchMedia("(max-width: 1050px)").matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    previousPositions.current = new Map(
      Array.from(gridRef.current?.children ?? [], (card) => [
        card,
        card.getBoundingClientRect().top,
      ]),
    );
  };
  const [selected, setSelected] = useState<number | null>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const activeTeam = preview ?? selected;
  const finalists = data.finale.teams;
  const finaleGames = data.finale.scores.map((scores, i) =>
    (i === 0 ? finalists : [...finalists].reverse()).map((id, j) => ({
      team: id,
      score: scores[j],
    })),
  );
  const champions = team(data, data.victory);

  useLayoutEffect(() => {
    const positions = previousPositions.current;
    previousPositions.current = null;
    if (!positions) return;
    for (const [card, previousTop] of positions) {
      const offset = previousTop - card.getBoundingClientRect().top;
      if (offset)
        card.animate([{ transform: `translateY(${offset}px)` }, { transform: "translateY(0)" }], {
          duration: 350,
          easing: "ease-in-out",
        });
    }
  }, [selected, preview]);

  return (
    <TournamentContext.Provider value={data}>
      <main className="tournament" style={background}>
        <div className="tournament__inner">
          <header className="tournament__header">
            <h1>
              <img src={gameAsset(slug, data.logo)} alt={data.title} />
            </h1>
            <TeamFilter
              selected={activeTeam}
              saved={selected}
              onSelect={(id) => {
                capturePositions();
                setSelected(id);
              }}
              onPreview={setPreview}
              games={[...data.games.map((game) => game.teams), ...finaleGames]}
            />
            <Countdown />
          </header>
          <section
            ref={gridRef}
            aria-label="Tournament games"
            className={`tournament__grid${selected !== null ? " tournament__grid--filtered" : ""}`}
          >
            {data.games.map((game) => (
              <Match
                key={game.game}
                sides={game.teams}
                selected={activeTeam}
                label={`Game ${game.game}`}
              />
            ))}
          </section>
          <section className="tournament__final">
            <div
              className={`tournament__final-games${activeTeam !== null && !finalists.some((id) => id === activeTeam) ? " tournament__match--dimmed" : ""}`}
            >
              <h2>Championship Match</h2>
              {finaleGames.map((sides, i) => (
                <Match key={i} label={`Finale game ${i + 1}`} selected={null} sides={sides} />
              ))}
            </div>
            <div
              className={[
                "tournament__victory",
                champions && "tournament__victory--decided",
                activeTeam !== null && data.victory !== activeTeam && "tournament__match--dimmed",
              ]
                .filter(Boolean)
                .join(" ")}
            >
              {champions && <ChampionRays />}
              <h2>Grand Champions</h2>
              <div className="tournament__champions">
                <Heads id={data.victory} />
                <img className="tournament__trophy" src={trophy} alt="" />
              </div>
              <div className="tournament__names">
                {(champions ?? ["???", "???"]).map((name, i) => (
                  <span key={i}>{name}</span>
                ))}
              </div>
            </div>
          </section>
        </div>
      </main>
    </TournamentContext.Provider>
  );
}
