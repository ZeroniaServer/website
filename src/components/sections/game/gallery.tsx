import { useState } from "react";
import { gameAsset } from "../../../lib/games";
import Modal from "../../ui/modal";
import CustomMarkdown, { markdownToText } from "../../custom-markdown";
import { frameStyle } from "../frame";
import McmetaImg from "../../mcmeta-img";
import "./gallery.css";

interface GalleryImage {
  src: string;
  caption?: string;
}

export default function Gallery({ slug, images = [] }: { slug: string; images?: GalleryImage[] }) {
  const [active, setActive] = useState<GalleryImage | null>(null);

  if (images.length === 0) return null;
  return (
    <div className="gallery">
      {images.map((img, i) => {
        const url = img.src ? gameAsset(slug, img.src) : "";
        return (
          <figure key={i} className="gallery__item pixel-frame" style={frameStyle()}>
            <button
              className="gallery__media"
              onClick={() => url && setActive(img)}
              aria-label={img.caption ? `Open ${markdownToText(img.caption)}` : "Open image"}
            >
              {url && (
                <McmetaImg src={url} alt={markdownToText(img.caption || "")} loading="lazy" />
              )}
            </button>
            {img.caption && (
              <figcaption className="gallery__caption">
                <CustomMarkdown text={img.caption} slug={slug} inline />
              </figcaption>
            )}
          </figure>
        );
      })}
      <Modal
        open={!!active}
        variant="wide"
        label="Image gallery"
        panelClassName="gallery__modal-panel"
        onClose={() => setActive(null)}
      >
        {active && (
          <>
            <McmetaImg
              src={gameAsset(slug, active.src)}
              alt={markdownToText(active.caption || "")}
            />
            {active.caption && (
              <p className="gallery__modal-caption">
                <CustomMarkdown text={active.caption} slug={slug} inline />
              </p>
            )}
          </>
        )}
      </Modal>
    </div>
  );
}
