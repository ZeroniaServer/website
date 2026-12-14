import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import logo from "../assets/logo/logo.png";
import { toSmallCaps } from "../lib/text";
import { DEEPSLATE, fieldStyle } from "../components/sections/section";
import PlayerCredit from "../components/ui/player-credit";
import CustomMarkdown from "../components/custom-markdown";
import "../components/ui/game-page.css";
import "../components/sections/section.css";
import "./roadmap.css";

type Project = {
  name: string;
  color: string;
  group?: string;
  start?: string;
  end?: string;
  items: string[];
  team?: string[];
  link?: string;
};

type RoadmapData = {
  title: string;
  year: number;
  projects: Project[];
};

const files = import.meta.glob<RoadmapData>("../data/roadmaps/*.json", {
  eager: true,
  import: "default",
});

export const getRoadmap = (name: string) => files[`../data/roadmaps/${name}.json`];

const months = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function ProjectLabel({ name, color }: { name: string; color: string }) {
  const labelRef = useRef<HTMLSpanElement>(null);
  const [compact, setCompact] = useState(false);
  const abbreviation = name.match(/[A-Z]|\d+(?:\.\d+)*/g)?.join("") || name;
  const dark = color.toLowerCase() === "#303030";

  useLayoutEffect(() => {
    const label = labelRef.current;
    const button = label?.closest("button");
    if (!label || !button) return;

    const measure = () => {
      const style = getComputedStyle(button);
      const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      setCompact(label.scrollWidth > button.clientWidth - padding);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(button);
    document.fonts.ready.then(measure);
    measure();
    return () => observer.disconnect();
  }, [name]);

  return (
    <span style={{ color: dark ? "white" : undefined, mixBlendMode: dark ? "normal" : undefined }}>
      <span className="roadmap__measure" ref={labelRef} aria-hidden="true">
        {name}
      </span>
      {compact ? abbreviation : name}
    </span>
  );
}

function ProjectButton({
  item,
  selected,
  onSelect,
  style,
  className,
}: {
  item: Project;
  selected: boolean;
  onSelect: () => void;
  style?: CSSProperties;
  className: string;
}) {
  return (
    <button
      type="button"
      className={`roadmap__project ${className}`}
      style={{ ...style, backgroundColor: item.color }}
      onMouseEnter={onSelect}
      onFocus={onSelect}
      onClick={onSelect}
      aria-label={item.name}
      aria-pressed={selected}
      title={item.name}
    >
      <ProjectLabel name={item.name} color={item.color} />
    </button>
  );
}

export default function Roadmap({ data }: { data: RoadmapData }) {
  const [selected, setSelected] = useState(0);
  const project = data.projects[selected];
  const today = new Date();
  const currentMonth = today.getFullYear() === data.year ? today.getMonth() : -1;
  const beginning = Date.UTC(data.year, 0, 1);
  const duration = Date.UTC(data.year + 1, 0, 1) - beginning;
  const position = (date: string) =>
    Math.max(0, Math.min(100, (Date.parse(`${date}T00:00:00Z`) - beginning) / duration * 100));

  const groups = new Map<string, { item: Project; index: number }[][]>();
  data.projects.forEach((item, index) => {
    if (!item.start || !item.end) return;
    const start = item.start;
    const end = item.end;
    const group = item.group ?? "";
    const groupLanes = groups.get(group) ?? [];
    const lane = groupLanes.find((row) => row.every(({ item: other }) =>
      end < other.start! || start > other.end!,
    ));
    if (lane) lane.push({ item, index });
    else groupLanes.push([{ item, index }]);
    groups.set(group, groupLanes);
  });
  const lanes = [...groups.values()].flat();

  return (
    <main className="standalone-page roadmap" style={fieldStyle(DEEPSLATE)}>
      <div className="standalone-page__inner roadmap__inner">
        <header className="roadmap__header">
          <img src={logo} alt="Zeronia" />
          <h1 className="game-page__title">{data.title.replace(/^Zeronia\s+/i, "")}</h1>
        </header>
        <section className="roadmap__timeline pixel-frame" aria-label="Project timeline">
          <div className="roadmap__chart">
            <div className="roadmap__months">
              {months.map((month, index) => (
                <span key={month} className={index === currentMonth ? "roadmap__current-month" : undefined}>
                  {toSmallCaps(month)}
                </span>
              ))}
            </div>
            {lanes.map((lane, laneIndex) => (
              <div className="roadmap__row" key={laneIndex}>
                {lane.map(({ item, index }) => (
                  <ProjectButton
                    key={item.name}
                    item={item}
                    className="roadmap__bar"
                    selected={selected === index}
                    onSelect={() => setSelected(index)}
                    style={{
                      left: `${position(item.start!)}%`,
                      width: `${Math.max(1, position(item.end!) - position(item.start!) + 100 / (duration / 86400000))}%`,
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        </section>
        <div className="roadmap__bottom">
          {project && (
            <section className="roadmap__details pixel-frame" aria-live="polite">
              <div>
                <h2 className="section__title">{project.name}</h2>
                {project.items.length > 0 && (
                  <ul>
                    {project.items.map((item) => (
                      <li key={item}>
                        <CustomMarkdown text={item} inline />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="roadmap__team-column">
                {project.team?.length ? (
                  <>
                    <h3>Team</h3>
                    <div className="roadmap__team hero__credits">
                      {project.team.map((name) => (
                        <PlayerCredit key={name} name={name} />
                      ))}
                    </div>
                  </>
                ) : null}
                {project.link && (
                  <a className="roadmap__link" href={project.link}>Project link</a>
                )}
              </div>
            </section>
          )}
          <section className="roadmap__unscheduled pixel-frame">
            <h2 className="section__title">No timeline</h2>
            {data.projects.map((item, i) => !item.start && (
              <ProjectButton
                key={item.name}
                item={item}
                className="roadmap__unscheduled-project"
                selected={selected === i}
                onSelect={() => setSelected(i)}
              />
            ))}
          </section>
        </div>
      </div>
    </main>
  );
}
