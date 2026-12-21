![Project Picasso banner](./99_ASSETS/Project_Picasso_banner.jpg)

# Project Picasso: Custom Visualizations for Looker

A public, MIT-licensed collection of single-file JavaScript custom visualizations for Looker, built on Looker's [Custom Visualizations API v2](https://github.com/looker-open-source/custom_visualizations_v2/blob/master/docs/api_reference.md).

Each visualization keeps its HTML, CSS, and logic in one `.js` file with no separate build step. Fork the repository, inspect the code, and import it into a LookML project so every chart stays tied to your governed LookML semantic layer.

> **Disclaimer:** Project Picasso is an independently maintained community repository. It is **not** an official or supported Google Cloud or Looker product. Review the code and verify third-party licenses before rolling it out broadly.

- **Build your own:** [Create a custom visualization without development skills using Generative AI](https://discuss.google.dev/t/create-a-custom-visualization-without-development-skills-using-generative-ai/163652)
- **Request a visual:** [Visualization interest form](https://forms.gle/5XfUnQsxpyVnBbBo8)
- **Share feedback:** [Satisfaction survey](https://forms.gle/RNjQvsHpTsp9pUn38)

---

## Core Visuals at a Glance

The repository currently documents **6 core visualizations** (plus additional undocumented and experimental scripts listed below).

| Visualization | Manifest ID | File | External dependencies |
| --- | --- | --- | --- |
| [Treemap](#treemap) | `treemap_studio_viz` | `01_STUDIO_visuals/treemap.js` | None |
| [Bar Chart (Conditional Formatting)](#bar-chart-conditional-formatting) | `bar_chart_conditional_formatting_viz` | `01_STUDIO_visuals/bar_chart_conditional.js` | Highcharts 11.2.0 (loaded dynamically; commercial license applies) |
| [Scorecard with Sparkline](#scorecard-with-sparkline) | `scorecard_sparkline_viz` | `01_STUDIO_visuals/scorecard_sparkline.js` | None |
| [Advanced Modern Table](#advanced-modern-table) | `table_modern_viz` | `04_OTHER_visuals/table_modern_viz.js` | None |
| [3D Combo Map (Mapbox)](#3d-combo-map-mapbox) | `combo_map_3d` | `04_OTHER_visuals/map_combo_3d_mapbox.js` | Mapbox public token, Mapbox GL JS, deck.gl, TopoJSON, optional GeoJSON/icon URLs |
| [Single Value with Picture](#single-value-with-picture) | `single_value_picture_background` | `04_OTHER_visuals/single_value_picture.js` | None by default (supply your own image URLs) |

---

## Quick Start (Under 5 Minutes)

[![Watch the 60-second setup walkthrough](./99_ASSETS/setup_video_preview.jpg)](https://github.com/FPFletcher/looker-custom-visualizations-picasso-project/releases/download/media-v1/picasso_setup_walkthrough.mp4)

*Click the preview above to open or download the 1-minute silent setup video (`picasso_setup_walkthrough.mp4`, hosted on the `media-v1` release to keep LookML Git clones small).*

### Option 1: Import as a LookML project (recommended)

Importing your own fork lets your team audit, version, and pin the exact JavaScript rather than loading unversioned third-party scripts.

1. **Fork the repository** to your GitHub account (or mirror it to your private Git host). For a quick test, you can also clone the public repository directly from Looker.
2. **Turn Development Mode ON** in the bottom-left corner of Looker. (The **New LookML Project** button is hidden while in Production mode.)
3. **Create the project:** Open **Develop** > **Projects** > **New LookML Project**.
   - For a quick copy, pick **Clone Public Git Repository** and paste `https://github.com/FPFletcher/looker-custom-visualizations-picasso-project.git`.
   - For your own fork, pick **Blank Project**, click **Configure Git**, and connect via SSH or HTTPS.

   <details>
   <summary>SSH and HTTPS Git connection details</summary>

   - **SSH (recommended for private forks):** Copy Looker's public SSH key during Git setup, add it under your GitHub repo's **Settings** > **Deploy keys**, and enter:
     ```text
     git@github.com:YOUR-USERNAME/looker-custom-visualizations-picasso-project.git
     ```
   - **HTTPS:** Enter your repository URL and authenticate with a Personal Access Token if private:
     ```text
     https://github.com/YOUR-USERNAME/looker-custom-visualizations-picasso-project.git
     ```

   </details>

4. **Edit `manifest.lkml`:** Comment out any `visualization` block you do not want to expose using a leading `#`. Update `project_name` if you want it to match your LookML project name, and keep each block's `id` identical to the `id` inside its `.js` file.
5. **Commit and deploy to production:** Once deployed, enabled visuals appear in the visualization picker (and its `...` overflow menu) across Explores and dashboards.

### Option 2: Host a single visual on your own CDN

To expose one visual without a dedicated LookML project, host the reviewed `.js` file on your organization's CDN or storage bucket. Then open **Admin** > **Visualizations** > **Add Visualization**, enter the exact `id` from the table above, set a label, and paste your pinned HTTPS URL. Avoid registering unversioned third-party URLs in production Looker instances.

### Good to know before configuring

- **New Explore UI:** If the **Style** tab looks empty on a custom visualization in Looker's newer Explore experience, open the Explore gear menu and pick **Switch to classic Explore** to access all **Edit** tabs.
- **Edit-panel dividers:** Looker renders section divider headers in custom visualizations as blank white text boxes. Leave those inputs empty.
- **Drill menus vs. cross-filtering:** Looker's Custom Visualizations API supports one primary click interaction per visualization. You cannot enable both drill menus and cross-filtering on the same tile.

### Network allowlisting (restricted environments)

Four of the six core visuals run with zero external libraries. Only the visualizations below make outbound browser requests when used:

| Visualization | Domains | Notes |
| --- | --- | --- |
| Bar Chart (Conditional Formatting) | `cdnjs.cloudflare.com`, `cdn.jsdelivr.net`, `code.highcharts.com` | Tried in order only if `Highcharts` is not already loaded via `manifest.lkml` `dependencies`. |
| 3D Combo Map (Mapbox) | `api.mapbox.com`, `unpkg.com`, `cdn.jsdelivr.net`, `raw.githubusercontent.com`, `martinjc.github.io`, `img.icons8.com`, `wsrv.nl` | Region boundary and icon domains are only used when selecting built-in maps or icon presets. |
| 3D Combo Map (ArcGIS, extra) | `js.arcgis.com`, `static.arcgis.com`, `unpkg.com`, `cdn.jsdelivr.net`, `raw.githubusercontent.com`, `martinjc.github.io`, `img.icons8.com`, `wsrv.nl` | Requires an ArcGIS API key. |
| Single Value with Picture | Only the image URLs you configure | Built-in default uses an inline SVG badge with no network call. |

---

## Treemap

![Treemap preview](./99_ASSETS/STUDIO_treemap.gif)

`ID: treemap_studio_viz` | `File: 01_STUDIO_visuals/treemap.js` | `External libs: none` | `Click: drill-down or LookML drill menu` | [Download MP4](https://github.com/FPFletcher/looker-custom-visualizations-picasso-project/releases/download/media-v1/STUDIO_treemap.mp4)

Displays flat or nested hierarchical data as proportionally sized rectangles with breadcrumb drill-down, LookML drill-menu support at the leaf level, and automatic grouping of small slices into an `Others` tile.

- **Required fields:** 1 or more dimensions (ordered parent to child, such as Department, Category, Brand) and 1 measure (sorted descending).
- **Key settings:**
  - **Plot > Nested Layout (Group by 1st Dimension):** Enables parent group headers when 2 or more dimensions are selected.
  - **Plot > Enable Drill Down:** Drills into child dimensions with breadcrumbs. Turn off to open Looker's LookML drill menu directly on click.
  - **Plot > Group Small Items into 'Others':** Combines slices below `Others Threshold %` (0.1% to 10%) when more than 5 slices exist.
  - **Series > Use Gradient (Metric Color):** Colors tiles across a metric gradient instead of a categorical palette.
- **Watch-out:** Increase the Explore **Row Limit** above 500 when querying 2 or 3 dimensions so groups are not truncated. In nested layout, click a child tile (not the parent header bar) to drill down.

---

## Bar Chart (Conditional Formatting)

![Bar Chart Conditional Formatting preview](./99_ASSETS/STUDIO_bar_chart_conditional.gif)

`ID: bar_chart_conditional_formatting_viz` | `File: 01_STUDIO_visuals/bar_chart_conditional.js` | `External libs: Highcharts 11.2.0` | `Click: LookML drill menu` | [Download MP4](https://github.com/FPFletcher/looker-custom-visualizations-picasso-project/releases/download/media-v1/STUDIO_bar_chart_conditional.mp4)

Column, bar, area, or line chart supporting up to three priority-based conditional formatting rules, stacking modes, reference lines, and trend lines.

- **Required fields:** 1 dimension (for example a month dimension sorted ascending), at least 1 measure, and an optional pivot (for example Category).
- **Key settings:**
  - **Plot > Chart Type & Series Positioning:** Switch between Column, Bar, Area, or Line, and Grouped, Stacked, or Stacked Percentage.
  - **Plot > Enable Conditional Formatting:** Choose `First Measure`, `All Measures`, or `Stacked Measures`, then enable up to 3 rules (Rule 1 overrides Rule 2, which overrides Rule 3). Supported rule types: Greater Than, Less Than, Equal To, Between, Top N, Bottom N, and Color Gradient.
  - **Values > Show Total Labels (Stacked):** Prints combined totals above stacked bars.
  - **Y > Show Reference Line & Show Trend Line:** Adds custom, average, median, min, or max reference lines, plus linear or moving-average trend lines.
- **Watch-out:** `Series > Custom Series Labels` maps **positionally** across pivoted series. Leave it blank if dashboard filters can change which pivot columns return, or series labels will drift. Highcharts is not bundled in this repository; verify your [Highcharts license](https://www.highcharts.com/license) for commercial use, or pass a self-hosted copy in `manifest.lkml` `dependencies`.

---

## Scorecard with Sparkline

![Scorecard with Sparkline preview](./99_ASSETS/STUDIO_scorecard.gif)

`ID: scorecard_sparkline_viz` | `File: 01_STUDIO_visuals/scorecard_sparkline.js` | `External libs: none` | `Click: display only` | [Download MP4](https://github.com/FPFletcher/looker-custom-visualizations-picasso-project/releases/download/media-v1/STUDIO_scorecard.mp4)

Compact KPI card pairing one headline metric with an optional inline area or line sparkline.

- **Required fields:** 1 time dimension (sorted ascending) and 1 measure. Check Looker's **Totals** box in the Data bar when using `Use Totals`.
- **Key settings:**
  - **Plot > Calculation Mode:** Pick `Use Totals (Recommended)` for the full query total from Looker, or `Sum Visible Rows Only`.
  - **Plot > Title, Value Format & Decimal Places:** Customize the headline label, prefix/suffix, and number precision.
  - **Sparkline:** Toggle `Show Sparkline`, color, `Fill Under Sparkline`, `Fill Opacity`, `Line Width`, and `Sparkline Height (%)`.
  - **Formatting:** Set card background, border radius, and title/value colors.
- **Watch-out:** This visualization displays **one** primary measure (`measures[0]`) and its trend. It does not calculate a second-measure comparison or variance percentage. The sparkline always plots visible rows only.

---

## Advanced Modern Table

![Advanced Modern Table preview](./99_ASSETS/OTHER_table_modern_viz.gif)

`ID: table_modern_viz` | `File: 04_OTHER_visuals/table_modern_viz.js` | `External libs: none` | `Click: LookML drill menu` | [Download MP4](https://github.com/FPFletcher/looker-custom-visualizations-picasso-project/releases/download/media-v1/OTHER_table_modern_viz.mp4)

Dense reporting grid with expandable multi-level row hierarchies, client-side subtotals, grouped headers, sticky columns, live search, in-cell bars or heatmaps, period-over-period arrows, status chips, and client-side pagination.

- **Required fields:** 1 or more dimensions (such as Category, Department, Brand), 1 or more measures, and an optional pivot (such as Created Year).
- **Key settings:**
  - **Formatting > Table Theme:** Choose Custom, Google, Looker, Professional, Ocean, Forest, Red, Yellow, or Dark.
  - **Plot > Enable BO-Style Hierarchy:** List comma-separated dimensions in `Hierarchy Levels` using full `view_name.field_name` syntax (for example `products.category,products.department`).
  - **Plot > Subtotals, Row Totals & Pagination:** Toggle `Show Row Totals`, `Enable Standard Subtotals`, `Show Grand Total Row`, `Enable Pagination`, column/table filters, and `Column Grouping`.
  - **Series:** Configure cell bars, heatmaps (including hierarchy-sensitive peer scaling), `Comparison Mode` (metric vs. metric or period over period with offset `-1`), and `Data Chips` for status pills.
- **Watch-out:** Subtotals, pivot row totals, and grand totals are calculated client-side from the returned rows, so Looker's native **Totals**, **Subtotals**, and **Row Totals** checkboxes can stay off. Watch the row limit (up to 5,000 rows) on wide queries so client-side totals stay complete, and target columns with exact `view_name.field_name` names.

---

## 3D Combo Map (Mapbox)

![3D Combo Map preview](./99_ASSETS/OTHER_map_combo_3d_mapbox.gif)

`ID: combo_map_3d` | `File: 04_OTHER_visuals/map_combo_3d_mapbox.js` | `External libs: Mapbox GL JS, deck.gl, TopoJSON` | `Click: LookML drill menu` | [Download MP4](https://github.com/FPFletcher/looker-custom-visualizations-picasso-project/releases/download/media-v1/OTHER_map_combo_3d_mapbox.mp4)

Multi-layer geospatial visualization built on Mapbox GL JS and deck.gl that overlays up to four independent layers (choropleth, 3D columns, points, bubbles, icons, or heatmap) with pivot-aware tooltips and a Mapbox Static Images fallback for PDF export.

- **Required fields:** At least 1 region name dimension (such as Country or State) or location dimension, 1 or more measures, and an optional pivot.
- **Key settings:**
  - **Plot > Mapbox Token (Required):** Paste a Mapbox public access token (`pk.*`), then pick `Map Style`, initial center, zoom, and `3D Tilt (0-60)`.
  - **Plot > Region Map Source:** Choose a built-in map (World Countries, USA States, Europe Major Combined, France Regions, Germany States, UK Regions, Spain Communities) or `Custom URL` for your own GeoJSON/TopoJSON (sample region files are in `99_ASSETS/01_Maps/`).
  - **Layers > Layer 1..4:** Enable up to four layers, pick each `Layer N Type`, and enter **0-based** `Dimension Indices` and `Measure Indices` (for example `0` for the first dimension, not the field name).
- **Watch-out:** Requires WebGL in the viewer's browser. Always use a URL-restricted Mapbox **public** token (`pk.*`), never a secret token (`sk.*`), because Looker stores custom visualization options in plaintext. Because layers bind by 0-based column index, re-check indices whenever you add or remove query fields.

---

## Single Value with Picture

![Single Value with Picture preview](./99_ASSETS/OTHER_single_value_picture.gif)

`ID: single_value_picture_background` | `File: 04_OTHER_visuals/single_value_picture.js` | `External libs: none by default` | `Click: LookML drill menu` | [Download MP4](https://github.com/FPFletcher/looker-custom-visualizations-picasso-project/releases/download/media-v1/OTHER_single_value_picture.mp4)

Overlays a primary metric, a secondary metric, and an optional percentage ratio onto customizable background and foreground images.

- **Required fields:** 2 measures (first is primary, second is secondary), plus an optional 3rd measure when supplying a pre-calculated percentage. No dimensions required.
- **Key settings:**
  - **Plot:** Set `Background Image URL`, `Primary Image URL`, `Secondary Image URL`, opacity, sizes, and X/Y coordinates.
  - **Formatting:** Override primary and secondary labels, adjust text colors and font sizes, and pick `Percentage Calculation` (`Secondary / Primary` or `Use 3rd Measure`).
- **Watch-out:** When no foreground image URL is entered, the visual renders a built-in inline SVG badge with no external network call. Host your own images with cross-origin headers enabled if you export to PDF, and verify text contrast against busy backgrounds.

---

## Additional and Experimental Visuals

These scripts also live in the repository without full walkthrough cards yet. Review each file before enabling it.

| File | Manifest status | Summary | External dependencies |
| --- | --- | --- | --- |
| `04_OTHER_visuals/map_combo_3d_arcgis.js` | Enabled (`combo_map_3d_arcgis`) | ArcGIS variant of the 4-layer 3D combo map | ArcGIS API key, ArcGIS JS SDK, deck.gl |
| `04_OTHER_visuals/advanced_cross_filtering.js` | Enabled (`custom-advanced-cross-filter`) | Searchable cross-filter list with optional data bars | None |
| `04_OTHER_visuals/bar_chart_with_comments.js` | Not in manifest | D3 bar chart with annotations | D3 v5 (`d3js.org`) |
| `04_OTHER_visuals/calendar_with_measures_display.js` | Not in manifest | Calendar grid displaying up to 3 measures, mini bars, or heatmap | None |
| `09_MARKETPLACE_UPGRADE/radar_chart.js` | Not in manifest | Categorical radar chart (requires 2 pivots) | D3 v7 (`d3js.org`) |
| `77_EXPERIMENTAL_visuals/url_embed.js` | Commented out (`url_embed_viz_v2`) | Iframe or raw HTML embed card; enable only if you trust every author | Embedded target URL |

- `99_ASSETS/01_Maps/` stores sample GeoJSON/region files (`FR_regions`, `SA_regions.txt`).
- `99_ARCHIVE_visuals/` holds older versioned scripts kept for reference.
- `02_POWERBI_visuals/` and `03_TABLEAU_visuals/` are placeholders ready for future contributions.

---

## License and Third-Party Notices

This repository's own source files are licensed under the [MIT License](./LICENSE).

Third-party libraries loaded dynamically at runtime are **not** bundled in this repository and remain subject to their own licenses:

- **Highcharts** (used by `bar_chart_conditional.js`): [highcharts.com/license](https://www.highcharts.com/license)
- **Mapbox GL JS** (used by `map_combo_3d_mapbox.js`): [mapbox.com/legal/tos](https://www.mapbox.com/legal/tos)
- **ArcGIS Maps SDK for JavaScript** (used by `map_combo_3d_arcgis.js`): [developers.arcgis.com/terms](https://developers.arcgis.com/terms)
- **deck.gl**, **TopoJSON Client**, and **D3.js**: loaded from public CDNs under their respective open-source licenses.

---

## Contributing and Support

Pull requests are welcome. Please include:

- A single-file `.js` visualization in the matching folder with its `id` aligned to `manifest.lkml`
- No bundled third-party commercial libraries and no unattributed stock-image defaults
- A short written setup card (required fields, key settings, external dependencies, and watch-outs)
- A compact preview clip (keep committed GIFs under 1.5 MB and roughly 10 seconds, or attach MP4s via GitHub user attachments or releases)

For questions, bugs, or requests:

- Open a [GitHub issue](https://github.com/FPFletcher/looker-custom-visualizations-picasso-project/issues)
- Join the [Looker category on Google Developer forums](https://discuss.google.dev/c/213)
- Submit a missing chart via the [visualization interest form](https://forms.gle/5XfUnQsxpyVnBbBo8)
- Share how you use the repo in the [satisfaction survey](https://forms.gle/RNjQvsHpTsp9pUn38)
