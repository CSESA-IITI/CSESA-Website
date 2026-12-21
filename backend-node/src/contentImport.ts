import { key, parseCsv } from "./memberImport.js";
import { normalizeProfileImage } from "./profileImage.js";

const MAX_ROWS = 500;
const list = (value: string) =>
  value
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);

/** Reads the header row and resolves each field from any of its accepted spellings. */
function readSheet(
  text: string,
  fields: Record<string, string[]>,
  required: string[],
  noun: string,
) {
  const [headers, ...rows] = parseCsv(text);
  if (!headers) throw new Error("The CSV is empty.");
  const normalized = headers.map(key);
  if (new Set(normalized).size !== normalized.length)
    throw new Error("Duplicate column headers.");
  const columns: Record<string, number> = {};
  for (const [field, aliases] of Object.entries(fields))
    columns[field] = normalized.findIndex((h) => aliases.includes(h));
  for (const field of required)
    if (columns[field] < 0)
      throw new Error(`Missing required column: ${fields[field][0]}.`);
  if (!rows.length || rows.length > MAX_ROWS)
    throw new Error(`Import between 1 and ${MAX_ROWS} ${noun} at a time.`);
  return rows.map((cells, index) => ({
    row: index + 2,
    columnMismatch: cells.length !== headers.length,
    get: (field: string) =>
      columns[field] >= 0 ? cells[columns[field]] || "" : "",
  }));
}

/** Accepts http(s) links, adding https:// when the scheme is omitted. */
function webLink(value: string): string {
  if (!value) return "";
  try {
    const url = new URL(
      /^https?:\/\//i.test(value) ? value : `https://${value}`,
    );
    if (
      !["http:", "https:"].includes(url.protocol) ||
      !url.hostname.includes(".") ||
      url.username ||
      url.password ||
      /\s/.test(value)
    )
      return "";
    return url.href;
  } catch {
    return "";
  }
}

export const PROJECT_COLUMNS: Record<string, string[]> = {
  name: ["name", "project name", "title", "project title", "project"],
  description: ["description", "project description", "about", "details"],
  tech_stack: ["tech stack", "techstack", "technologies", "tech", "stack"],
  domains: ["domains", "domain", "project domains", "categories", "category"],
  github_link: [
    "github link",
    "github",
    "github url",
    "repository",
    "repo",
    "repo link",
    "source code",
  ],
  deployment_link: [
    "deployment link",
    "deployment",
    "live link",
    "live url",
    "demo",
    "demo link",
    "website",
    "url",
  ],
  team_members: [
    "team members",
    "team member emails",
    "contributors",
    "members",
    "team",
  ],
};

export function prepareProjectImport(text: string) {
  const rows = readSheet(
    text,
    PROJECT_COLUMNS,
    ["name", "description", "tech_stack"],
    "projects",
  );
  return rows.map(({ row, columnMismatch, get }) => {
    const errors: string[] = [];
    const warnings: string[] = [];
    const name = get("name");
    const description = get("description");
    const techStack = list(get("tech_stack")).join(", ");
    if (columnMismatch) errors.push("Column count does not match header.");
    if (!name || name.length > 200)
      errors.push("Name is required and must be at most 200 characters.");
    if (!description) errors.push("Description is required.");
    if (!techStack || techStack.length > 500)
      errors.push("Tech stack is required and must be at most 500 characters.");
    const domains = [...new Set(list(get("domains")))];
    if (domains.some((d) => d.length > 100))
      errors.push("Domain names must be at most 100 characters.");
    if (!domains.length) {
      domains.push("General");
      warnings.push("No domain given: assigned to General.");
    }
    const rawGithub = get("github_link");
    const rawDeployment = get("deployment_link");
    const githubLink = webLink(rawGithub);
    const deploymentLink = webLink(rawDeployment);
    if (rawGithub && !githubLink)
      warnings.push("Unrecognized GitHub link left blank.");
    if (rawDeployment && !deploymentLink)
      warnings.push("Unrecognized deployment link left blank.");
    if (githubLink.length > 2048 || deploymentLink.length > 2048)
      errors.push("Link is too long.");
    const memberEmails = [
      ...new Set(list(get("team_members")).map((e) => e.toLowerCase())),
    ];
    const invalidEmails = memberEmails.filter(
      (e) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e),
    );
    if (invalidEmails.length)
      warnings.push(
        `Ignored team members that are not email addresses: ${invalidEmails.join(", ")}.`,
      );
    return {
      row,
      name,
      errors,
      warnings,
      description,
      techStack,
      domains,
      githubLink: githubLink || null,
      deploymentLink: deploymentLink || null,
      memberEmails: memberEmails.filter((e) => !invalidEmails.includes(e)),
    };
  });
}

