export function setMeta(html, key, value, attribute = "property") {
  return html.replace(
    new RegExp(`(<meta\\s+${attribute}="${key}"\\s+content=")[^"]*(")`),
    `$1${value}$2`,
  );
}
