import { findAsset } from "../lib/assets";
import { useEffect, useRef } from "react";
import navData from "../data/navbar/navbar.json";
import footerData from "../data/footer/footer.json";
import {
  type DropdownSection,
  type NavButton,
  ROWS,
  TEX,
  VARIANT_NAME,
  follow,
  makeTexture,
  surfaceTexture,
} from "./navbar";
import { type Pool, POOLS, WAVE_SHADES, noise, paintWaterColumn, seamTexture, waveOffset } from "../lib/pixel-texture";
import { ButtonLink } from "./ui/button";
import { buttonStyle } from "../lib/button-style";
import "./footer.css";

interface Social {
  name: string;
  icon: string;
  color: string;
  white: boolean;
  url: string;
}

const buttons = navData.buttons as NavButton[];
const dropdown = navData.dropdown as DropdownSection[];
const socials = footerData.socials as Social[];

const BODY_POOL: Record<string, Pool> = {
  grass: POOLS.stone,
  snow: POOLS.ice,
  sand: POOLS.sand,
  jungle: POOLS.nightMud,
  purple: POOLS.purple_dark,
};
const SEAM: Record<string, [Pool, Pool]> = {
  grass: [POOLS.dirt, POOLS.stone],
  snow: [POOLS.ice, POOLS.snow],
  sand: [POOLS.sand, POOLS.sand],
  jungle: [POOLS.jungleDirt, POOLS.nightMud],
  purple: [POOLS.purple_dark, POOLS.purple],
};
const IS_WATER = VARIANT_NAME === "sand";
const DARK_TEXT = VARIANT_NAME === "snow";
const CELL = 8;

const W_AMP = 0.9;
const W_FREQ = 0.22;
const W_SPEED = 0.004;

const ICONS = import.meta.glob("../assets/socials/*.png", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;
const iconUrl = (name: string) => findAsset(ICONS, name);

function texStyle(pool: Pool) {
  return {
    backgroundColor: pool[0].color,
    backgroundImage: makeTexture(pool, CELL),
    backgroundSize: `${TEX * CELL}px ${TEX * CELL}px`,
  };
}

export default function Footer() {
  const bodyRef = useRef<HTMLDivElement>(null);
  const waterRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!IS_WATER) return;
    const body = bodyRef.current;
    const canvas = waterRef.current;
    const ctx = canvas?.getContext("2d");
    if (!body || !canvas || !ctx) return;
    let raf = 0;
    const t0 = performance.now();
    const draw = (now: number) => {
      const t = now - t0;
      const rect = body.getBoundingClientRect();
      const cols = Math.max(1, Math.ceil(rect.width / CELL));
      const rows = Math.max(1, Math.ceil(rect.height / CELL));
      if (canvas.width !== cols || canvas.height !== rows) {
        canvas.width = cols;
        canvas.height = rows;
      }
      ctx.clearRect(0, 0, cols, rows);
      const sandTop = rows * 0.05;
      for (let col = 0; col < cols; col++) {
        const s = sandTop + waveOffset(col, t, W_AMP, W_FREQ, W_SPEED);
        const foam = noise(col * 0.8, t * 0.0004, 97) > 0.62;
        paintWaterColumn(ctx, col, rows, s, WAVE_SHADES, foam);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  const className = [
    "footer",
    `footer--${VARIANT_NAME}`,
    DARK_TEXT && "footer--darktext",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <footer className={className} id="site-footer">
      <div
        className="footer__top"
        style={{
          height: `${ROWS * CELL}px`,
          backgroundImage: surfaceTexture(VARIANT_NAME, CELL),
          backgroundSize: `${TEX * CELL}px ${ROWS * CELL}px`,
        }}
      >
        <div className="footer__socials">
          {socials.map((s) => (
            <ButtonLink
              className="footer__social"
              key={s.name}
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={s.name}
              style={buttonStyle(s.color)}
            >
              <img
                src={iconUrl(s.icon)}
                alt={s.name}
                style={s.white ? { filter: "brightness(0) invert(1)" } : undefined}
              />
            </ButtonLink>
          ))}
        </div>
      </div>

      <div
        className="footer__seam"
        aria-hidden="true"
        style={{
          height: `${CELL}px`,
          backgroundImage: seamTexture(...(SEAM[VARIANT_NAME] ?? SEAM.grass), TEX, 51, 53, CELL),
          backgroundSize: `${TEX * CELL}px ${CELL}px`,
        }}
      />

      <div
        className="footer__body"
        ref={bodyRef}
        style={texStyle(BODY_POOL[VARIANT_NAME] ?? POOLS.stone)}
      >
        {IS_WATER && (
          <canvas className="footer__water" ref={waterRef} aria-hidden="true" />
        )}

        <div className="footer__columns">
          <div className="footer__column">
            <span className="footer__col-header">Links</span>
            {buttons.map((item) => (
              <button
                className="footer__link"
                key={item.name}
                onClick={() => follow(item)}
              >
                {item.name}
              </button>
            ))}
            <a className="footer__link" href="/roadmap/2027">
              Roadmap
            </a>
            <a className="footer__link" href="/packager">
              Packager
            </a>
          </div>

          {dropdown.map((section, i) => (
            <div className="footer__column" key={section.header ?? i}>
              {section.header && (
                <span className="footer__col-header">{section.header}</span>
              )}
              {section.items.map((sub) => (
                <button
                  className="footer__link"
                  key={sub.name}
                  onClick={() => follow(sub)}
                >
                  {sub.name}
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="footer__legal">
          <p>Copyright © Zeronia 2026. All rights reserved.</p>
          <p>
            Minecraft was created by Mojang. Zeronia is an official{" "}
            <a
              className="footer__legal-link"
              href="https://www.minecraft.net/en-us/article/realms-page-content-creator"
              target="_blank"
              rel="noopener noreferrer"
            >
              Minecraft Java Realms Content Creator
            </a>
            , but not endorsed by or affiliated with Mojang.
          </p>
        </div>
      </div>
    </footer>
  );
}
