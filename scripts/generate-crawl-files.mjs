import { readFileSync, writeFileSync } from "node:fs";
import { crawlContent } from "./crawl-content.mjs";

const navbar = JSON.parse(readFileSync("src/data/navbar/navbar.json", "utf8"));
const { sitemap, llms } = crawlContent(navbar);
writeFileSync("public/sitemap.xml", sitemap);
writeFileSync("public/llms.txt", llms);
