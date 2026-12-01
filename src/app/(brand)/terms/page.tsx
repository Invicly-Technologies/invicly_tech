import type { Metadata } from "next";
import { getVisibleProducts, listNames } from "@/lib/product-visibility";
import Link from "next/link";
import { site } from "@/data/site";
import { siteOg } from "@/lib/seo";
import { LegalPage } from "@/components/brand/LegalPage";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "The terms for using invicly.com, Invicly Learn and the Invicly blog.",
  alternates: { canonical: "/terms/" },
  openGraph: siteOg("/terms/"),
};

const mail = <a href={`mailto:${site.email}`}>{site.email}</a>;

export default async function TermsPage() {
  const own = listNames(await getVisibleProducts());
  return (
    <LegalPage
      title="Terms of Use"
      updated="16 November 2026"
      intro={
        <p>
          These terms apply to invicly.com, including Invicly Learn and the blog, run by Invicly Technologies. By using the website you agree to them. Our
          products{own ? ` (${own})` : ""} and any client project we deliver are covered by their own terms or agreements.
        </p>
      }
      sections={[
        {
          id: "use",
          title: "Using the website",
          body: (
            <p>
              You may browse and read the website for personal or business use. Please do not misuse it: no attempts to break or overload it, gain access
              to other people&apos;s accounts, or send spam through the contact form.
            </p>
          ),
        },
        {
          id: "accounts",
          title: "Invicly Learn accounts",
          body: (
            <>
              <p>Invicly Learn is free. If you create an account:</p>
              <ul>
                <li>give accurate details and keep your password private;</li>
                <li>you are responsible for activity under your account;</li>
                <li>the plans, notes and links you add are yours, and we store them only to provide the service.</li>
              </ul>
              <p>We may suspend accounts that are used to abuse the service. You can ask us to delete your account at any time by emailing {mail}.</p>
            </>
          ),
        },
        {
          id: "content",
          title: "Content",
          body: (
            <p>
              Learning paths, articles, diagrams and other content on this website belong to Invicly Technologies unless stated otherwise. You are welcome
              to read them, share links to them and use what you learn. Please do not republish them in full without permission. Code examples in articles
              may be used in your own projects.
            </p>
          ),
        },
        {
          id: "accuracy",
          title: "Accuracy",
          body: (
            <p>
              We work to keep content accurate and up to date, but technology changes quickly. Content is provided for learning and general information
              and is not professional advice for your specific situation. Check official documentation before relying on it in production.
            </p>
          ),
        },
        {
          id: "links",
          title: "Links to other websites",
          body: <p>The website links to our product sites and to third-party documentation. We are not responsible for the content of third-party websites.</p>,
        },
        {
          id: "liability",
          title: "Availability and liability",
          body: (
            <p>
              The website and Invicly Learn are provided as they are, without guarantees that they will always be available or error-free. To the extent
              the law allows, Invicly Technologies is not liable for losses arising from use of the free website and its content.
            </p>
          ),
        },
        {
          id: "changes",
          title: "Changes and contact",
          body: (
            <p>
              We may update these terms; the date at the top shows the latest version. Read how we handle personal information in our{" "}
              <Link href="/privacy-policy/">Privacy Policy</Link>. Questions: {mail}.
            </p>
          ),
        },
      ]}
    />
  );
}