export const EVENT_COLUMNS: Record<string, string[]> = {
  title: ["title", "event title", "name", "event name", "event"],
  description: ["description", "event description", "about", "details"],
  date: ["date", "event date", "date (dd/mm/yyyy)", "date (yyyy mm dd)"],
  time: ["time", "event time", "start time", "time (24h)"],
  location: ["location", "venue", "place"],
  image: [
    "image",
    "image url",
    "poster",
    "poster url",
    "photo",
    "banner",
    "cover image",
  ],
};

/**
 * Accepts YYYY-MM-DD (ISO) or DD/MM/YYYY (day first, also with - or .),
 * optionally followed by a time when no separate Time column is used.
 */
export function parseEventDate(value: string) {
  const [datePart, ...rest] = value.trim().split(/\s+|T/);
  let y: number, m: number, d: number;
  let match = datePart.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (match) [y, m, d] = [+match[1], +match[2], +match[3]];
  else if ((match = datePart.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/)))
    [d, m, y] = [+match[1], +match[2], +match[3]];
  else return null;
  const check = new Date(Date.UTC(y, m - 1, d));
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  )
    return null;
  return { y, m, d, time: rest.join(" ") };
}

/** Accepts 24-hour (18:30) or 12-hour (6:30 PM, 6 pm) times. */
export function parseEventTime(value: string) {
  const match = value
    .trim()
    .match(/^(\d{1,2})(?:[:.](\d{2}))?(?::\d{2})?\s*([ap]\.?m\.?)?$/i);
  if (!match) return null;
  let hours = +match[1];
  const minutes = match[2] ? +match[2] : 0;
  const meridiem = match[3]?.[0].toLowerCase();
  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    hours = (hours % 12) + (meridiem === "p" ? 12 : 0);
  } else if (!match[2]) return null;
  if (hours > 23 || minutes > 59) return null;
  return { hours, minutes };
}

/** Minutes east of UTC for dates in the sheet; defaults to IST (+05:30). */
function importOffsetMinutes() {
  const match = (process.env.EVENT_IMPORT_UTC_OFFSET || "+05:30").match(
    /^([+-])(\d{2}):?(\d{2})$/,
  );
  if (!match) return 330;
  return (match[1] === "-" ? -1 : 1) * (+match[2] * 60 + +match[3]);
}

export function prepareEventImport(text: string) {
  const rows = readSheet(
    text,
    EVENT_COLUMNS,
    ["title", "description", "date", "location"],
    "events",
  );
  const offset = importOffsetMinutes();
  return rows.map(({ row, columnMismatch, get }) => {
    const errors: string[] = [];
    const warnings: string[] = [];
    const title = get("title");
    const description = get("description");
    const location = get("location");
    if (columnMismatch) errors.push("Column count does not match header.");
    if (!title || title.length > 200)
      errors.push("Title is required and must be at most 200 characters.");
    if (!description) errors.push("Description is required.");
    if (!location || location.length > 200)
      errors.push("Location is required and must be at most 200 characters.");
    let date: Date | null = null;
    const parsedDate = parseEventDate(get("date"));
    if (!parsedDate)
      errors.push(
        "Date must be YYYY-MM-DD (2025-03-05) or DD/MM/YYYY (05/03/2025).",
      );
    else {
      const rawTime = get("time") || parsedDate.time;
      const time = rawTime ? parseEventTime(rawTime) : { hours: 0, minutes: 0 };
      if (!time)
        errors.push("Time must be 24-hour (18:30) or 12-hour (6:30 PM).");
      else {
        if (!rawTime) warnings.push("No time given: set to 00:00.");
        date = new Date(
          Date.UTC(
            parsedDate.y,
            parsedDate.m - 1,
            parsedDate.d,
            time.hours,
            time.minutes,
          ) -
            offset * 60_000,
        );
      }
    }
    let imagePath: string | null = null;
    try {
      imagePath = normalizeProfileImage(get("image"));
    } catch (error) {
      warnings.push(`Image left blank: ${(error as Error).message}`);
    }
    return {
      row,
      title,
      errors,
      warnings,
      description,
      location,
      date,
      imagePath,
    };
  });
}
