/**
 * Multi-Layer Combo Map (2D & 3D) for Looker - Stable Release
 * - Default Auto mode: instant keyless multi-layer 2D (no Mapbox token or WebGL required),
 *   automatically upgrading to interactive 3D Mapbox + Deck.GL when a Mapbox token is provided.
 * - All 6 layer types supported in both 2D and 3D:
 *   Choropleth, Columns (3D extruded / 2D vertical bars), Points, Bubbles, Icons, and Heatmap.
 * - Antimeridian-safe framing, Mapbox flat Mercator lock (fixes globe detach bug below zoom 6),
 *   largest-ring polygon centroids, built-in TopoJSON decoder, and native LookML drill menus.
 * ID: combo_map_3d (kept frozen for backward compatibility with saved Looks and dashboards)
 */

// --- 1. DEPENDENCY LOADER (Loaded only when 3D Mapbox mode runs) ---
const loadScript = (src) => {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === "true") return resolve();
      existing.addEventListener('load', resolve);
      existing.addEventListener('error', reject);
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.dataset.loaded = "false";
    script.onload = () => {
      script.dataset.loaded = "true";
      resolve();
    };
    script.onerror = () => {
      console.error(`[Viz Loader] Failed to load ${src}`);
      reject(new Error(`Failed to load ${src}`));
    };
    document.head.appendChild(script);
  });
};

const loadDependencies = async () => {
  try {
    if (!document.getElementById('mapbox-css-fix')) {
      const link = document.createElement('link');
      link.id = 'mapbox-css-fix';
      link.rel = 'stylesheet';
      link.href = 'https://api.mapbox.com/mapbox-gl-js/v2.15.0/mapbox-gl.css';
      document.head.appendChild(link);
    }

    await loadScript("https://api.mapbox.com/mapbox-gl-js/v2.15.0/mapbox-gl.js");
    await loadScript("https://unpkg.com/deck.gl@9.4.3/dist.min.js");
    console.log("[Viz Loader] 3D dependencies loaded.");
  } catch (e) {
    console.error("[Viz Loader] Dependency loading failed", e);
  }
};

// 2D mode must never initialize the 3D provider, even during first paint.
let providerLoad;

// --- ICONS LIBRARY ---
const ICONS = {
  "custom": "custom",
  "box": "https://img.icons8.com/color/96/box.png",
  "building": "https://img.icons8.com/color/96/city.png",
  "car": "https://img.icons8.com/color/96/car--v1.png",
  "check": "https://img.icons8.com/color/96/checked--v1.png",
  "circle": "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/Basic_red_dot.png/64px-Basic_red_dot.png",
  "dollar": "https://img.icons8.com/color/96/us-dollar-circled--v1.png",
  "euro": "https://img.icons8.com/color/96/euro-pound-exchange.png",
  "factory": "https://img.icons8.com/color/96/factory.png",
  "home": "https://img.icons8.com/color/96/home.png",
  "hospital": "https://img.icons8.com/color/96/hospital-3.png",
  "info": "https://img.icons8.com/color/96/info--v1.png",
  "marker_blue": "https://img.icons8.com/color/96/marker.png",
  "oil_barrel": "https://img.icons8.com/color/96/oil-storage-tank.png",
  "oil_rig": "https://img.icons8.com/color/96/oil-rig.png",
  "pin": "https://img.icons8.com/color/96/marker.png",
  "plane": "https://img.icons8.com/color/96/airport.png",
  "semi_truck": "https://img.icons8.com/color/96/semi-truck-side-view.png",
  "ship": "https://img.icons8.com/color/96/water-transportation.png",
  "shop": "https://img.icons8.com/color/96/shop.png",
  "train": "https://img.icons8.com/color/96/train.png",
  "truck": "https://img.icons8.com/color/96/truck.png",
  "user": "https://img.icons8.com/color/96/user.png",
  "warning": "https://img.icons8.com/color/96/box-important--v1.png",
  "water_dam": "https://img.icons8.com/color/96/dam.png"
};

const LAYER_DEFAULTS = [
  { type: 'geojson', color: '#2E7D32', radius: 1000, height: 1000 },
  { type: 'column', color: '#1565C0', radius: 20000, height: 2000 },
  { type: 'point', color: '#C62828', radius: 5000, height: 0 },
  { type: 'icon', color: '#F9A825', radius: 10000, height: 0 }
];

// --- HELPER: GENERATE LAYER OPTIONS ---
const getLayerOptions = (n) => {
  const def = LAYER_DEFAULTS[n - 1];
  const b = 100 + (n * 100);

  return {
    [`layer${n}_divider_top`]: {
      type: "string",
      label: `────────── LAYER ${n} ──────────`,
      display: "divider",
      section: "Layers",
      order: b + 1
    },
    [`layer${n}_enabled`]: {
      type: "boolean",
      label: `Enable Layer ${n}`,
      default: n <= 2,
      section: "Layers",
      order: b + 2
    },
    [`layer${n}_type`]: {
      type: "string",
      label: `Layer ${n} Type`,
      display: "select",
      values: [
        { "Choropleth (Region Only)": "geojson" },
        { "Columns (3D / 2D Vertical)": "column" },
        { "Points (Fixed Size)": "point" },
        { "Bubbles (Value Size)": "bubble" },
        { "Icon (Image)": "icon" },
        { "Heatmap (Sum Density)": "heatmap" }
      ],
      default: def.type,
      section: "Layers",
      order: b + 3
    },
    [`layer${n}_dimension_idx`]: {
      type: "string",
      label: `L${n} Dimension Indices (Comma sep)`,
      default: "0",
      section: "Layers",
      order: b + 4,
      placeholder: "e.g. 0 or 0,1"
    },
    [`layer${n}_measure_idx`]: {
      type: "string",
      label: `L${n} Measure Indices (Comma sep)`,
      default: `${n - 1}`,
      section: "Layers",
      order: b + 5,
      placeholder: "e.g. 0 or 0,1 (Sums values)"
    },
    [`layer${n}_show_all_pivots`]: {
      type: "boolean",
      label: `L${n} Show All Pivot Values`,
      default: true,
      section: "Layers",
      order: b + 6
    },
    [`layer${n}_pivot_idx`]: {
      type: "number",
      label: `L${n} Pivot Column Index (if Show All=False)`,
      default: 0,
      section: "Layers",
      order: b + 7,
      placeholder: "0 = 1st pivot col"
    },
    [`layer${n}_z_index`]: {
      type: "number",
      label: `L${n} Layer Order (Z-Index)`,
      default: n,
      section: "Layers",
      placeholder: "Higher # is on top",
      order: b + 8
    },
    [`layer${n}_use_gradient`]: {
      type: "boolean",
      label: `L${n} Use Gradient?`,
      default: false,
      section: "Layers",
      order: b + 9
    },
    [`layer${n}_color_main`]: {
      type: "string",
      label: `L${n} Color (Start / Low Density)`,
      display: "color",
      default: def.color,
      section: "Layers",
      order: b + 10
    },
    [`layer${n}_gradient_end`]: {
      type: "string",
      label: `L${n} Gradient End (High Density)`,
      display: "color",
      default: "#1B5E20",
      section: "Layers",
      order: b + 11
    },
    [`layer${n}_radius`]: {
      type: "number",
      label: `L${n} Radius / Size`,
      default: def.radius,
      section: "Layers",
      order: b + 12
    },
    [`layer${n}_size_by_value`]: {
      type: "boolean",
      label: `L${n} Size Proportional to Value?`,
      default: false,
      section: "Layers",
      order: b + 12.5
    },
    [`layer${n}_height`]: {
      type: "number",
      label: `L${n} Height (3D / 2D Bar Scale)`,
      default: def.height,
      section: "Layers",
      order: b + 13
    },
    [`layer${n}_opacity`]: {
      type: "number",
      label: `L${n} Opacity`,
      default: 0.7,
      min: 0, max: 1, step: 0.1,
      section: "Layers",
      order: b + 14
    },
    [`layer${n}_icon_type`]: {
      type: "string",
      label: `L${n} Icon Preset`,
      display: "select",
      values: [
        { "Custom URL": "custom" },
        { "Box / Package": "box" },
        { "Building": "building" },
        { "Car": "car" },
        { "Checkmark": "check" },
        { "Circle": "circle" },
        { "Dollar": "dollar" },
        { "Euro": "euro" },
        { "Factory": "factory" },
        { "Home": "home" },
        { "Hospital": "hospital" },
        { "Info": "info" },
        { "Map Pin": "pin" },
        { "Marker (Truck Blue)": "marker_blue" },
        { "Oil Barrel": "oil_barrel" },
        { "Oil Rig": "oil_rig" },
        { "Plane": "plane" },
        { "Semi Truck": "semi_truck" },
        { "Ship": "ship" },
        { "Shop / Store": "shop" },
        { "Train": "train" },
        { "Truck": "truck" },
        { "User": "user" },
        { "Warning / Alert": "warning" },
        { "Water Dam": "water_dam" }
      ],
      default: "factory",
      section: "Layers",
      order: b + 15
    },
    [`layer${n}_icon_url`]: {
      type: "string",
      label: `L${n} Custom Icon URL`,
      default: "",
      placeholder: "https://...",
      section: "Layers",
      order: b + 16
    },
    [`layer${n}_icon_billboard`]: {
      type: "boolean",
      label: `L${n} Icons Face Camera? (3D only)`,
      default: true,
      section: "Layers",
      order: b + 17
    },
    [`layer${n}_legend_label`]: {
      type: "string",
      label: `Layer ${n} Legend Label`,
      default: "",
      placeholder: "Leave empty to use Measure Name",
      section: "Series",
      order: n * 10
    },
    // --- VALUE SETTINGS: per-layer label toggles ---
    [`layer${n}_show_labels`]: {
      type: "boolean",
      label: `Layer ${n} Show Value Labels on Map`,
      default: false,
      section: "Series",
      order: 500 + (n * 10) + 1
    },
    [`layer${n}_label_size`]: {
      type: "number",
      label: `Layer ${n} Label Font Size (px)`,
      default: 12,
      section: "Series",
      order: 500 + (n * 10) + 2
    },
    [`layer${n}_label_color`]: {
      type: "string",
      label: `Layer ${n} Label Color`,
      display: "color",
      default: "#FFFFFF",
      section: "Series",
      order: 500 + (n * 10) + 3
    },
    [`layer${n}_label_bg_color`]: {
      type: "string",
      label: `Layer ${n} Label Background Color`,
      display: "color",
      default: "#000000",
      section: "Series",
      order: 500 + (n * 10) + 4
    },
    [`layer${n}_label_offset_y`]: {
      type: "number",
      label: `Layer ${n} Label Vertical Offset (px)`,
      default: 0,
      section: "Series",
      order: 500 + (n * 10) + 5
    }
  };
};

// --- HELPER: ICON PRELOADER ---
const preloadImage = (type, customUrl) => {
  return new Promise((resolve) => {
    let url = "";

    if (type === 'custom' && customUrl) {
      url = customUrl;
    } else if (ICONS[type]) {
      url = ICONS[type];
    }

    if (!url || url.length < 5) {
      return resolve({ url: ICONS['factory'], width: 128, height: 128, ok: true });
    }

    if (type === 'custom' && !url.startsWith('data:') && !url.includes('wsrv.nl')) {
      url = `https://wsrv.nl/?url=${encodeURIComponent(url)}`;
    }

    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.onload = () => {
      resolve({
        url: url,
        width: img.naturalWidth || 128,
        height: img.naturalHeight || 128,
        ok: true
      });
    };
    img.onerror = () => {
      console.warn('[Viz] Failed to load icon');
      resolve({ url: ICONS['warning'], width: 128, height: 128, ok: false });
    };
    img.src = url;
  });
};

