import { Button } from "../../ui/button";
import { gameAsset } from "../../../lib/games";
import CustomMarkdown from "../../custom-markdown";
import McmetaImg from "../../ui/mcmeta-img";
import "./how-to-play.css";
import "./seasonal.css";

interface SeasonalUpdate {
  name: string;
  id?: string;
  logo: string;
  description: string;
  downloadSearch?: string;
  categories: { name: string; icon?: string; body: string }[];
}

export default function Seasonal({ slug, versionsId, onVersionSearch, updates = [] }: {
  slug: string;
  versionsId?: string;
  onVersionSearch: (query: string) => void;
  updates?: SeasonalUpdate[];
}) {
  const showVersions = (query: string) => {
    onVersionSearch(query);
    document.getElementById(versionsId ?? "")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="seasonal">
      {updates.map((update) => (
        <article id={update.id} className="seasonal__update" key={update.id ?? update.name}>
          <img className="seasonal__logo" src={gameAsset(slug, update.logo)} alt={update.name} />
          <CustomMarkdown className="htp__intro" text={update.description} slug={slug} />
          {update.downloadSearch && versionsId && (
            <Button className="seasonal__download" onClick={() => update.downloadSearch && showVersions(update.downloadSearch)}>
              Download {update.name}
            </Button>
          )}
          <div className="htp__body">
            {update.categories.map((category) => (
              <div className="htp__category" key={category.name}>
                <h3 className="htp__heading">
                  {category.icon && <McmetaImg className="htp__heading-icon" src={gameAsset(slug, category.icon)} alt="" />}
                  <CustomMarkdown text={category.name} slug={slug} inline />
                </h3>
                <CustomMarkdown text={category.body} slug={slug} />
              </div>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}
