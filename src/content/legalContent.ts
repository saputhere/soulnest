import { siteContent } from "./siteContent";

export const LEGAL_CONTACT_EMAIL = "soulnestlife@gmail.com";
export const LEGAL_OPERATOR = "Sapumal Wijesinghe, operating SoulNest from Sri Lanka";
export const LEGAL_UPDATED = "3 December 2026";

export interface LegalSection {
  readonly heading: string;
  readonly paragraphs: readonly string[];
}

export const PRIVACY_SECTIONS: readonly LegalSection[] = [
  {
    heading: "Who we are",
    paragraphs: [
      `${siteContent.brand.name} is run by ${LEGAL_OPERATOR}. You can contact us at ${LEGAL_CONTACT_EMAIL}.`,
      "This policy explains what personal information we collect, why, how we protect it, and the choices you have.",
    ],
  },
  {
    heading: "What we collect",
    paragraphs: [
      "Account details: your name, display name, email address, and a password stored only as a scrambled (hashed) value. If you sign in with Patreon, we receive your name, email address, and membership status from Patreon.",
      "Shipping details: your address and phone number, if you save them, plus any letters or gifts you plan to send.",
      "Community content: posts, comments, likes, profile photos, drawings, and private messages you choose to share.",
      "Pen pal details: if you connect with another member, you choose separately whether to share your phone number and address with them.",
      "Technical information: the IP address used for sign-in limits, and basic security logs. We don't use advertising trackers.",
    ],
  },
  {
    heading: "Why we use it",
    paragraphs: [
      "To create and run your account, send your monthly box and planned letters or gifts, show you your community, and keep the site secure.",
      "To send emails you asked for, such as verification and password reset emails, and optional notifications when people you follow post.",
    ],
  },
  {
    heading: "Payments",
    paragraphs: [
      "Subscriptions and payments are handled by Patreon. We never receive or store your card details. Patreon's own privacy policy applies to your payment information.",
    ],
  },
  {
    heading: "Who we share it with",
    paragraphs: [
      "We do not sell your personal information.",
      "We share information only with the services that run SoulNest: Vercel (hosting), Neon (database), Brevo (email delivery), and Patreon (membership). Each handles data under its own terms.",
      "Your shipping details are shared with the postal service only as needed to deliver your parcel.",
      "Phone numbers and addresses are visible to a pen pal only if you switch that on.",
    ],
  },
  {
    heading: "Who can see your information",
    paragraphs: [
      "Your shipping address and planned deliveries are visible only to you and the SoulNest team.",
      "Your posts appear publicly unless your account is private. Private accounts show posts only to approved followers.",
      "Display names, not your full name, appear in the community.",
    ],
  },
  {
    heading: "How long we keep it",
    paragraphs: [
      "We keep your account while it's active. When you delete your account, we delete your personal information within 30 days, except where we must keep records by law (for example, shipping records for a parcel we already posted).",
      "Email sending logs and security limits are kept only for as long as needed, then removed.",
    ],
  },
  {
    heading: "Security",
    paragraphs: [
      "We protect your information with encryption in transit (HTTPS), hashed passwords, server-side checks on every action, and limits on repeated sign-in attempts. No online service is perfectly secure, so please use a strong, unique password.",
    ],
  },
  {
    heading: "Your choices and rights",
    paragraphs: [
      `You can edit your details, change your privacy setting, turn off follower emails, and remove your saved address at any time. To ask for a copy of your data or to delete your account, email ${LEGAL_CONTACT_EMAIL}.`,
      "Depending on where you live, you may have additional rights. We'll respond to reasonable requests as quickly as we can.",
    ],
  },
  {
    heading: "Children",
    paragraphs: [
      "SoulNest is for adults. If you believe a child has given us personal information, contact us and we'll delete it.",
    ],
  },
  {
    heading: "Changes to this policy",
    paragraphs: [
      `If we change this policy, we'll update the date at the top and, for important changes, tell you by email or on the site. Last updated: ${LEGAL_UPDATED}.`,
    ],
  },
];

