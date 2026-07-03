import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");

const assetPaths = ["css", "icons", "images", "js", "style.css", "videos"];

function cleanDist() {
  fs.rmSync(dist, { recursive: true, force: true });
  fs.mkdirSync(dist, { recursive: true });
}

function copyAssets() {
  for (const assetPath of assetPaths) {
    const source = path.join(root, assetPath);
    const target = path.join(dist, assetPath);

    if (!fs.existsSync(source)) {
      continue;
    }

    fs.cpSync(source, target, { recursive: true });
  }
}

function replaceTokens(html, route) {
  return html
    .replaceAll("{{theme_url}}", "")
    .replaceAll("{{home_url}}", "/")
    .replaceAll("{{site_year}}", String(new Date().getFullYear()))
    .replaceAll("{{admin_post_url}}", "#")
    .replaceAll("{{current_url}}", route)
    .replaceAll("{{contact_form_nonce}}", "")
    .replaceAll("{{coworking_offer_nonce}}", "");
}

function section(slug, route) {
  const source = path.join(root, "html", `${slug}.html`);
  return replaceTokens(fs.readFileSync(source, "utf8"), route);
}

function withStaticForms(html) {
  return html.replace(/<form\b(?![^>]*\bdata-static-form\b)([^>]*)>/g, "<form$1 data-static-form>");
}

function documentShell({ title, pageStyle, body, route }) {
  const html = withStaticForms(body);

  return `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <link rel="icon" href="/images/branding/favicon-local.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&family=Inter:wght@400;500;600;700;800;900&family=Montserrat:wght@300;400;500;600;700;800;900&family=Nunito:ital,wght@0,300;0,400;0,600;0,700;0,800;0,900;1,400;1,600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/css/main.min.css">
  <link rel="stylesheet" href="/css/pages/${pageStyle}.min.css">
</head>
<body data-static-route="${route}">
${html}
<script src="/js/site.js" defer></script>
<script>
  document.addEventListener("submit", function (event) {
    if (!event.target.matches("[data-static-form]")) {
      return;
    }

    event.preventDefault();
    window.location.href = "mailto:enquiries@lambourne.house";
  });
</script>
</body>
</html>
`;
}

function homepage(route = "/") {
  const sections = [
    "shared/site-header",
    "pages/home/hero",
    "pages/home/welcome",
    "pages/home/media-grid",
    "pages/home/quote",
    "pages/home/process-steps",
    "pages/home/marquee-suites",
    "pages/home/quote-image",
    "pages/home/marquee-icons",
    "shared/site-footer",
  ];

  let body = '<div class="lh-homepage">';

  sections.forEach((slug, index) => {
    if (index === 1) {
      body += '<main class="lh-homepage__main">';
    }

    body += section(slug, route);

    if (slug === "pages/home/marquee-icons") {
      body += "</main>";
    }
  });

  body += section("shared/coworking-offer-popup", route);
  body += "</div>";

  return body;
}

function standardPage({ className, sectionSlug, route, includePopup = false }) {
  let body = `<div class="lh-homepage ${className}">`;
  body += section("shared/site-header", route);
  body += '<main class="lh-homepage__main">';
  body += section(sectionSlug, route);
  body += "</main>";
  body += section("shared/site-footer", route);

  if (includePopup) {
    body += section("shared/coworking-offer-popup", route);
  }

  body += "</div>";
  return body;
}

function homeAlt(route, slug, className) {
  return `<div class="lh-homepage ${className}">${section(slug, route)}</div>`;
}

function writePage(page) {
  const outputPath = path.join(dist, page.file);
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(
    outputPath,
    documentShell({
      title: page.title,
      pageStyle: page.pageStyle,
      body: page.render(page.route),
      route: page.route,
    })
  );
}

