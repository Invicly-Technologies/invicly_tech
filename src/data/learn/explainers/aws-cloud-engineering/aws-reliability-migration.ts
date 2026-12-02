import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "aws-reliability-migration/aws-workload-dr": {
    summary:
      "Disaster recovery (DR) is your plan for getting a workload back after a big failure, such as a lost Region, deleted data or a bad deploy that corrupts records. You choose a pattern from two numbers: how much data you can lose (RPO) and how long you can be down (RTO). Faster recovery costs more, and no plan counts until you have tested it.",
    analogy:
      "Backup and restore is a spare key at a friend's house; multi-site is living in two houses at once.",
    visuals: [
      {
        type: "compare",
        title: "Four recovery patterns",
        columns: [
          { title: "Backup and restore", points: ["RPO and RTO in hours", "Only backups in the second Region", "Lowest standing cost", "Rebuild everything with IaC"] },
          { title: "Pilot light or warm standby", points: ["RTO tens of minutes or minutes", "Data replicated continuously", "Pilot light: compute off; warm: small copy running", "Scale up during failover"] },
          { title: "Multi-site active/active", points: ["RTO near zero", "Full capacity in two or more Regions", "Highest cost and complexity", "Needs multi-Region data design"] },
        ],
      },
    ],
    keyPoints: [
      "RPO is the maximum acceptable data loss, measured in time; RTO is the maximum acceptable downtime.",
      "Set RPO and RTO from business impact first, then pick the cheapest pattern that meets them.",
      "Replication protects against losing a Region, not against deletion or corruption; you still need point-in-time backups.",
      "A recovery test produces evidence: measured RPO, measured RTO, and the steps that went wrong.",
    ],
    terms: [
      { term: "RPO", meaning: "Recovery point objective: how far back in time you may lose data." },
      { term: "RTO", meaning: "Recovery time objective: how long until the service works again." },
      { term: "AWS Backup", meaning: "A managed service for scheduled backups, retention and cross-Region copies." },
      { term: "Point-in-time recovery", meaning: "Restoring a database to any second within a retention window." },
      { term: "Failover", meaning: "Switching traffic from the failed site to the recovery site." },
      { term: "Game day", meaning: "A planned exercise where the team practises a failure and recovery." },
    ],
    pitfalls: [
      "Backing up data but not the IaC, secrets and DNS changes needed to run it elsewhere.",
      "Assuming a restore works because the backup job succeeded.",
      "Choosing multi-site for a workload whose business impact only justifies backup and restore.",
    ],
    check: [
      { q: "Your RPO is 15 minutes and you back up once a day. Is that enough?", a: "No. A daily backup can lose up to 24 hours of data; you need continuous backups or replication." },
      { q: "Why does cross-Region replication not protect you from a bad script that deletes rows?", a: "The deletes are replicated too; you need point-in-time backups to go back before the mistake." },
      { q: "Which pattern keeps a smaller running copy of the full stack in the recovery Region?", a: "Warm standby." },
    ],
  },

  "aws-reliability-migration/aws-migration-paths": {
    summary:
      "A migration moves existing servers, databases and files into AWS in planned waves rather than all at once. AWS Application Migration Service rehosts servers, AWS Database Migration Service moves database data while the source keeps running, and DataSync copies file shares and object data. Each wave ends with validation and a cutover that has a rollback plan.",
    analogy:
      "Moving house room by room, checking each room works in the new place before you hand back the keys to the old one.",
    visuals: [
      {
        type: "flow",
        title: "A staged migration",
        steps: [
          { label: "Discover", detail: "Inventory servers, databases, file shares, dependencies" },
          { label: "Plan waves", detail: "Group by application; pick a strategy per app" },
          { label: "Replicate", detail: "MGN for servers, DMS for data, DataSync for files" },
          { label: "Test", detail: "Launch test copies and validate" },
          { label: "Cut over", detail: "Final sync, switch DNS, smoke test" },
          { label: "Decommission", detail: "Keep rollback window, then retire the source" },
        ],
      },
    ],
    keyPoints: [
      "Choose a strategy per application: retire, retain, rehost, relocate, replatform, repurchase or refactor.",
      "Group servers that talk to each other into the same wave to avoid slow cross-site calls.",
      "Replicate continuously so the final cutover only moves the last few changes.",
      "Every cutover has go and no-go checks and a tested way back to the source.",
      "AWS Migration Hub closed to new customers on 7 November 2025; AWS points new customers to AWS Transform.",
    ],
    terms: [
      { term: "Rehost", meaning: "Lift and shift: move a server as it is onto EC2." },
      { term: "Replatform", meaning: "Small changes for a managed service, such as moving a database to Amazon RDS." },
      { term: "Wave", meaning: "A group of applications migrated together." },
      { term: "CDC", meaning: "Change data capture: copying ongoing changes after the initial full load." },
      { term: "Cutover", meaning: "The moment users switch from the source to the new system." },
    ],
    pitfalls: [
      "Migrating a server without its hidden dependencies, such as a nightly job on another host.",
      "Forgetting to lower DNS TTLs days before cutover, so the switch takes hours to spread.",
      "Turning off the source on cutover day, leaving no way back.",
    ],
    check: [
      { q: "Which service would you use to move an on-premises PostgreSQL database while it stays online?", a: "AWS DMS with a full load and change data capture task." },
      { q: "Which service copies a large NFS file share to Amazon S3 or EFS?", a: "AWS DataSync, using an agent near the source." },
      { q: "Why migrate in waves?", a: "Smaller changes are easier to test and roll back, and the team learns before moving critical systems." },
    ],
  },

  "aws-reliability-migration/aws-well-architected-operations": {
    summary:
      "A Well-Architected review is a structured conversation about a workload against AWS best practices in six pillars. You answer questions honestly, record high and medium risks, and turn them into a short, prioritised improvement backlog. The free AWS Well-Architected Tool in the console keeps the answers, risks and milestones in one place.",
    analogy:
      "It is a regular health check-up for a system: a list of questions, a few findings and a plan, not a pass or fail exam.",
    visuals: [
      {
        type: "tree",
        title: "The six pillars",
        root: "Well-Architected Framework",
        children: [
          { label: "Operational excellence", children: ["Runbooks", "Observability", "Small, reversible changes"] },
          { label: "Security", children: ["Identity", "Detection", "Data protection"] },
          { label: "Reliability", children: ["Recovery", "Quotas", "Change management"] },
          { label: "Performance efficiency", children: ["Right resource type", "Measure and review"] },
          { label: "Cost optimisation", children: ["Spend awareness", "Remove waste"] },
          { label: "Sustainability", children: ["Use less", "Efficient hardware and regions"] },
        ],
      },
      {
        type: "cycle",
        title: "The review loop",
        steps: [
          { label: "Define workload", detail: "Scope, owner, Regions" },
          { label: "Answer questions", detail: "Per pillar, with the team" },
          { label: "Record risks", detail: "High and medium risk issues" },
          { label: "Prioritise backlog", detail: "Impact, effort, owner" },
          { label: "Save milestone", detail: "Compare at the next review" },
        ],
      },
    ],
    keyPoints: [
      "The six pillars are operational excellence, security, reliability, performance efficiency, cost optimisation and sustainability.",
      "Reviews are blameless and collaborative; the goal is to find risks, not to grade people.",
      "The Well-Architected Tool is free and marks answers as high risk (HRI) or medium risk (MRI).",
      "Lenses add questions for specific workloads, such as the Serverless Lens.",
      "Save a milestone after each review so you can show progress over time.",
    ],
    terms: [
      { term: "Pillar", meaning: "One of the six areas the framework uses to organise best practices." },
      { term: "HRI", meaning: "High risk issue: a gap likely to cause serious harm to the business." },
      { term: "MRI", meaning: "Medium risk issue: a gap worth fixing but less urgent." },
      { term: "Lens", meaning: "An extra set of questions for a workload type or industry." },
      { term: "Milestone", meaning: "A saved snapshot of a workload's review at one point in time." },
    ],
    pitfalls: [
      "Answering what the team intends to do instead of what is true today.",
      "Producing a list of 60 risks with no owners or order, so nothing gets fixed.",
      "Reviewing once and never again; architectures and risks change.",
    ],
    check: [
      { q: "Name the six Well-Architected pillars.", a: "Operational excellence, security, reliability, performance efficiency, cost optimisation and sustainability." },
      { q: "What does saving a milestone give you?", a: "A fixed record of answers and risks that you can compare with later reviews." },
    ],
  },
};

export default explainers;
