import { Button } from "./ui/button";
import { goToPage } from "../lib/router";
import { DEEPSLATE, fieldStyle } from "./sections/section";
import "./ui/game-page.css";
import "./404.css";

export default function NotFound({ slug }: { slug: string }) {
  return (
    <main className="game-page not-found" style={fieldStyle(DEEPSLATE)}>
      <div className="not-found__heading">
        <p className="not-found__code">404</p>
        <h1 className="game-page__title">Chunk Not Found</h1>
      </div>
      <p className="game-page__soon">
        No page at <code>/{slug}</code>
      </p>
      <Button onClick={() => goToPage("/")}>
        Return Home
      </Button>
    </main>
  );
}
