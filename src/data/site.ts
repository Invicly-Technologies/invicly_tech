export const site = {
  name: "Invicly Technologies",
  shortName: "Invicly",
  tagline: "Think. Build. Invicly.",
  description:
    "Invicly Technologies is a product and services company. We build our own software products, and we build websites, apps and cloud setups for businesses.",
  url: "https://www.invicly.com",
  email: "inviclytech@gmail.com",
  replyTime: "Within one business day",
};

export const nav = [
  { href: "/", label: "Home" },
  { href: "/products/", label: "Products" },
  { href: "/services/", label: "Services" },
  { href: "/learn/", label: "Learn" },
  { href: "/about/", label: "About" },
  { href: "/contact/", label: "Contact" },
];

/** Add social profiles here. Only entries with a non-empty url are rendered. */
export const socials: { label: string; url: string }[] = [
  { label: "LinkedIn", url: "" },
  { label: "GitHub", url: "" },
  { label: "X", url: "" },
];

export const values = [
  { title: "Craftsmanship", body: "We sweat the details others skip." },
  { title: "Transparency", body: "Clear timelines, clear pricing, clear communication." },
  { title: "Ownership", body: "We treat every project like it is our own product." },
  { title: "Velocity", body: "We ship fast without cutting corners on quality." },
];

export const process = [
  {
    title: "Think",
    body: "We listen first. A short call to understand the problem, the users and what done looks like, then a clear scope and price.",
    about: "We start by understanding the problem. You get a clear scope, timeline and price before any work begins.",
  },
  {
    title: "Build",
    body: "Design and engineering in short cycles. You see working software early and often, not a big reveal at the end.",
    about: "Short cycles with working software you can try along the way. You talk directly to the engineers.",
  },
  {
    title: "Invicly",
    body: "We launch, host and support it. Invicly means we stay with the product after it ships.",
    about: "We launch, host and support what we build, and stay around after it ships.",
  },
];

export const marquee = [
  "WEBSITES",
  "ANDROID APPS",
  "WINDOWS APPS",
  "LINUX APPS",
  "CLOUD MANAGEMENT",
  "SERVERS",
  "SUPPORT",
  "CONSULTING",
];

/** Navigation for the redesigned (brand) pages. */
export const brandNav = [
  { href: "/", label: "Home" },
  { href: "/services/", label: "Services" },
  { href: "/products/", label: "Products" },
  // Shown only while at least one site is visible on /admin/work (see the (brand) layout).
  { href: "/work/", label: "Work" },
  { href: "/learn/", label: "Learn" },
  { href: "/blog/", label: "Insights" },
  { href: "/about/", label: "About" },
  { href: "/contact/", label: "Contact" },
];

/**
 * The eight services grouped into four capability areas (redesign).
 * `services` lists slugs from src/data/services.ts.
 */
export const capabilityGroups = [
  {
    key: "digital",
    name: "Digital Experiences",
    body: "Websites, web apps and Android apps that load fast, work offline where it matters and are pleasant to use every day.",
    services: ["web", "mobile"],
  },
  {
    key: "engineering",
    name: "Software Engineering",
    body: "Desktop software for Windows and Linux, and the ongoing engineering that keeps shipped software healthy.",
    services: ["desktop", "support"],
  },
  {
    key: "cloud",
    name: "Cloud & Infrastructure",
    body: "Cloud accounts and Linux servers set up properly: secured, monitored, backed up and with costs you can predict.",
    services: ["cloud", "servers"],
  },
  {
    key: "automation",
    name: "Technology & Automation",
    body: "Connect the tools you already use, remove repetitive work and get straight technical advice before you spend.",
    services: ["automation", "consulting"],
  },
] as const;
