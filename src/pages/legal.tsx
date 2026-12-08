import { Link } from "react-router-dom";

const support = <a className="underline" href="mailto:hello@tulivu.app">hello@tulivu.app</a>;

export function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" otherPath="/terms" otherLabel="Terms of Service">
      <p>This policy explains how Tulivu handles personal data when you visit tulivu.app, use a Tulivu workspace, or connect an advertising account. Contact {support} about privacy or data requests.</p>
      <Section title="Data we process">
        We process account and workspace details, including your name, email, sign-in information, and notification preferences. We also process business information, campaign briefs, creatives, approvals and activity, support correspondence, and technical and security logs. When you sign in with Google, we receive information needed to identify your Google account and sign you in.
      </Section>
      <Section title="Connected advertising accounts">
        When you authorize an advertising provider, Tulivu uses the granted access to list and connect accounts, execute authorized campaign operations, and retrieve performance metrics. For Meta this can include encrypted access tokens, account identifiers, token validity information, a pseudonymous identifier for handling revocation and deletion, and advertising reports. Campaign records may include provider references. Users can disconnect Meta from workspace settings.
      </Section>
      <Section title="Why we use and share data">
        We use information to deliver and secure the service, run and monitor campaigns, provide support, and send communications according to your settings. We rely on providing the requested service, legitimate interests such as security and troubleshooting, consent where required, and legal obligations, as applicable. Service providers may process information for hosting, email, identity, and campaign preparation. Advertising providers receive the information needed for connected operations and apply their own policies to their services. Data may be processed outside Kenya, including in the United States. Applicable transfer safeguards apply.
      </Section>
      <Section title="Retention and security">
        We keep data for as long as needed to run the service, honour your instructions, meet legal obligations, and resolve billing, security or support matters. We use access controls and encryption for stored Meta connection tokens. Deleted records may remain in restricted backups until those backups expire.
      </Section>
      <Section title="Meta data deletion">
        You can request deletion through Meta’s app settings or contact {support}. Tulivu verifies requests from Meta and removes matched connection credentials. The confirmation link shows what was done and how to follow up, including when a legacy or business connection cannot be matched automatically. Tulivu workspace records and campaigns on Meta are handled separately. Include your confirmation code when contacting support and avoid sending passwords or access tokens.
      </Section>
      <Section title="Your choices and rights">
        You can manage optional messages in workspace settings. You can contact {support} to request access, correction, deletion, restriction or portability, to object to processing, or to withdraw consent where applicable. We may verify identity and authority before acting. You may also complain to Kenya’s <a className="underline" href="https://www.odpc.go.ke/file-a-complaint/">Office of the Data Protection Commissioner</a>.
      </Section>
    </LegalPage>
  );
}

export function TermsPage() {
  return (
    <LegalPage title="Terms of Service" otherPath="/privacy" otherLabel="Privacy Policy">
      <p>These terms govern your use of Tulivu, a service for creating, managing and monitoring advertising campaigns. By using a Tulivu workspace on behalf of a business, you confirm you have authority to act for that business.</p>
      <Section title="Your account and content">
        Keep your account secure and manage who can access your workspace. Only connect accounts and submit content you are authorized to use. You retain rights in your materials and authorize Tulivu to process and share them with service providers and ad platforms as needed to deliver the service.
      </Section>
      <Section title="Campaigns and spend">
        Tulivu can prepare creative and carry out campaign actions based on your settings, permissions and approvals. Review claims, creative, targeting, budgets and account permissions before authorizing spend. You are responsible for ad spend charged by providers and for complying with their advertising rules and applicable law. Provider reviews and account restrictions can affect delivery. Campaign results, sales and return on ad spend vary.
      </Section>
      <Section title="Disconnecting and stopping campaigns">
        You can disconnect provider access in workspace settings. Review and pause any active campaigns in the provider’s dashboard if necessary. Campaigns already published can continue running and incur charges until paused or ended on that platform.
      </Section>
      <Section title="Acceptable use and availability">
        Use Tulivu lawfully and respect privacy and intellectual property rights. We may restrict access to protect the service, prevent abuse or comply with law. Features may depend on provider availability and granted permissions. Applicable statutory rights remain in effect.
      </Section>
      <Section title="Contact">
        Send terms, account and support questions to {support}.
      </Section>
    </LegalPage>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="space-y-2"><h2 className="text-xl font-semibold text-forest">{title}</h2><p>{children}</p></section>;
}

function LegalPage({ title, otherPath, otherLabel, children }: { title: string; otherPath: string; otherLabel: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-3xl space-y-7 px-5 py-12 leading-relaxed text-forest sm:py-16">
      <nav aria-label="Legal navigation" className="flex gap-5 text-sm underline">
        <Link to="/">Tulivu</Link>
        <Link to={otherPath}>{otherLabel}</Link>
      </nav>
      <header>
        <h1 className="text-4xl font-semibold">{title}</h1>
        <p className="mt-2 text-sm text-muted">Effective 8 December 2026</p>
      </header>
      {children}
    </main>
  );
}
