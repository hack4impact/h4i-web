import { AtSign, CodeXml, Globe, Mail, type LucideIcon } from "lucide-react";

// Lucide has no brand logos, so LinkedIn is a plain "in" mark.
export function LinkedInMark() {
  return (
    <span
      aria-hidden="true"
      className="flex h-16 w-16 items-center justify-center rounded-[3px] bg-current text-[11px] leading-none font-[700]"
    >
      <span className="text-x-card">in</span>
    </span>
  );
}

type Contact = {
  contactEmail?: string | null;
  linkedInUrl?: string | null;
  githubUrl?: string | null;
  websiteUrl?: string | null;
  instagramUrl?: string | null;
};

const host = (url: string) => {
  try {
    const parsed = new URL(url);
    return `${parsed.host.replace(/^www\./, "")}${parsed.pathname.replace(/\/+$/, "")}`;
  } catch {
    return url;
  }
};

// A person's contact links as outlined buttons, in a fixed order.
export function ContactLinks({ profile }: { profile: Contact }) {
  const links: {
    href: string;
    label: string;
    detail: string;
    icon: LucideIcon | "linkedin";
  }[] = [];
  if (profile.contactEmail)
    links.push({
      href: `mailto:${profile.contactEmail}`,
      label: "Email",
      detail: profile.contactEmail,
      icon: Mail,
    });
  if (profile.linkedInUrl)
    links.push({
      href: profile.linkedInUrl,
      label: "LinkedIn",
      detail: host(profile.linkedInUrl),
      icon: "linkedin",
    });
  if (profile.githubUrl)
    links.push({
      href: profile.githubUrl,
      label: "GitHub",
      detail: host(profile.githubUrl),
      icon: CodeXml,
    });
  if (profile.websiteUrl)
    links.push({
      href: profile.websiteUrl,
      label: "Website",
      detail: host(profile.websiteUrl),
      icon: Globe,
    });
  if (profile.instagramUrl)
    links.push({
      href: profile.instagramUrl,
      label: "Instagram",
      detail: host(profile.instagramUrl),
      icon: AtSign,
    });
  if (links.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-8">
      {links.map(({ href, label, detail, icon: Icon }) => (
        <li key={label}>
          <a
            href={href}
            title={detail}
            {...(href.startsWith("mailto:")
              ? {}
              : { target: "_blank", rel: "noopener noreferrer" })}
            className="btn btn-x btn-x-outline text-x-navy h-36 gap-8 px-12 text-[13px]"
          >
            {Icon === "linkedin" ? (
              <LinkedInMark />
            ) : (
              <Icon size={15} aria-hidden="true" />
            )}
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}
