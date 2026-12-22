![Project_Picasso_banner](./99_ASSETS/Project_Picasso_Edited_banner.png)

# Introduction

**This repository provides ready-to-use, single-file JavaScript custom visualizations** to expand Looker's native and Marketplace portfolio.

Each visual bundles its HTML, CSS, and logic into one file built on Looker's [Custom Visualizations API v2](https://github.com/looker-open-source/custom_visualizations_v2/blob/master/docs/api_reference.md), with no separate build step. The goal is to bring familiar charting capabilities from tools like Looker Studio, Power BI, and Tableau directly into Looker while keeping every query on your LookML semantic model. 💎

For how these visuals are built, read the community [step-by-step guide using Generative AI](https://discuss.google.dev/t/create-a-custom-visualization-without-development-skills-using-generative-ai/163652).  
**Note:** Looker's Custom Visualization API cannot enable cross-filtering and drill fields at the same time; pick one primary click mode per visual. This repository is MIT-licensed and community-maintained, not an officially supported Google Cloud or Looker product.

**Have a visualization request?**  
[Fill this form](https://forms.gle/5XfUnQsxpyVnBbBo8) if you need a **visual that isn't covered** here or in Looker's native portfolio and Marketplace.

---

# Set Up
**About 5 minutes** to import ready-to-use custom visualizations (6 documented below, plus additional scripts in the repo) 🎁

**One-line step by step:** Paste a CDN link in Admin / Visualizations (quick test) OR fork this repo → connect to Looker via Git → disable unused visuals in `manifest.lkml` → deploy.

**Detailed step by step:**  
**_To test a single visual quickly_**, paste its **CDN link** (listed [below](#01-studio-visuals)) into Looker's **Admin** → **Visualizations** page, matching the visual's `id`. Each CDN link is served externally via `jsDelivr`, pinned to immutable commit `cb1d2bc` (for quick testing; optionally paste the matching `sha384` SRI hash under **Advanced options**). For team or production rollouts, fork the repo below (or host the reviewed `.js` file on your own CDN) so you control updates and avoid third-party CDN dependencies.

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
   > | 3D Combo Map (Mapbox) | `api.mapbox.com`, `unpkg.com`, `cdn.jsdelivr.net`, plus optional built-in map/icon domains (`raw.githubusercontent.com`, `martinjc.github.io`, `img.icons8.com`, `wsrv.nl`) | [Mapbox](https://www.mapbox.com/legal/tos); deck.gl & TopoJSON (OSS) |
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

**🔗 CDN Link -** https://cdn.jsdelivr.net/gh/FPFletcher/looker-custom-visualizations-picasso-project@cb1d2bc2e61cef97d431bb7788c4d043fdd2f5da/01_STUDIO_visuals/treemap.js  
<sub>ID: `treemap_studio_viz` · Optional SRI hash: `sha384-nslOOluo2DbDSeueNR+vHWRx2B3PvsvaRPFmdoH0NWG8/BdmnrwkUSEgSzK6EjEU`</sub>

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

**🔗 CDN Link -** https://cdn.jsdelivr.net/gh/FPFletcher/looker-custom-visualizations-picasso-project@cb1d2bc2e61cef97d431bb7788c4d043fdd2f5da/01_STUDIO_visuals/bar_chart_conditional.js  
<sub>ID: `bar_chart_conditional_formatting_viz` · Optional SRI hash: `sha384-ujYt97O59TezbjIjOEIZIvV2Et5n7+tYmObflbKck3t4BsmiefwN+W2W4g8+tixd`</sub>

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
<a href="">
 <img src="" />
</a>
</details>

---

## Scorecard with Sparkline
![STUDIO Scorecard visualization](./99_ASSETS/STUDIO_scorecard.gif)

**🔗 CDN Link -** https://cdn.jsdelivr.net/gh/FPFletcher/looker-custom-visualizations-picasso-project@cb1d2bc2e61cef97d431bb7788c4d043fdd2f5da/01_STUDIO_visuals/scorecard_sparkline.js  
<sub>ID: `scorecard_sparkline_viz` · Optional SRI hash: `sha384-JyBUTJba+0W3kpEvF4r/vllN2PHdtZnLM/XyOrZ6eLTWbRZuZKunugDA6CKSHeR2`</sub>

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
<a href="">
   <img src="" /></a>
</details>

---

# 04. OTHER Visuals

## Advanced Modern Table
![Advanced Table visualization](./99_ASSETS/OTHER_table_modern_viz.gif)

**🔗 CDN Link -** https://cdn.jsdelivr.net/gh/FPFletcher/looker-custom-visualizations-picasso-project@cb1d2bc2e61cef97d431bb7788c4d043fdd2f5da/04_OTHER_visuals/table_modern_viz.js  
<sub>ID: `table_modern_viz` · Optional SRI hash: `sha384-EEolZOWxAKvnidDVa62LxLztK/dHi0TBLRqEgShZaX1IrqtYuSzepSrhEawDMcDJ`</sub>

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
<li><b>Subtotals &amp; Row Totals:</b> Subtotals, pivot row totals, and grand totals are computed client-side over returned rows, so Looker's native Totals, Subtotals, and Row Totals checkboxes can stay off. Watch the 5,000-row limit on large queries so totals stay complete.</li>
<li><b>Comparison Mode:</b> Enable comparisons in the Series tab and set <b>Period Offset</b> (typically <code>-1</code> for the previous column).</li>
</ul>
<br>
<a href="https://www.veed.io/view/2b4fb719-4488-418b-af99-62c10c4a9f2c?panel=share" target="_blank">
   <img src="http://img.youtube.com/vi/8r_i01BnbcI/0.jpg" alt="Watch the demo" width="480" height="360" border="10" /></a>
</details>

---

## 3D Combo Map
![3D Combo Map visualization](./99_ASSETS/OTHER_map_combo_3d_mapbox.gif)

**🔗 CDN Link -** https://cdn.jsdelivr.net/gh/FPFletcher/looker-custom-visualizations-picasso-project@cb1d2bc2e61cef97d431bb7788c4d043fdd2f5da/04_OTHER_visuals/map_combo_3d_mapbox.js  
<sub>ID: `combo_map_3d` · Optional SRI hash: `sha384-OfuyWiRpeXlqqc/S1CGYRPOX6pgvVhiSWt5jGewFnMZ4ALw23DPyXVU8A41idWWt`</sub>

**📊 What it does**  
Multi-layer 3D map (Mapbox GL JS + deck.gl) that overlays up to four independent layers, such as choropleths, 3D columns, points, bubbles, icons, and heatmaps, in one view.

<details>
<summary><b>✨ Unique value</b></summary>
<br>
<ul>
<li><b>4-layer compositing</b> - combine choropleths, 3D columns, points, bubbles, icons, and heatmaps on one map</li>
<li><b>Built-in and custom regions</b> - includes World, US States, Europe Major Combined, France, Germany, UK, and Spain, or any custom GeoJSON/TopoJSON URL (samples in <code>99_ASSETS/01_Maps/</code>)</li>
<li><b>3D extrusion and custom icons</b> - scale column height by measure value and pick preset or custom icon URLs</li>
<li><b>PDF export fallback</b> - uses a Mapbox Static Images fallback for printing while staying interactive in the browser</li>
<li><b>Pivot-aware tooltips and drill menus</b> - supports LookML drill links across layers and pivoted values</li>
<li><b>⚠️ External dependency:</b> requires WebGL, a Mapbox public token, <code>api.mapbox.com</code>, <code>unpkg.com</code>, and <code>cdn.jsdelivr.net</code> (plus optional map/icon domains listed in Set Up)</li>
</ul>
</details>

<details>
<summary>ℹ️ <b>How to use</b></summary>
<br>
<ul>
<li><b>Mapbox Token:</b> Enter a URL-restricted Mapbox <b>public</b> token (<code>pk.*</code>) in the Plot tab. Never use a secret token (<code>sk.*</code>), because Looker stores custom viz options in plaintext.</li>
<li><b>Layer Configuration:</b> Enable up to 4 layers in the Layers tab and pick each <b>Layer N Type</b>.</li>
<li><b>Data Mapping:</b> Enter <b>0-based index numbers</b> in <b>Dimension Indices</b> and <b>Measure Indices</b> (e.g., <code>0</code> for the first field, not the field name). Update indices if you add or remove fields.</li>
<li><b>Custom Regions:</b> Set <b>Region Map Source</b> to <b>Custom URL</b> and paste a direct GeoJSON or TopoJSON link.</li>
</ul>
<br>
<a href="" target="_blank">
   <img src="" /></a>
</details>

---

## Single Value with Picture
![OTHER Value with Picture visualization](./99_ASSETS/OTHER_single_value_picture.gif)

**🔗 CDN Link -** https://cdn.jsdelivr.net/gh/FPFletcher/looker-custom-visualizations-picasso-project@cb1d2bc2e61cef97d431bb7788c4d043fdd2f5da/04_OTHER_visuals/single_value_picture.js  
<sub>ID: `single_value_picture_background` · Optional SRI hash: `sha384-GydVDjUU6QKiUgu8t6qRlX8PxNPuRd0KOsSElI526aP2Un4uVoMhbljhuSOOxOjP`</sub>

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
<a href="" target="_blank"><img src="" /></a>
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
