import { useEffect, useMemo, useRef, useState } from "react";
import data from "../../../data/games/fossil-frights/tournaments/f26.json";
import logo from "../../../assets/games/fossil-frights/tournament/f26.png";
import unknown from "../../../assets/games/fossil-frights/tournament/unknown.png";
import versus from "../../../assets/games/fossil-frights/tournament/versus.png";
import trophy from "../../../assets/games/fossil-frights/tournament/trophy.png";
import { DEEPSLATE, fieldStyle } from "../../../components/sections/section";
import "../../../components/sections/game/hero.css";
import "./tournament.css";

type Side = { team: number | null; score: number | null };
const team = (id: number | null) => id == null ? undefined : data.teams[id - 1];
function Heads({ id }: { id: number | null }) {
  const players = team(id);
  return (
    <span className="tournament__heads">
      {(players ?? [null, null]).map((name, i) => name ? (
        <span key={i} className="hero__credit tournament__player" tabIndex={0}>
          <img src={`https://minotar.net/helm/${encodeURIComponent(name)}/64`} alt={name} />
          <span className="hero__credit-tip pixel-frame"><strong>{name}</strong></span>
        </span>
      ) : (
        <img className="tournament__unknown" key={i} src={unknown} alt="Unknown player" />
      ))}
    </span>
  );
}

function Countdown() {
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
    <div className="tournament__countdown" aria-label={`${beforeStart ? "Starts" : "Ends"} in ${days} days and ${hours % 24} hours`}>
      <span className="tournament__countdown-label">{beforeStart ? "ꜱᴛᴀʀᴛꜱ ɪɴ" : "ᴇɴᴅꜱ ɪɴ"}…</span>
      <div className="tournament__countdown-group">
        <span className="tournament__countdown-digits"><span><span>{days}</span></span></span>
        <span>ᴅᴀʏꜱ</span>
      </div>
      <div className="tournament__countdown-group">
        <span className="tournament__countdown-digits">{[...hourDigits].map((digit, i) => <span key={i}><span>{digit}</span></span>)}</span>
        <span>ʜᴏᴜʀꜱ</span>
      </div>
    </div>
  );
}

function ChampionRays() {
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
      const angle = motion.matches ? 0 : performance.now() * 2 * Math.PI / 60000;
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
      centerX = trophyRect ? (trophyRect.left + trophyRect.width / 2 - panelRect.left) / 4 : canvas.width / 2;
      centerY = trophyRect ? (trophyRect.top + trophyRect.height / 2 - panelRect.top) / 4 : canvas.height / 2;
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
  }, []);

  return <canvas ref={canvasRef} className="tournament__rays" aria-hidden="true" />;
}

function Match({ sides, label }: { sides: Side[]; label: string }) {
  const complete = sides.length === 2 && sides.every((side) => Number.isInteger(side.score));
  return (
    <article className="tournament__match" aria-label={label}>
      {sides.map((side, i) => {
        const other = sides[1 - i];
        const state = complete && side.score! > other.score! ? "winner"
          : complete && side.score! < other.score! ? "loser" : "pending";
        return (
          <div key={i} className={`tournament__side tournament__side--${state}`}>
            <Heads id={side.team} />
            <span className="tournament__result">
              {complete ? (
                <><span>{state === "winner" ? "ᴠɪᴄᴛᴏʀʏ" : state === "loser" ? "ᴅᴇꜰᴇᴀᴛ" : "ᴛɪᴇ"}</span><br />
                  <span className="tournament__score">${side.score}</span></>
              ) : <span>ᴀᴡᴀɪᴛɪɴɢ<br />ʀᴇꜱᴜʟᴛꜱ</span>}
            </span>
          </div>
        );
      })}
      {!complete && <img className="tournament__versus" src={versus} alt="" />}
    </article>
  );
}

export default function Tournament() {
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
  }, []);
  const finalists = data.finale.teams;
  const champions = team(data.victory);
  return (
    <main className="tournament" style={background}>
      <div className="tournament__inner">
        <header className="tournament__header">
          <h1><img src={logo} alt="Frightmas 2026 tournament" /></h1>
          <Countdown />
        </header>
        <section aria-label="Tournament games" className="tournament__grid">
          {data.games.map((game) => <Match key={game.game} sides={game.teams} label={`Game ${game.game}`} />)}
        </section>
        <section className="tournament__final">
          <div className="tournament__final-games">
            <h2>Championship Match</h2>
            {data.finale.scores.map((scores, i) => (
              <Match key={i} label={`Finale game ${i + 1}`}
                sides={(i === 0 ? finalists : [...finalists].reverse()).map((id, j) => ({ team: id, score: scores[j] }))} />
            ))}
          </div>
          <div className={`tournament__victory${champions ? " tournament__victory--decided" : ""}`}>
            {champions && <ChampionRays />}
            <h2>Grand Champions</h2>
            <div className="tournament__champions">
              <Heads id={data.victory} />
              <img className="tournament__trophy" src={trophy} alt="" />
            </div>
            <div className="tournament__names">
              {(champions ?? ["???", "???"]).map((name, i) => <span key={i}>{name}</span>)}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
