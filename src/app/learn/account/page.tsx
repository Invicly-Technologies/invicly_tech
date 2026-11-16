import type { Metadata } from "next";
import { KeyRound, LogOut, UserRound } from "lucide-react";
import { requireUser } from "@/lib/learn/auth";
import { ForgotCurrentPassword, LogoutButton, NameForm, PasswordForm } from "@/components/learn/AccountForms";

export const metadata: Metadata = { title: "Account", robots: { index: false } };

function Section({ icon: Icon, title, sub, children }: { icon: typeof UserRound; title: string; sub: string; children: React.ReactNode }) {
  return (
    <section className="surface grid gap-6 rounded-2xl p-6 md:grid-cols-[240px_1fr] md:p-8">
      <div>
        <span className="grid size-10 place-items-center rounded-xl bg-blue/10 ring-1 ring-blue/25">
          <Icon size={19} className="text-blue-light" aria-hidden />
        </span>
        <h2 className="mt-4 text-lg font-bold">{title}</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{sub}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default async function AccountPage() {
  const user = await requireUser("/learn/account/");
  return (
    <div className="wrap py-8 md:py-12">
      <div className="mx-auto max-w-4xl">
      <div className="flex items-center gap-4">
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-blue/20 text-2xl font-bold text-blue-light" aria-hidden>
          {user.name.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h1 className="text-[28px] font-extrabold tracking-[-1px] md:text-[34px]">Your account</h1>
          <p className="truncate text-sm text-muted">{user.email}</p>
        </div>
      </div>

      <div className="mt-8 space-y-5">
        <Section icon={UserRound} title="Profile" sub="Your name appears in the header and on your dashboard.">
          <NameForm name={user.name} />
          <div className="mt-6 border-t border-fg/10 pt-5">
            <p className="lbl">Email</p>
            <p className="break-all text-[15px] text-fg">{user.email}</p>
            <p className="mt-1 text-xs text-quiet">Your sign-in email. It can&apos;t be changed here.</p>
          </div>
        </Section>

        <Section icon={KeyRound} title="Password" sub="Change it any time. You'll need your current password.">
          <PasswordForm />
          <div className="mt-6 border-t border-fg/10 pt-5">
            <h3 className="text-sm font-bold">Forgot your current password?</h3>
            <div className="mt-2">
              <ForgotCurrentPassword email={user.email} />
            </div>
          </div>
        </Section>

        <Section icon={LogOut} title="Sign out" sub="Log out of Invicly Learn on this device.">
          <LogoutButton />
        </Section>
      </div>
      </div>
    </div>
  );
}
