# Frontend design review

One published example represents each dynamic route. The public baseline uses the existing data at 375, 768, and 1440 CSS pixels. The admin findings cover the page templates and shared shell, with an authenticated browser sample on the Sports screen.

## Public pages

| Page | Design findings before the changes |
| --- | --- |
| `/` | The square-edged lead photo and dense metadata compete with the headline. The overlay has a fixed height budget for long titles. Header, lead grid, and footer use different horizontal gutters. |
| `/articles/[slug]` | Fixed cover heights crop the same image differently on phone and desktop. Tight English headline leading and a wide reading measure make long stories harder to read. |
| `/categories` | The directory cards and page intro have separate spacing and border treatments. |
| `/categories/[slug]` | The edge-to-edge lead tile and fixed-width list thumbnails are cramped on a narrow phone. |
| `/tag/[slug]` | The count sits like a second description. The empty section looks unfinished compared with other panels. |
| `/search` | The input and submit action compete with the title on narrow screens. Loading and result grids have different visual weight. |
| `/live` | The list starts without site navigation and uses a different heading and card treatment. |
| `/live/[slug]` | Bare colored rules leave posts looking detached. The update body uses prose utility classes without a matching typography stylesheet. |
| `/page/[slug]` | The page lacks site chrome. Its title renders close to body size and embedded content lacks a dependable reading layout. |
| `/about` | Its bilingual title area and document sections use a separate spacing and type scale. |
| `/galleries` | Covers rely on an overlaid caption and have no graceful visual fallback when an image fails. |
| `/galleries/[slug]` | Thumbnail spacing and cropping differ from the gallery index. The fullscreen viewer competes with sticky UI and puts controls close to the photo on phones. |
| `/reels` | Play affordance appears on hover only, and lower captions can lose contrast on bright footage. |
| `/reels/[slug]` | Local portrait footage shares a landscape stage with embeds, and the global media rule overrides the video's contain class. |
| `/sports` | The page-heading rhythm and tournament tabs vary from other utility pages. Match content needs clear separation at tablet widths. |
| `/finance` | Data panels need stronger separation from the title. Dense numeric columns are harder to scan. |
| `/share-market` | Refresh and status controls have a wider minimum footprint than the heading area can reliably accommodate. Numeric data needs consistent alignment. |
| `/rashifal` | Metadata and period controls carry similar visual weight. Compact zodiac labels fill the narrow tiles quickly. |
| `/patro` | The calendar toolbar is small and its horizontal tab overflow is difficult to discover. |
| `/patro/holidays` | Year selection and the holiday count feel detached from the list hierarchy. |
| `/patro/rashifal` | The small sign selectors and reading panel do not have a clear spacing relationship. |
| `/patro/forex` | Small table labels and variable-width numerals slow down comparison. |
| `/patro/gold-silver` | Rate cards lack the same panel and numeric hierarchy as the other finance tools. |
| `/patro/date-converter` | The month label in a three-column form is cramped on mobile. Each direction uses a different button and panel rhythm. |
| `/privacy-policy` | Narrower header gutters and plain body treatment make it feel separate from the other reading pages. |
| `/terms-of-service` | Headings and legal paragraphs need clearer separation and consistent line lengths. |
| `/cookie-policy` | Lists and headings blend together without a clear document surface. |
| `/profile` | Full-width account framing and dense metadata need the same card, column, and spacing rules as the site. The signed-out route leads to Login. |
| `/auth/login` | Fixed card padding and the compact logo make the form feel undersized and overly inset on phones. |
| `/auth/register` | The longer form inherits the same fixed padding. Its confirmation state looks like a separate template. |
| `/auth/forgot-password` | The logo, description and form are visually split into unrelated blocks. |
| `/auth/reset-password` | Its logo and form rhythm differ from the login and registration pattern. |
| Missing route and error states | The layered 404 digits overpower the main message. Error and recovery panels sit differently in the viewport. |

## Administration

| Page | Design findings before the changes |
| --- | --- |
| Dashboard | The title, metric cards and recent articles compete through similar contrast and spacing. |
| Articles | Compact filters and rows make the list hard to scan at narrow widths. |
| New article | Editor fields and sidebar settings feel like separate form systems. |
| Edit article | Metadata and action groups need a clear reading order when columns stack. |
| Categories | The form and category rows use different margins and surface treatments. |
| Tags | Bilingual headings and inline actions need consistent type and control heights. |
| Comments | Long comment text competes with status and moderation controls. |
| Media | Preview crops and narrow action areas make assets difficult to distinguish at smaller widths. |
| Ads | Creative previews, status and action columns use mixed sizing. |
| Sports | Toolbar buttons and match tables use different spacing and outlines. |
| Teams | Form and table styling do not match the rest of the sports screens. |
| Reels | Dense form sections and list actions need consistent panel edges. |
| Galleries | Media previews and row actions do not have the same sizing as Reels or Media. |
| Breaking news | The create form and list rows use dissimilar padding. |
| Analytics | Metric labels, graph sections and the data table have competing type scales. |
| Holidays | Dates and long holiday names need a stable table rhythm. |
| Gold & Silver | Numeric values and dates need alignment and tabular figures. |
| Forex | Daily table headings and numeric rates need a consistent visual hierarchy. |
| Rashifal | Long descriptions sit against cramped actions in the listing. |
| Panchang | Dense date inputs and table values need consistent control heights and row spacing. |
| Editorial Pages | Long form content and slugs make the editing and listing surfaces feel crowded. |
| Editorial Menus | Labels, paths and sort order need more visual separation. |
| Homepage Sections | Long titles, configuration fields and actions compete for the same space. |
| Live Blogs | Entry fields and nested post controls need stronger grouping. |
| Web Stories | Media fields and long URLs need safe wrapping in panels. |
| Bookmarks | The summary and records list lack a consistent hierarchy. |
| Quick Links | Preview, editor and ordering controls use inconsistent borders and gaps. |
| Newsletter | Filters, summary totals and subscriber rows need shared control and table styling. |
| Users | Role and account identifiers are difficult to scan in compact rows. |
| Settings | Section headings, logo preview and form controls have mixed spacing. |
| Audit Log | Long identifiers and timestamps push against neighboring columns. |

## Verification after the changes

- Chrome opened 33 route examples at 375, 768, and 1440 pixels. Each included a visible heading and returned the expected status. The checks found no page-level horizontal overflow, uncaught JavaScript exceptions, or broken images among completed images within the first viewport.
- The desktop axe scan found no violations in the selected WCAG 2 A, WCAG 2 AA, and WCAG 2.1 AA rules across the 33 examples. This was an automated scan of rendered default states.
- Browser checks passed for the desktop category links and More menu, language and theme switching, search, date conversion, the mobile menu and search, and the gallery viewer's keyboard controls.
- The local production build, ESLint, and 104 automated tests passed.
- The signed-out profile route led to the login page, and the admin route required sign-in. The admin templates received the shared design changes. The signed-in profile and all authenticated admin screens still need a browser pass on the updated build.
- Before and after screenshots were compared by eye at the three widths. The repository has no committed screenshot baseline for a pixel comparison.
