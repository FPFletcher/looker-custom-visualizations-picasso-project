![Project_Picasso_banner](./99_ASSETS/Project_Picasso_Edited_banner.png)

# Introduction

**This repository provides ready-to-use, single-file JavaScript custom visualizations** to expand Looker's native and Marketplace portfolio.

Each visual bundles its HTML, CSS, and logic into one file built on Looker's [Custom Visualizations API v2](https://github.com/looker-open-source/custom_visualizations_v2/blob/master/docs/api_reference.md), with no separate build step. The goal is to bring familiar charting capabilities from tools like Looker Studio, Power BI, and Tableau directly into Looker while keeping every query on your LookML semantic model. 💎

For how these visuals are built, read the community [step-by-step guide using Generative AI](https://discuss.google.dev/t/create-a-custom-visualization-without-development-skills-using-generative-ai/163652). Beyond AI chat workflows, agentic coding IDEs like [Google Antigravity](https://antigravity.google/) are also a great way to prototype, iterate on, and test custom Looker visualizations. Need full-page bespoke layouts or interactive controls beyond a single chart tile? [Looker Data Apps](https://docs.cloud.google.com/looker/docs/data-apps) ([announcement blog](https://cloud.google.com/blog/products/business-intelligence/introducing-looker-data-apps)) are another great option for custom visual experiences grounded in LookML.  
**Note:** Unlike Looker's native charts (which support left-click cross-filtering alongside right-click drill menus), Looker's Custom Visualizations API v2 does not provide a built-in secondary click action, so custom visualizations typically choose one primary click mode (LookML drill menus or cross-filtering). The core visuals here default to LookML drill menus. This repository is MIT-licensed and community-maintained, not an officially supported Google Cloud or Looker product.

**Have a visualization request?**  
[Fill this form](https://forms.gle/5XfUnQsxpyVnBbBo8) if you need a **visual that isn't covered** here or in Looker's native portfolio and Marketplace.

---

# Set Up
**About 5 minutes** to import ready-to-use custom visualizations (6 documented below, plus additional scripts in the repo) 🎁

**One-line step by step:** Paste a CDN link in Admin / Visualizations (quick test) OR fork this repo → connect to Looker via Git → disable unused visuals in `manifest.lkml` → deploy.

**Detailed step by step:**  
**_To test a single visual quickly_**, paste its **CDN link** (listed [below](#01-studio-visuals)) into Looker's **Admin** → **Visualizations** page, matching the visual's `id`. Each CDN link is served externally via `jsDelivr`, pinned to immutable commit `872c8c7` (for quick testing; optionally paste the matching `sha384` SRI hash under **Advanced options**). For team or production rollouts, fork the repo below (or host the reviewed `.js` file on your own CDN) so you control updates and avoid third-party CDN dependencies.

**_To import and fully own the visualization setup:_**
1. **Fork or Clone the Repository**
   - Use Looker's **"Clone Public Git Repository"** option when creating a LookML project,
   - OR fork [this repository](https://github.com/FPFletcher/looker-custom-visualizations-picasso-project) to your GitHub account, or clone it directly:
```bash
git clone https://github.com/FPFletcher/looker-custom-visualizations-picasso-project.git
```

2. **Configure Git in Looker**
   - Turn **Development Mode ON** (bottom left of Looker), then open **Develop** → **Projects** → **New LookML Project** → create a **Blank Project** → **Configure Git** using one of the methods below:

   > <details>
   > <summary>🔐 Using SSH <i>(Recommended)</i></summary>
   > <br>
   >
   > - Copy Looker's public SSH key during Git setup (**Configure Git**).
   > - Add it to GitHub: Your repo → **Settings** → **Deploy keys** → **Add deploy key** → paste key.
   > - Import in Looker using your SSH URL:
   >
   > ```
   > git@github.com:YOUR-USERNAME/looker-custom-visualizations-picasso-project.git
   > ```
   >
   > </details>

   > <details>
   > <summary>🔗 Using HTTPS</summary>
   > <br>
   >
   > - Use your HTTPS URL when importing:
   >
   > ```
   > https://github.com/YOUR-USERNAME/looker-custom-visualizations-picasso-project.git
   > ```
   >
   > - For private repos, authenticate with a GitHub Personal Access Token.
   >
   > </details>

3. **Configure `manifest.lkml`**
   - Comment out visualizations you don't need using `#` (shortcut: `Ctrl + /`). Keep each block's `id` aligned with the `id` inside its `.js` file.

4. **Network Requirements & Third-Party Licenses** *(Optional)*
   > <details>
   > <summary>⚠️ Only two documented visuals load external libraries that may need <b>domain allowlisting</b> <i>(private IP, self-hosted, and restricted environments)</i></summary>
   > <br>
   >
   > | Visualization | Domains to Allowlist | Third-Party License |
   > | --- | --- | --- |
   > | Bar Chart (Conditional) | `cdnjs.cloudflare.com`, `cdn.jsdelivr.net`, `code.highcharts.com` (skipped if preloaded via `manifest.lkml` `dependencies`) | [Highcharts](https://www.highcharts.com/license) (not bundled; commercial license applies) |
   > | Combo Map (2D & 3D) | Keyless 2D (default): boundary data via `cdn.jsdelivr.net` / `unpkg.com` (plus optional European region/icon domains: `raw.githubusercontent.com`, `martinjc.github.io`, `img.icons8.com`, `wsrv.nl`). Optional 3D adds `api.mapbox.com` and `unpkg.com` (deck.gl). | Boundary data & deck.gl (OSS); optional 3D uses [Mapbox](https://www.mapbox.com/legal/tos) |
   >
   > - Contact your network team to allowlist these domains before deploying if needed.
   > - Third-party libraries are loaded at runtime and are not covered by this repo's [MIT License](./LICENSE).
   >
   > </details>

5. **Deploy and Use**
   - Commit your changes in Looker's IDE and deploy to production.
   - Pick any enabled visualization from the chart picker (or `...` menu) in an Explore or dashboard.
   - *Tip:* If the **Style** tab looks empty in Looker's newer Explore UI, open the Explore gear menu and select **Switch to classic Explore** to configure options.

---

# 01. STUDIO Visuals

## Treemap
![STUDIO Treemap visualization](./99_ASSETS/STUDIO_treemap.gif)

**🔗 CDN Link -** https://cdn.jsdelivr.net/gh/FPFletcher/looker-custom-visualizations-picasso-project@872c8c723671d9dd009c314cd33f9bd54b9f8678/01_STUDIO_visuals/treemap.js<br>
<sub>ID: `treemap_studio_viz` · Optional SRI hash: `sha384-vEOycj853+NcQRHP8a8bsGASqdbKIt1z6D8qeNEjkgYOl9oIzPZU6zV0EFMJwL6f`</sub>

**📊 What it does**  
Displays flat or nested hierarchical data as proportionally sized rectangles. Supports multi-level breadcrumb drill-down, LookML drill menus, and automatic grouping of small values into an "Others" category.

<details>
<summary><b>✨ Unique value</b></summary>
<br>
<ul>
<li><b>Native LookML drill menus</b> - opens Looker's drill menu at the leaf level (or directly when drill-down is off)</li>
<li><b>Smart "Others" grouping</b> - combines small slices below a configurable threshold when more than 5 slices exist</li>
<li><b>Multi-level drill-down</b> - navigate dimension hierarchies with breadcrumbs</li>
<li><b>Nested header layout</b> - groups child rectangles inside labeled parent headers</li>
<li><b>Flexible colors and labels</b> - gradient or categorical palettes with automatic wrapping and truncation</li>
<li><b>No external dependencies</b> - works on all Looker deployments</li>
</ul>
</details>

<details>
<summary>ℹ️ <b>How to use</b></summary>
<br>
<ul>
<li><b>Data Requirement:</b> Select <b>1 or more Dimensions</b> (ordered parent to child, e.g., Department, Category, Brand) and <b>1 Measure</b> (sorted descending).</li>
<li><b>Row Limit:</b> Raise Looker's Row Limit above 500 when plotting 2 to 3 dimensions so groups aren't truncated.</li>
<li><b>Nested Layout:</b> With <b>2 or more Dimensions</b>, enable <b>Nested Layout (Group by 1st Dimension)</b> in the Plot tab. Click a child tile (not the parent header bar) to drill down.</li>
<li><b>Drill Down vs. Drill Menu:</b> Clicking a tile drills down by default. Disable <b>Enable Drill Down</b> in the Plot tab to open LookML drill menus directly.</li>
<li><b>Others Grouping:</b> Turn on <b>Group Small Items into 'Others'</b> and adjust <b>Others Threshold %</b> (0.1% to 10%) in the Plot tab.</li>
</ul>
<br>
<a href="https://github.com/FPFletcher/looker-custom-visualizations-picasso-project/releases/download/walkthroughs/Treemap.mp4"><img src="./99_ASSETS/02_Videos/Treemap.png" width="480" alt="Download the narrated Treemap walkthrough (3:06)" /><br>Download the Treemap walkthrough (MP4, 3:06)</a>
</details>

---

## Bar Chart (Conditional Formatting)
![STUDIO Bar Chart _Conditional_visualization](./99_ASSETS/STUDIO_bar_chart_conditional.gif)

**🔗 CDN Link -** https://cdn.jsdelivr.net/gh/FPFletcher/looker-custom-visualizations-picasso-project@872c8c723671d9dd009c314cd33f9bd54b9f8678/01_STUDIO_visuals/bar_chart_conditional.js<br>
<sub>ID: `bar_chart_conditional_formatting_viz` · Optional SRI hash: `sha384-D8BVRs5twdUUb7UXCk5+uhwociyPPMR9jPo890yqpG9HXoKsE8tKq95C9HRGAUih`</sub>

**📊 What it does**  
Column, bar, area, or line chart with priority-based conditional formatting, stacking modes, reference lines, and trend lines.

<details>
<summary><b>✨ Unique value</b></summary>
<br>
<ul>
<li><b>3 conditional formatting rules</b> (Rule 1 overrides Rule 2, which overrides Rule 3)</li>
<li><b>7 rule types:</b> Greater Than, Less Than, Equal To, Between, Top N, Bottom N, and Color Gradient</li>
<li><b>Flexible rule scope:</b> apply formatting to First Measure, All Measures, or Stacked Measures</li>
<li><b>Stacking and totals:</b> Grouped, Stacked, and Stacked Percentage modes with optional stacked total labels</li>
<li><b>Reference and trend lines:</b> custom, average, median, min, or max reference lines, plus linear or moving-average trend lines</li>
<li><b>Native LookML drill menus</b> on all data points and curated color palettes (Google, Looker Classic, categorical, sequential, diverging)</li>
<li><b>⚠️ External dependency:</b> loads Highcharts 11.2.0 dynamically (or uses a self-hosted copy in <code>manifest.lkml</code> <code>dependencies</code>). Not bundled; verify your <a href="https://www.highcharts.com/license">Highcharts license</a> for commercial use.</li>
</ul>
</details>

<details>
<summary>ℹ️ <b>How to use</b></summary>
<br>
<ul>
<li><b>Data Requirement:</b> Select <b>1 Dimension</b> (e.g., a month dimension sorted ascending), at least <b>1 Measure</b>, and an optional <b>Pivot</b>.</li>
<li><b>Chart Type &amp; Stacking:</b> In the Plot tab, pick Column, Bar, Area, or Line, and choose Grouped, Stacked, or Stacked Percentage.</li>
<li><b>Conditional Formatting:</b> Enable <b>Conditional Formatting</b> in the Plot tab, choose its scope (First, All, or Stacked Measures), and configure Rules 1 to 3.</li>
<li><b>Reference &amp; Trend Lines:</b> Enable either line in the Y tab, then pick its calculation source and type (e.g., Average or Moving Average).</li>
<li><b>Custom Series Labels:</b> <b>Custom Series Labels</b> in the Series tab maps positionally across pivoted columns; leave it blank if viewers can filter pivot values.</li>
</ul>
<br>
<a href="https://github.com/FPFletcher/looker-custom-visualizations-picasso-project/releases/download/walkthroughs/BarChart.mp4"><img src="./99_ASSETS/02_Videos/BarChart.png" width="480" alt="Download the narrated Bar Chart (Conditional Formatting) walkthrough" /><br>Download the Bar Chart (Conditional Formatting) walkthrough (MP4, 3:32)</a>
</details>

---

## Scorecard with Sparkline
![STUDIO Scorecard visualization](./99_ASSETS/STUDIO_scorecard.gif)

**🔗 CDN Link -** https://cdn.jsdelivr.net/gh/FPFletcher/looker-custom-visualizations-picasso-project@872c8c723671d9dd009c314cd33f9bd54b9f8678/01_STUDIO_visuals/scorecard_sparkline.js<br>
<sub>ID: `scorecard_sparkline_viz` · Optional SRI hash: `sha384-YHPqtkDup7pH/l5/yqlfRH0otkj2RUGsKq5BD9/E/Z4cFZtRaO2TIg68P3zdHUfX`</sub>

**📊 What it does**  
Displays a single headline metric paired with an optional inline area or line sparkline. Ideal for compact KPI rows on executive dashboards.

<details>
<summary><b>✨ Unique value</b></summary>
<br>
<ul>
<li><b>Inline sparkline</b> - plots the time-series trend with customizable color, fill opacity, line width, height, and data points</li>
<li><b>Accurate total option</b> - pulls Looker's query Total (or sums visible rows only)</li>
<li><b>Clean card styling</b> - configure title, prefix/suffix, decimal places, font size, colors, and border radius</li>
<li><b>No external dependencies</b> - works on all Looker deployments</li>
</ul>
</details>

<details>
<summary>ℹ️ <b>How to use</b></summary>
<br>
<ul>
<li><b>Data Requirement:</b> Select <b>1 Time Dimension</b> (sorted ascending) and <b>1 Measure</b>.</li>
<li><b>Totals Mode:</b> Enable Looker's <b>Totals</b> checkbox in the Data bar when using <b>Use Totals (Recommended)</b> in the Plot tab, or switch to <b>Sum Visible Rows Only</b>.</li>
<li><b>Sparkline:</b> The sparkline always plots visible rows only. Customize its style in the Sparkline tab.</li>
<li><b>Scope note:</b> This visual displays one primary measure (<code>measures[0]</code>) and doesn't compute a second-measure comparison or variance percentage.</li>
</ul>
<br>
<a href="https://github.com/FPFletcher/looker-custom-visualizations-picasso-project/releases/download/walkthroughs/Scorecard.mp4"><img src="./99_ASSETS/02_Videos/Scorecard.png" width="480" alt="Download the narrated Scorecard with Sparkline walkthrough" /><br>Download the Scorecard with Sparkline walkthrough (MP4, 2:12)</a>
</details>

---

# 04. OTHER Visuals

## Advanced Modern Table
![Advanced Table visualization](./99_ASSETS/OTHER_table_modern_viz.gif)

**🔗 CDN Link -** https://cdn.jsdelivr.net/gh/FPFletcher/looker-custom-visualizations-picasso-project@872c8c723671d9dd009c314cd33f9bd54b9f8678/04_OTHER_visuals/table_modern_viz.js<br>
<sub>ID: `table_modern_viz` · Optional SRI hash: `sha384-mAl89dMpBKVuKw3JUUsourWtVHjxMoiDoAiPyRnQr2BS9lxZFr8UG8LulFDAnlgm`</sub>

**📊 What it does**  
Reporting grid for dense datasets with expandable row hierarchies, subtotals, grouped headers, sticky columns, and in-cell visual analytics.

<details>
<summary><b>✨ Unique value</b></summary>
<br>
<ul>
<li><b>Multi-level row hierarchy</b> - expandable SAP BO-style tree grouping with client-side subtotals and grand totals</li>
<li><b>In-cell visual analytics</b> - bar charts and heatmaps (including hierarchy-sensitive peer scaling) directly inside cells</li>
<li><b>Comparisons</b> - metric-vs-metric or period-over-period deltas with color-coded trend arrows</li>
<li><b>Sticky columns and live search</b> - freeze the first column and header row, plus table-wide and per-column filters</li>
<li><b>Column grouping and data chips</b> - group columns under master headers and style status values as colored pills</li>
<li><b>Client-side pagination</b> - keeps subtotal groups intact across pages</li>
<li><b>Built-in themes</b> - Custom, Google, Looker, Professional, Ocean, Forest, Red, Yellow, and Dark</li>
<li><b>No external dependencies</b> - works on all Looker deployments, with LookML drill menus and pivot support</li>
</ul>
</details>

<details>
<summary>ℹ️ <b>How to use</b></summary>
<br>
<ul>
<li><b>Column Targeting:</b> For cell bars, heatmaps, data chips, or comparison fields, use full <code>view_name.field_name</code> syntax (e.g., <code>products.category</code>).</li>
<li><b>Hierarchies:</b> Enable <b>BO-Style Hierarchy</b> in the Plot tab and enter comma-separated dimensions in <b>Hierarchy Levels</b> (e.g., <code>products.category,products.department</code>).</li>
<li><b>Subtotals &amp; Row Totals:</b> Grand totals use Looker totals when available. Otherwise the table sums returned rows. Check the row limit and avoid summing averages or distinct counts.</li>
<li><b>Comparison Mode:</b> In Series, compare a primary field to a secondary field in the same row, or choose Period over Period. Sort periods oldest first and use <code>-1</code> for the previous pivot column or peer row.</li>
</ul>
<br>
<a href="https://github.com/FPFletcher/looker-custom-visualizations-picasso-project/releases/download/walkthroughs/ModernTable.mp4"><img src="./99_ASSETS/02_Videos/ModernTable.png" width="480" alt="Download the narrated Advanced Modern Table walkthrough" /><br>Download the Advanced Modern Table walkthrough (MP4, 3:12)</a>
<br>
<a href="https://www.veed.io/view/2b4fb719-4488-418b-af99-62c10c4a9f2c?panel=share" target="_blank">
   <img src="http://img.youtube.com/vi/8r_i01BnbcI/0.jpg" alt="Watch the demo" width="480" height="360" border="10" /></a>
</details>

---

## Combo Map (2D & 3D)
![Combo Map 2D and 3D visualization](./99_ASSETS/OTHER_map_combo_3d_mapbox.gif)

**🔗 CDN Link -** https://cdn.jsdelivr.net/gh/FPFletcher/looker-custom-visualizations-picasso-project@872c8c723671d9dd009c314cd33f9bd54b9f8678/04_OTHER_visuals/map_combo_3d_mapbox.js<br>
<sub>ID: `combo_map_3d` · Optional SRI hash: `sha384-3A/lf0TZcePuU30cORS7gwwpzcrWsDKURLBQcxHhbQZxjdAj2vL8pE9dwmtFAlU3`</sub>

**📊 What it does**  
Overlay up to four interactive map layers in keyless 2D right out of the box (no Mapbox key or WebGL required), or add a Mapbox public token to unlock tilted 3D columns and live vector or satellite basemaps.

<details>
<summary><b>✨ Unique value</b></summary>
<br>
<ul>
<li><b>Keyless multi-layer 2D by default (Auto mode)</b> - starts immediately with zero API key and zero WebGL, upgrading automatically to 3D Mapbox when a public token is entered (or falling back gracefully to 2D if WebGL 2 is unavailable)</li>
<li><b>All 6 layer types in both 2D and 3D</b> - combine choropleths, columns (3D extruded or 2D vertical bars), points, value-sized bubbles, preset/custom icons, and heatmaps (2D canvas density in 2D, Deck.GL in 3D)</li>
<li><b>Local Auto-detect &amp; custom regions</b> - automatically matches countries, US states (Albers USA with AK/HI inset in 2D), major regions in France, Germany, Italy, Spain, and England, or lat/lng points with a world coastline backdrop; manual sources and custom GeoJSON/TopoJSON URLs remain available</li>
<li><b>Pivot-aware tooltips, on-map labels, and LookML drill menus</b> - full legend value ranges, Z-index stacking, pan/zoom, and crisp PDF export in both 2D and 3D</li>
<li><b>⚠️ External dependency:</b> 2D loads public boundary files only (<code>cdn.jsdelivr.net</code>, <code>unpkg.com</code>, plus optional European GeoJSON/icon domains). Optional 3D requires WebGL 2, a Mapbox public token, <code>api.mapbox.com</code>, and <code>unpkg.com</code> (deck.gl)</li>
</ul>
</details>

<details>
<summary>ℹ️ <b>How to use</b></summary>
<br>
<ul>
<li><b>Instant 2D (No API Key):</b> Leave <b>Plot → Map Display</b> on <b>Auto (3D with Token, 2D Keyless)</b> (or select <b>2D Multi-Layer (No API Key)</b>) and leave <b>Region Map Source</b> on <b>Auto-detect (match my data)</b>. All four layers, pivots, heatmaps, 2D vertical bars, and native LookML drill menus work immediately.</li>
<li><b>Upgrade to 3D:</b> Paste a URL-restricted Mapbox public token (<code>pk.*</code>) into <b>Plot → Mapbox Token (3D only)</b>. Never enter a secret key; Looker stores chart options in plain text.</li>
<li><b>Layer Configuration:</b> Enable up to 4 layers in the Layers tab, pick each <b>Layer N Type</b> (including <b>Columns (3D / 2D Vertical)</b> and <b>Heatmap (Sum Density)</b>), and set <b>Z-Index</b> to control stacking order.</li>
<li><b>Data Mapping:</b> Enter <b>0-based index numbers</b> in <b>Dimension Indices</b> and <b>Measure Indices</b> (e.g., <code>0</code> for the first field, not the field name). Update indices if you add or remove fields.</li>
<li><b>Custom Regions:</b> Set <b>Region Map Source</b> to <b>Custom URL</b> and paste a direct GeoJSON or TopoJSON link.</li>
</ul>
<br>
<a href="https://github.com/FPFletcher/looker-custom-visualizations-picasso-project/releases/download/walkthroughs/ComboMap.mp4"><img src="./99_ASSETS/02_Videos/ComboMap.png" width="480" alt="Download the narrated Combo Map (2D &amp; 3D) walkthrough" /><br>Download the Combo Map (2D &amp; 3D) walkthrough (MP4, 2:54)</a>
</details>

---

## Single Value with Picture
![OTHER Value with Picture visualization](./99_ASSETS/OTHER_single_value_picture.gif)

**🔗 CDN Link -** https://cdn.jsdelivr.net/gh/FPFletcher/looker-custom-visualizations-picasso-project@872c8c723671d9dd009c314cd33f9bd54b9f8678/04_OTHER_visuals/single_value_picture.js<br>
<sub>ID: `single_value_picture_background` · Optional SRI hash: `sha384-WNDmKrb3/N4rdBhQBamIa0b27N9OW4tsULTa606hcRPsCPoN/kcLsxI4OnBECCFX`</sub>

**📊 What it does**  
Overlays two key metrics (and their percentage ratio) on customizable background and foreground images.

<details>
<summary><b>✨ Unique value</b></summary>
<br>
<ul>
<li><b>Native LookML drill menus</b> on both primary and secondary values (images stay non-clickable)</li>
<li><b>Customizable visuals</b> - supply any background, primary, and secondary image URLs with independent size, opacity, and X/Y placement</li>
<li><b>Flexible ratio logic</b> - calculates Secondary / Primary automatically or reads a third measure</li>
<li><b>No external dependencies by default</b> - falls back to a built-in inline SVG badge when image URLs are left blank</li>
</ul>
</details>

<details>
<summary>ℹ️ <b>How to use</b></summary>
<br>
<ul>
<li><b>Measure Order:</b> Uses the <b>first measure</b> as Primary and the <b>second measure</b> as Secondary. No dimensions required.</li>
<li><b>Custom Images:</b> Paste public HTTPS image URLs into <b>Background</b>, <b>Primary</b>, or <b>Secondary Image URL</b> in the Plot tab (enable CORS headers for PDF export).</li>
<li><b>Percentage Logic:</b> Defaults to <code>Secondary / Primary</code>. Switch to <b>Use 3rd Measure</b> in the Formatting tab for a pre-calculated LookML percentage.</li>
<li><b>Positioning:</b> Adjust X/Y coordinates, sizes, and text colors to fit your background and keep contrast readable.</li>
</ul>
<br>
<a href="https://github.com/FPFletcher/looker-custom-visualizations-picasso-project/releases/download/walkthroughs/SingleValue.mp4"><img src="./99_ASSETS/02_Videos/SingleValue.png" width="480" alt="Download the narrated Single Value with Picture walkthrough" /><br>Download the Single Value with Picture walkthrough (MP4, 2:50)</a>
</details>

---

# Contributing

Contributions are welcome! Open a pull request with:
- A single-file `.js` visual in the matching category folder (with its `id` aligned to `manifest.lkml`)
- No bundled third-party commercial libraries (this repo's code is under the [MIT License](./LICENSE))
- A GIF demonstrating the visualization in `99_ASSETS/`
- Updated `Unique value` and `How to use` notes in this README

**Have a visualization request?** [Fill this form](https://forms.gle/5XfUnQsxpyVnBbBo8) to let us know if you need a **visual that isn't covered** here or in Looker's native portfolio and Marketplace.

---

# Support

**Questions, issues, or feature requests:**
- 🐛 [Open an issue](https://github.com/FPFletcher/looker-custom-visualizations-picasso-project/issues) on this GitHub repository
- 💬 Visit the [Looker category on Google Developer forums](https://discuss.google.dev/c/213)
- 📚 Check the [Custom Visualizations API documentation](https://github.com/looker-open-source/custom_visualizations_v2/blob/master/docs/api_reference.md)
- 📝 Review the [step-by-step guide](https://discuss.google.dev/t/create-a-custom-visualization-without-development-skills-using-generative-ai/163652) for building custom visualizations

**Finding this project useful?** [Fill this form](https://forms.gle/RNjQvsHpTsp9pUn38) so we can prioritize what to build next.

---

**Happy visualizing! 🎨**
