import { useState } from "react";
import { type Pool } from "../navbar";
import teamData from "../../data/team/team.json";
import CustomMarkdown from "../custom-markdown";
import Section from "./section";
import arrowUrl from "../../assets/sprites/arrow_down.png";
import "./team.css";

interface Member {
  name: string;
  note?: string;
}

interface Group {
  role: string;
  column?: number;
  members: Member[];
}

export const background = teamData.background as Pool;

// stay open by default, on mobile everything else starts collapsed
const OPEN_BY_DEFAULT = new Set(["Founders", "Developers"]);

const headUrl = (name: string) =>
  `https://minotar.net/helm/${encodeURIComponent(name)}/96`;

function Card({ group }: { group: Group }) {
  const [open, setOpen] = useState(OPEN_BY_DEFAULT.has(group.role));

  return (
    <div className="team__card">
      <div
        className="team__card-head"
        role="button"
        tabIndex={0}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a")) return;
          setOpen((o) => !o);
        }}
        onKeyDown={(event) => {
          if ((event.target as HTMLElement).closest("a")) return;
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          setOpen((o) => !o);
        }}
        aria-expanded={open}
      >
        <span className="team__role">
          <CustomMarkdown text={group.role} inline />
        </span>
        <span className="team__count">{group.members.length}</span>
        <img
          className={`team__chevron${open ? " team__chevron--open" : ""}`}
          src={arrowUrl}
          alt=""
        />
      </div>
      <div className={`team__card-body-wrap${open ? " team__card-body-wrap--open" : ""}`}>
        <div className="team__card-body">
          {group.members.map((member, i) => (
            <div className="team__member" key={`${member.name}-${i}`}>
              <img
                className="team__avatar"
                src={headUrl(member.name)}
                alt={member.name}
                loading="lazy"
                width={32}
                height={32}
              />
              <span className="team__name" title={member.name}>
                {member.name}
              </span>
              {member.note && (
                <span className="team__note">
                  <CustomMarkdown text={member.note} inline />
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Team() {
  const groups = teamData.groups as Group[];
  const columnCount = Math.max(3, ...groups.map((group) => group.column ?? 1));
  const columns = Array.from({ length: columnCount }, (_, i) =>
    groups.filter((group) => (group.column ?? 1) === i + 1),
  );

  return (
    <Section id="team" pool={background} title="Team" className="team">
      <div className="team__grid">
        {columns.map((column, i) => (
          <div className="team__column" key={i}>
            {column.map((group) => (
              <Card group={group} key={group.role} />
            ))}
          </div>
        ))}
      </div>
    </Section>
  );
}
