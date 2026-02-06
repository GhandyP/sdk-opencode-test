import fs from "node:fs/promises";

export const readJson = async (filePath) => {
  const contents = await fs.readFile(filePath, "utf8");
  return JSON.parse(contents);
};

export const extractText = (parts) => {
  if (!Array.isArray(parts)) {
    return `No response parts returned. Raw: ${JSON.stringify(parts, null, 2)}`;
  }
  const text = parts
    .filter((part) => part.type === "text" || part.type === "reasoning")
    .map((part) => part.text)
    .join("\n")
    .trim();

  if (text) return text;
  return JSON.stringify(parts, null, 2);
};

export const extractJson = (text) => {
  const starts = [];
  for (let i = 0; i < text.length; i += 1) {
    if (text[i] === "{") starts.push(i);
  }

  for (const start of starts) {
    let depth = 0;
    let inString = false;
    let escaped = false;

    for (let i = start; i < text.length; i += 1) {
      const char = text[i];

      if (inString) {
        if (escaped) {
          escaped = false;
          continue;
        }
        if (char === "\\") {
          escaped = true;
          continue;
        }
        if (char === '"') {
          inString = false;
        }
        continue;
      }

      if (char === '"') {
        inString = true;
        continue;
      }

      if (char === "{") {
        depth += 1;
      } else if (char === "}") {
        depth -= 1;
        if (depth === 0) {
          try {
            return JSON.parse(text.slice(start, i + 1));
          } catch {
            break;
          }
        }
      }
    }
  }

  return undefined;
};