looker.plugins.visualizations.add({
  id: "combo_map_3d",
  label: "Combo Map (2D & 3D)",
  options: {
    // --- 1. PLOT TAB ---
    map_display: {
      type: "string",
      label: "Map Display",
      display: "select",
      section: "Plot",
      order: 0,
      values: [
        { "Auto (3D with Token, 2D Keyless)": "auto" },
        { "2D Multi-Layer (No API Key)": "vector_2d" },
        { "3D Mapbox (Token Required)": "mapbox_3d" }
      ],
      default: "auto"
    },
    region_header: { type: "string", label: "─── DATA & REGIONS ───", display: "divider", section: "Plot", order: 1 },

    hide_no_data: {
      type: "boolean",
      label: "Hide Rows with 0/Null",
      default: true,
      section: "Plot",
      order: 2
    },
    map_layer_source: {
      type: "string",
      label: "Region Map Source (If not Points)",
      display: "select",
      values: [
        { "Auto-detect (match my data)": "auto" },
        { "Custom URL": "custom" },
        { "World Countries": "world_countries" },
        { "USA States": "us_states" },
        { "Europe Major Combined": "combined_europe_major" },
        { "France Regions": "france_regions" },
        { "Germany States": "germany_states" },
        { "Italy Regions": "italy_regions" },
        { "UK Regions": "uk_regions" },
        { "Spain Communities": "spain_communities" }
      ],
      default: "auto",
      section: "Plot",
      order: 3
    },
    custom_geojson_url: {
      type: "string",
      label: "Custom GeoJSON URL",
      section: "Plot",
      placeholder: "https://...",
      order: 4
    },

    // --- BASE MAP ---
    map_header: { type: "string", label: "─── BASE MAP (3D ONLY) ───", display: "divider", section: "Plot", order: 10 },

    mapbox_token: {
      type: "string",
      label: "Mapbox Token (3D only)",
      section: "Plot",
      placeholder: "pk.eyJ1...",
      order: 11
    },
    map_style: {
      type: "string",
      label: "Map Style (3D only)",
      display: "select",
      values: [
        { "Dark": "mapbox://styles/mapbox/dark-v11" },
        { "Light": "mapbox://styles/mapbox/light-v11" },
        { "Streets": "mapbox://styles/mapbox/streets-v12" },
        { "Satellite": "mapbox://styles/mapbox/satellite-streets-v12" }
      ],
      default: "mapbox://styles/mapbox/dark-v11",
      section: "Plot",
      order: 12
    },
    center_lat: { type: "number", label: "Latitude (3D only)", default: 46, section: "Plot", order: 13 },
    center_lng: { type: "number", label: "Longitude (3D only)", default: 2, section: "Plot", order: 14 },
    zoom: { type: "number", label: "Zoom (3D only)", default: 4, section: "Plot", order: 15 },
    pitch: { type: "number", label: "3D Tilt 0-60 (3D only)", default: 45, section: "Plot", order: 16 },

    // --- TOOLTIP ---
    tooltip_header: { type: "string", label: "─── TOOLTIP ───", display: "divider", section: "Plot", order: 20 },

    tooltip_mode: {
      type: "string",
      label: "Tooltip Content",
      display: "select",
      values: [
        { "Name & Values": "all" },
        { "Name Only": "name" },
        { "Values Only": "values" },
        { "None": "none" }
      ],
      default: "all",
      section: "Plot",
      order: 21
    },
    tooltip_bg_color: {
      type: "string",
      label: "Tooltip Background",
      display: "color",
      default: "#FFFFFF",
      section: "Plot",
      order: 22
    },

    // --- SERIES TAB ---
    legend_header: { type: "string", label: "─── LEGEND SETTINGS ───", display: "divider", section: "Series", order: 1 },
    show_legend: {
      type: "boolean",
      label: "Show Legend",
      default: true,
      section: "Series",
      order: 2
    },
    show_legend_values: {
      type: "boolean",
      label: "Show Value Ranges in Legend",
      default: false,
      section: "Series",
      order: 3
    },
    legend_position: {
      type: "string",
      label: "Legend Position",
      display: "select",
      values: [
        { "Top Right": "top-right" },
        { "Bottom Right": "bottom-right" },
        { "Top Left": "top-left" },
        { "Bottom Left": "bottom-left" }
      ],
      default: "bottom-right",
      section: "Series",
      order: 4
    },

    // --- SERIES TAB: VALUE SETTINGS (on-map labels) ---
    value_settings_header: {
      type: "string",
      label: "─── VALUE LABELS ON MAP ───",
      display: "divider",
      section: "Series",
      order: 490
    },

    // --- 2. LAYERS TAB ---
    ...getLayerOptions(1),
    ...getLayerOptions(2),
    ...getLayerOptions(3),
    ...getLayerOptions(4),
  },

  create: function (element, config) {
    element.innerHTML = `
      <style>
        #map-wrapper {
          width: 100%; height: 100%; position: relative; overflow: hidden;
          background: #F8FAFC; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }
        #map-wrapper.mode-3d { background: #111; }
        #map { position: absolute; inset: 0; width: 100%; height: 100%; z-index: 0; }
        #map-2d {
          position: absolute; inset: 0; width: 100%; height: 100%; z-index: 1;
          background: #F8FAFC; overflow: hidden; user-select: none; -webkit-user-select: none;
          cursor: grab;
        }
        #map-2d.is-dragging { cursor: grabbing; }
        #map-2d[hidden], #map[hidden] { display: none; }
        .map2d-layers { position: absolute; inset: 0; width: 100%; height: 100%; }
        .map2d-layer { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible; }
        .map2d-shape { pointer-events: auto; transition: stroke-width 0.1s ease, filter 0.1s ease; }
        .map2d-shape[role="button"] { cursor: pointer; }
        .map2d-region:hover, .map2d-region:focus { stroke: #0F172A !important; stroke-width: 2.2 !important; outline: none; }
        .map2d-bar:hover, .map2d-bar:focus { stroke: #0F172A !important; stroke-width: 1.8 !important; filter: brightness(1.06); outline: none; }
        .map2d-dot:hover, .map2d-dot:focus { stroke: #0F172A !important; stroke-width: 2 !important; filter: brightness(1.06); outline: none; }
        .map2d-icon:hover, .map2d-icon:focus { filter: drop-shadow(0 0 4px rgba(15,23,42,0.55)); outline: none; }
        .map2d-controls {
          position: absolute; top: 10px; left: 10px; z-index: 20;
          display: flex; align-items: center; gap: 2px;
          background: rgba(255, 255, 255, 0.92);
          border: 1px solid #CBD5E1; border-radius: 6px; padding: 2px;
          box-shadow: 0 1px 4px rgba(15, 23, 42, 0.08);
        }
        .map2d-controls.shift-right { left: auto; right: 10px; }
        .map2d-controls button {
          appearance: none; border: none; background: transparent; color: #334155;
          font: 600 12px/1 system-ui, sans-serif; padding: 5px 8px; border-radius: 4px;
          cursor: pointer; min-width: 26px;
        }
        .map2d-controls button:hover { background: #E2E8F0; color: #0F172A; }
        .map2d-footer {
          position: absolute; bottom: 10px; left: 10px; z-index: 15;
          font-size: 11px; line-height: 1.3; color: #64748B;
          background: rgba(248, 250, 252, 0.88); border: 1px solid rgba(203, 213, 225, 0.7);
          padding: 3px 8px; border-radius: 4px; pointer-events: none;
        }
        .map2d-footer.shift-right { left: auto; right: 10px; }
        .map2d-status {
          position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
          color: #475569; font-size: 13px; padding: 20px; text-align: center;
        }
        .map2d-tooltip {
          position: absolute; z-index: 40; pointer-events: none;
          background: #FFFFFF; color: #0F172A; font-size: 12px; line-height: 1.4;
          padding: 8px 10px; border-radius: 5px; max-width: 300px;
          box-shadow: 0 4px 14px rgba(15, 23, 42, 0.18); border: 1px solid rgba(15, 23, 42, 0.12);
        }
        .map2d-tooltip[hidden] { display: none; }

        #token-error {
          position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
          color: #FF5252; background: rgba(15, 23, 42, 0.92); padding: 18px 22px; border-radius: 8px;
          font-weight: 600; text-align: center; display: none; z-index: 999; max-width: 85%;
        }
        .deck-tooltip { font-family: system-ui, sans-serif; font-size: 12px; pointer-events: none; }
        .pivot-section { margin-top: 5px; padding-top: 5px; border-top: 1px dashed #CBD5E1; }
        .pivot-value { display: flex; justify-content: space-between; gap: 10px; }
        .pivot-label { color: #64748B; font-size: 0.92em; }

        .map-legend {
          position: absolute;
          background: rgba(255, 255, 255, 0.93);
          padding: 9px 11px;
          border-radius: 6px;
          font-size: 12px;
          color: #1E293B;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.14);
          border: 1px solid rgba(203, 213, 225, 0.8);
          z-index: 25;
          pointer-events: none;
          max-width: 260px;
        }
        .legend-item { display: flex; align-items: center; margin-bottom: 5px; }
        .legend-item:last-child { margin-bottom: 0; }
        .legend-symbol {
          width: 16px; height: 16px; margin-right: 8px; display: inline-flex;
          align-items: flex-end; justify-content: center; gap: 1.5px;
          background-size: contain; background-repeat: no-repeat; background-position: center;
          border: 1px solid rgba(15, 23, 42, 0.12); flex-shrink: 0; box-sizing: border-box;
        }
        .legend-circle { border-radius: 50%; }
        .legend-rect { border-radius: 2px; }
        .legend-bars { border: none; background: transparent; padding: 1px; }
        .legend-bars span { display: block; width: 4px; border-radius: 1px 1px 0 0; }
        .legend-label-wrap { display: flex; flex-direction: column; }
        .legend-range { font-size: 10px; color: #64748B; margin-top: 1px; font-variant-numeric: tabular-nums; }

        .top-right { top: 10px; right: 10px; }
        .bottom-right { bottom: 30px; right: 10px; }
        .top-left { top: 10px; left: 10px; }
        .bottom-left { bottom: 30px; left: 10px; }
      </style>

      <div id="map-wrapper">
        <div id="map" hidden></div>
        <div id="map-2d" hidden>
          <div class="map2d-layers"></div>
          <div class="map2d-controls" aria-label="Map zoom controls">
            <button type="button" data-action="zoom-in" title="Zoom in">+</button>
            <button type="button" data-action="zoom-out" title="Zoom out">-</button>
            <button type="button" data-action="reset" title="Reset view">Reset</button>
          </div>
          <div class="map2d-footer"></div>
        </div>
        <div id="map-2d-tooltip" class="map2d-tooltip" hidden></div>
        <div id="map-legend" class="map-legend bottom-right" style="display:none;"></div>
        <div id="token-error">MISSING MAPBOX TOKEN<br><span style="font-size:0.82em; font-weight:normal; color:#E2E8F0;">Enter a Mapbox public token (pk.*) or set Map Display to Auto / 2D Multi-Layer in Plot.</span></div>
      </div>`;

    this._wrapper = element.querySelector('#map-wrapper');
    this._container = element.querySelector('#map');
    this._map2d = element.querySelector('#map-2d');
    this._map2dLayers = element.querySelector('.map2d-layers');
    this._map2dControls = element.querySelector('.map2d-controls');
    this._map2dFooter = element.querySelector('.map2d-footer');
    this._map2dTooltip = element.querySelector('#map-2d-tooltip');
    this._tokenError = element.querySelector('#token-error');
    this._legend = element.querySelector('#map-legend');

    this._geojsonCache = {};
    this._viewState = null;
    this._prevConfig = {};
    this._processedData = null;
    this._cam2d = { k: 1, tx: 0, ty: 0 };
    this._last2dBoundsKey = null;
    this._last2dRenderArgs = null;

    this._bind2DInteractions();

    if (typeof ResizeObserver !== 'undefined') {
      this._resizeObserver = new ResizeObserver(() => {
        if (!this._map2d.hidden && this._last2dRenderArgs) {
          this._render2DScene();
        }
      });
      this._resizeObserver.observe(this._map2d);
    }
  },

  destroy: function () {
    this._updateId = null;
    if (this._resizeObserver) {
      this._resizeObserver.disconnect();
      this._resizeObserver = null;
    }
    if (this._onWindowPointerMove) {
      window.removeEventListener('pointermove', this._onWindowPointerMove);
      this._onWindowPointerMove = null;
    }
    if (this._onWindowPointerUp) {
      window.removeEventListener('pointerup', this._onWindowPointerUp);
      this._onWindowPointerUp = null;
    }
    if (this._deck) {
      this._deck.finalize();
      this._deck = null;
    }
    this._geojsonCache = {};
    this._last2dRenderArgs = null;
  },

  _hasWebGL2: function () {
    if (this._webgl2Checked) return this._webgl2Available;
    this._webgl2Checked = true;
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (gl) {
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        this._webgl2Available = true;
      } else {
        this._webgl2Available = false;
      }
    } catch {
      this._webgl2Available = false;
    }
    return this._webgl2Available;
  },

  _resolveDisplayMode: function (config) {
    const raw = config.map_display || 'auto';
    const hasToken = Boolean(config.mapbox_token && String(config.mapbox_token).trim());
    if (raw === 'vector_2d' || raw === 'us_states_2d') {
      return { mode: 'vector_2d', fallbackReason: null };
    }
    if (raw === 'mapbox_3d') {
      return { mode: 'mapbox_3d', fallbackReason: null };
    }
    // Auto mode: keyless 2D when token is blank, 3D when token is provided and WebGL2 works.
    if (!hasToken) {
      return { mode: 'vector_2d', fallbackReason: null };
    }
    if (!this._hasWebGL2()) {
      return { mode: 'vector_2d', fallbackReason: 'webgl2' };
    }
    return { mode: 'mapbox_3d', fallbackReason: null };
  },

  _parsePitch: function (rawPitch) {
    if (rawPitch !== undefined && rawPitch !== null && rawPitch !== '' && Number.isFinite(Number(rawPitch))) {
      return Number(rawPitch);
    }
    return 45;
  },

  _getStaticMapUrl: function (config, viewState, width, height) {
    const styleId = (config.map_style || "mapbox://styles/mapbox/dark-v11").replace("mapbox://styles/", "");
    const lon = viewState.longitude.toFixed(4);
    const lat = viewState.latitude.toFixed(4);
    const zoom = Math.max(0, viewState.zoom).toFixed(2);
    const bearing = (viewState.bearing || 0).toFixed(2);
    const pitch = (viewState.pitch || 0).toFixed(2);
    return `https://api.mapbox.com/styles/v1/${styleId}/static/${lon},${lat},${zoom},${bearing},${pitch}/${width}x${height}?access_token=${encodeURIComponent(config.mapbox_token)}`;
  },

  updateAsync: function (data, element, config, queryResponse, details, done) {
    const updateId = this._updateId = {};
    this.clearErrors();

    // Normalize missing defaults defensively (Looker omits properties matching default
    // and may carry over native chart values such as legend_position: "center").
    const validLegendPositions = new Set(['top-right', 'bottom-right', 'top-left', 'bottom-left']);
    const effectiveConfig = {
      ...config,
      map_display: config.map_display || 'auto',
      map_layer_source: config.map_layer_source || 'auto',
      map_style: config.map_style || 'mapbox://styles/mapbox/dark-v11',
      tooltip_mode: config.tooltip_mode || 'all',
      tooltip_bg_color: config.tooltip_bg_color || '#FFFFFF',
      legend_position: validLegendPositions.has(config.legend_position) ? config.legend_position : 'bottom-right',
      hide_no_data: config.hide_no_data !== undefined ? config.hide_no_data : true,
      show_legend: config.show_legend !== undefined ? config.show_legend : true,
      show_legend_values: Boolean(config.show_legend_values)
    };

    const { mode, fallbackReason } = this._resolveDisplayMode(effectiveConfig);

    if (mode === 'vector_2d') {
      if (this._deck) {
        this._deck.finalize();
        this._deck = null;
        this._container.replaceChildren();
      }
      this._wrapper.classList.remove('mode-3d');
      this._container.hidden = true;
      this._tokenError.style.display = 'none';
      this._map2d.hidden = false;
      this._map2dTooltip.hidden = true;
      this._update2DMap(data, effectiveConfig, queryResponse, details, fallbackReason, done, updateId);
      return;
    }

    // 3D Mapbox mode
    this._wrapper.classList.add('mode-3d');
    this._map2d.hidden = true;
    this._map2dTooltip.hidden = true;
    this._last2dRenderArgs = null;
    this._container.hidden = false;

    if (!effectiveConfig.mapbox_token || !String(effectiveConfig.mapbox_token).trim()) {
      this._legend.style.display = 'none';
      this._tokenError.style.display = 'block';
      return done();
    }
    this._tokenError.style.display = 'none';

    if (!providerLoad) providerLoad = loadDependencies();
    const start = Date.now();
    const ready = () => {
      if (this._updateId !== updateId) return done();
      if (typeof deck === 'undefined' || typeof mapboxgl === 'undefined') {
        if (Date.now() - start < 15000) return setTimeout(ready, 100);
        this.addError({
          title: '3D map libraries unavailable',
          message: 'Check network access to api.mapbox.com and unpkg.com, or switch Map Display to 2D Multi-Layer (No API Key) in Plot.'
        });
        return done();
      }
      if (!this._deck && !this._hasWebGL2()) {
        this.addError({
          title: 'WebGL 2 unavailable',
          message: 'Enable hardware acceleration or switch Map Display to Auto / 2D Multi-Layer (No API Key) in Plot.'
        });
        return done();
      }
      this._updateMap3D(data, effectiveConfig, queryResponse, details, done, updateId);
    };
    ready();
  },

  _preloadActiveIcons: function (config) {
    const iconPromises = [];
    for (let i = 1; i <= 4; i++) {
      const enabled = config[`layer${i}_enabled`] !== undefined ? config[`layer${i}_enabled`] : (i <= 2);
      const type = config[`layer${i}_type`] || LAYER_DEFAULTS[i - 1].type;
      if (enabled && type === 'icon') {
        const preset = config[`layer${i}_icon_type`] || 'factory';
        const custom = config[`layer${i}_icon_url`] || '';
        iconPromises.push(preloadImage(preset, custom).then(res => ({ layerIdx: i, ...res })));
      }
    }
    return Promise.all(iconPromises).then(list => {
      const byLayer = {};
      list.forEach(item => { byLayer[item.layerIdx] = item; });
      return byLayer;
    });
  },

  _updateMap3D: function (data, config, queryResponse, details, done, updateId) {
    const isPrint = Boolean(details && details.print);
    this._queryResponse = queryResponse;
    this._pivotInfo = this._detectPivots(queryResponse);

    Promise.all([
      this._prepareData(data, config, queryResponse, false),
      this._preloadActiveIcons(config)
    ]).then(([processedData, loadedIconsByLayer]) => {
      if (this._updateId !== updateId) return done();
      const framedConfig = this._autoCamera(config, processedData);
      this._processedData = processedData;

      if (isPrint) {
        const viewState = (framedConfig.map_layer_source !== 'auto' && this._viewState) || {
          longitude: Number(framedConfig.center_lng ?? 2),
          latitude: Number(framedConfig.center_lat ?? 46),
          zoom: Number(framedConfig.zoom ?? 4),
          pitch: this._parsePitch(framedConfig.pitch),
          bearing: 0
        };
        const width = this._container.clientWidth || 800;
        const height = this._container.clientHeight || 600;
        const staticUrl = this._getStaticMapUrl(framedConfig, viewState, width, height);

        this._container.style.backgroundImage = `url('${staticUrl}')`;
        this._container.style.backgroundSize = 'cover';
        this._container.style.backgroundPosition = 'center';

        this._render3D(processedData, { ...framedConfig, map_style: "" }, queryResponse, details, loadedIconsByLayer);
        this._updateLegend(framedConfig, loadedIconsByLayer, queryResponse, processedData);
        done();
      } else {
        this._container.style.backgroundImage = 'none';
        this._render3D(processedData, framedConfig, queryResponse, details, loadedIconsByLayer);
        this._updateLegend(framedConfig, loadedIconsByLayer, queryResponse, processedData);
        done();
      }
    }).catch(err => {
      if (this._updateId !== updateId) return done();
      this.addError({ title: "Map Error", message: err.message });
      done();
    });
  },

  _update2DMap: function (data, config, queryResponse, details, fallbackReason, done, updateId) {
    const isPrint = Boolean(details && details.print);
    this._queryResponse = queryResponse;
    this._pivotInfo = this._detectPivots(queryResponse);

    this._map2dLayers.innerHTML = `<div class="map2d-status">Loading map boundaries...</div>`;

    Promise.all([
      this._prepareData(data, config, queryResponse, true),
      this._preloadActiveIcons(config)
    ]).then(([processedData, loadedIconsByLayer]) => {
      if (this._updateId !== updateId) return done();
      this._processedData = processedData;

      const resolvedLayers = [];
      for (let i = 1; i <= 4; i++) {
        const enabled = config[`layer${i}_enabled`] !== undefined ? config[`layer${i}_enabled`] : (i <= 2);
        if (!enabled) continue;
        resolvedLayers.push(this._resolveLayerData(i, config, processedData, queryResponse));
      }

      this._last2dRenderArgs = {
        processed: processedData,
        config,
        queryResponse,
        resolvedLayers,
        loadedIconsByLayer,
        isPrint,
        fallbackReason
      };

      const boundsKey = `${config.map_layer_source}:${processedData.geometryKey || processedData.type}`;
      if (this._last2dBoundsKey !== boundsKey) {
        this._cam2d = { k: 1, tx: 0, ty: 0 };
        this._last2dBoundsKey = boundsKey;
      }

      this._render2DScene();
      this._updateLegend(config, loadedIconsByLayer, queryResponse, processedData, resolvedLayers);
      done();
    }).catch(err => {
      if (this._updateId !== updateId) return done();
      this._map2dLayers.innerHTML = `<div class="map2d-status">${this._escapeHtml(err.message)}</div>`;
      this._legend.style.display = 'none';
      this.addError({ title: "2D Map", message: err.message });
      done();
    });
  },

  // --- SHARED LAYER DATA RESOLVER (Single source of truth for 2D, 3D, Labels & Legend) ---
  _resolveLayerData: function (idx, config, processed, queryResponse) {
    const def = LAYER_DEFAULTS[idx - 1];
    const type = config[`layer${idx}_type`] || def.type;

    const rawM = config[`layer${idx}_measure_idx`];
    const measureStr = (rawM === undefined || rawM === null || String(rawM).trim() === '') ? String(idx - 1) : String(rawM);
    const measureIndices = measureStr.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n));
    if (measureIndices.length === 0) measureIndices.push(0);

    const rawD = config[`layer${idx}_dimension_idx`];
    const dimStr = (rawD === undefined || rawD === null || String(rawD).trim() === '') ? "0" : String(rawD);
    const dimIndices = dimStr.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n));
    if (dimIndices.length === 0) dimIndices.push(0);

    const showAllPivots = config[`layer${idx}_show_all_pivots`] !== false;
    const pivotIdx = Number(config[`layer${idx}_pivot_idx`]) || 0;
    const hideNulls = config.hide_no_data !== false;
    const sizeByValue = Boolean(config[`layer${idx}_size_by_value`]);
    const useGradient = Boolean(config[`layer${idx}_use_gradient`]);
    const startColorHex = config[`layer${idx}_color_main`] || def.color;
    const endColorHex = config[`layer${idx}_gradient_end`] || '#1B5E20';
    const startColor = this._hexToRgb(startColorHex);
    const radius = (config[`layer${idx}_radius`] != null && config[`layer${idx}_radius`] !== '')
      ? Number(config[`layer${idx}_radius`]) : def.radius;
    const heightScale = (config[`layer${idx}_height`] != null && config[`layer${idx}_height`] !== '')
      ? Number(config[`layer${idx}_height`]) : def.height;
    const opacity = (config[`layer${idx}_opacity`] != null && config[`layer${idx}_opacity`] !== '')
      ? Math.min(1, Math.max(0, Number(config[`layer${idx}_opacity`]))) : 0.7;
    const zIndex = (config[`layer${idx}_z_index`] != null && config[`layer${idx}_z_index`] !== '')
      ? Number(config[`layer${idx}_z_index`]) : idx;

    const pivotInfo = this._pivotInfo;
    const measures = queryResponse.fields.measure_like || [];

    const getValue = (d) => {
      let totalValue = 0;
      measureIndices.forEach(mIdx => {
        if (mIdx < 0 || mIdx >= measures.length) return;
        if (!pivotInfo || !pivotInfo.hasPivot) {
          const arr = d.values || (d.properties && d.properties._values);
          if (arr && arr[mIdx] !== undefined) {
            totalValue += parseFloat(arr[mIdx]) || 0;
          }
        } else {
          const mName = measures[mIdx] ? measures[mIdx].name : null;
          if (showAllPivots) {
            const arr = d.values || (d.properties && d.properties._values);
            if (arr && arr[mIdx] !== undefined) totalValue += parseFloat(arr[mIdx]) || 0;
          } else {
            const pKey = pivotInfo.pivotKeys[pivotIdx];
            const pData = d.pivotData || (d.properties && d.properties._pivotData);
            if (mName && pKey && pData && pData[mName] && pData[mName][pKey]) {
              totalValue += (pData[mName][pKey].value || 0);
            }
          }
        }
      });
      return totalValue || 0;
    };

    const getFormattedValue = (d) => {
      const val = getValue(d);
      const mIdx = measureIndices[0];
      const m = measures[mIdx];
      return this._applyLookerFormat(val, m ? m.value_format : null);
    };

    let rawItems = [];
    if (processed.type === 'regions') {
      dimIndices.forEach(dimIdx => {
        const dataMap = processed.dataMaps ? processed.dataMaps[dimIdx] : null;
        if (!dataMap) return;

        const features = (processed.autoFeatures && processed.autoFeatures[dimIdx]) || (processed.geojson && processed.geojson.features);
        if (features) {
          features.forEach(feature => {
            const props = feature.properties || {};
            let match = null;
            for (const key in props) {
              if (props[key]) {
                const cleanProp = this._normalizeName(props[key]);
                if (dataMap[cleanProp]) {
                  match = dataMap[cleanProp];
                  break;
                }
              }
            }
            if (match) {
              rawItems.push({
                position: this._getCentroid(feature.geometry, processed.isPlanar),
                values: match.values,
                pivotData: match.pivotData,
                drillLinks: match.drillLinks,
                dimLinks: match.dimLinks,
                name: match.rawName,
                feature: feature,
                dimIdx: dimIdx,
                allowedMeasures: measureIndices
              });
            }
          });
        }

        if (!processed.isPlanar) {
          Object.keys(dataMap).forEach(key => {
            const item = dataMap[key];
            const pos = this._coordinate(item.rawName);
            if (pos) {
              rawItems.push({
                position: pos,
                values: item.values,
                pivotData: item.pivotData,
                drillLinks: item.drillLinks,
                dimLinks: item.dimLinks,
                name: String(item.rawName),
                feature: null,
                dimIdx: dimIdx,
                allowedMeasures: measureIndices
              });
            }
          });
        }
      });
    } else if (processed.data) {
      rawItems = processed.data.map(p => ({ ...p, dimIdx: dimIndices[0], allowedMeasures: measureIndices }));
    }

    let safeItems = rawItems.filter(d => {
      if (!d.position || d.position.length < 2) return false;
      const [x, y] = d.position;
      if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
      if (!processed.isPlanar && (y < -90 || y > 90)) return false;
      return true;
    });

    if (hideNulls) {
      safeItems = safeItems.filter(d => {
        const val = getValue(d);
        return val !== null && val !== undefined && !isNaN(val) && Math.abs(val) > 0;
      });
    }

    const vals = safeItems.map(d => getValue(d)).filter(v => Number.isFinite(v));
    const nonZeroVals = vals.filter(v => v !== 0);
    const minVal = nonZeroVals.length ? Math.min(...nonZeroVals) : (vals.length ? Math.min(...vals) : null);
    const maxVal = nonZeroVals.length ? Math.max(...nonZeroVals) : (vals.length ? Math.max(...vals, 0.1) : 0.1);

    return {
      idx,
      type,
      measureStr,
      measureIndices,
      dimStr,
      dimIndices,
      showAllPivots,
      pivotIdx,
      hideNulls,
      sizeByValue,
      useGradient,
      startColorHex,
      endColorHex,
      startColor,
      radius,
      heightScale,
      opacity,
      zIndex,
      getValue,
      getFormattedValue,
      rawItems,
      safeItems,
      minVal,
      maxVal: Math.max(maxVal || 0.1, 0.1),
      rawMaxVal: nonZeroVals.length ? Math.max(...nonZeroVals) : null
    };
  },

  // --- SHARED LEGEND (Used by both 2D and 3D) ---
  _updateLegend: function (config, loadedIconsByLayer, queryResponse, processedData, resolvedLayers) {
    if (!config.show_legend) {
      this._legend.style.display = 'none';
      return;
    }

    const showValues = Boolean(config.show_legend_values);
    const measures = queryResponse.fields.measure_like || [];
    const byIdx = {};
    if (Array.isArray(resolvedLayers)) {
      resolvedLayers.forEach(rl => { byIdx[rl.idx] = rl; });
    }

    let html = '';
    for (let i = 1; i <= 4; i++) {
      const enabled = config[`layer${i}_enabled`] !== undefined ? config[`layer${i}_enabled`] : (i <= 2);
      if (!enabled) continue;

      const resolved = byIdx[i] || this._resolveLayerData(i, config, processedData, queryResponse);
      const customLabel = config[`layer${i}_legend_label`];
      const mappedNames = resolved.measureIndices
        .map(mIdx => measures[mIdx] ? (measures[mIdx].label_short || measures[mIdx].label) : '')
        .filter(Boolean);

      // Skip unmapped default layers (e.g. default Layer 2 measure_idx=1 on a 1-measure query)
      if (!customLabel && mappedNames.length === 0 && resolved.safeItems.length === 0) continue;

      const label = (customLabel && customLabel.trim() !== '')
        ? customLabel.trim()
        : (mappedNames.length > 0 ? mappedNames.join(' | ') : `Layer ${i}`);

      const color = resolved.startColorHex || '#ccc';
      const type = resolved.type;
      const useGradient = resolved.useGradient || type === 'heatmap';
      const endColor = resolved.endColorHex || color;

      let rangeHtml = '';
      if (showValues && type !== 'heatmap' && resolved.minVal !== null && resolved.rawMaxVal !== null) {
        const m = measures[resolved.measureIndices[0]];
        const fmt = m ? m.value_format : null;
        const minStr = this._applyLookerFormat(resolved.minVal, fmt, true);
        const maxStr = this._applyLookerFormat(resolved.rawMaxVal, fmt, true);
        rangeHtml = `<span class="legend-range">${this._escapeHtml(minStr)} - ${this._escapeHtml(maxStr)}</span>`;
      }

      let symbolHtml = '';
      if (type === 'icon') {
        const iconData = loadedIconsByLayer && loadedIconsByLayer[i];
        const url = iconData ? iconData.url : ICONS['factory'];
        symbolHtml = `<div class="legend-symbol" style="background-image: url('${this._escapeAttr(url)}');"></div>`;
      } else if (type === 'column') {
        const barColor1 = useGradient ? color : color;
        const barColor2 = useGradient ? `rgb(${this._interpolateColor(color, endColor, 0.5).join(',')})` : color;
        const barColor3 = useGradient ? endColor : color;
        symbolHtml = `<div class="legend-symbol legend-bars"><span style="height:6px;background:${barColor1};"></span><span style="height:10px;background:${barColor2};"></span><span style="height:14px;background:${barColor3};"></span></div>`;
      } else if (type === 'point' || type === 'bubble') {
        const style = useGradient
          ? `background: linear-gradient(135deg, ${color}, ${endColor});`
          : `background-color: ${color};`;
        symbolHtml = `<div class="legend-symbol legend-circle" style="${style}"></div>`;
      } else {
        const gradEnd = (type === 'heatmap' && color.toLowerCase() === endColor.toLowerCase())
          ? this._darkenHex(color, 0.35)
          : endColor;
        const gradStart = (type === 'heatmap' && color.toLowerCase() === endColor.toLowerCase())
          ? this._lightenHex(color, 0.55)
          : color;
        const style = useGradient
          ? `background: linear-gradient(to right, ${gradStart}, ${gradEnd});`
          : `background-color: ${color};`;
        symbolHtml = `<div class="legend-symbol legend-rect" style="${style}"></div>`;
      }

      html += `
        <div class="legend-item">
          ${symbolHtml}
          <div class="legend-label-wrap">
            <span>${this._escapeHtml(label)}</span>
            ${rangeHtml}
          </div>
        </div>`;
    }

    if (!html) {
      this._legend.style.display = 'none';
      return;
    }

    this._legend.style.display = 'block';
    this._legend.className = `map-legend ${config.legend_position || 'bottom-right'}`;
    this._legend.innerHTML = html;
  },

  // --- SHARED TOOLTIP HTML & DRILL LINKS ---
  _buildTooltipHtml: function (layerIdx, item, config, queryResponse) {
    if (!item || config.tooltip_mode === 'none') return null;

    let layerDimIdx = 0;
    let activeMeasureIndices = [];
    if (layerIdx) {
      const dimStr = config[`layer${layerIdx}_dimension_idx`];
      if (dimStr !== undefined && dimStr !== null && String(dimStr).trim() !== '') {
        const firstVal = parseInt(String(dimStr).split(',')[0].trim(), 10);
        if (!isNaN(firstVal)) layerDimIdx = firstVal;
      }
      const measStr = config[`layer${layerIdx}_measure_idx`];
      if (measStr !== undefined && measStr !== null && String(measStr).trim() !== '') {
        activeMeasureIndices = String(measStr).split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n));
      } else {
        activeMeasureIndices = [layerIdx - 1];
      }
    } else {
      activeMeasureIndices = (queryResponse.fields.measure_like || []).map((_, i) => i);
    }

    const rawName = (item.properties && (item.properties._name || item.properties.name)) || item.rawName || item.name || '';
    const cleanName = this._normalizeName(rawName);

    let aggregatedData = null;
    if (this._processedData && this._processedData.dataMaps &&
        this._processedData.dataMaps[layerDimIdx] &&
        this._processedData.dataMaps[layerDimIdx][cleanName]) {
      aggregatedData = this._processedData.dataMaps[layerDimIdx][cleanName];
    }

    const source = aggregatedData || (item.properties && item.properties._name ? {
      name: item.properties._name,
      values: item.properties._values,
      pivotData: item.properties._pivotData
    } : item);

    const name = source.rawName || source.name || rawName;
    const values = source.values || source._values || [];
    const pivotData = source.pivotData || source._pivotData;

    const showAllPivots = layerIdx ? (config[`layer${layerIdx}_show_all_pivots`] !== false) : true;
    const pivotIdx = layerIdx ? (Number(config[`layer${layerIdx}_pivot_idx`]) || 0) : 0;

    let html = "";
    if (config.tooltip_mode !== 'values' && name) {
      html += `<div style="font-weight:700; border-bottom:1px solid #CBD5E1; padding-bottom:4px; margin-bottom:5px;">${this._escapeHtml(name)}</div>`;
    }

    const measures = queryResponse.fields.measure_like || [];
    if (config.tooltip_mode !== 'name') {
      measures.forEach((m, idx) => {
        if (!activeMeasureIndices.includes(idx)) return;
        const mLabel = this._escapeHtml(m.label_short || m.label || m.name);

        if (pivotData && this._pivotInfo && this._pivotInfo.hasPivot) {
          html += `<div style="font-weight:600; margin-top:4px;">${mLabel}</div>`;
          html += `<div class="pivot-section">`;
          if (showAllPivots) {
            let total = 0;
            this._pivotInfo.pivotKeys.forEach((pk, pIdx) => {
              const pivotLabel = this._escapeHtml(this._pivotInfo.pivotLabels[pIdx] || pk);
              const pData = pivotData[m.name] && pivotData[m.name][pk];
              let val = '0';
              if (pData) {
                total += pData.value;
                val = this._applyLookerFormat(pData.value, m.value_format);
              }
              html += `<div class="pivot-value"><span class="pivot-label">${pivotLabel}:</span><span style="font-weight:600;">${this._escapeHtml(val)}</span></div>`;
            });
            const totalVal = this._applyLookerFormat(total, m.value_format);
            html += `<div class="pivot-value" style="border-top:1px solid #E2E8F0; margin-top:3px; padding-top:3px;"><span class="pivot-label">Total:</span><span style="font-weight:700;">${this._escapeHtml(totalVal)}</span></div>`;
          } else {
            const pk = this._pivotInfo.pivotKeys[pivotIdx];
            const pivotLabel = this._escapeHtml(this._pivotInfo.pivotLabels[pivotIdx] || pk || '');
            const pData = pivotData[m.name] && pivotData[m.name][pk];
            const val = pData ? this._applyLookerFormat(pData.value, m.value_format) : '0';
            html += `<div class="pivot-value"><span class="pivot-label">${pivotLabel}:</span><span style="font-weight:600;">${this._escapeHtml(val)}</span></div>`;
          }
          html += `</div>`;
        } else {
          const val = this._applyLookerFormat(values[idx], m.value_format);
          html += `<div style="display:flex; justify-content:space-between; gap:12px;"><span>${mLabel}:</span><span style="font-weight:600;">${this._escapeHtml(val)}</span></div>`;
        }
      });
    }

    return html || null;
  },

  _collectDrillLinks: function (resolved, item, queryResponse) {
    const props = (item && item.properties) ? item.properties : (item || {});
    const pivotData = props._pivotData || props.pivotData;
    const drillLinks = props._drillLinks || props.drillLinks;
    const dimLinks = props._dimLinks || props.dimLinks;
    const measures = queryResponse.fields.measure_like || [];
    const pivotInfo = this._pivotInfo || { hasPivot: false, pivotKeys: [] };
    const finalLinks = [];

    if (!pivotInfo.hasPivot && drillLinks) {
      resolved.measureIndices.forEach(mIdx => {
        if (drillLinks[mIdx] && drillLinks[mIdx].length > 0) {
          const mName = measures[mIdx] ? (measures[mIdx].label_short || measures[mIdx].label) : "Measure";
          drillLinks[mIdx].forEach(link => {
            finalLinks.push({ ...link, label: `${mName}: ${link.label}` });
          });
        }
      });
    } else if (pivotInfo.hasPivot && pivotData) {
      resolved.measureIndices.forEach(mIdx => {
        const mName = measures[mIdx] ? measures[mIdx].name : null;
        if (!mName || !pivotData[mName]) return;
        if (resolved.showAllPivots) {
          Object.values(pivotData[mName]).forEach(pVal => {
            if (Array.isArray(pVal.links)) finalLinks.push(...pVal.links);
          });
        } else {
          const pKey = pivotInfo.pivotKeys[resolved.pivotIdx];
          if (pKey && pivotData[mName][pKey] && Array.isArray(pivotData[mName][pKey].links)) {
            finalLinks.push(...pivotData[mName][pKey].links);
          }
        }
      });
    }

    // Fallback to dimension links when measure links are absent
    if (finalLinks.length === 0 && Array.isArray(dimLinks) && dimLinks.length > 0) {
      finalLinks.push(...dimLinks);
    }

    return finalLinks;
  },

  _openDrillMenu: function (resolved, item, event, queryResponse) {
    if (typeof LookerCharts === 'undefined' || !LookerCharts.Utils || !LookerCharts.Utils.openDrillMenu) return;
    const links = this._collectDrillLinks(resolved, item, queryResponse);
    if (links.length === 0) return;
    LookerCharts.Utils.openDrillMenu({ links, event });
  },

  _detectPivots: function (queryResponse) {
    const pivotFields = (queryResponse.fields && queryResponse.fields.pivots) || [];
    if (pivotFields.length === 0) {
      return { hasPivot: false, pivotKeys: [], pivotField: null, pivotLabels: [] };
    }
    const pivotKeys = queryResponse.pivots ? queryResponse.pivots.map(p => p.key) : [];
    const pivotLabels = queryResponse.pivots ? queryResponse.pivots.map(p => {
      if (typeof p.data === 'object') return Object.values(p.data).join(' | ');
      return p.key;
    }) : pivotKeys;

    return { hasPivot: true, pivotKeys, pivotField: pivotFields[0], pivotLabels };
  },

  // --- ANTIMERIDIAN-SAFE GEOGRAPHIC BOUNDS (Shared by 3D _autoCamera & 2D Mercator) ---
  _computeGeoBounds: function (features, points, opts = {}) {
    const buckets = new Uint8Array(360);
    const lons = [];
    const lats = [];

    const visitCoord = (coord) => {
      if (!Array.isArray(coord) || coord.length < 2) return;
      const [lon, lat] = coord;
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) return;
      const normLon = ((lon + 540) % 360) - 180;
      const clampedLat = Math.max(-82, Math.min(82, lat));
      const b = Math.floor(((normLon + 180) % 360 + 360) % 360);
      buckets[b] = 1;
      lons.push(normLon);
      lats.push(clampedLat);
    };

    const visitDeep = (coords) => {
      if (!Array.isArray(coords) || !coords.length) return;
      if (typeof coords[0] === 'number') {
        visitCoord(coords);
      } else {
        for (let i = 0; i < coords.length; i++) visitDeep(coords[i]);
      }
    };

    if (opts.preferConus && Array.isArray(features) && features.length > 0) {
      const conusFeatures = features.filter(f => {
        const c = this._getCentroid(f.geometry, false);
        return c[0] >= -126 && c[0] <= -66 && c[1] >= 24 && c[1] <= 50;
      });
      if (conusFeatures.length >= 2) {
        conusFeatures.forEach(f => visitDeep(f.geometry && f.geometry.coordinates));
      } else {
        features.forEach(f => visitDeep(f.geometry && f.geometry.coordinates));
      }
    } else if (Array.isArray(features)) {
      features.forEach(f => {
        // Skip Antarctica in world backdrop unless explicitly in active data
        if (opts.skipAntarctica && f.properties) {
          const n = this._normalizeName(f.properties.name || '');
          if (n === 'antarctica') return;
        }
        visitDeep(f.geometry && f.geometry.coordinates);
      });
    }

    if (Array.isArray(points)) {
      points.forEach(p => visitCoord(p));
    }

    if (!lons.length || !lats.length) return null;

    // Find the largest contiguous circular run of empty 1-degree longitude buckets
    let bestStart = 0;
    let bestLen = 0;
    let curStart = -1;
    let curLen = 0;
    for (let i = 0; i < 720; i++) {
      const idx = i % 360;
      if (buckets[idx] === 0) {
        if (curStart === -1) curStart = i;
        curLen++;
        if (curLen > bestLen && curLen <= 360) {
          bestLen = curLen;
          bestStart = curStart;
        }
      } else {
        curStart = -1;
        curLen = 0;
      }
    }

    let cutLon = -180;
    let minULon = Infinity;
    let maxULon = -Infinity;
    if (bestLen >= 10 && bestLen < 360) {
      const midBucket = (bestStart + bestLen / 2) % 360;
      cutLon = midBucket - 180;
      for (let i = 0; i < lons.length; i++) {
        const u = lons[i] < cutLon ? lons[i] + 360 : lons[i];
        if (u < minULon) minULon = u;
        if (u > maxULon) maxULon = u;
      }
    } else {
      cutLon = -180;
      minULon = -180;
      maxULon = 180;
    }

    let minLat = Infinity;
    let maxLat = -Infinity;
    for (let i = 0; i < lats.length; i++) {
      if (lats[i] < minLat) minLat = lats[i];
      if (lats[i] > maxLat) maxLat = lats[i];
    }

    const lonSpan = Math.max(0.02, maxULon - minULon);
    const centerLon = (((minULon + maxULon) / 2 + 540) % 360) - 180;

    return { cutLon, minULon, maxULon, minLat, maxLat, lonSpan, centerLon };
  },

  // Frame data automatically when camera inputs are still at their France defaults.
  _autoCamera: function (config, processed) {
    const isDefaultCamera =
      Number(config.center_lat ?? 46) === 46 &&
      Number(config.center_lng ?? 2) === 2 &&
      Number(config.zoom ?? 4) === 4;
    if (!isDefaultCamera || typeof deck === 'undefined' || !deck.WebMercatorViewport) return config;

    const shouldFrame =
      config.map_layer_source === 'auto' ||
      config.map_layer_source === 'us_states' ||
      config.map_layer_source === 'world_countries' ||
      config.map_layer_source === 'custom' ||
      processed.type === 'points';
    if (!shouldFrame) return config;

    let features = [];
    let pts = [];
    if (processed.type === 'points') {
      pts = processed.data.map(p => p.position).filter(Boolean);
    } else if (processed.autoFeatures) {
      for (const [idx, featList] of Object.entries(processed.autoFeatures)) {
        features.push(...featList);
        if (!featList.length && processed.dataMaps && processed.dataMaps[idx]) {
          Object.values(processed.dataMaps[idx]).forEach(item => {
            const c = this._coordinate(item.rawName);
            if (c) pts.push(c);
          });
        }
      }
    } else if (processed.geojson && processed.geojson.features) {
      features = processed.geojson.features;
    }

    const isUsOnly = Boolean(
      processed.isUsOnly ||
      config.map_layer_source === 'us_states'
    );
    const bounds = this._computeGeoBounds(features, pts, {
      preferConus: isUsOnly,
      skipAntarctica: !features.some(f => this._normalizeName(f.properties && f.properties.name) === 'antarctica')
    });
    if (!bounds) return config;

    const width = this._container.clientWidth || 800;
    const height = this._container.clientHeight || 600;
    const halfSpan = Math.min(179.5, bounds.lonSpan / 2);
    const viewport = new deck.WebMercatorViewport({ width, height });
    // Web Mercator zoom & latitude are longitude-translation invariant: center at 0 then restore centerLon.
    const view = viewport.fitBounds(
      [[-halfSpan, Math.max(-80, bounds.minLat)], [halfSpan, Math.min(80, bounds.maxLat)]],
      { padding: Math.floor(Math.min(width, height) * 0.12), maxZoom: 8, minExtent: 0.01 }
    );
    return {
      ...config,
      center_lat: view.latitude,
      center_lng: bounds.centerLon,
      zoom: Math.max(0.5, view.zoom)
    };
  },

  _stateNames: function () {
    const stateNames = "AK Alaska|AL Alabama|AR Arkansas|AS American Samoa|AZ Arizona|CA California|CO Colorado|CT Connecticut|" +
      "DC District of Columbia|DE Delaware|FL Florida|GA Georgia|GU Guam|HI Hawaii|IA Iowa|ID Idaho|" +
      "IL Illinois|IN Indiana|KS Kansas|KY Kentucky|LA Louisiana|MA Massachusetts|MD Maryland|ME Maine|" +
      "MI Michigan|MN Minnesota|MO Missouri|MP Commonwealth of the Northern Mariana Islands|MS Mississippi|" +
      "MT Montana|NC North Carolina|ND North Dakota|NE Nebraska|NH New Hampshire|NJ New Jersey|NM New Mexico|" +
      "NV Nevada|NY New York|OH Ohio|OK Oklahoma|OR Oregon|PA Pennsylvania|PR Puerto Rico|RI Rhode Island|" +
      "SC South Carolina|SD South Dakota|TN Tennessee|TX Texas|UT Utah|VA Virginia|VI United States Virgin Islands|" +
      "VT Vermont|WA Washington|WI Wisconsin|WV West Virginia|WY Wyoming";
    return stateNames.split('|').map(item => [item.slice(0, 2), item.slice(3)]);
  },

  // Local region auto-detection (never sends query values to any external geocoder).
  _autoRegions: async function (data, config, dims, measures, is2D) {
    const indices = new Set();
    for (let i = 1; i <= 4; i++) {
      const enabled = config[`layer${i}_enabled`] !== undefined ? config[`layer${i}_enabled`] : (i <= 2);
      if (!enabled) continue;
      const rawD = config[`layer${i}_dimension_idx`];
      const parts = String((rawD === undefined || rawD === null || String(rawD).trim() === '') ? '0' : rawD).split(',');
      for (const part of parts) {
        if (!/^\d+$/.test(part.trim()) || !dims[Number(part)]) {
          throw new Error(`Check the dimension indices for layer ${i}. The first dimension is 0.`);
        }
        indices.add(Number(part));
      }
    }

    const normalize = value => this._normalizeName(value).replace(/[’']/g, '').replace(/[-.\s]+/g, ' ').trim();
    const groups = { world: new Map(), states: new Map(), europe: new Map() };
    const add = (group, source, name, ...aliases) => {
      const target = { source, name };
      for (const alias of [name, ...aliases]) {
        if (alias) groups[group].set(normalize(alias), target);
      }
    };

    const regions = {
      france_regions: [
        ["Île-de-France", "Ile de France", "Paris Region"],
        ["Centre-Val de Loire"],
        ["Bourgogne-Franche-Comté", "Burgundy-Franche-Comte"],
        ["Normandie", "Normandy"],
        ["Hauts-de-France"],
        ["Grand Est"],
        ["Pays de la Loire"],
        ["Bretagne", "Brittany"],
        ["Nouvelle-Aquitaine"],
        ["Occitanie", "Occitania"],
        ["Auvergne-Rhône-Alpes"],
        ["Provence-Alpes-Côte d'Azur", "PACA"],
        ["Corse", "Corsica"]
      ],
      germany_states: [
        ["Baden-Württemberg", "Baden-Wuerttemberg"],
        ["Bayern", "Bavaria"],
        ["Berlin"],
        ["Brandenburg"],
        ["Bremen"],
        ["Hamburg"],
        ["Hessen", "Hesse"],
        ["Mecklenburg-Vorpommern", "Mecklenburg-Western Pomerania"],
        ["Niedersachsen", "Lower Saxony"],
        ["Nordrhein-Westfalen", "North Rhine-Westphalia"],
        ["Rheinland-Pfalz", "Rhineland-Palatinate"],
        ["Saarland"],
        ["Sachsen-Anhalt", "Saxony-Anhalt"],
        ["Sachsen", "Saxony"],
        ["Schleswig-Holstein"],
        ["Thüringen", "Thuringia"]
      ],
      spain_communities: [
        ["Castilla-Leon", "Castilla y Leon", "Castile and Leon"],
        ["Cataluña", "Catalonia", "Catalunya"],
        ["Ceuta"],
        ["Murcia", "Region of Murcia"],
        ["La Rioja"],
        ["Baleares", "Balearic Islands", "Illes Balears"],
        ["Canarias", "Canary Islands"],
        ["Cantabria"],
        ["Andalucia", "Andalusia"],
        ["Asturias"],
        ["Valencia", "Valencian Community", "Comunidad Valenciana"],
        ["Melilla"],
        ["Navarra", "Navarre"],
        ["Galicia"],
        ["Aragon"],
        ["Madrid", "Comunidad de Madrid"],
        ["Extremadura"],
        ["Castilla-La Mancha"],
        ["Pais Vasco", "Basque Country", "Euskadi"]
      ],
      italy_regions: [
        ["Piemonte", "Piedmont"],
        ["Valle d'Aosta/Vallée d'Aoste", "Valle d'Aosta", "Aosta Valley"],
        ["Liguria"],
        ["Lombardia", "Lombardy"],
        ["Trentino-Alto Adige/Südtirol", "Trentino-Alto Adige", "Trentino-South Tyrol"],
        ["Veneto"],
        ["Friuli-Venezia Giulia"],
        ["Emilia-Romagna"],
        ["Marche"],
        ["Toscana", "Tuscany"],
        ["Umbria"],
        ["Lazio", "Latium"],
        ["Campania"],
        ["Abruzzo"],
        ["Molise"],
        ["Puglia", "Apulia"],
        ["Basilicata"],
        ["Calabria"],
        ["Sicilia", "Sicily"],
        ["Sardegna", "Sardinia"]
      ],
      uk_regions: [
        ["North East", "North East England"],
        ["North West", "North West England"],
        ["Yorkshire and The Humber", "Yorkshire"],
        ["East Midlands"],
        ["West Midlands"],
        ["Eastern", "East of England"],
        ["London", "Greater London"],
        ["South East", "South East England"],
        ["South West", "South West England"]
      ]
    };

    for (const [source, entries] of Object.entries(regions)) {
      for (const [canonicalName, ...aliases] of entries) {
        add('europe', source, canonicalName, ...aliases);
      }
    }
    for (const [code, name] of this._stateNames()) {
      add('states', 'us_states', name, code, `US-${code}`);
    }

    const countries = [
      ":Kosovo", ":N. Cyprus", ":Somaliland", "AEARE:United Arab Emirates:UAE", "AFAFG:Afghanistan", "ALALB:Albania",
      "AMARM:Armenia", "AOAGO:Angola", "AQATA:Antarctica", "ARARG:Argentina", "ATAUT:Austria", "AUAUS:Australia",
      "AZAZE:Azerbaijan", "BABIH:Bosnia and Herz.:Bosnia and Herzegovina", "BDBGD:Bangladesh", "BEBEL:Belgium",
      "BFBFA:Burkina Faso", "BGBGR:Bulgaria", "BIBDI:Burundi", "BJBEN:Benin", "BNBRN:Brunei", "BOBOL:Bolivia",
      "BRBRA:Brazil", "BSBHS:Bahamas", "BTBTN:Bhutan", "BWBWA:Botswana", "BYBLR:Belarus", "BZBLZ:Belize",
      "CACAN:Canada", "CDCOD:Dem. Rep. Congo:Democratic Republic of the Congo", "CFCAF:Central African Rep.:Central African Republic",
      "CGCOG:Congo:Republic of the Congo", "CHCHE:Switzerland", "CICIV:Côte d'Ivoire:Ivory Coast", "CLCHL:Chile",
      "CMCMR:Cameroon", "CNCHN:China", "COCOL:Colombia", "CRCRI:Costa Rica", "CUCUB:Cuba", "CYCYP:Cyprus",
      "CZCZE:Czechia:Czech Republic", "DEDEU:Germany", "DJDJI:Djibouti", "DKDNK:Denmark",
      "DODOM:Dominican Rep.:Dominican Republic", "DZDZA:Algeria", "ECECU:Ecuador", "EEEST:Estonia", "EGEGY:Egypt",
      "EHESH:W. Sahara:Western Sahara", "ERERI:Eritrea", "ESESP:Spain", "ETETH:Ethiopia", "FIFIN:Finland",
      "FJFJI:Fiji", "FKFLK:Falkland Is.:Falkland Islands", "FRFRA:France", "GAGAB:Gabon", "GBGBR:United Kingdom:UK:Great Britain",
      "GEGEO:Georgia", "GHGHA:Ghana", "GLGRL:Greenland", "GMGMB:Gambia", "GNGIN:Guinea", "GQGNQ:Eq. Guinea:Equatorial Guinea",
      "GRGRC:Greece", "GTGTM:Guatemala", "GWGNB:Guinea-Bissau", "GYGUY:Guyana", "HNHND:Honduras", "HRHRV:Croatia",
      "HTHTI:Haiti", "HUHUN:Hungary", "IDIDN:Indonesia", "IEIRL:Ireland", "ILISR:Israel", "ININD:India", "IQIRQ:Iraq",
      "IRIRN:Iran", "ISISL:Iceland", "ITITA:Italy", "JMJAM:Jamaica", "JOJOR:Jordan", "JPJPN:Japan", "KEKEN:Kenya",
      "KGKGZ:Kyrgyzstan", "KHKHM:Cambodia", "KPPRK:North Korea", "KRKOR:South Korea:Korea", "KWKWT:Kuwait",
      "KZKAZ:Kazakhstan", "LALAO:Laos", "LBLBN:Lebanon", "LKLKA:Sri Lanka", "LRLBR:Liberia", "LSLSO:Lesotho",
      "LTLTU:Lithuania", "LULUX:Luxembourg", "LVLVA:Latvia", "LYLBY:Libya", "MAMAR:Morocco", "MDMDA:Moldova",
      "MEMNE:Montenegro", "MGMDG:Madagascar", "MKMKD:Macedonia:North Macedonia", "MLMLI:Mali", "MMMMR:Myanmar",
      "MNMNG:Mongolia", "MRMRT:Mauritania", "MWMWI:Malawi", "MXMEX:Mexico", "MYMYS:Malaysia", "MZMOZ:Mozambique",
      "NANAM:Namibia", "NCNCL:New Caledonia", "NENER:Niger", "NGNGA:Nigeria", "NINIC:Nicaragua", "NLNLD:Netherlands",
      "NONOR:Norway", "NPNPL:Nepal", "NZNZL:New Zealand", "OMOMN:Oman", "PAPAN:Panama", "PEPER:Peru",
      "PGPNG:Papua New Guinea", "PHPHL:Philippines", "PKPAK:Pakistan", "PLPOL:Poland", "PRPRI:Puerto Rico",
      "PSPSE:Palestine", "PTPRT:Portugal", "PYPRY:Paraguay", "QAQAT:Qatar", "ROROU:Romania", "RSSRB:Serbia",
      "RURUS:Russia:Russian Federation", "RWRWA:Rwanda", "SASAU:Saudi Arabia", "SBSLB:Solomon Is.:Solomon Islands",
      "SDSDN:Sudan", "SESWE:Sweden", "SISVN:Slovenia", "SKSVK:Slovakia", "SLSLE:Sierra Leone", "SNSEN:Senegal",
      "SOSOM:Somalia", "SRSUR:Suriname", "SSSSD:S. Sudan:South Sudan", "SVSLV:El Salvador", "SYSYR:Syria",
      "SZSWZ:eSwatini:Eswatini", "TDTCD:Chad", "TFATF:Fr. S. Antarctic Lands", "TGTGO:Togo", "THTHA:Thailand",
      "TJTJK:Tajikistan", "TLTLS:Timor-Leste", "TMTKM:Turkmenistan", "TNTUN:Tunisia", "TRTUR:Turkey:Turkiye",
      "TTTTO:Trinidad and Tobago", "TWTWN:Taiwan", "TZTZA:Tanzania", "UAUKR:Ukraine", "UGUGA:Uganda",
      "USUSA:United States of America:United States:USA", "UYURY:Uruguay", "UZUZB:Uzbekistan", "VEVEN:Venezuela",
      "VNVNM:Vietnam:Viet Nam", "VUVUT:Vanuatu", "YEYEM:Yemen", "ZAZAF:South Africa", "ZMZMB:Zambia", "ZWZWE:Zimbabwe"
    ];

    const english = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
    for (const item of countries) {
      const parts = item.split(':');
      const codes = parts[0];
      const name = parts[1];
      const extraAliases = parts.slice(2);
      const aliases = [...extraAliases];
      if (codes) {
        const code = codes.slice(0, 2);
        aliases.push(code, codes.slice(2));
        if (english) aliases.push(english.of(code));
      }
      add('world', 'world_countries', name, ...aliases);
    }

    const selections = {};
    const sources = new Set();
    let hasRawCoords = false;

    for (const idx of indices) {
      const dim = dims[idx];
      const hint = [dim.name.split('.').pop(), dim.label_short, dim.map_layer && dim.map_layer.name, dim.map_layer_name]
        .filter(Boolean).join(' ').toLowerCase().replace(/_/g, ' ');
      const values = data.map(row => row[dim.name] && row[dim.name].value).filter(v => v != null && String(v).trim());
      if (!values.length) {
        throw new Error(`No locations found for dimension ${idx}. Check the query or layer settings.`);
      }
      if (values.every(v => this._coordinate(v))) {
        selections[idx] = new Map();
        hasRawCoords = true;
        continue;
      }

      const keys = new Set(values.map(normalize));
      const countryHint = /\bcountr(?:y|ies)\b/.test(hint);
      const stateHint = /\bstates?\b/.test(hint);
      const nonRegionHint = /\b(city|cities|county|postal|zip)\b/.test(hint);

      const candidates = Object.entries(groups).map(([group, lookup]) => {
        if (countryHint && group !== 'world') return null;
        let matched = 0;
        const matchedKeys = [];
        for (const key of keys) {
          if (lookup.has(key)) {
            matched++;
            matchedKeys.push(key);
          }
        }
        if (matched === 0) return null;
        if (nonRegionHint && matched < keys.size) return null;
        const genericDirection = matchedKeys.every(k => /^(north|south) (west|east)$|^eastern$/.test(k));
        if (group === 'europe' && genericDirection && !/\b(uk|england|eer)\b/.test(hint)) return null;

        const ratio = matched / keys.size;
        // Guard against random text columns matching 1 stray word (e.g. "Georgia")
        if (keys.size >= 5 && matched < 2 && ratio < 0.15) return null;

        let score = matched * 100 + ratio * 50;
        if (matched === keys.size) score += 10000;
        if (stateHint && group === 'world') score -= 5000;
        if (stateHint && group === 'states') score += 20;
        return { group, lookup, matched, ratio, score, fullMatch: matched === keys.size };
      }).filter(Boolean).sort((a, b) => b.score - a.score);

      if (!candidates.length) {
        throw new Error(`Could not auto-detect regions for dimension ${idx}. Choose a Region Map Source manually in Plot or use lat/lng coordinates.`);
      }

      const winner = candidates[0];
      selections[idx] = new Map();
      for (const key of keys) {
        const target = winner.lookup.get(key);
        if (target) {
          sources.add(target.source);
          selections[idx].set(key, target);
        }
      }
    }

    const isUsOnly = sources.size === 1 && sources.has('us_states') && !hasRawCoords;
    const useAlbersUs = Boolean(is2D && isUsOnly);

    const featureLookup = new Map();
    const backgroundFeatures = [];

    await Promise.all([...sources].map(async source => {
      const url = (useAlbersUs && source === 'us_states')
        ? 'https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/states-albers-10m.json'
        : this._getGeoJSONUrl({ map_layer_source: source });
      const collection = await this._loadSingleGeoJSON(url).catch(() => {
        throw new Error('Could not load map boundaries. Check access to cdn.jsdelivr.net / boundary data sources.');
      });
      for (const feature of collection.features) {
        const props = feature.properties || {};
        const key = normalize(props.name || props.nom || props.reg_name || props.EER13NM);
        if (key) featureLookup.set(`${source}:${key}`, feature);
        backgroundFeatures.push(feature);
      }
    }));

    const autoFeatures = {};
    for (const [idx, selection] of Object.entries(selections)) {
      autoFeatures[idx] = [];
      for (const { source, name } of new Set(selection.values())) {
        const key = normalize(name);
        const feature = featureLookup.get(`${source}:${key}`);
        if (feature) {
          autoFeatures[idx].push({ ...feature, properties: { ...feature.properties, name } });
        }
      }
    }

    const canonical = (idx, raw) => {
      const sel = selections[idx];
      if (!sel) return raw;
      const hit = sel.get(normalize(raw));
      return hit ? hit.name : raw;
    };
    const dataMaps = this._buildDataMaps(data, dims, measures, canonical);
    return {
      type: 'regions',
      dataMaps,
      autoFeatures,
      backgroundFeatures,
      isPlanar: useAlbersUs,
      isUsOnly,
      geometryKey: `auto:${[...sources].sort().join(',')}:${useAlbersUs ? 'albers' : 'merc'}`,
      measures,
      dims
    };
  },

  _coordinate: function (value) {
    const pair = Array.isArray(value) ? value : String(value).split(',');
    if (pair.length !== 2 || !pair.every(v => /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(String(v).trim()))) return null;
    const [lat, lng] = pair.map(Number);
    return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lng, lat] : null;
  },

  _prepareData: async function (data, config, queryResponse, is2D) {
    const measures = queryResponse.fields.measure_like || [];
    const dims = queryResponse.fields.dimension_like || [];

    const auto = config.map_layer_source === 'auto';
    const axis = (type, pattern, legacy) => dims.find(d => d.type === type) ||
      dims.find(d => auto ? pattern.test(d.name.split('.').pop()) : legacy.test(d.name));
    const latDim = axis('latitude', /(^|_)lat(itude)?(_|$)/i, /lat/i);
    const lonDim = axis('longitude', /(^|_)(lng|lon|long|longitude)(_|$)/i, /lng|lon/i);

    const isPointsMode = Boolean(latDim && lonDim);

    if (isPointsMode) {
      const points = data.map((row, idx) => {
        const pointData = this._extractRowData(row, measures, dims, idx);
        const labelVal = dims.find(d => d !== latDim && d !== lonDim);
        return {
          position: this._coordinate([row[latDim.name] && row[latDim.name].value, row[lonDim.name] && row[lonDim.name].value]),
          ...pointData,
          name: (labelVal && row[labelVal.name] && row[labelVal.name].value) ? String(row[labelVal.name].value) : "Point"
        };
      }).filter(p => p.position);

      let backgroundFeatures = [];
      if (is2D) {
        try {
          const world = await this._loadSingleGeoJSON(this._getGeoJSONUrl({ map_layer_source: 'world_countries' }));
          backgroundFeatures = world.features || [];
        } catch {
          backgroundFeatures = [];
        }
      }

      return {
        type: 'points',
        data: points,
        backgroundFeatures,
        isPlanar: false,
        isUsOnly: false,
        geometryKey: 'points',
        measures,
        dims
      };
    }

    if (auto) return this._autoRegions(data, config, dims, measures, is2D);

    const isUsManual = config.map_layer_source === 'us_states';
    let hasRawCoords = false;
    if (isUsManual && is2D && dims.length) {
      hasRawCoords = data.some(row => dims.some(d => this._coordinate(row[d.name] && row[d.name].value)));
    }
    const useAlbersUs = Boolean(is2D && isUsManual && !hasRawCoords);

    const url = useAlbersUs
      ? 'https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/states-albers-10m.json'
      : this._getGeoJSONUrl(config);
    let geojson = null;
    try {
      geojson = await this._loadGeoJSON(url);
    } catch (error) {
      console.warn("[Viz] GeoJSON load failed:", error);
      geojson = { type: "FeatureCollection", features: [] };
    }

    // Build US state code aliases when USA States is explicitly chosen
    let canonical = (_, value) => value;
    if (isUsManual) {
      const stateMap = new Map();
      for (const [code, name] of this._stateNames()) {
        for (const alias of [code, `US-${code}`, name]) {
          stateMap.set(this._normalizeName(alias), name);
        }
      }
      canonical = (_, value) => stateMap.get(this._normalizeName(value)) || value;
    }

    const dataMaps = this._buildDataMaps(data, dims, measures, canonical);
    return {
      type: 'regions',
      dataMaps: dataMaps,
      geojson: geojson,
      backgroundFeatures: (geojson && geojson.features) || [],
      isPlanar: useAlbersUs,
      isUsOnly: isUsManual,
      geometryKey: `manual:${config.map_layer_source}:${config.custom_geojson_url || ''}:${useAlbersUs ? 'albers' : 'merc'}`,
      measures,
      dims
    };
  },

  _extractRowData: function (row, measures, dims, rowIdx) {
    const hasPivot = this._pivotInfo && this._pivotInfo.hasPivot;
    const pivotKeys = this._pivotInfo.pivotKeys;
    const dimLinks = [];
    dims.forEach(d => {
      if (row[d.name] && Array.isArray(row[d.name].links)) {
        dimLinks.push(...row[d.name].links);
      }
    });

    if (!hasPivot) {
      return {
        values: measures.map(m => row[m.name] ? parseFloat(row[m.name].value) || 0 : 0),
        formattedValues: measures.map(m => row[m.name] ? (row[m.name].rendered || row[m.name].value) : ''),
        drillLinks: measures.map(m => Array.isArray(row[m.name] && row[m.name].links) ? row[m.name].links : []),
        dimLinks,
        dimensionValues: dims.map(d => row[d.name] ? row[d.name].value : ''),
        pivotData: null
      };
    }

    const pivotData = {};
    measures.forEach((m) => {
      pivotData[m.name] = {};
      const measureCell = row[m.name];
      if (measureCell && typeof measureCell === 'object') {
        pivotKeys.forEach((pivotKey) => {
          const pivotCell = measureCell[pivotKey];
          if (pivotCell) {
            pivotData[m.name][pivotKey] = {
              value: parseFloat(pivotCell.value) || 0,
              formatted: pivotCell.rendered || pivotCell.value || '0',
              links: Array.isArray(pivotCell.links) ? pivotCell.links : []
            };
          } else {
            pivotData[m.name][pivotKey] = { value: 0, formatted: '0', links: [] };
          }
        });
      }
    });

    const values = [];
    measures.forEach((m) => {
      let total = 0;
      pivotKeys.forEach(pk => {
        if (pivotData[m.name] && pivotData[m.name][pk]) {
          total += pivotData[m.name][pk].value;
        }
      });
      values.push(total);
    });

    return {
      values,
      formattedValues: values.map(v => v.toString()),
      drillLinks: [],
      dimLinks,
      dimensionValues: dims.map(d => row[d.name] ? row[d.name].value : ''),
      pivotData
    };
  },

  _buildDataMaps: function (data, dims, measures, canonical = (_, value) => value) {
    const dataMaps = {};

    dims.forEach((dim, dimIdx) => {
      dataMaps[dimIdx] = Object.create(null);
      data.forEach((row, rowIdx) => {
        const rawName = canonical(dimIdx, row[dim.name] && row[dim.name].value);

        if (rawName) {
          const clean = this._normalizeName(rawName);
          const rowData = this._extractRowData(row, measures, dims, rowIdx);

          if (dataMaps[dimIdx][clean]) {
            const existing = dataMaps[dimIdx][clean];
            existing.values = existing.values.map((v, i) => v + (rowData.values[i] || 0));

            if (rowData.pivotData && existing.pivotData) {
              Object.keys(rowData.pivotData).forEach(mName => {
                Object.keys(rowData.pivotData[mName]).forEach(pk => {
                  if (!existing.pivotData[mName]) existing.pivotData[mName] = {};
                  if (!existing.pivotData[mName][pk]) {
                    existing.pivotData[mName][pk] = {
                      ...rowData.pivotData[mName][pk],
                      links: [...(rowData.pivotData[mName][pk].links || [])]
                    };
                  } else {
                    existing.pivotData[mName][pk].value += rowData.pivotData[mName][pk].value;
                    if (Array.isArray(rowData.pivotData[mName][pk].links)) {
                      existing.pivotData[mName][pk].links.push(...rowData.pivotData[mName][pk].links);
                    }
                  }
                });
              });
            }
            if (Array.isArray(rowData.drillLinks)) {
              rowData.drillLinks.forEach((lArr, i) => {
                if (Array.isArray(lArr) && lArr.length) {
                  if (!existing.drillLinks[i]) existing.drillLinks[i] = [];
                  existing.drillLinks[i].push(...lArr);
                }
              });
            }
            if (Array.isArray(rowData.dimLinks) && rowData.dimLinks.length) {
              existing.dimLinks.push(...rowData.dimLinks);
            }
          } else {
            dataMaps[dimIdx][clean] = {
              ...rowData,
              drillLinks: Array.isArray(rowData.drillLinks) ? rowData.drillLinks.map(l => Array.isArray(l) ? [...l] : []) : [],
              dimLinks: Array.isArray(rowData.dimLinks) ? [...rowData.dimLinks] : [],
              rawName: rawName
            };
          }
        }
      });
    });
    return dataMaps;
  },

  // =========================================================================
  // 2D MULTI-LAYER VECTOR + CANVAS HEATMAP ENGINE (Keyless, Zero WebGL)
  // =========================================================================

  _bind2DInteractions: function () {
    const stage = this._map2d;
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let startTx = 0;
    let startTy = 0;
    let moved = false;

    this._map2dControls.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn || !this._last2dRenderArgs) return;
      e.stopPropagation();
      const action = btn.dataset.action;
      if (action === 'reset') {
        this._cam2d = { k: 1, tx: 0, ty: 0 };
      } else {
        const factor = action === 'zoom-in' ? 1.35 : 1 / 1.35;
        const nextK = Math.max(0.8, Math.min(12, this._cam2d.k * factor));
        const ratio = nextK / this._cam2d.k;
        this._cam2d = { k: nextK, tx: this._cam2d.tx * ratio, ty: this._cam2d.ty * ratio };
      }
      this._render2DScene();
    });

    stage.addEventListener('wheel', (e) => {
      if (!this._last2dRenderArgs || this._last2dRenderArgs.isPrint) return;
      e.preventDefault();
      const rect = stage.getBoundingClientRect();
      const mx = e.clientX - rect.left - rect.width / 2;
      const my = e.clientY - rect.top - rect.height / 2;
      const factor = e.deltaY < 0 ? 1.2 : 1 / 1.2;
      const nextK = Math.max(0.8, Math.min(12, this._cam2d.k * factor));
      const ratio = nextK / this._cam2d.k;
      this._cam2d = {
        k: nextK,
        tx: mx - (mx - this._cam2d.tx) * ratio,
        ty: my - (my - this._cam2d.ty) * ratio
      };
      this._map2dTooltip.hidden = true;
      this._render2DScene();
    }, { passive: false });

    stage.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('.map2d-controls') || !this._last2dRenderArgs) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      startTx = this._cam2d.tx;
      startTy = this._cam2d.ty;
    });

    this._onWindowPointerMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (!moved && Math.hypot(dx, dy) > 4) {
        moved = true;
        stage.classList.add('is-dragging');
        this._map2dTooltip.hidden = true;
      }
      if (moved) {
        this._cam2d.tx = startTx + dx;
        this._cam2d.ty = startTy + dy;
        this._render2DScene();
      }
    };
    window.addEventListener('pointermove', this._onWindowPointerMove);

    this._onWindowPointerUp = () => {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove('is-dragging');
      if (moved) {
        this._suppress2DClickUntil = Date.now() + 120;
      }
    };
    window.addEventListener('pointerup', this._onWindowPointerUp);
  },

  _create2DProjector: function (processed, resolvedLayers, width, height) {
    const hasColumns = resolvedLayers.some(rl => rl.type === 'column' && rl.safeItems.length > 0);
    const padLeft = 24;
    const padRight = 24;
    const padTop = hasColumns ? 58 : 24;
    const padBottom = 34;
    const availW = Math.max(120, width - padLeft - padRight);
    const availH = Math.max(120, height - padTop - padBottom);
    const cx = width / 2;
    const cy = height / 2;
    const cam = this._cam2d || { k: 1, tx: 0, ty: 0 };

    const applyCam = (bx, by) => [
      cx + (bx - cx) * cam.k + cam.tx,
      cy + (by - cy) * cam.k + cam.ty
    ];

    if (processed.isPlanar) {
      // Pre-projected Albers USA (states-albers-10m.json: [0..975] x [0..610])
      const minX = 0, maxX = 975, minY = 0, maxY = 610;
      const usPadTop = hasColumns ? 44 : 18;
      const usPadBottom = 38;
      const usAvailH = Math.max(120, height - usPadTop - usPadBottom);
      const scale = Math.min(availW / (maxX - minX), usAvailH / (maxY - minY));
      const ox = padLeft + (availW - (maxX - minX) * scale) / 2 - minX * scale;
      const oy = usPadTop + (usAvailH - (maxY - minY) * scale) / 2 - minY * scale;

      const projectBase = ([x, y]) => [ox + x * scale, oy + y * scale];
      const project = (pt) => {
        const [bx, by] = projectBase(pt);
        return applyCam(bx, by);
      };
      return {
        isPlanar: true,
        cutLon: null,
        clipBounds: null,
        project,
        projectBase,
        baseTransform: `translate(${cx + cam.tx} ${cy + cam.ty}) scale(${cam.k}) translate(${-cx} ${-cy})`,
        lonSpan: 58
      };
    }

    // Web Mercator projection with antimeridian-safe bounds
    const activeFeatures = [];
    const activePoints = [];
    resolvedLayers.forEach(rl => {
      rl.safeItems.forEach(item => {
        if (item.feature) activeFeatures.push(item.feature);
        if (item.position) activePoints.push(item.position);
      });
    });

    const hasAntarcticaData = activeFeatures.some(
      f => this._normalizeName(f.properties && f.properties.name) === 'antarctica'
    );

    // Frame on active matched features when available (avoids shrinking Europe to fit empty overseas territories),
    // while keeping the full global frame for wide multi-continent World maps.
    let frameFeatures = activeFeatures.length ? activeFeatures : (processed.backgroundFeatures || []);
    if (activeFeatures.length >= 4 && processed.backgroundFeatures && processed.backgroundFeatures.length > 120) {
      const activeBounds = this._computeGeoBounds(activeFeatures, activePoints, { skipAntarctica: !hasAntarcticaData });
      if (activeBounds && activeBounds.lonSpan > 160) {
        frameFeatures = processed.backgroundFeatures;
      }
    }

    const bounds = processed.type === 'points'
      ? this._computeGeoBounds([], activePoints.length ? activePoints : [[0, 20]], {})
      : this._computeGeoBounds(frameFeatures, activePoints, {
          preferConus: processed.isUsOnly,
          skipAntarctica: !hasAntarcticaData
        });

    let cutLon = bounds ? bounds.cutLon : -180;
    let minULon = bounds ? bounds.minULon : -180;
    let maxULon = bounds ? bounds.maxULon : 180;
    let minLat = bounds ? bounds.minLat : -58;
    let maxLat = bounds ? bounds.maxLat : 74;

    // Add breathing room for points-only mode so edge markers & labels never clip the frame
    if (processed.type === 'points') {
      const spanLon = Math.max(4, maxULon - minULon);
      const spanLat = Math.max(3, maxLat - minLat);
      const padLon = spanLon * 0.14;
      const padLat = spanLat * 0.18;
      const midLon = (minULon + maxULon) / 2;
      const midLat = (minLat + maxLat) / 2;
      minULon = midLon - spanLon / 2 - padLon;
      maxULon = midLon + spanLon / 2 + padLon;
      minLat = Math.max(-80, midLat - spanLat / 2 - padLat);
      maxLat = Math.min(80, midLat + spanLat / 2 + padLat);
    }

    const mercX = (uLon) => (uLon + 180) / 360;
    const mercY = (lat) => {
      const clamped = Math.max(-82, Math.min(82, lat));
      const rad = clamped * Math.PI / 180;
      return 0.5 - Math.log(Math.tan(Math.PI / 4 + rad / 2)) / (2 * Math.PI);
    };

    const mx0 = mercX(minULon);
    const mx1 = mercX(maxULon);
    const my0 = mercY(maxLat); // north is smaller y
    const my1 = mercY(minLat);
    const spanX = Math.max(1e-5, mx1 - mx0);
    const spanY = Math.max(1e-5, my1 - my0);
    const scale = Math.min(availW / spanX, availH / spanY);
    const ox = padLeft + (availW - spanX * scale) / 2 - mx0 * scale;
    const oy = padTop + (availH - spanY * scale) / 2 - my0 * scale;

    const projectUnwrappedBase = (uLon, lat) => [ox + mercX(uLon) * scale, oy + mercY(lat) * scale];
    const projectBase = ([lon, lat]) => {
      const norm = ((lon + 540) % 360) - 180;
      const uLon = norm < cutLon ? norm + 360 : norm;
      return projectUnwrappedBase(uLon, lat);
    };
    const project = (pt) => {
      const [bx, by] = projectBase(pt);
      return applyCam(bx, by);
    };

    // Clip rect in base pixel space matching [cutLon, cutLon + 360] so antimeridian copies never overflow
    const clipX0 = ox + mercX(cutLon) * scale;
    const clipX1 = ox + mercX(cutLon + 360) * scale;

    return {
      isPlanar: false,
      cutLon,
      clipBounds: { x: clipX0, width: clipX1 - clipX0, y: -1e5, height: 2e5 },
      project,
      projectBase,
      projectUnwrappedBase,
      baseTransform: `translate(${cx + cam.tx} ${cy + cam.ty}) scale(${cam.k}) translate(${-cx} ${-cy})`,
      lonSpan: Math.max(0.5, maxULon - minULon)
    };
  },

  _ringToSvgPath: function (ring, proj, thinPx) {
    if (!ring || ring.length < 3) return '';
    if (proj.isPlanar) {
      let d = '';
      let lastX = null, lastY = null;
      let count = 0;
      for (let i = 0; i < ring.length; i++) {
        const [px, py] = proj.projectBase(ring[i]);
        if (count === 0 || i === ring.length - 1 || Math.hypot(px - lastX, py - lastY) >= thinPx) {
          d += (count === 0 ? 'M' : 'L') + px.toFixed(1) + ',' + py.toFixed(1);
          lastX = px;
          lastY = py;
          count++;
        }
      }
      return count >= 3 ? d + 'Z' : '';
    }

    // Unwrap ring continuously to eliminate cross-map antimeridian slashes
    const cut = proj.cutLon;
    const unwrapped = new Array(ring.length);
    let prevLon = ((ring[0][0] + 540) % 360) - 180;
    if (prevLon < cut) prevLon += 360;
    let minLon = prevLon;
    let maxLon = prevLon;
    unwrapped[0] = [prevLon, ring[0][1]];

    for (let i = 1; i < ring.length; i++) {
      let lon = ((ring[i][0] + 540) % 360) - 180;
      while (lon - prevLon > 180) lon -= 360;
      while (lon - prevLon < -180) lon += 360;
      prevLon = lon;
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      unwrapped[i] = [lon, ring[i][1]];
    }

    // Polar-wrapping rings (e.g. Antarctica spanning ~360 deg): pin seam cleanly at -82 deg
    const isPolarWrap = (maxLon - minLon) > 330;
    const emitCopy = (shiftLon) => {
      let d = '';
      let lastX = null, lastY = null;
      let count = 0;
      for (let i = 0; i < unwrapped.length; i++) {
        const uLon = unwrapped[i][0] + shiftLon;
        const lat = unwrapped[i][1];
        const [px, py] = proj.projectUnwrappedBase(uLon, lat);
        if (count === 0 || i === unwrapped.length - 1 || Math.hypot(px - lastX, py - lastY) >= thinPx) {
          d += (count === 0 ? 'M' : 'L') + px.toFixed(1) + ',' + py.toFixed(1);
          lastX = px;
          lastY = py;
          count++;
        }
      }
      if (count < 3) return '';
      if (isPolarWrap) {
        // Close cleanly along the southern Mercator boundary instead of slashing diagonally
        const [ex, ey] = proj.projectUnwrappedBase(unwrapped[unwrapped.length - 1][0] + shiftLon, -82);
        const [sx, sy] = proj.projectUnwrappedBase(unwrapped[0][0] + shiftLon, -82);
        d += `L${ex.toFixed(1)},${ey.toFixed(1)}L${sx.toFixed(1)},${sy.toFixed(1)}`;
      }
      return d + 'Z';
    };

    let out = emitCopy(0);
    if (!isPolarWrap) {
      if (maxLon > cut + 360) out += emitCopy(-360);
      if (minLon < cut) out += emitCopy(360);
    }
    return out;
  },

  _geometryToSvgPath: function (geometry, proj, thinPx) {
    if (!geometry || !geometry.coordinates) return '';
    if (geometry.type === 'Polygon') {
      return geometry.coordinates.map(r => this._ringToSvgPath(r, proj, thinPx)).join('');
    }
    if (geometry.type === 'MultiPolygon') {
      let d = '';
      for (let i = 0; i < geometry.coordinates.length; i++) {
        const poly = geometry.coordinates[i];
        for (let j = 0; j < poly.length; j++) {
          d += this._ringToSvgPath(poly[j], proj, thinPx);
        }
      }
      return d;
    }
    return '';
  },

  _show2DTooltip: function (event, layerIdx, item, config, queryResponse) {
    const html = this._buildTooltipHtml(layerIdx, item, config, queryResponse);
    if (!html) {
      this._map2dTooltip.hidden = true;
      return;
    }
    const tip = this._map2dTooltip;
    tip.innerHTML = html;
    tip.style.backgroundColor = config.tooltip_bg_color || '#FFFFFF';
    tip.hidden = false;

    const box = this._wrapper.getBoundingClientRect();
    let x = 16;
    let y = 16;
    if (event && typeof event.clientX === 'number') {
      x = event.clientX - box.left + 12;
      y = event.clientY - box.top - tip.offsetHeight - 10;
    } else if (event && event.target && event.target.getBoundingClientRect) {
      const r = event.target.getBoundingClientRect();
      x = r.left + r.width / 2 - box.left + 10;
      y = r.top - box.top - tip.offsetHeight - 8;
    }
    const clampedX = Math.max(6, Math.min(x, box.width - tip.offsetWidth - 6));
    const clampedY = y < 6 ? Math.min(box.height - tip.offsetHeight - 6, (event && typeof event.clientY === 'number' ? event.clientY - box.top + 14 : 12)) : y;
    tip.style.left = `${clampedX}px`;
    tip.style.top = `${clampedY}px`;
  },

  _hide2DTooltip: function () {
    this._map2dTooltip.hidden = true;
  },

  _attach2DShapeEvents: function (el, resolved, item, config, queryResponse) {
    const show = (e) => this._show2DTooltip(e, resolved.idx, item, config, queryResponse);
    const hide = () => this._hide2DTooltip();
    el.addEventListener('pointerenter', show);
    el.addEventListener('pointermove', show);
    el.addEventListener('pointerleave', hide);
    el.addEventListener('focus', show);
    el.addEventListener('blur', hide);

    const links = this._collectDrillLinks(resolved, item, queryResponse);
    if (links.length > 0 && typeof LookerCharts !== 'undefined' && LookerCharts.Utils && LookerCharts.Utils.openDrillMenu) {
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      const onDrill = (e) => {
        if (this._suppress2DClickUntil && Date.now() < this._suppress2DClickUntil) return;
        e.stopPropagation();
        this._hide2DTooltip();
        LookerCharts.Utils.openDrillMenu({ links, event: e });
      };
      el.addEventListener('click', onDrill);
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onDrill(e);
        }
      });
    }
  },

  _render2DHeatmapCanvas: function (resolved, proj, width, height, zoomFactor) {
    const canvas = document.createElement('canvas');
    canvas.className = 'map2d-layer map2d-heatmap';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const w = Math.max(1, Math.round(width));
    const h = Math.max(1, Math.round(height));
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const offCtx = off.getContext('2d', { willReadFrequently: true });
    if (!offCtx) return canvas;

    const baseR = Math.max(22, Math.min(68, 18 + Math.sqrt(Math.max(100, resolved.radius)) * 0.25));
    const r = baseR * Math.min(2.1, Math.sqrt(Math.max(0.8, zoomFactor)));

    for (let i = 0; i < resolved.safeItems.length; i++) {
      const item = resolved.safeItems[i];
      const [sx, sy] = proj.project(item.position);
      if (sx < -r || sx > w + r || sy < -r || sy > h + r) continue;
      const val = Math.max(0, resolved.getValue(item));
      const weight = Math.max(0.1, Math.pow(val / resolved.maxVal, 0.72));
      const peakAlpha = Math.min(0.85, weight * 0.72);
      const grad = offCtx.createRadialGradient(sx, sy, 0, sx, sy, r);
      grad.addColorStop(0, `rgba(0,0,0,${peakAlpha.toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(0,0,0,${(peakAlpha * 0.45).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      offCtx.fillStyle = grad;
      offCtx.beginPath();
      offCtx.arc(sx, sy, r, 0, Math.PI * 2);
      offCtx.fill();
    }

    const imgData = offCtx.getImageData(0, 0, w, h);
    const px = imgData.data;

    // Build 256-entry color LUT from startColorHex -> endColorHex
    const sameColor = resolved.startColorHex.toLowerCase() === resolved.endColorHex.toLowerCase();
    const cStart = sameColor ? this._lightenHex(resolved.startColorHex, 0.5) : resolved.startColorHex;
    const cEnd = sameColor ? this._darkenHex(resolved.startColorHex, 0.28) : resolved.endColorHex;
    const lut = new Uint8ClampedArray(256 * 4);
    for (let a = 0; a < 256; a++) {
      if (a < 6) {
        lut[a * 4 + 3] = 0;
        continue;
      }
      const t = (a - 6) / 249;
      const rgb = this._interpolateColor(cStart, cEnd, t);
      const feathered = Math.min(1, Math.pow(t, 0.65) * 1.15) * resolved.opacity;
      lut[a * 4] = rgb[0];
      lut[a * 4 + 1] = rgb[1];
      lut[a * 4 + 2] = rgb[2];
      lut[a * 4 + 3] = Math.round(feathered * 255);
    }

    for (let i = 0; i < px.length; i += 4) {
      const a = px[i + 3];
      if (a === 0) continue;
      const o = a * 4;
      px[i] = lut[o];
      px[i + 1] = lut[o + 1];
      px[i + 2] = lut[o + 2];
      px[i + 3] = lut[o + 3];
    }
    offCtx.putImageData(imgData, 0, 0);

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(off, 0, 0, canvas.width, canvas.height);
    }
    return canvas;
  },

  _render2DScene: function () {
    const args = this._last2dRenderArgs;
    if (!args) return;
    const { processed, config, queryResponse, resolvedLayers, loadedIconsByLayer, isPrint, fallbackReason } = args;

    const width = this._map2d.clientWidth || this._wrapper.clientWidth || 800;
    const height = this._map2d.clientHeight || this._wrapper.clientHeight || 560;
    const svgNS = 'http://www.w3.org/2000/svg';

    // Controls and footer visibility & collision avoidance with Legend
    const legPos = config.legend_position || 'bottom-right';
    this._map2dControls.style.display = isPrint ? 'none' : 'flex';
    this._map2dControls.classList.toggle('shift-right', legPos === 'top-left');

    if (isPrint) {
      this._map2dFooter.style.display = 'none';
    } else {
      this._map2dFooter.style.display = 'block';
      this._map2dFooter.classList.toggle('shift-right', legPos === 'bottom-left');
      this._map2dFooter.textContent = fallbackReason === 'webgl2'
        ? '2D keyless mode (WebGL 2 unavailable) · Enable hardware acceleration for 3D'
        : '2D keyless mode · Add Mapbox token in Plot for 3D & basemaps';
    }

    const proj = this._create2DProjector(processed, resolvedLayers, width, height);
    const thinPx = Math.max(0.6, 1.0 / Math.max(1, this._cam2d.k));
    const frag = document.createDocumentFragment();

    const makeSvg = (zIndex) => {
      const svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('class', 'map2d-layer');
      svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
      svg.setAttribute('width', String(width));
      svg.setAttribute('height', String(height));
      svg.style.zIndex = String(zIndex);
      return svg;
    };

    const makeClippedGroup = (svg, clipId) => {
      const g = document.createElementNS(svgNS, 'g');
      g.setAttribute('transform', proj.baseTransform);
      if (proj.clipBounds) {
        const defs = document.createElementNS(svgNS, 'defs');
        const cp = document.createElementNS(svgNS, 'clipPath');
        cp.setAttribute('id', clipId);
        const rect = document.createElementNS(svgNS, 'rect');
        rect.setAttribute('x', String(proj.clipBounds.x));
        rect.setAttribute('y', String(proj.clipBounds.y));
        rect.setAttribute('width', String(proj.clipBounds.width));
        rect.setAttribute('height', String(proj.clipBounds.height));
        cp.appendChild(rect);
        defs.appendChild(cp);
        svg.appendChild(defs);
        g.setAttribute('clip-path', `url(#${clipId})`);
      }
      svg.appendChild(g);
      return g;
    };

    // 1. Neutral Base Geography Silhouette (z=0)
    const bgFeatures = processed.backgroundFeatures || [];
    if (bgFeatures.length > 0) {
      const bgSvg = makeSvg(0);
      const bgGroup = makeClippedGroup(bgSvg, 'map2d-clip-bg');
      const hasAntarcticaData = resolvedLayers.some(rl =>
        rl.safeItems.some(it => this._normalizeName(it.name) === 'antarctica')
      );
      for (let i = 0; i < bgFeatures.length; i++) {
        const f = bgFeatures[i];
        if (!hasAntarcticaData && processed.type !== 'points' &&
            this._normalizeName(f.properties && f.properties.name) === 'antarctica') {
          continue;
        }
        const d = this._geometryToSvgPath(f.geometry, proj, thinPx);
        if (!d) continue;
        const path = document.createElementNS(svgNS, 'path');
        path.setAttribute('d', d);
        path.setAttribute('fill-rule', 'evenodd');
        path.setAttribute('fill', processed.type === 'points' ? '#EEF2F7' : '#E8EEF5');
        path.setAttribute('stroke', '#CBD5E1');
        path.setAttribute('stroke-width', '0.9');
        path.setAttribute('vector-effect', 'non-scaling-stroke');
        bgGroup.appendChild(path);
      }
      frag.appendChild(bgSvg);
    }

    // Track multiple concurrent column layers so side-by-side 2D vertical columns never fully overlap
    const columnLayers = resolvedLayers.filter(rl => rl.type === 'column' && rl.safeItems.length > 0);
    const columnSlotMap = new Map();
    columnLayers.forEach((rl, slot) => columnSlotMap.set(rl.idx, slot));
    const colTopOffsetByLayer = new Map();

    // 2. Render each enabled layer strictly in ascending zIndex order
    const sortedLayers = [...resolvedLayers].sort((a, b) => a.zIndex - b.zIndex);

    sortedLayers.forEach((resolved, orderPos) => {
      const domZ = 10 + orderPos * 2;
      const items = resolved.safeItems;
      if (!items.length) return;

      const getFillHex = (item) => {
        if (!resolved.useGradient) return resolved.startColorHex;
        const val = Math.max(0, resolved.getValue(item));
        const rgb = this._interpolateColor(resolved.startColorHex, resolved.endColorHex, val / resolved.maxVal);
        return `rgb(${rgb[0]},${rgb[1]},${rgb[2]})`;
      };

      if (resolved.type === 'geojson') {
        if (processed.type !== 'regions') return;
        const svg = makeSvg(domZ);
        const g = makeClippedGroup(svg, `map2d-clip-l${resolved.idx}`);
        items.forEach(item => {
          if (!item.feature) return;
          const d = this._geometryToSvgPath(item.feature.geometry, proj, thinPx);
          if (!d) return;
          const path = document.createElementNS(svgNS, 'path');
          path.setAttribute('d', d);
          path.setAttribute('fill-rule', 'evenodd');
          path.setAttribute('fill', getFillHex(item));
          path.setAttribute('fill-opacity', String(resolved.opacity));
          path.setAttribute('stroke', '#FFFFFF');
          path.setAttribute('stroke-width', '1.1');
          path.setAttribute('vector-effect', 'non-scaling-stroke');
          path.setAttribute('class', 'map2d-shape map2d-region');
          path.setAttribute('aria-label', `${item.name}: ${resolved.getFormattedValue(item)}`);
          this._attach2DShapeEvents(path, resolved, item, config, queryResponse);
          g.appendChild(path);
        });
        frag.appendChild(svg);
      } else if (resolved.type === 'heatmap') {
        const heatCanvas = this._render2DHeatmapCanvas(resolved, proj, width, height, this._cam2d.k);
        heatCanvas.style.zIndex = String(domZ);
        frag.appendChild(heatCanvas);

        // Transparent hit-circles right above the heatmap canvas for tooltips & drill menus
        const hitSvg = makeSvg(domZ + 1);
        const hitR = Math.max(10, Math.min(26, 8 + Math.sqrt(Math.max(100, resolved.radius)) * 0.08));
        items.forEach(item => {
          const [sx, sy] = proj.project(item.position);
          if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) return;
          const circle = document.createElementNS(svgNS, 'circle');
          circle.setAttribute('cx', sx.toFixed(1));
          circle.setAttribute('cy', sy.toFixed(1));
          circle.setAttribute('r', hitR.toFixed(1));
          circle.setAttribute('fill', 'transparent');
          circle.setAttribute('class', 'map2d-shape');
          circle.setAttribute('aria-label', `${item.name}: ${resolved.getFormattedValue(item)}`);
          this._attach2DShapeEvents(circle, resolved, item, config, queryResponse);
          hitSvg.appendChild(circle);
        });
        frag.appendChild(hitSvg);
      } else if (resolved.type === 'column') {
        const svg = makeSvg(domZ);
        const barW = Math.max(8, Math.min(18, 6 + Math.sqrt(Math.max(100, resolved.radius)) * 0.035));
        const maxBarH = Math.max(44, Math.min(92, 46 + Math.log10(Math.max(1, resolved.heightScale)) * 8));
        const colSlot = columnSlotMap.get(resolved.idx) || 0;
        const colCount = columnLayers.length;
        const xOffset = colCount > 1 ? (colSlot - (colCount - 1) / 2) * (barW + 2) : 0;

        // Sort north-to-south so foreground columns overlap naturally
        const projected = items.map(item => {
          const [sx, sy] = proj.project(item.position);
          const val = Math.max(0, resolved.getValue(item));
          const barH = Math.max(5, (val / resolved.maxVal) * maxBarH);
          return { item, sx: sx + xOffset, sy, barH };
        }).sort((a, b) => a.sy - b.sy);

        const labelHeightByItem = new Map();
        projected.forEach(({ item, sx, sy, barH }) => {
          if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 60) return;
          labelHeightByItem.set(item, barH);

          // Ground anchor shadow ellipse
          const shadow = document.createElementNS(svgNS, 'ellipse');
          shadow.setAttribute('cx', sx.toFixed(1));
          shadow.setAttribute('cy', sy.toFixed(1));
          shadow.setAttribute('rx', (barW * 0.65).toFixed(1));
          shadow.setAttribute('ry', '2.5');
          shadow.setAttribute('fill', 'rgba(15, 23, 42, 0.22)');
          svg.appendChild(shadow);

          const rect = document.createElementNS(svgNS, 'rect');
          rect.setAttribute('x', (sx - barW / 2).toFixed(1));
          rect.setAttribute('y', (sy - barH).toFixed(1));
          rect.setAttribute('width', barW.toFixed(1));
          rect.setAttribute('height', barH.toFixed(1));
          rect.setAttribute('rx', '2.5');
          rect.setAttribute('fill', getFillHex(item));
          rect.setAttribute('fill-opacity', String(Math.min(1, Math.max(0.25, resolved.opacity))));
          rect.setAttribute('stroke', 'rgba(255,255,255,0.9)');
          rect.setAttribute('stroke-width', '1');
          rect.setAttribute('class', 'map2d-shape map2d-bar');
          rect.setAttribute('aria-label', `${item.name}: ${resolved.getFormattedValue(item)}`);
          this._attach2DShapeEvents(rect, resolved, item, config, queryResponse);
          svg.appendChild(rect);
        });
        colTopOffsetByLayer.set(resolved.idx, labelHeightByItem);
        frag.appendChild(svg);
      } else if (resolved.type === 'point' || resolved.type === 'bubble') {
        const svg = makeSvg(domZ);
        const isBubble = resolved.type === 'bubble';
        const baseR = isBubble
          ? Math.max(14, Math.min(34, 12 + Math.sqrt(Math.max(100, resolved.radius)) * 0.09))
          : Math.max(4.5, Math.min(20, 3.5 + Math.sqrt(Math.max(100, resolved.radius)) * 0.045));

        const projected = items.map(item => {
          const [sx, sy] = proj.project(item.position);
          const val = Math.max(0, resolved.getValue(item));
          let r = baseR;
          if (isBubble) {
            r = Math.max(4.5, Math.min(baseR, Math.sqrt(val / resolved.maxVal) * baseR));
          } else if (resolved.sizeByValue) {
            r = Math.max(3.5, Math.min(28, Math.sqrt(val / resolved.maxVal) * Math.max(baseR * 1.8, 16)));
          }
          return { item, sx, sy, r };
        }).sort((a, b) => b.r - a.r); // Largest bubbles first so smaller ones remain clickable

        projected.forEach(({ item, sx, sy, r }) => {
          if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) return;
          const circle = document.createElementNS(svgNS, 'circle');
          circle.setAttribute('cx', sx.toFixed(1));
          circle.setAttribute('cy', sy.toFixed(1));
          circle.setAttribute('r', r.toFixed(1));
          circle.setAttribute('fill', getFillHex(item));
          circle.setAttribute('fill-opacity', String(resolved.opacity));
          circle.setAttribute('stroke', '#FFFFFF');
          circle.setAttribute('stroke-width', '1.2');
          circle.setAttribute('class', 'map2d-shape map2d-dot');
          circle.setAttribute('aria-label', `${item.name}: ${resolved.getFormattedValue(item)}`);
          this._attach2DShapeEvents(circle, resolved, item, config, queryResponse);
          svg.appendChild(circle);
        });
        frag.appendChild(svg);
      } else if (resolved.type === 'icon') {
        const svg = makeSvg(domZ);
        const iconData = loadedIconsByLayer && loadedIconsByLayer[resolved.idx];
        const iconOk = Boolean(iconData && iconData.ok && iconData.url);
        const baseSize = Math.max(18, Math.min(42, 18 + Math.sqrt(Math.max(100, resolved.radius)) * 0.08));

        items.forEach(item => {
          const [sx, sy] = proj.project(item.position);
          if (sx < -50 || sx > width + 50 || sy < -50 || sy > height + 50) return;
          const val = Math.max(0, resolved.getValue(item));
          const size = resolved.sizeByValue
            ? Math.max(14, Math.min(48, 14 + Math.sqrt(val / resolved.maxVal) * (baseSize * 0.9)))
            : baseSize;

          if (iconOk) {
            const img = document.createElementNS(svgNS, 'image');
            img.setAttribute('href', iconData.url);
            img.setAttributeNS('http://www.w3.org/1999/xlink', 'href', iconData.url);
            img.setAttribute('x', (sx - size / 2).toFixed(1));
            img.setAttribute('y', (sy - size).toFixed(1));
            img.setAttribute('width', size.toFixed(1));
            img.setAttribute('height', size.toFixed(1));
            img.setAttribute('opacity', String(resolved.opacity));
            img.setAttribute('class', 'map2d-shape map2d-icon');
            img.setAttribute('aria-label', `${item.name}: ${resolved.getFormattedValue(item)}`);
            this._attach2DShapeEvents(img, resolved, item, config, queryResponse);
            svg.appendChild(img);
          } else {
            // Crisp pin-badge fallback if icon image failed to load
            const g = document.createElementNS(svgNS, 'g');
            g.setAttribute('class', 'map2d-shape map2d-dot');
            const c = document.createElementNS(svgNS, 'circle');
            c.setAttribute('cx', sx.toFixed(1));
            c.setAttribute('cy', (sy - size * 0.35).toFixed(1));
            c.setAttribute('r', (size * 0.32).toFixed(1));
            c.setAttribute('fill', getFillHex(item));
            c.setAttribute('fill-opacity', String(resolved.opacity));
            c.setAttribute('stroke', '#FFFFFF');
            c.setAttribute('stroke-width', '1.5');
            g.appendChild(c);
            this._attach2DShapeEvents(g, resolved, item, config, queryResponse);
            svg.appendChild(g);
          }
        });
        frag.appendChild(svg);
      }
    });

    // 3. On-Map Value Labels Layer (Always on top of all data layers, matching 3D)
    const labelLayers = sortedLayers.filter(rl => Boolean(config[`layer${rl.idx}_show_labels`]) && rl.safeItems.length > 0);
    if (labelLayers.length > 0) {
      const labelSvg = makeSvg(500);
      labelLayers.forEach(resolved => {
        const fontSize = Number(config[`layer${resolved.idx}_label_size`]) || 12;
        const textColor = config[`layer${resolved.idx}_label_color`] || '#FFFFFF';
        const bgColor = config[`layer${resolved.idx}_label_bg_color`] || '#000000';
        const userOffsetY = Number(config[`layer${resolved.idx}_label_offset_y`]) || 0;
        const barHeights = colTopOffsetByLayer.get(resolved.idx);

        resolved.safeItems.forEach(item => {
          const [sx, sy] = proj.project(item.position);
          if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) return;
          const textStr = String(resolved.getFormattedValue(item));
          const extraLift = (barHeights && userOffsetY === 0) ? -((barHeights.get(item) || 0) + fontSize * 0.85) : 0;
          const ly = sy + userOffsetY + extraLift;
          const estW = Math.max(22, textStr.length * fontSize * 0.62 + 10);
          const estH = fontSize + 6;

          const bg = document.createElementNS(svgNS, 'rect');
          bg.setAttribute('x', (sx - estW / 2).toFixed(1));
          bg.setAttribute('y', (ly - estH / 2).toFixed(1));
          bg.setAttribute('width', estW.toFixed(1));
          bg.setAttribute('height', estH.toFixed(1));
          bg.setAttribute('rx', '3');
          bg.setAttribute('fill', bgColor);
          bg.setAttribute('fill-opacity', '0.78');
          labelSvg.appendChild(bg);

          const txt = document.createElementNS(svgNS, 'text');
          txt.setAttribute('x', sx.toFixed(1));
          txt.setAttribute('y', ly.toFixed(1));
          txt.setAttribute('text-anchor', 'middle');
          txt.setAttribute('dominant-baseline', 'central');
          txt.setAttribute('fill', textColor);
          txt.setAttribute('font-size', String(fontSize));
          txt.setAttribute('font-weight', '700');
          txt.setAttribute('font-family', 'Arial, system-ui, sans-serif');
          txt.textContent = textStr;
          labelSvg.appendChild(txt);
        });
      });
      frag.appendChild(labelSvg);
    }

    this._map2dLayers.replaceChildren(frag);
  },

  // =========================================================================
  // 3D MAPBOX + DECK.GL ENGINE (Flat Mercator Locked)
  // =========================================================================

  _render3D: function (processed, config, queryResponse, details, loadedIconsByLayer) {
    const isPrint = Boolean(details && details.print);
    const geoLayerObjects = [];
    const labelLayerObjects = [];

    for (let i = 1; i <= 4; i++) {
      const enabled = config[`layer${i}_enabled`] !== undefined ? config[`layer${i}_enabled`] : (i <= 2);
      if (!enabled) continue;
      try {
        const resolved = this._resolveLayerData(i, config, processed, queryResponse);
        const iconData = loadedIconsByLayer && loadedIconsByLayer[i];
        const layer = this._buildSingleLayer3D(resolved, config, processed, queryResponse, iconData);
        if (layer) {
          geoLayerObjects.push({ layer, zIndex: resolved.zIndex });
        }
        if (config[`layer${i}_show_labels`]) {
          const labelLayer = this._buildLabelLayer3D(resolved, config);
          if (labelLayer) {
            labelLayerObjects.push({ layer: labelLayer, zIndex: resolved.zIndex });
          }
        }
      } catch (e) {
        console.error(`[Viz] Layer ${i} Error:`, e);
      }
    }

    geoLayerObjects.sort((a, b) => a.zIndex - b.zIndex);
    labelLayerObjects.sort((a, b) => a.zIndex - b.zIndex);
    const layers = [
      ...geoLayerObjects.map(obj => obj.layer),
      ...labelLayerObjects.map(obj => obj.layer)
    ];

    const getTooltip = ({ object, layer }) => {
      if (!object || config.tooltip_mode === 'none') return null;
      if (layer && layer.id && layer.id.includes('-labels')) return null;

      const layerMatch = layer && layer.id ? layer.id.match(/^layer-(\d+)-/) : null;
      const layerIdx = layerMatch ? parseInt(layerMatch[1], 10) : null;
      const html = this._buildTooltipHtml(layerIdx, object, config, queryResponse);
      if (!html) return null;

      return {
        html,
        style: {
          backgroundColor: config.tooltip_bg_color || '#fff',
          color: '#000',
          fontSize: '0.85em',
          padding: '8px',
          borderRadius: '4px',
          maxWidth: '300px'
        }
      };
    };

    const cfgLat = Number(config.center_lat ?? 46);
    const cfgLng = Number(config.center_lng ?? 2);
    const cfgZoom = Number(config.zoom ?? 4);
    const cfgPitch = this._parsePitch(config.pitch);

    const configChanged =
      this._prevConfig.lat !== cfgLat ||
      this._prevConfig.lng !== cfgLng ||
      this._prevConfig.zoom !== cfgZoom ||
      this._prevConfig.pitch !== cfgPitch;

    if (!this._viewState || configChanged) {
      this._viewState = {
        longitude: cfgLng,
        latitude: cfgLat,
        zoom: cfgZoom,
        pitch: cfgPitch,
        bearing: 0,
        transitionDuration: isPrint ? 0 : 500
      };
      this._prevConfig = { lat: cfgLat, lng: cfgLng, zoom: cfgZoom, pitch: cfgPitch };
    }

    const onViewStateChange = ({ viewState }) => {
      this._viewState = viewState;
      if (this._deck) this._deck.setProps({ viewState: this._viewState });
    };

    if (!this._deck) {
      this._deck = new deck.DeckGL({
        container: this._container,
        mapStyle: config.map_style,
        mapboxApiAccessToken: config.mapbox_token,
        // Lock Mapbox GL JS v2 to flat Mercator so basemap and Deck.GL layers stay aligned below zoom 6.
        mapOptions: { projection: 'mercator' },
        viewState: this._viewState,
        onViewStateChange: onViewStateChange,
        controller: true,
        layers: layers,
        getTooltip: getTooltip,
        glOptions: { preserveDrawingBuffer: true, willReadFrequently: true }
      });
    } else {
      this._deck.setProps({
        layers: layers,
        mapStyle: config.map_style,
        mapboxApiAccessToken: config.mapbox_token,
        getTooltip: getTooltip,
        viewState: this._viewState,
        controller: true,
        onViewStateChange: onViewStateChange
      });
    }
  },

  _buildLabelLayer3D: function (resolved, config) {
    if (!resolved.safeItems.length) return null;
    const idx = resolved.idx;
    const labelFontSize = Number(config[`layer${idx}_label_size`]) || 12;
    const labelColorHex = config[`layer${idx}_label_color`] || '#FFFFFF';
    const labelBgHex = config[`layer${idx}_label_bg_color`] || '#000000';
    const labelOffsetY = Number(config[`layer${idx}_label_offset_y`]) || 0;

    return new deck.TextLayer({
      id: `layer-${idx}-labels`,
      data: resolved.safeItems,
      pickable: false,
      getPosition: d => [d.position[0], d.position[1], 0],
      getText: d => resolved.getFormattedValue(d),
      getSize: labelFontSize,
      getColor: [...this._hexToRgb(labelColorHex), 255],
      getBackgroundColor: [...this._hexToRgb(labelBgHex), 180],
      background: true,
      backgroundPadding: [4, 2, 4, 2],
      getTextAnchor: 'middle',
      getAlignmentBaseline: 'center',
      fontFamily: 'Arial, sans-serif',
      fontWeight: 'bold',
      getPixelOffset: [0, labelOffsetY],
      billboard: true,
      updateTriggers: {
        getText: [resolved.measureStr, resolved.showAllPivots, resolved.pivotIdx],
        getSize: [labelFontSize],
        getColor: [labelColorHex],
        getBackgroundColor: [labelBgHex],
        getPixelOffset: [labelOffsetY]
      }
    });
  },

  _buildSingleLayer3D: function (resolved, config, processed, queryResponse, iconData) {
    const {
      idx, type, measureStr, dimStr, showAllPivots, pivotIdx, hideNulls, sizeByValue,
      useGradient, startColorHex, endColorHex, startColor, radius, heightScale, opacity,
      getValue, safeItems, maxVal
    } = resolved;

    const iconBillboard = config[`layer${idx}_icon_billboard`] !== false;
    const id = `layer-${idx}-${type}`;
    const updateTriggersBase = [measureStr, dimStr, useGradient, startColorHex, endColorHex, showAllPivots, pivotIdx, hideNulls, sizeByValue];

    // Never mutate cached boundary features shared across layers or updates
    const geoJsonFeatures = safeItems.filter(d => d.feature).map(d => ({
      ...d.feature,
      properties: {
        ...d.feature.properties,
        _values: d.values,
        _pivotData: d.pivotData,
        _drillLinks: d.drillLinks,
        _dimLinks: d.dimLinks,
        _name: d.name,
        _allowedMeasures: d.allowedMeasures
      }
    }));

    const onClickHandler = (info) => {
      if (!info || !info.object) return;
      this._openDrillMenu(resolved, info.object, {
        pageX: info.x,
        pageY: info.y,
        clientX: info.x,
        clientY: info.y
      }, queryResponse);
    };

    switch (type) {
      case 'geojson':
        if (processed.type !== 'regions' || geoJsonFeatures.length === 0) return null;
        return new deck.GeoJsonLayer({
          id,
          data: { type: "FeatureCollection", features: geoJsonFeatures },
          pickable: true,
          stroked: true,
          filled: true,
          getLineWidth: 1,
          getLineColor: [255, 255, 255],
          opacity,
          onClick: onClickHandler,
          getFillColor: d => {
            if (!useGradient) return startColor;
            return this._interpolateColor(startColorHex, endColorHex, getValue(d) / maxVal);
          },
          updateTriggers: { getFillColor: updateTriggersBase }
        });

      case 'column':
        if (safeItems.length === 0) return null;
        return new deck.ColumnLayer({
          id,
          data: safeItems,
          diskResolution: 6,
          radius,
          extruded: true,
          pickable: true,
          getPosition: d => d.position,
          getFillColor: d => {
            if (!useGradient) return startColor;
            return this._interpolateColor(startColorHex, endColorHex, getValue(d) / maxVal);
          },
          getLineColor: [255, 255, 255],
          getElevation: d => getValue(d) * heightScale,
          elevationScale: 1,
          opacity,
          onClick: onClickHandler,
          updateTriggers: {
            getFillColor: updateTriggersBase,
            getElevation: [...updateTriggersBase, heightScale]
          }
        });

      case 'point':
        if (safeItems.length === 0) return null;
        return new deck.ScatterplotLayer({
          id,
          data: safeItems,
          pickable: true,
          opacity,
          stroked: true,
          filled: true,
          radiusScale: 1,
          radiusMinPixels: 2,
          getPosition: d => d.position,
          getRadius: d => sizeByValue ? (Math.sqrt(getValue(d) / maxVal) * radius) : radius,
          getFillColor: d => {
            if (!useGradient) return startColor;
            return this._interpolateColor(startColorHex, endColorHex, getValue(d) / maxVal);
          },
          getLineColor: [255, 255, 255],
          onClick: onClickHandler,
          updateTriggers: {
            getFillColor: updateTriggersBase,
            getRadius: [...updateTriggersBase, radius, sizeByValue]
          }
        });

      case 'bubble':
        if (safeItems.length === 0) return null;
        return new deck.ScatterplotLayer({
          id,
          data: safeItems,
          pickable: true,
          opacity,
          stroked: true,
          filled: true,
          radiusScale: 1,
          radiusMinPixels: 2,
          getPosition: d => d.position,
          getRadius: d => Math.sqrt(getValue(d) / maxVal) * radius,
          getFillColor: d => {
            if (!useGradient) return startColor;
            return this._interpolateColor(startColorHex, endColorHex, getValue(d) / maxVal);
          },
          getLineColor: [255, 255, 255],
          onClick: onClickHandler,
          updateTriggers: {
            getFillColor: updateTriggersBase,
            getRadius: [...updateTriggersBase, radius]
          }
        });

      case 'icon': {
        if (safeItems.length === 0) return null;
        const groundedData = safeItems.map(d => ({ ...d, position: [d.position[0], d.position[1], 0] }));
        const iconW = iconData ? iconData.width : 128;
        const iconH = iconData ? iconData.height : 128;
        const iconMapping = {
          marker: { x: 0, y: 0, width: iconW, height: iconH, mask: false, anchorY: iconH }
        };
        return new deck.IconLayer({
          id,
          data: groundedData,
          pickable: true,
          opacity,
          iconAtlas: iconData ? iconData.url : ICONS['factory'],
          iconMapping,
          getIcon: () => 'marker',
          getPosition: d => d.position,
          getSize: d => {
            const baseSize = radius / 100;
            return sizeByValue ? baseSize * (getValue(d) / maxVal) : baseSize;
          },
          sizeScale: 1,
          sizeMinPixels: sizeByValue ? 1 : 20,
          billboard: iconBillboard,
          autoHighlight: false,
          onClick: onClickHandler,
          updateTriggers: {
            getSize: [...updateTriggersBase, radius, sizeByValue],
            getIcon: [iconData ? iconData.url : '']
          }
        });
      }

      case 'heatmap':
        if (safeItems.length === 0) return null;
        return new deck.HeatmapLayer({
          id,
          data: safeItems,
          pickable: true,
          getPosition: d => d.position,
          getWeight: d => getValue(d),
          radiusPixels: Math.max(12, radius / 500),
          colorRange: this._generateColorRange(startColorHex, endColorHex),
          updateTriggers: { getWeight: updateTriggersBase }
        });

      default:
        return null;
    }
  },

  // =========================================================================
  // UTILITIES & ZERO-DEPENDENCY TOPOJSON DECODER
  // =========================================================================

  _decodeTopoJSON: function (topology) {
    const objectNames = Object.keys(topology.objects || {});
    if (!objectNames.length) return { type: 'FeatureCollection', features: [] };
    const preferred = objectNames.find(k => k === 'states' || k === 'countries') || objectNames[0];
    const obj = topology.objects[preferred];

    const transform = topology.transform;
    const decodePoint = (pt) => transform
      ? [pt[0] * transform.scale[0] + transform.translate[0], pt[1] * transform.scale[1] + transform.translate[1]]
      : [pt[0], pt[1]];

    const decodedArcs = (topology.arcs || []).map(arc => {
      let x = 0;
      let y = 0;
      return arc.map(pt => {
        if (transform) {
          x += pt[0];
          y += pt[1];
          return [x * transform.scale[0] + transform.translate[0], y * transform.scale[1] + transform.translate[1]];
        }
        return [pt[0], pt[1]];
      });
    });

    const stitchRing = (indices) => {
      const coords = [];
      for (let i = 0; i < indices.length; i++) {
        const idx = indices[i];
        const pts = idx < 0 ? decodedArcs[~idx].slice().reverse() : decodedArcs[idx];
        const start = coords.length > 0 ? 1 : 0;
        for (let j = start; j < pts.length; j++) coords.push(pts[j]);
      }
      return coords;
    };

    const convertGeometry = (g) => {
      if (!g) return null;
      switch (g.type) {
        case 'Point': return { type: 'Point', coordinates: decodePoint(g.coordinates) };
        case 'MultiPoint': return { type: 'MultiPoint', coordinates: g.coordinates.map(decodePoint) };
        case 'LineString': return { type: 'LineString', coordinates: stitchRing(g.arcs) };
        case 'MultiLineString': return { type: 'MultiLineString', coordinates: g.arcs.map(stitchRing) };
        case 'Polygon': return { type: 'Polygon', coordinates: g.arcs.map(stitchRing) };
        case 'MultiPolygon': return { type: 'MultiPolygon', coordinates: g.arcs.map(poly => poly.map(stitchRing)) };
        case 'GeometryCollection':
          return { type: 'GeometryCollection', geometries: (g.geometries || []).map(convertGeometry).filter(Boolean) };
        default:
          return null;
      }
    };

    if (obj.type === 'GeometryCollection') {
      return {
        type: 'FeatureCollection',
        features: (obj.geometries || []).map(g => ({
          type: 'Feature',
          id: g.id,
          properties: g.properties || {},
          geometry: convertGeometry(g)
        })).filter(f => f.geometry)
      };
    }

    return {
      type: 'FeatureCollection',
      features: [{
        type: 'Feature',
        id: obj.id,
        properties: obj.properties || {},
        geometry: convertGeometry(obj)
      }].filter(f => f.geometry)
    };
  },

  _applyLookerFormat: function (value, formatStr, forceNoDecimals = false) {
    if (value === undefined || value === null) return '0';
    if (typeof value !== 'number') return value;

    if (!formatStr) {
      return value.toLocaleString(undefined, { maximumFractionDigits: forceNoDecimals ? 0 : 2 });
    }

    let style = 'decimal';
    let currency = undefined;

    if (formatStr.includes('$')) { style = 'currency'; currency = 'USD'; }
    else if (formatStr.includes('€')) { style = 'currency'; currency = 'EUR'; }
    else if (formatStr.includes('£')) { style = 'currency'; currency = 'GBP'; }
    else if (formatStr.includes('¥')) { style = 'currency'; currency = 'JPY'; }
    else if (formatStr.includes('%')) { style = 'percent'; }

    let decimals = 0;
    if (!forceNoDecimals) {
      if (formatStr.includes('.')) {
        const afterDot = formatStr.split('.')[1];
        if (afterDot) decimals = afterDot.replace(/[^0#]/g, '').length;
      } else if (style === 'currency') {
        decimals = 2;
      }
    }

    try {
      const options = {
        style,
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      };
      if (currency) options.currency = currency;

      if (formatStr.toLowerCase().includes('"k"')) {
        return (value / 1000).toLocaleString(undefined, options) + 'k';
      }
      if (formatStr.toLowerCase().includes('"m"')) {
        return (value / 1000000).toLocaleString(undefined, options) + 'm';
      }

      return value.toLocaleString('en-US', options);
    } catch (e) {
      console.warn("Formatting error", e);
      return value.toFixed(decimals);
    }
  },

  _formatNumber: function (num) {
    if (num === null || num === undefined) return '0';
    if (typeof num !== 'number') num = parseFloat(num) || 0;
    if (Math.abs(num) >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    else if (Math.abs(num) >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toLocaleString();
  },

  _getGeoJSONUrl: function (config) {
    if (config.map_layer_source === 'custom') return config.custom_geojson_url;
    const URLS = {
      world_countries: 'https://unpkg.com/world-atlas@2/countries-110m.json',
      us_states: 'https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json',
      italy_regions: 'https://raw.githubusercontent.com/openpolis/geojson-italy/master/geojson/limits_IT_regions.geojson',
      france_regions: 'https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/regions.geojson',
      uk_regions: 'https://martinjc.github.io/UK-GeoJSON/json/eng/topo_eer.json',
      germany_states: 'https://raw.githubusercontent.com/isellsoap/deutschlandGeoJSON/main/2_bundeslaender/3_mittel.geo.json',
      spain_communities: 'https://raw.githubusercontent.com/codeforgermany/click_that_hood/main/public/data/spain-communities.geojson',
    };
    const COMBOS = {
      combined_europe_major: [
        URLS.france_regions,
        URLS.germany_states,
        URLS.uk_regions,
        URLS.spain_communities,
        URLS.italy_regions
      ]
    };
    if (COMBOS[config.map_layer_source]) return COMBOS[config.map_layer_source];
    return URLS[config.map_layer_source];
  },

  _loadGeoJSON: async function (urlOrList) {
    if (Array.isArray(urlOrList)) {
      const results = await Promise.all(urlOrList.map(u => this._loadSingleGeoJSON(u)));
      const features = [];
      results.forEach(r => { if (r && r.features) features.push(...r.features); });
      return { type: "FeatureCollection", features };
    }
    return this._loadSingleGeoJSON(urlOrList);
  },

  _loadSingleGeoJSON: async function (url) {
    if (!url) return { type: "FeatureCollection", features: [] };
    if (this._geojsonCache[url]) return this._geojsonCache[url];
    const res = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching map boundaries`);
    let geojson = await res.json();
    if (geojson.type === 'Topology') {
      geojson = this._decodeTopoJSON(geojson);
    }
    this._geojsonCache[url] = geojson;
    return geojson;
  },

  // Compute area-weighted centroid of the largest outer ring (fixes MultiPolygon island bias & antimeridian wrap).
  _getCentroid: function (geometry, isPlanar = false) {
    if (!geometry || !geometry.coordinates) return [0, 0];
    if (geometry.type === 'Point') return geometry.coordinates.slice(0, 2);
    if (geometry.type === 'Polygon') {
      return this._ringMetrics(geometry.coordinates[0], isPlanar).centroid;
    }
    if (geometry.type === 'MultiPolygon') {
      let best = null;
      for (let i = 0; i < geometry.coordinates.length; i++) {
        const ring = geometry.coordinates[i] && geometry.coordinates[i][0];
        if (!ring || ring.length < 3) continue;
        const m = this._ringMetrics(ring, isPlanar);
        if (!best || m.area > best.area) best = m;
      }
      return best ? best.centroid : [0, 0];
    }
    return [0, 0];
  },

  _ringMetrics: function (ring, isPlanar = false) {
    if (!ring || ring.length === 0) return { area: 0, centroid: [0, 0] };
    // Unwrap longitudes for non-planar rings crossing +-180
    const pts = new Array(ring.length);
    let prevX = ring[0][0];
    pts[0] = [prevX, ring[0][1]];
    for (let i = 1; i < ring.length; i++) {
      let x = ring[i][0];
      if (!isPlanar) {
        while (x - prevX > 180) x -= 360;
        while (x - prevX < -180) x += 360;
      }
      prevX = x;
      pts[i] = [x, ring[i][1]];
    }

    let area2 = 0;
    let cx = 0;
    let cy = 0;
    for (let i = 0, n = pts.length; i < n; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % n];
      const cross = x0 * y1 - x1 * y0;
      area2 += cross;
      cx += (x0 + x1) * cross;
      cy += (y0 + y1) * cross;
    }

    let rx, ry;
    if (Math.abs(area2) > 1e-9) {
      rx = cx / (3 * area2);
      ry = cy / (3 * area2);
    } else {
      let sx = 0, sy = 0;
      for (let i = 0; i < pts.length; i++) { sx += pts[i][0]; sy += pts[i][1]; }
      rx = sx / pts.length;
      ry = sy / pts.length;
    }

    if (!isPlanar) {
      rx = ((rx + 540) % 360) - 180;
    }
    return { area: Math.abs(area2) * 0.5, centroid: [rx, ry] };
  },

  _normalizeName: function (name) {
    if (!name) return "";
    return name.toString().toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  },

  _escapeHtml: function (str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  _escapeAttr: function (str) {
    return String(str ?? '').replace(/['"\\<>]/g, '');
  },

  _hexToRgb: function (hex) {
    if (!hex) return [0, 0, 0];
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)] : [0, 0, 0];
  },

  _rgbToHex: function (rgb) {
    return '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  },

  _lightenHex: function (hex, amt) {
    const rgb = this._hexToRgb(hex);
    return this._rgbToHex(rgb.map(v => v + (255 - v) * amt));
  },

  _darkenHex: function (hex, amt) {
    const rgb = this._hexToRgb(hex);
    return this._rgbToHex(rgb.map(v => v * (1 - amt)));
  },

  _interpolateColor: function (c1, c2, factor) {
    const rgb1 = this._hexToRgb(c1);
    const rgb2 = this._hexToRgb(c2);
    const f = Math.min(Math.max(factor, 0), 1);
    return [
      Math.round(rgb1[0] + (rgb2[0] - rgb1[0]) * f),
      Math.round(rgb1[1] + (rgb2[1] - rgb1[1]) * f),
      Math.round(rgb1[2] + (rgb2[2] - rgb1[2]) * f)
    ];
  },

  _generateColorRange: function (startHex, endHex) {
    const same = startHex && endHex && startHex.toLowerCase() === endHex.toLowerCase();
    const s = same ? this._lightenHex(startHex, 0.5) : startHex;
    const e = same ? this._darkenHex(endHex, 0.25) : endHex;
    const colors = [];
    for (let i = 0; i < 6; i++) {
      colors.push(this._interpolateColor(s, e, i / 5));
    }
    return colors;
  }
});
