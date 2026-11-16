/**
 * Service-specific copy for /services/<slug>/ (redesign). Deliverables and technologies come from
 * src/data/services.ts; this file adds the problem, the approach and service-specific questions.
 * Everything here is new wording: see docs/redesign/new-copy.md.
 */
export type ServiceDetail = {
  problem: string;
  approach: string;
  faq: { q: string; a: string }[];
};

export const serviceDetails: Record<string, ServiceDetail> = {
  web: {
    problem: "A slow or hard-to-update website costs you enquiries. Visitors leave before it loads, it looks broken on phones, and every small change means waiting on someone.",
    approach: "We build with Next.js and React, so pages load fast and rank well. Forms, logins, payments and content editing are built in where you need them, and the site is set up so you can update it without us.",
    faq: [
      { q: "Can you redesign our existing website?", a: "Yes. We can rebuild it on a modern stack and keep your existing URLs so search rankings are not lost." },
      { q: "Will we be able to edit the content ourselves?", a: "Yes, if you need to. We can add a content editor for the pages and sections you change often." },
    ],
  },
  mobile: {
    problem: "People expect apps to open instantly, work with a weak connection and remind them at the right time. An app that does not will be uninstalled.",
    approach: "We build Android apps that work offline first and sync in the background, with notifications, widgets and share targets where they help. We handle the Google Play release, or a direct APK if you prefer.",
    faq: [
      { q: "Do you build for iOS?", a: "Our focus is Android. Tell us about your project and we will say honestly what fits." },
      { q: "Can the app work without internet?", a: "Yes. Offline-first with background sync is how we build by default." },
    ],
  },
  desktop: {
    problem: "Some work belongs on the desktop: tools that run all day, need keyboard shortcuts or must work offline. Web apps in a browser tab rarely feel right for that.",
    approach: "We build desktop software that fits each platform: tray icons, global shortcuts, clean installers for Windows 10 and 11, and .deb and .rpm packages for Linux, with offline mode and sync when online.",
    faq: [
      { q: "Which platforms do you support?", a: "Windows 10 and 11, and Linux distributions that use .deb or .rpm packages." },
      { q: "Can it share data with a web or mobile app?", a: "Yes. Desktop apps can sync with the same backend as your web and mobile apps." },
    ],
  },
  cloud: {
    problem: "Cloud bills grow quietly, nobody is sure what is running, and a migration feels too risky to start.",
    approach: "We set up, move and look after cloud accounts on Azure, AWS and Google Cloud. Migrations come with a rollback plan, and regular cost reviews, monitoring and alerts keep spending predictable.",
    faq: [
      { q: "Can you reduce our current cloud costs?", a: "A cost review is often the first step. We look at what is running, what it costs and what can be resized or removed." },
      { q: "What if a migration goes wrong?", a: "Every migration we plan has a rollback path, so you can return to the old setup if needed." },
    ],
  },
  servers: {
    problem: "A server that was set up in a hurry is hard to secure, hard to back up and hard to hand over to anyone else.",
    approach: "We set up Ubuntu and Debian servers properly: hardened, with Docker, a reverse proxy and SSL, databases and automated backups, and documented so the next person can take over.",
    faq: [
      { q: "Do you work with servers we already have?", a: "Yes. We can review, secure and tidy up existing servers as well as set up new ones." },
      { q: "Where do backups go?", a: "Automated backups go to a separate location, and we agree how often they run and how long they are kept." },
    ],
  },
  support: {
    problem: "Software needs care after launch. Without updates and monitoring, small problems turn into outages and security holes.",
    approach: "We fix bugs, apply security updates and watch uptime with alerts, on a monthly plan or on demand. You get a real person who answers.",
    faq: [
      { q: "Do you support software you did not build?", a: "Often, yes. We start by reviewing the code and setup so we know what we are taking on." },
      { q: "How is support billed?", a: "As a monthly plan with a set number of hours, or on demand for one-off fixes." },
    ],
  },
  consulting: {
    problem: "Technical decisions are expensive to undo. Picking the wrong tool, vendor or architecture can cost months.",
    approach: "We give straight advice before you spend: architecture and code reviews, tool and vendor selection, and technical roadmaps with estimates.",
    faq: [
      { q: "What does a consulting engagement look like?", a: "Usually a set number of hours: a review, a written summary and a call to go through the recommendations." },
      { q: "Will you push us to hire you for the build?", a: "No. The advice stands on its own. If building it yourself or buying a tool is the better choice, we will say so." },
    ],
  },
  automation: {
    problem: "Copying data between tools, chasing reports and re-typing the same information wastes hours every week and invites mistakes.",
    approach: "We connect the tools you already use with APIs and webhooks, automate workflows and scheduled reports, and build email, spreadsheet and document pipelines.",
    faq: [
      { q: "Which tools can you connect?", a: "Most tools with an API or webhooks. Tell us what you use and we will check what is possible." },
      { q: "What happens if an automation fails?", a: "Automations we build report failures, so a missed step is noticed and fixed rather than silently lost." },
    ],
  },
};