const pages = [
  {
    file: "index.html",
    route: "/",
    title: "Lambourne House",
    pageStyle: "home",
    render: homepage,
  },
  {
    file: "homepage-alt/index.html",
    route: "/homepage-alt/",
    title: "Lambourne House Alt",
    pageStyle: "home-alt",
    render: (route) => homeAlt(route, "pages/home/home-alt", "lh-homepage-alt"),
  },
  {
    file: "homepage-alt-2/index.html",
    route: "/homepage-alt-2/",
    title: "Lambourne House Alt 2",
    pageStyle: "home-alt-2",
    render: (route) => homeAlt(route, "pages/home/home-alt-2", "lh-homepage-alt lh-homepage-alt-2"),
  },
  {
    file: "about-us/index.html",
    route: "/about-us/",
    title: "About Us | Lambourne House",
    pageStyle: "about",
    render: (route) => standardPage({ className: "lh-about-page", sectionSlug: "pages/about/about-page", route }),
  },
  {
    file: "contact-us/index.html",
    route: "/contact-us/",
    title: "Contact Us | Lambourne House",
    pageStyle: "contact",
    render: (route) => standardPage({ className: "lh-contact-page", sectionSlug: "pages/contact/contact-page", route }),
  },
  {
    file: "our-team/index.html",
    route: "/our-team/",
    title: "Our Team | Lambourne House",
    pageStyle: "team",
    render: (route) => standardPage({ className: "lh-team-page", sectionSlug: "pages/team/team-page", route }),
  },
  {
    file: "team/index.html",
    route: "/team/",
    title: "Our Team | Lambourne House",
    pageStyle: "team",
    render: (route) => standardPage({ className: "lh-team-page", sectionSlug: "pages/team/team-page", route }),
  },
  {
    file: "news-events/index.html",
    route: "/news-events/",
    title: "News & Events | Lambourne House",
    pageStyle: "news-events",
    render: (route) => standardPage({ className: "lh-news-events-page", sectionSlug: "pages/news-events/news-events-page", route }),
  },
  {
    file: "our-process/index.html",
    route: "/our-process/",
    title: "Our Process | Lambourne House",
    pageStyle: "process",
    render: (route) => standardPage({ className: "lh-process-page", sectionSlug: "pages/process/process-page", route }),
  },
  {
    file: "process/index.html",
    route: "/process/",
    title: "Our Process | Lambourne House",
    pageStyle: "process",
    render: (route) => standardPage({ className: "lh-process-page", sectionSlug: "pages/process/process-page", route }),
  },
  {
    file: "coworking/index.html",
    route: "/coworking/",
    title: "Coworking | Lambourne House",
    pageStyle: "coworking",
    render: (route) => standardPage({ className: "lh-coworking-page", sectionSlug: "pages/coworking/coworking-page", route, includePopup: true }),
  },
  {
    file: "office-space/index.html",
    route: "/office-space/",
    title: "Office Space | Lambourne House",
    pageStyle: "office-space",
    render: (route) => standardPage({ className: "lh-office-page", sectionSlug: "pages/office-space/office-space-page", route, includePopup: true }),
  },
];

const rooms = [
  ["pearl-suite", "Pearl Suite"],
  ["harlech-suite", "Harlech Suite"],
  ["foundry-room", "Foundry Room"],
  ["murrayfield-room", "Murrayfield Room"],
  ["pods", "Pods"],
  ["portside", "Portside"],
];

for (const [slug, label] of rooms) {
  pages.push({
    file: `meeting-rooms/${slug}/index.html`,
    route: `/meeting-rooms/${slug}/`,
    title: `${label} | Lambourne House`,
    pageStyle: "meeting-room",
    render: (route) => standardPage({
      className: "lh-meeting-room-page",
      sectionSlug: `pages/rooms/${slug}`,
      route,
      includePopup: true,
    }),
  });

  pages.push({
    file: `${slug}/index.html`,
    route: `/${slug}/`,
    title: `${label} | Lambourne House`,
    pageStyle: "meeting-room",
    render: (route) => standardPage({
      className: "lh-meeting-room-page",
      sectionSlug: `pages/rooms/${slug}`,
      route,
      includePopup: true,
    }),
  });
}

cleanDist();
copyAssets();
pages.forEach(writePage);

console.log(`Built ${pages.length} static pages in ${path.relative(root, dist)}`);
