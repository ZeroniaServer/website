import { findAsset } from "../../lib/assets";
import { activationHandlers } from "../../lib/activation";
import { useEffect, useRef, useState } from "react";
import { goToPage } from "../../lib/router";
import releasedData from "../../data/released/released.json";
import CustomMarkdown, { markdownToText } from "../custom-markdown";
import Section, { DEEPSLATE } from "./section";
import "./released.css";

interface Media {
  type: "image" | "video";
  src: string;
  thumbnail?: string;
  position?: string;
}

interface Game {
  name: string;
  route: string;
  description: string;
  logo?: string;
  color?: string;
  media: Media;
}

export const background = DEEPSLATE;

const ASSETS = import.meta.glob("../../assets/released/*", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;
const assetUrl = (name: string) => findAsset(ASSETS, name);

export default function Released() {
  const games = releasedData.games as unknown as Game[];
  const [active, setActive] = useState<number | null>(null);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => {
    videos.current.forEach((v, i) => {
      if (!v) return;
      if (i === active) {
        v.play().catch(() => {});
      } else {
        v.pause();
        v.currentTime = 0;
      }
    });
  }, [active]);

  return (
    <Section id="released" pool={background} title="Games" className="released" ore={releasedData.ore}>
      <div className="released__list" onMouseLeave={() => setActive(null)}>
        {games.map((game, i) => (
          <div
            className={`released__row pixel-frame${active === i ? " released__row--open" : ""}`}
            key={game.name}
            role="link"
            tabIndex={0}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            {...activationHandlers(() => goToPage(game.route), "link")}
          >
            <div className="released__media">
              {game.media.type === "video" ? (
                <video
                  ref={(el) => {
                    videos.current[i] = el;
                  }}
                  src={assetUrl(game.media.src)}
                  poster={game.media.thumbnail ? assetUrl(game.media.thumbnail) : undefined}
                  style={game.media.position ? { objectPosition: `center ${game.media.position}` } : undefined}
                  muted
                  playsInline
                  preload="metadata"
                />
              ) : (
                <img src={assetUrl(game.media.src)} alt={markdownToText(game.name)} />
              )}
            </div>
            <div className="released__overlay">
              {game.logo ? (
                <img
                  className="released__logo"
                  src={assetUrl(game.logo)}
                  alt={markdownToText(game.name)}
                />
              ) : (
                <span className="released__name">
                  <CustomMarkdown text={game.name} resolveAsset={assetUrl} inline />
                </span>
              )}
              <p className="released__blurb">
                <CustomMarkdown text={game.description} resolveAsset={assetUrl} inline />
              </p>
            </div>
          </div>
        ))}
      </div>
    </Section>
  );
}
