import type { Metadata } from "next";
import { getVisibleProducts, listNames } from "@/lib/product-visibility";
import { site } from "@/data/site";
import { siteOg } from "@/lib/seo";
import { LegalPage } from "@/components/brand/LegalPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What information Invicly Technologies collects on invicly.com, Invicly Learn and the blog, why, and how to have it removed.",
  alternates: { canonical: "/privacy-policy/" },
  openGraph: siteOg("/privacy-policy/"),
};

const mail = <a href={`mailto:${site.email}`}>{site.email}</a>;

export default async function PrivacyPage() {
  const own = listNames(await getVisibleProducts());
  return (
    <LegalPage
      title="Privacy Policy"
      updated="16 November 2026"
      intro={
        <p>
          This policy covers invicly.com, including Invicly Learn and the blog. Our products{own ? ` (${own})` : ""} run on their own websites and
          have their own privacy policies. We collect as little as we can, we do not sell personal information, and we do not use advertising or analytics
          trackers on this website.
        </p>
      }
      sections={[
        {
          id: "contact",
          title: "When you contact us",
          body: (
            <>
              <p>When you send the contact form, we receive:</p>
              <ul>
                <li>your name, email address, company (if given), the service you chose and your message;</li>
                <li>the page you sent it from and the time;</li>
                <li>an approximate location (city and country) provided by our hosting provider.</li>
              </ul>
              <p>
                The enquiry is emailed to our inbox. We use it only to reply to you and to discuss your project. Your IP address is used briefly, in memory,
                to limit how many messages can be sent in a short time, and is not stored.
              </p>
            </>
          ),
        },
        {
          id: "learn",
          title: "Invicly Learn accounts",
          body: (
            <>
              <p>Browsing learning paths and articles does not need an account. If you create one, we store:</p>
              <ul>
                <li>your name, email address and time zone;</li>
                <li>your password, stored only as a one-way hash, never in readable form;</li>
                <li>your study plans, topics, links, notes, timers and study logs.</li>
              </ul>
              <p>
                We send emails only for account purposes, such as verification and password-reset codes. These codes expire after 15 minutes and are stored
                in hashed form.
              </p>
            </>
          ),
        },
        {
          id: "cookies",
          title: "Cookies and browser storage",
          body: (
            <>
              <p>
                If you sign in to Invicly Learn, we set one essential cookie (<code>il_session</code>) that keeps you signed in for up to 30 days. It is
                not used for tracking.
              </p>
              <p>
                Your browser also stores your light or dark theme choice and the topics you mark as learned on articles. This stays on your device and is
                not sent to us.
              </p>
            </>
          ),
        },
        {
          id: "providers",
          title: "Service providers",
          body: (
            <ul>
              <li>
                <strong>Vercel</strong> hosts the website and processes requests to it.
              </li>
              <li>
                <strong>Neon</strong> hosts the Invicly Learn database in the United States.
              </li>
              <li>
                <strong>Our email provider</strong> delivers contact enquiries and account emails.
              </li>
            </ul>
          ),
        },
        {
          id: "retention",
          title: "How long we keep information",
          body: (
            <p>
              Contact enquiries stay in our inbox for as long as needed to handle your request and any project that follows. Invicly Learn data is kept
              while your account exists, and you can ask us to delete it at any time.
            </p>
          ),
        },
        {
          id: "rights",
          title: "Your choices",
          body: (
            <p>
              You can ask to see, correct or delete the information we hold about you, including your Invicly Learn account, by emailing {mail}. We will
              respond within a reasonable time.
            </p>
          ),
        },
        {
          id: "changes",
          title: "Changes and contact",
          body: (
            <p>
              If we change this policy, we will update the date at the top of this page. Questions about privacy can be sent to {mail}.
            </p>
          ),
        },
      ]}
    />
  );
}
