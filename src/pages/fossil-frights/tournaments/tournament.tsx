import { useMemo } from "react";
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
                <><span className="tournament__label">{state === "winner" ? "ᴠɪᴄᴛᴏʀʏ" : state === "loser" ? "ᴅᴇꜰᴇᴀᴛ" : "ᴛɪᴇ"}</span><br />
                  <span className="tournament__score">${side.score}</span></>
              ) : <span className="tournament__label">ᴀᴡᴀɪᴛɪɴɢ<br />ʀᴇꜱᴜʟᴛꜱ</span>}
            </span>
          </div>
        );
      })}
      {!complete && <img className="tournament__versus" src={versus} alt="" />}
    </article>
  );
}

export default function Tournament() {
  const background = useMemo(() => fieldStyle(DEEPSLATE), []);
  const finalists = data.finale.teams;
  const champions = team(data.victory);
  return (
    <main className="tournament" style={background}>
      <div className="tournament__inner">
        <header className="tournament__header">
          <h1><img src={logo} alt="Frightmas 2026 tournament" /></h1>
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
            <h2>Grand Champions</h2>
            <div className="tournament__champions">
              <Heads id={data.victory} />
              <img className="tournament__trophy" src={trophy} alt="" />
            </div>
            <div className="tournament__names">
              {(champions ?? ["???", "???"]).map((name, i) => <span key={i} aria-label={name}>{name}</span>)}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