export const TERMS_SECTIONS: readonly LegalSection[] = [
  {
    heading: "About SoulNest",
    paragraphs: [
      `${siteContent.brand.name} is a membership that sends handmade items by post, and gives members a community, letters, planning, and small games. It is operated by ${LEGAL_OPERATOR}.`,
    ],
  },
  {
    heading: "Accounts",
    paragraphs: [
      "You must be an adult (18 or over) to use SoulNest. You're responsible for keeping your login secure and for everything that happens under your account.",
      "You must give accurate details, including a real email address and a correct shipping address.",
    ],
  },
  {
    heading: "Membership and payment",
    paragraphs: [
      `Membership costs ${siteContent.plan.priceLabel.split("·")[0].trim()} and is billed through Patreon. You can cancel at any time on Patreon. Your access to member features ends when your membership ends.`,
      "Patreon's terms and refund policy apply to payments. [Describe your refund approach here, e.g. no refunds after a box has been packed.]",
    ],
  },
  {
    heading: "Planning letters and gifts",
    paragraphs: [
      "You can plan letters and gifts for a chosen date. We need the lead time stated on the site (5 days for Sri Lanka, 18 days internationally) to prepare and post your parcel.",
      "Postal delays of a day or two can happen, and postal services outside our control may cause longer delays. We'll keep you informed when we know of a delay.",
      "You may cancel a planned item until it has been packed. Once packed, it can't be cancelled through the site.",
    ],
  },
  {
    heading: "Community rules",
    paragraphs: [
      "Be kind. Don't post content that is hateful, harassing, sexual, threatening, or that promotes self-harm or violence. Don't share other people's personal details, and don't ask for money or private information from other members.",
      "We may hide or remove content and suspend accounts that break these rules. You can report posts, and we review reports.",
      "SoulNest is not a crisis service. If you are in danger or thinking about harming yourself, contact local emergency services or a helpline.",
    ],
  },
  {
    heading: "Pen pals, messages, and sharing",
    paragraphs: [
      "Private messages and pen pal letters are between the people involved. Don't use them to harass or deceive anyone.",
      "Only share a phone number or address with someone you trust. You control what you share, and you can stop sharing at any time.",
    ],
  },
  {
    heading: "Content you share",
    paragraphs: [
      "You keep ownership of what you post, draw, or upload. By posting, you give SoulNest permission to display it on the site so others can see it, and to store it while your account is active.",
      "Only upload photos and drawings you have the right to share.",
    ],
  },
  {
    heading: "Games",
    paragraphs: [
      "The games are for relaxation and fun. They are not a test of intelligence or ability, and no result is a diagnosis or certificate of any kind.",
    ],
  },
  {
    heading: "Availability",
    paragraphs: [
      "We work hard to keep the site running, but it may be unavailable at times for maintenance or outside our control. Features may change over time.",
    ],
  },
  {
    heading: "Limits of liability",
    paragraphs: [
      "To the extent the law allows, SoulNest is not liable for indirect losses, or for delays caused by postal services or other parties outside our control. Nothing in these terms limits rights you have under law that cannot be excluded.",
    ],
  },
  {
    heading: "Ending your account",
    paragraphs: [
      `You can stop using SoulNest at any time and ask us to delete your account by emailing ${LEGAL_CONTACT_EMAIL}. We may end accounts that break these terms.`,
    ],
  },
  {
    heading: "Governing law",
    paragraphs: [
      "These terms are governed by the laws of Sri Lanka. [Confirm the appropriate jurisdiction and dispute process with legal advice.]",
    ],
  },
  {
    heading: "Changes to these terms",
    paragraphs: [
      `We may update these terms. The date at the top shows the latest version. Last updated: ${LEGAL_UPDATED}.`,
    ],
  },
];