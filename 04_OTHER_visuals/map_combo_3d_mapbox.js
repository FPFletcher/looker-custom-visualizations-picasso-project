/**
 * Multi-Layer 3D Map for Looker - Stable Release
 * BASE: v58 (Layers, Tooltips, Drill Menus, Data Processing)
 * MODIFICATION 1: Replaced PDF printing logic with v71 (Static Map Fallback).
 * MODIFICATION 2: Added Manual Dependency Loader (DeckGL, Mapbox, TopoJSON) for CDN support.
 * MODIFICATION 3: Added Legend Value Ranges toggle.
 * MODIFICATION 4: Added per-layer on-map value label display (VALUE SETTINGS section).
 * MODIFICATION 5: Forced 0 decimals for Legend Value Ranges.
 * ID: map_combo_3d_mapbox_cdn
 */

// --- 1. DEPENDENCY LOADER (Required for CDN) ---
const loadScript = (src) => {
  return new Promise((resolve, reject) => {
    // Check if script is already present
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (existing.dataset.loaded === "true") return resolve();
      existing.addEventListener('load', resolve);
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
      reject();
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

    // Load Mapbox & TopoJSON first
    await Promise.all([
      loadScript("https://api.mapbox.com/mapbox-gl-js/v2.15.0/mapbox-gl.js"),
      loadScript("https://unpkg.com/topojson-client@3")
    ]);
    // Load DeckGL after Mapbox is ready
    await loadScript("https://unpkg.com/deck.gl@latest/dist.min.js");
    console.log("[Viz Loader] All dependencies loaded.");
  } catch (e) {
    console.error("[Viz Loader] Dependency loading failed", e);
  }
};

// 2D mode must not initialize the provider, even during first paint.
let providerLoad;


// --- ICONS LIBRARY (Stable - v58) ---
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

// --- HELPER: GENERATE LAYER OPTIONS (v58) ---
const getLayerOptions = (n) => {
  const defaults = [
    { type: 'geojson', color: '#2E7D32', radius: 1000, height: 1000 },
    { type: 'column', color: '#1565C0', radius: 20000, height: 2000 },
    { type: 'point', color: '#C62828', radius: 5000, height: 0 },
    { type: 'icon', color: '#F9A825', radius: 10000, height: 0 }
  ];
  const def = defaults[n - 1];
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
        { "3D Columns": "column" },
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
      label: `L${n} Height (3D)`,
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
      label: `L${n} Icons Face Camera? (Billboard)`,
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

// --- HELPER: PRELOADER (v58) ---
const preloadImage = (type, customUrl) => {
  return new Promise((resolve) => {
    let url = "";

    if (type === 'custom' && customUrl) {
      url = customUrl;
    } else if (ICONS[type]) {
      url = ICONS[type];
    }

    if (!url || url.length < 5) {
      return resolve({ url: ICONS['factory'], width: 128, height: 128 });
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
        height: img.naturalHeight || 128
      });
    };
    img.onerror = () => {
      console.warn('[Viz] Failed to load icon');
      resolve({ url: ICONS['warning'], width: 128, height: 128 });
    };
    img.src = url;
  });
};

looker.plugins.visualizations.add({
  id: "combo_map_3d",
  label: "Combo Map 3D (v58 Hybrid)",
  options: {
    // --- 1. PLOT TAB ---
    map_display: {
      type: "string", label: "Map display", display: "select", section: "Plot", order: 0,
      values: [{ "Mapbox 3D": "mapbox_3d" }, { "2D US states (no key)": "us_states_2d" }],
      default: "mapbox_3d"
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
        { "UK Regions": "uk_regions" },
        { "Spain Communities": "spain_communities" }
      ],
      default: "combined_europe_major",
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
    map_header: { type: "string", label: "─── BASE MAP ───", display: "divider", section: "Plot", order: 10 },

    mapbox_token: {
      type: "string",
      label: "Mapbox Token (3D only)",
      section: "Plot",
      placeholder: "pk.eyJ1...",
      order: 11
    },
    map_style: {
      type: "string",
      label: "Map Style",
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
    center_lat: { type: "number", label: "Latitude", default: 46, section: "Plot", order: 13 },
    center_lng: { type: "number", label: "Longitude", default: 2, section: "Plot", order: 14 },
    zoom: { type: "number", label: "Zoom", default: 4, section: "Plot", order: 15 },
    pitch: { type: "number", label: "3D Tilt (0-60)", default: 45, section: "Plot", order: 16 },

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
        #map-wrapper { width: 100%; height: 100%; position: relative; overflow: hidden; background: #111; }
        #map { position: absolute; top: 0; left: 0; width: 100%; height: 100%; z-index: 0; }
        .state-panel {
          position: absolute; inset: 0; background: #fff; color: #26364d;
          font: 13px/1.4 system-ui, sans-serif; padding: 10px 14px; box-sizing: border-box;
          display: grid; grid-template-rows: auto minmax(0, 1fr) auto auto; gap: 5px;
        }
        .state-panel[hidden] { display: none; }
        .state-heading { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 4px; }
        .state-heading strong { font-size: 15px; font-weight: 600; }
        .state-heading span { color: #88430d; }
        .state-panel svg { width: 100%; height: 100%; }
        .state-panel path { stroke: #fff; stroke-width: 1.2; }
        .state-panel path[role=button] { cursor: pointer; }
        .state-panel path:hover, .state-panel path:focus { stroke: #152943; stroke-width: 3; outline: none; }
        .state-key { display: flex; align-items: center; justify-content: center; gap: 7px; font-variant-numeric: tabular-nums; }
        .state-key i { width: 25%; max-width: 180px; height: 10px; background: linear-gradient(90deg,#b7dcff,#2053a5); border-radius: 2px; }
        .state-key b { background: #e5e9ef; width: 12px; height: 12px; margin-left: 8px; border-radius: 2px; }
        .state-panel small { color: #55657b; text-align: center; }
        .state-tooltip { position: absolute; pointer-events: none; background: #182638; color: white; padding: 6px 10px; border-radius: 5px; max-width: 85%; }
        #token-error {
            position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%);
            color: #FF5252; background: rgba(0,0,0,0.8); padding: 20px; border-radius: 8px;
            font-family: sans-serif; font-weight: bold; text-align: center; display: none; z-index: 999;
        }
        .deck-tooltip { font-family: sans-serif; font-size: 12px; pointer-events: none; }
        .pivot-section { margin-top: 5px; padding-top: 5px; border-top: 1px dashed #ccc; }
        .pivot-value { display: flex; justify-content: space-between; gap: 10px; }
        .pivot-label { color: #666; font-size: 0.9em; }

        .map-legend {
          position: absolute;
          background: rgba(255, 255, 255, 0.9);
          padding: 10px;
          border-radius: 4px;
          font-family: sans-serif;
          font-size: 12px;
          color: #333;
          box-shadow: 0 0 4px rgba(0,0,0,0.3);
          z-index: 10;
          pointer-events: none;
          max-width: 250px;
        }
        .legend-item { display: flex; align-items: center; margin-bottom: 5px; }
        .legend-symbol { width: 16px; height: 16px; margin-right: 8px; display: inline-block; background-size: contain; background-repeat: no-repeat; background-position: center; border: 1px solid rgba(0,0,0,0.1); flex-shrink: 0; }
        .legend-circle { border-radius: 50%; }
        .legend-rect { border-radius: 2px; }
        .legend-label-wrap { display: flex; flex-direction: column; }
        .legend-range { font-size: 10px; color: #888; margin-top: 1px; }

        .top-right { top: 10px; right: 10px; }
        .bottom-right { bottom: 30px; right: 10px; }
        .top-left { top: 10px; left: 10px; }
        .bottom-left { bottom: 30px; left: 10px; }
      </style>

      <div id="map-wrapper">
        <div id="map"></div>
        <div class="state-panel" hidden></div>
        <div id="map-legend" class="map-legend bottom-right" style="display:none;"></div>
        <div id="token-error">MISSING MAPBOX TOKEN<br><span style="font-size:0.8em; font-weight:normal">Enter a token or select 2D US states (no key) in Plot.</span></div>
      </div>`;

    this._statesPanel = element.querySelector('.state-panel');
    this._container = element.querySelector('#map');
    this._tokenError = element.querySelector('#token-error');
    this._legend = element.querySelector('#map-legend');
    this._geojsonCache = {};
    this._viewState = null;
    this._prevConfig = {};
    this._processedData = null;
  },

  destroy: function () {
    this._updateId = null;
    if (this._deck) {
      this._deck.finalize();
      this._deck = null;
    }
    this._geojsonCache = {};
  },

  // --- MERGED FROM V71: STATIC MAP HELPER (For Printing) ---
  _getStaticMapUrl: function (config, viewState, width, height) {
    let styleId = config.map_style.replace("mapbox://styles/", "");
    const lon = viewState.longitude.toFixed(4);
    const lat = viewState.latitude.toFixed(4);
    const zoom = Math.max(0, viewState.zoom).toFixed(2);
    const bearing = (viewState.bearing || 0).toFixed(2);
    const pitch = (viewState.pitch || 0).toFixed(2);

    // Construct the Raw Mapbox URL
    const rawUrl = `https://api.mapbox.com/styles/v1/${styleId}/static/${lon},${lat},${zoom},${bearing},${pitch}/${width}x${height}?access_token=${encodeURIComponent(config.mapbox_token)}`;

    return rawUrl;
  },

  updateAsync: function (data, element, config, queryResponse, details, done) {
    const updateId = this._updateId = {};
    this.clearErrors();
    if (config.map_display === 'us_states_2d') {
      if (this._deck) {
        this._deck.finalize();
        this._deck = null;
        this._container.replaceChildren();
      }
      this._container.hidden = true;
      this._legend.style.display = 'none';
      this._tokenError.style.display = 'none';
      this._statesPanel.hidden = false;
      this._statesPanel.textContent = 'Loading state boundaries…';
      this._renderStates(data, queryResponse, updateId).catch(error => {
        if (this._updateId !== updateId) return;
        this._statesPanel.textContent = error.message;
        this.addError({ title: '2D US states', message: error.message });
      }).finally(done);
      return;
    }
    this._container.hidden = false;
    this._statesPanel.hidden = true;
    this._statesPanel.replaceChildren();
    if (!config.mapbox_token) {
      console.warn("[Viz] Waiting for Mapbox Token...");
      this._tokenError.style.display = 'block';
      return done();
    } else {
      this._tokenError.style.display = 'none';
    }

    if (!providerLoad) providerLoad = loadDependencies();
    const start = Date.now();
    const ready = () => {
      if (this._updateId !== updateId) return done();
      if (typeof deck === 'undefined' || typeof mapboxgl === 'undefined' || typeof topojson === 'undefined') {
        if (Date.now() - start < 15000) return setTimeout(ready, 100);
        this.addError({ title: 'Map libraries unavailable', message: 'Check that the embedding app permits the map provider and required scripts.' });
        return done();
      }
      if (!this._deck && !this._webglReady) {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) {
          this.addError({ title: 'WebGL 2 unavailable', message: 'Enable hardware acceleration or choose 2D US states (no key) in Plot.' });
          return done();
        }
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        this._webglReady = true;
      }
      this._updateMap(data, config, queryResponse, details, done, updateId);
    };
    ready();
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

  // Albers USA, 50 states + DC. Census Bureau 2017 cartographic boundaries,
  // projected by us-atlas (Michael Bostock, ISC): https://github.com/topojson/us-atlas
  // Only this pinned public topology is fetched. No map SDK, WebGL or geocoder.
  _statePaths: function () {
    if (this._statesPromise) return this._statesPromise;
    this._statesPromise = (async () => {
      const url = 'https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/states-albers-10m.json';
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const response = await fetch(url, { credentials: 'omit', referrerPolicy: 'no-referrer', signal: controller.signal });
        if (!response.ok) throw new Error();
        const atlas = await response.json();
        const states = atlas.objects.states.geometries;
        if (states.length !== 51) throw new Error();
        // The pinned atlas is already projected. Decode delta-encoded arcs once;
        // negative indices traverse a shared boundary in reverse order.
        const { scale, translate } = atlas.transform;
        const arcs = atlas.arcs.map(arc => {
          let x = 0, y = 0;
          return arc.map(([dx, dy]) => {
            x += dx;
            y += dy;
            return `${(x * scale[0] + translate[0]).toFixed(2)},${(y * scale[1] + translate[1]).toFixed(2)}`;
          });
        });
        const ring = indices => 'M' + indices.map(i =>
          (i < 0 ? arcs[~i].slice().reverse() : arcs[i]).join(' ')).join(' ') + 'Z';
        return states.map(state => ({
          name: state.properties.name,
          path: (state.type === 'Polygon' ? state.arcs : state.arcs.flat()).map(ring).join('')
        })).sort((a, b) => a.name.localeCompare(b.name));
      } catch {
        this._statesPromise = null;
        throw new Error('Could not load US state boundaries. Check access to cdn.jsdelivr.net and try again.');
      } finally {
        clearTimeout(timer);
      }
    })();
    return this._statesPromise;
  },

  _renderStates: async function (data, query, updateId) {
    const fields = query.fields || {};
    const dims = fields.dimension_like || fields.dimensions || [];
    const measures = fields.measure_like || fields.measures || [];
    if (fields.pivots?.length || query.pivots?.length) {
      throw new Error('Remove pivots to show one total per state. Switch to Mapbox 3D for pivot layers.');
    }
    const [dim] = dims, [measure] = measures;
    if (dims.length !== 1 || measures.length !== 1 ||
        /\b(country|countries|city|county|zip|postal)\b/i.test(dim.name.split('.').pop().replace(/_/g, ' '))) {
      throw new Error('Select one US state dimension (names or two-letter codes) and one sum or count measure.');
    }
    const additive = ['sum', 'count'].includes(measure.type);
    if (!additive && measure.type && measure.type !== 'number') {
      throw new Error('Choose a sum or count measure. Averages, ratios and distinct counts cannot be added across rows.');
    }
    const states = await this._statePaths();
    if (this._updateId !== updateId) return;
    const supported = new Set(states.map(s => s.name));
    const aliases = new Map();
    for (const [code, name] of this._stateNames()) {
      if (!supported.has(name)) continue;
      for (const key of [code, `US-${code}`, name]) aliases.set(this._normalizeName(key), name);
    }
    const totals = new Map();
    let unmatched = 0;
    for (const row of data) {
      const name = aliases.get(this._normalizeName(row[dim.name]?.value));
      if (!name) { unmatched++; continue; }
      const cell = row[measure.name];
      if (cell?.value == null || String(cell.value).trim() === '') continue;
      const value = Number(cell.value);
      if (!Number.isFinite(value)) throw new Error('Choose a numeric sum or count measure.');
      if (totals.has(name) && !additive) throw new Error('Repeated states need an additive sum or count measure.');
      const entry = totals.get(name) || { value: 0, links: [] };
      entry.value += value;
      entry.rendered = totals.has(name) ? null : cell.rendered;
      for (const field of [row[dim.name], cell]) {
        if (Array.isArray(field?.links)) entry.links.push(...field.links);
      }
      totals.set(name, entry);
    }
    if (!totals.size) throw new Error('No mapped values. Use the 50 US states or DC, with full names or two-letter codes and a numeric measure.');
    const values = [...totals.values()].map(d => d.value);
    const min = Math.min(...values), max = Math.max(...values);
    const format = n => this._applyLookerFormat(n, measure.value_format);
    const label = measure.label_short || measure.label || measure.name;
    const root = this._statesPanel;
    root.innerHTML = `
      <div class="state-heading"><strong></strong><span role="status"></span></div>
      <svg viewBox="-65 0 1035 620" role="group" aria-label="US states"></svg>
      <div class="state-key"><span></span><i></i><span></span><b></b>No data</div>
      <small>US Census Bureau · 2017 boundaries via us-atlas</small>
      <div class="state-tooltip" hidden></div>`;
    root.querySelector('strong').textContent = label;
    root.querySelector('[role=status]').textContent = unmatched ?
      `${unmatched} unmatched ${unmatched === 1 ? 'row' : 'rows'} excluded` : '';
    const [low, high] = root.querySelectorAll('.state-key span');
    low.textContent = format(min);
    high.textContent = min === max ? '' : format(max);
    if (min === max) root.querySelector('.state-key i').style.background = '#2053a5';
    const svg = root.querySelector('svg');
    const tooltip = root.querySelector('.state-tooltip');
    const hide = () => { tooltip.hidden = true; };
    for (const { name, path } of states) {
      const entry = totals.get(name);
      const ratio = !entry || max === min ? 1 : (entry.value - min) / (max - min);
      const color = this._interpolateColor('#b7dcff', '#2053a5', ratio);
      const text = `${name}: ${entry ? entry.rendered || format(entry.value) : 'No data'}`;
      const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      shape.setAttribute('d', path);
      shape.setAttribute('fill-rule', 'evenodd');
      shape.setAttribute('fill', entry ? `rgb(${color.join(',')})` : '#e5e9ef');
      shape.setAttribute('aria-label', text);
      shape.setAttribute('tabindex', '0');
      const show = event => {
        const box = root.getBoundingClientRect();
        const rect = shape.getBoundingClientRect();
        const x = (event.clientX ?? rect.left + rect.width / 2) - box.left;
        const y = (event.clientY ?? rect.top) - box.top;
        tooltip.textContent = text;
        tooltip.hidden = false;
        tooltip.style.left = `${Math.max(4, Math.min(x + 10, box.width - tooltip.offsetWidth - 4))}px`;
        tooltip.style.top = `${Math.max(4, y - tooltip.offsetHeight - 8)}px`;
      };
      shape.addEventListener('pointerenter', show);
      shape.addEventListener('focus', show);
      shape.addEventListener('pointerleave', hide);
      shape.addEventListener('blur', hide);
      if (entry?.links.length && typeof LookerCharts !== 'undefined' && LookerCharts.Utils?.openDrillMenu) {
        const drill = event => {
          hide();
          LookerCharts.Utils.openDrillMenu({ links: entry.links, event });
        };
        shape.setAttribute('role', 'button');
        shape.addEventListener('click', drill);
        shape.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); drill(event); }
        });
      } else shape.setAttribute('role', 'img');
      svg.appendChild(shape);
    }
  },

  _updateMap: function (data, config, queryResponse, details, done, updateId) {
    const isPrint = details && details.print;
    this._queryResponse = queryResponse;
    this._pivotInfo = this._detectPivots(queryResponse);

    const iconPromises = [];
    for (let i = 1; i <= 4; i++) {
      if (config[`layer${i}_enabled`] && config[`layer${i}_type`] === 'icon') {
        const preset = config[`layer${i}_icon_type`];
        const custom = config[`layer${i}_icon_url`];
        iconPromises.push(preloadImage(preset, custom));
      }
    }

    Promise.all([
      this._prepareData(data, config, queryResponse),
      ...iconPromises
    ]).then(([processedData, ...loadedIcons]) => {

      if (this._updateId !== updateId) return done();
      config = this._autoCamera(config, processedData);
      this._processedData = processedData;

      console.log(`[Viz Hybrid] Data prepared.`);

      // --- MOD: V71 PRINT LOGIC IMPLEMENTATION ---
      if (isPrint) {
        console.log("[Viz Hybrid] Print/Static Mode Active.");

        const viewState = (config.map_layer_source !== 'auto' && this._viewState) || {
          longitude: Number(config.center_lng ?? 2),
          latitude: Number(config.center_lat ?? 46),
          zoom: Number(config.zoom ?? 4),
          pitch: Number(config.pitch) || 45,
          bearing: 0
        };

        const width = this._container.clientWidth || 800;
        const height = this._container.clientHeight || 600;

        const staticUrl = this._getStaticMapUrl(config, viewState, width, height);

        // Apply background immediately (Static Map Fallback)
        this._container.style.backgroundImage = `url('${staticUrl}')`;
        this._container.style.backgroundSize = 'cover';
        this._container.style.backgroundPosition = 'center';

        // Render DeckGL with transparent map style so background shows through
        this._render(processedData, { ...config, map_style: "" }, queryResponse, details, loadedIcons);
        this._updateLegend(config, loadedIcons, queryResponse, processedData);

        // Call done() immediately (V71 strategy - no waiting for timeouts)
        done();

      } else {
        // Interactive Mode (Standard v58 Rendering)
        this._container.style.backgroundImage = 'none';
        this._render(processedData, config, queryResponse, details, loadedIcons);
        this._updateLegend(config, loadedIcons, queryResponse, processedData);
        done();
      }

    }).catch(err => {
      if (this._updateId !== updateId) return done();
      this.addError({ title: "Error", message: err.message });
      done();
    });
  },

  // --- HELPER: Compute value range for a given layer ---
  _getLayerValueRange: function (config, layerIdx, processedData, queryResponse) {
    if (!processedData) return { min: null, max: null };

    const rawM = config[`layer${layerIdx}_measure_idx`];
    const measureStr = (rawM === undefined || rawM === null) ? String(layerIdx - 1) : String(rawM);
    const measureIndices = measureStr.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));

    const rawD = config[`layer${layerIdx}_dimension_idx`];
    const dimStr = (rawD === undefined || rawD === null) ? "0" : String(rawD);
    const dimIndices = dimStr.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));

    const showAllPivots = config[`layer${layerIdx}_show_all_pivots`];
    const pivotIdx = Number(config[`layer${layerIdx}_pivot_idx`]) || 0;
    const pivotInfo = this._pivotInfo;
    const measures = queryResponse.fields.measure_like;

    const getValue = (d) => {
      let totalValue = 0;
      measureIndices.forEach(mIdx => {
        if (mIdx < 0) return;
        if (!pivotInfo || !pivotInfo.hasPivot) {
          if (d.values && d.values[mIdx] !== undefined) {
            totalValue += parseFloat(d.values[mIdx]) || 0;
          }
        } else {
          if (showAllPivots) {
            if (d.values && d.values[mIdx] !== undefined) totalValue += parseFloat(d.values[mIdx]) || 0;
          } else {
            const mName = measures[mIdx] ? measures[mIdx].name : null;
            const pKey = pivotInfo.pivotKeys[pivotIdx];
            if (mName && pKey && d.pivotData && d.pivotData[mName] && d.pivotData[mName][pKey]) {
              totalValue += (d.pivotData[mName][pKey].value || 0);
            }
          }
        }
      });
      return totalValue || 0;
    };

    let allValues = [];

    if (processedData.type === 'regions' && processedData.dataMaps) {
      dimIndices.forEach(dimIdx => {
        const dataMap = processedData.dataMaps[dimIdx];
        if (dataMap) {
          Object.values(dataMap).forEach(item => {
            allValues.push(getValue(item));
          });
        }
      });
    } else if (processedData.type === 'points' && processedData.data) {
      processedData.data.forEach(item => {
        allValues.push(getValue(item));
      });
    }

    allValues = allValues.filter(v => !isNaN(v) && v !== 0);

    if (allValues.length === 0) return { min: null, max: null };
    return {
      min: Math.min(...allValues),
      max: Math.max(...allValues)
    };
  },

  _updateLegend: function(config, loadedIcons, queryResponse, processedData) {
    if (!config.show_legend) {
      this._legend.style.display = 'none';
      return;
    }

    this._legend.style.display = 'block';
    this._legend.className = `map-legend ${config.legend_position || 'bottom-right'}`;

    const showValues = config.show_legend_values || false;
    let html = '';
    let iconIndex = 0;
    const measures = queryResponse.fields.measure_like;

    for (let i = 1; i <= 4; i++) {
      if (config[`layer${i}_enabled`]) {
        let label = config[`layer${i}_legend_label`];
        if (!label || label.trim() === '') {
            const measStr = config[`layer${i}_measure_idx`];
            const mIndices = (measStr === undefined || measStr === null) ? [i-1] : String(measStr).split(',').map(s => parseInt(s.trim()));
            const names = mIndices.map(idx => {
                const m = measures[idx];
                return m ? (m.label_short || m.label) : '';
            }).filter(s => s !== '');
            label = names.length > 0 ? names.join(' | ') : `Layer ${i}`;
        }

        const color = config[`layer${i}_color_main`] || '#ccc';
        const type = config[`layer${i}_type`];
        const useGradient = config[`layer${i}_use_gradient`];
        const endColor = config[`layer${i}_gradient_end`] || color;

        // Compute value range if needed
        let rangeHtml = '';
        if (showValues && type !== 'heatmap') {
          const range = this._getLayerValueRange(config, i, processedData, queryResponse);
          if (range.min !== null && range.max !== null) {
            const measStr = config[`layer${i}_measure_idx`];
            const mIdx = parseInt(String(measStr || i-1).split(',')[0].trim());
            const m = measures[mIdx];
            const fmt = m ? m.value_format : null;
            // Force zero decimals here using our new third parameter
            const minStr = this._applyLookerFormat(range.min, fmt, true);
            const maxStr = this._applyLookerFormat(range.max, fmt, true);
            rangeHtml = `<span class="legend-range">${minStr} – ${maxStr}</span>`;
          }
        }

        let symbolHtml = '';

        if (type === 'icon') {
          const iconData = loadedIcons[iconIndex];
          const url = iconData ? iconData.url : ICONS['factory'];
          symbolHtml = `<div class="legend-symbol" style="background-image: url('${url}');"></div>`;
          iconIndex++;
        } else if (type === 'point' || type === 'bubble') {
          const style = useGradient
            ? `background: linear-gradient(135deg, ${color}, ${endColor});`
            : `background-color: ${color};`;
          symbolHtml = `<div class="legend-symbol legend-circle" style="${style}"></div>`;
        } else {
          const style = useGradient
            ? `background: linear-gradient(to right, ${color}, ${endColor});`
            : `background-color: ${color};`;
          symbolHtml = `<div class="legend-symbol legend-rect" style="${style}"></div>`;
        }

        html += `
          <div class="legend-item">
            ${symbolHtml}
            <div class="legend-label-wrap">
              <span>${label}</span>
              ${rangeHtml}
            </div>
          </div>`;
      }
    }

    this._legend.innerHTML = html;
  },

  _detectPivots: function (queryResponse) {
    const pivotFields = queryResponse.fields.pivots || [];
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

  // Only replace the original France camera in Auto mode. Preserve explicit camera
  // settings and let Deck retain interactive navigation while the bounds are stable.
  _autoCamera: function (config, processed) {
    if (config.map_layer_source !== 'auto' || Number(config.center_lat ?? 46) !== 46 ||
        Number(config.center_lng ?? 2) !== 2 || Number(config.zoom ?? 4) !== 4 || !deck.WebMercatorViewport) return config;
    let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity;
    const include = coords => {
      if (!Array.isArray(coords)) return;
      if (Array.isArray(coords[0])) return coords.forEach(include);
      const [lon, lat] = coords;
      if (!Number.isFinite(lon) || !Number.isFinite(lat)) return;
      west = Math.min(west, lon);
      east = Math.max(east, lon);
      south = Math.min(south, Math.max(-85, lat));
      north = Math.max(north, Math.min(85, lat));
    };
    if (processed.type === 'points') {
      processed.data.forEach(p => include(p.position));
    } else {
      for (const [idx, features] of Object.entries(processed.autoFeatures)) {
        features.forEach(f => include(f.geometry.coordinates));
        if (!features.length) Object.values(processed.dataMaps[idx]).forEach(item => include(this._coordinate(item.rawName)));
      }
    }
    if (west > east || south > north) return config;
    const width = this._container.clientWidth || 800;
    const height = this._container.clientHeight || 600;
    const viewport = new deck.WebMercatorViewport({ width, height });
    const view = viewport.fitBounds([[west, south], [east, north]], {
      padding: Math.floor(Math.min(width, height) * 0.12), maxZoom: 8, minExtent: 0.01
    });
    return { ...config, center_lat: view.latitude, center_lng: view.longitude, zoom: Math.max(0, view.zoom) };
  },

  // Auto mode is deliberately separate from the permissive custom GeoJSON join.
  // Resolve complete dimensions locally, then request only the selected boundaries.
  _autoRegions: async function (data, config, dims, measures) {
    const indices = new Set();
    for (let i = 1; i <= 4; i++) {
      if (!(config[`layer${i}_enabled`] ?? i <= 2)) continue;
      for (const part of String(config[`layer${i}_dimension_idx`] ?? '0').split(',')) {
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
      for (const alias of [name, ...aliases]) groups[group].set(normalize(alias), target);
    };
    // Reference names in the built-in atlases. Never send query values to a geocoder.
    const regions = {
      france_regions: "Île-de-France|Centre-Val de Loire|Bourgogne-Franche-Comté|Normandie|Hauts-de-France|Grand Est|Pays de la Loire|" +
        "Bretagne|Nouvelle-Aquitaine|Occitanie|Auvergne-Rhône-Alpes|Provence-Alpes-Côte d'Azur|Corse",
      germany_states: "Baden-Württemberg|Bayern|Berlin|Brandenburg|Bremen|Hamburg|Hessen|Mecklenburg-Vorpommern|Niedersachsen|" +
        "Nordrhein-Westfalen|Rheinland-Pfalz|Saarland|Sachsen-Anhalt|Sachsen|Schleswig-Holstein|Thüringen",
      spain_communities: "Castilla-Leon|Cataluña|Ceuta|Murcia|La Rioja|Baleares|Canarias|Cantabria|Andalucia|Asturias|Valencia|" +
        "Melilla|Navarra|Galicia|Aragon|Madrid|Extremadura|Castilla-La Mancha|Pais Vasco",
      italy_regions: "Piemonte|Valle d'Aosta/Vallée d'Aoste|Liguria|Lombardia|Trentino-Alto Adige/Südtirol|Veneto|Friuli-Venezia Giulia|" +
        "Emilia-Romagna|Marche|Toscana|Umbria|Lazio|Campania|Abruzzo|Molise|Puglia|Basilicata|Calabria|" +
        "Sicilia|Sardegna",
      uk_regions: "North East|North West|Yorkshire and The Humber|East Midlands|West Midlands|Eastern|London|South East|" +
        "South West"
    };
    for (const [source, names] of Object.entries(regions)) {
      for (const name of names.split('|')) add('europe', source, name);
    }
    for (const [code, name] of this._stateNames()) add('states', 'us_states', name, code, `US-${code}`);
    // ISO 3166-1 alpha-2 and alpha-3 paired with the World Atlas country names.
    const countries = [
      ":Kosovo", ":N. Cyprus", ":Somaliland", "AEARE:United Arab Emirates", "AFAFG:Afghanistan", "ALALB:Albania",
      "AMARM:Armenia", "AOAGO:Angola", "AQATA:Antarctica", "ARARG:Argentina", "ATAUT:Austria", "AUAUS:Australia",
      "AZAZE:Azerbaijan", "BABIH:Bosnia and Herz.", "BDBGD:Bangladesh", "BEBEL:Belgium", "BFBFA:Burkina Faso",
      "BGBGR:Bulgaria", "BIBDI:Burundi", "BJBEN:Benin", "BNBRN:Brunei", "BOBOL:Bolivia", "BRBRA:Brazil",
      "BSBHS:Bahamas", "BTBTN:Bhutan", "BWBWA:Botswana", "BYBLR:Belarus", "BZBLZ:Belize", "CACAN:Canada",
      "CDCOD:Dem. Rep. Congo", "CFCAF:Central African Rep.", "CGCOG:Congo", "CHCHE:Switzerland", "CICIV:Côte d'Ivoire",
      "CLCHL:Chile", "CMCMR:Cameroon", "CNCHN:China", "COCOL:Colombia", "CRCRI:Costa Rica", "CUCUB:Cuba",
      "CYCYP:Cyprus", "CZCZE:Czechia", "DEDEU:Germany", "DJDJI:Djibouti", "DKDNK:Denmark", "DODOM:Dominican Rep.",
      "DZDZA:Algeria", "ECECU:Ecuador", "EEEST:Estonia", "EGEGY:Egypt", "EHESH:W. Sahara", "ERERI:Eritrea",
      "ESESP:Spain", "ETETH:Ethiopia", "FIFIN:Finland", "FJFJI:Fiji", "FKFLK:Falkland Is.", "FRFRA:France",
      "GAGAB:Gabon", "GBGBR:United Kingdom", "GEGEO:Georgia", "GHGHA:Ghana", "GLGRL:Greenland", "GMGMB:Gambia",
      "GNGIN:Guinea", "GQGNQ:Eq. Guinea", "GRGRC:Greece", "GTGTM:Guatemala", "GWGNB:Guinea-Bissau",
      "GYGUY:Guyana", "HNHND:Honduras", "HRHRV:Croatia", "HTHTI:Haiti", "HUHUN:Hungary", "IDIDN:Indonesia",
      "IEIRL:Ireland", "ILISR:Israel", "ININD:India", "IQIRQ:Iraq", "IRIRN:Iran", "ISISL:Iceland",
      "ITITA:Italy", "JMJAM:Jamaica", "JOJOR:Jordan", "JPJPN:Japan", "KEKEN:Kenya", "KGKGZ:Kyrgyzstan",
      "KHKHM:Cambodia", "KPPRK:North Korea", "KRKOR:South Korea", "KWKWT:Kuwait", "KZKAZ:Kazakhstan",
      "LALAO:Laos", "LBLBN:Lebanon", "LKLKA:Sri Lanka", "LRLBR:Liberia", "LSLSO:Lesotho", "LTLTU:Lithuania",
      "LULUX:Luxembourg", "LVLVA:Latvia", "LYLBY:Libya", "MAMAR:Morocco", "MDMDA:Moldova", "MEMNE:Montenegro",
      "MGMDG:Madagascar", "MKMKD:Macedonia", "MLMLI:Mali", "MMMMR:Myanmar", "MNMNG:Mongolia", "MRMRT:Mauritania",
      "MWMWI:Malawi", "MXMEX:Mexico", "MYMYS:Malaysia", "MZMOZ:Mozambique", "NANAM:Namibia", "NCNCL:New Caledonia",
      "NENER:Niger", "NGNGA:Nigeria", "NINIC:Nicaragua", "NLNLD:Netherlands", "NONOR:Norway", "NPNPL:Nepal",
      "NZNZL:New Zealand", "OMOMN:Oman", "PAPAN:Panama", "PEPER:Peru", "PGPNG:Papua New Guinea", "PHPHL:Philippines",
      "PKPAK:Pakistan", "PLPOL:Poland", "PRPRI:Puerto Rico", "PSPSE:Palestine", "PTPRT:Portugal", "PYPRY:Paraguay",
      "QAQAT:Qatar", "ROROU:Romania", "RSSRB:Serbia", "RURUS:Russia", "RWRWA:Rwanda", "SASAU:Saudi Arabia",
      "SBSLB:Solomon Is.", "SDSDN:Sudan", "SESWE:Sweden", "SISVN:Slovenia", "SKSVK:Slovakia", "SLSLE:Sierra Leone",
      "SNSEN:Senegal", "SOSOM:Somalia", "SRSUR:Suriname", "SSSSD:S. Sudan", "SVSLV:El Salvador", "SYSYR:Syria",
      "SZSWZ:eSwatini", "TDTCD:Chad", "TFATF:Fr. S. Antarctic Lands", "TGTGO:Togo", "THTHA:Thailand",
      "TJTJK:Tajikistan", "TLTLS:Timor-Leste", "TMTKM:Turkmenistan", "TNTUN:Tunisia", "TRTUR:Turkey",
      "TTTTO:Trinidad and Tobago", "TWTWN:Taiwan", "TZTZA:Tanzania", "UAUKR:Ukraine", "UGUGA:Uganda",
      "USUSA:United States of America", "UYURY:Uruguay", "UZUZB:Uzbekistan", "VEVEN:Venezuela", "VNVNM:Vietnam",
      "VUVUT:Vanuatu", "YEYEM:Yemen", "ZAZAF:South Africa", "ZMZMB:Zambia", "ZWZWE:Zimbabwe"
    ];
    const english = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
    for (const item of countries) {
      const [codes, name] = item.split(':');
      const aliases = [];
      if (codes) {
        const code = codes.slice(0, 2);
        aliases.push(code, codes.slice(2));
        if (english) aliases.push(english.of(code));
        if (code === 'GB') aliases.push('UK');
        if (code === 'US') aliases.push('United States');
      }
      add('world', 'world_countries', name, ...aliases);
    }
    const selections = {};
    const sources = new Set();
    for (const idx of indices) {
      const dim = dims[idx];
      const hint = [dim.name.split('.').pop(), dim.label_short, dim.map_layer?.name, dim.map_layer_name]
        .join(' ').toLowerCase().replace(/_/g, ' ');
      const values = data.map(row => row[dim.name]?.value).filter(v => v != null && String(v).trim());
      if (!values.length) throw new Error(`No locations found for dimension ${idx}. Check the query or layer settings.`);
      if (values.every(v => this._coordinate(v))) {
        selections[idx] = new Map();
        continue;
      }
      const keys = new Set(values.map(normalize));
      const country = /\bcountr(?:y|ies)\b/.test(hint);
      const state = /\bstates?\b/.test(hint);
      const matches = Object.entries(groups).filter(([group, lookup]) => {
        if (country && group !== 'world') return false;
        if (state && group === 'world') return false;
        if (/\b(city|cities|county|postal|zip)\b/.test(hint)) return false;
        return [...keys].every(key => lookup.has(key));
      });
      const [group, lookup] = matches[0] || [];
      const genericDirection = [...keys].every(key => /^(north|south) (west|east)$|^eastern$/.test(key));
      if (matches.length !== 1 || (group === 'europe' && genericDirection && !/\b(uk|england|eer)\b/.test(hint))) {
        throw new Error(`No unique region match for dimension ${idx}. Use one supported geography per dimension or choose a Region Map Source manually.`);
      }
      selections[idx] = new Map();
      for (const key of keys) {
        const target = lookup.get(key);
        sources.add(target.source);
        selections[idx].set(key, target);
      }
    }
    const features = new Map();
    await Promise.all([...sources].map(async source => {
      const url = this._getGeoJSONUrl({ map_layer_source: source });
      const collection = await this._loadSingleGeoJSON(url).catch(() => {
        throw new Error('Could not load the matching boundaries. Check access to the map data source.');
      });
      for (const feature of collection.features) {
        const props = feature.properties;
        const key = normalize(props.name || props.nom || props.reg_name || props.EER13NM);
        if (key) features.set(`${source}:${key}`, feature);
      }
    }));
    const autoFeatures = {};
    for (const [idx, selection] of Object.entries(selections)) {
      autoFeatures[idx] = [];
      for (const { source, name } of new Set(selection.values())) {
        const key = normalize(name);
        const feature = features.get(`${source}:${key}`);
        if (!feature) throw new Error('The selected boundary data changed. Choose a Region Map Source manually.');
        autoFeatures[idx].push({ ...feature, properties: { name } });
      }
    }
    const canonical = (idx, raw) => selections[idx]?.get(normalize(raw))?.name ?? raw;
    const dataMaps = this._buildDataMaps(data, dims, measures, canonical);
    return { type: 'regions', dataMaps, autoFeatures, measures, dims };
  },

  _coordinate: function (value) {
    const pair = Array.isArray(value) ? value : String(value).split(',');
    if (pair.length !== 2 || !pair.every(v => /^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(String(v).trim()))) return null;
    const [lat, lng] = pair.map(Number);
    return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? [lng, lat] : null;
  },

  _prepareData: async function (data, config, queryResponse) {
    const measures = queryResponse.fields.measure_like;
    const dims = queryResponse.fields.dimension_like;

    const auto = config.map_layer_source === 'auto';
    const axis = (type, pattern, legacy) => dims.find(d => d.type === type) ||
      dims.find(d => auto ? pattern.test(d.name.split('.').pop()) : legacy.test(d.name));
    const latDim = axis('latitude', /(^|_)lat(itude)?(_|$)/i, /lat/i);
    const lonDim = axis('longitude', /(^|_)(lng|lon|long|longitude)(_|$)/i, /lng|lon/i);

    const isPointsMode = (latDim && lonDim);

    if (isPointsMode) {
      const points = data.map((row, idx) => {
        const pointData = this._extractRowData(row, measures, dims, idx);
        return {
          position: this._coordinate([row[latDim.name]?.value, row[lonDim.name]?.value]),
          ...pointData,
          name: "Point"
        };
      }).filter(p => p.position);

      return { type: 'points', data: points, measures, dims };
    }

    if (auto) return this._autoRegions(data, config, dims, measures);
    const url = this._getGeoJSONUrl(config);
    let geojson = null;
    try {
      geojson = await this._loadGeoJSON(url);
    } catch (error) {
      console.warn("[Viz] GeoJSON load failed:", error);
      geojson = { type: "FeatureCollection", features: [] };
    }

    const dataMaps = this._buildDataMaps(data, dims, measures);
    return {
      type: 'regions',
      dataMaps: dataMaps,
      geojson: geojson,
      measures,
      dims
    };
  },

  _extractRowData: function (row, measures, dims, rowIdx) {
    const hasPivot = this._pivotInfo && this._pivotInfo.hasPivot;
    const pivotKeys = this._pivotInfo.pivotKeys;

    if (!hasPivot) {
      return {
        values: measures.map(m => row[m.name] ? parseFloat(row[m.name].value) || 0 : 0),
        formattedValues: measures.map(m => row[m.name] ? (row[m.name].rendered || row[m.name].value) : ''),
        drillLinks: measures.map(m => Array.isArray(row[m.name]?.links) ? row[m.name].links : []),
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
              links: pivotCell.links || []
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
      dimensionValues: dims.map(d => row[d.name] ? row[d.name].value : ''),
      pivotData
    };
  },

  _buildDataMaps: function (data, dims, measures, canonical = (_, value) => value) {
    const dataMaps = {};

    dims.forEach((dim, dimIdx) => {
      dataMaps[dimIdx] = Object.create(null);
      data.forEach((row, rowIdx) => {
        const rawName = canonical(dimIdx, row[dim.name]?.value);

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
                    existing.pivotData[mName][pk] = { ...rowData.pivotData[mName][pk] };
                  } else {
                    existing.pivotData[mName][pk].value += rowData.pivotData[mName][pk].value;
                    if (rowData.pivotData[mName][pk].links) {
                      existing.pivotData[mName][pk].links.push(...rowData.pivotData[mName][pk].links);
                    }
                  }
                });
              });
            }
            if (rowData.drillLinks) {
              rowData.drillLinks.forEach((lArr, i) => {
                if (lArr && lArr.length) {
                  if (!existing.drillLinks[i]) existing.drillLinks[i] = [];
                  existing.drillLinks[i].push(...lArr);
                }
              });
            }

          } else {
            dataMaps[dimIdx][clean] = {
              ...rowData,
              drillLinks: rowData.drillLinks ? rowData.drillLinks.map(l => [...l]) : [],
              rawName: rawName
            };
          }
        }
      });
    });
    return dataMaps;
  },

  _render: function (processed, config, queryResponse, details, loadedIcons) {
    const isPrint = details && details.print;
    const geoLayerObjects = [];
    const labelLayerObjects = [];
    let iconIndex = 0;

    for (let i = 1; i <= 4; i++) {
      const enabled = config[`layer${i}_enabled`];
      const type = config[`layer${i}_type`];

      if (enabled) {
        try {
          let iconData = null;
          let isCustomIcon = false;
          if (type === 'icon') {
            const preset = config[`layer${i}_icon_type`];
            isCustomIcon = (preset === 'custom');
            const defaultIcon = { url: ICONS['factory'], width: 128, height: 128 };
            iconData = loadedIcons[iconIndex] || defaultIcon;
            iconIndex++;
          }
          const layer = this._buildSingleLayer(i, config, processed, iconData, isCustomIcon);
          if (layer) {
            const z = Number(config[`layer${i}_z_index`]) || i;
            geoLayerObjects.push({ layer: layer, zIndex: z });
          }

          // Label layers collected separately — will be appended AFTER all geo layers
          if (config[`layer${i}_show_labels`]) {
            const labelLayer = this._buildLabelLayer(i, config, processed, queryResponse);
            if (labelLayer) {
              const z = Number(config[`layer${i}_z_index`]) || i;
              labelLayerObjects.push({ layer: labelLayer, zIndex: z });
            }
          }

        } catch (e) {
          console.error(`[Viz] Layer ${i} Error:`, e);
        }
      }
    }

    // Sort each group independently by z-index, then string them together
    // This inherently places ALL labels mathematically on top of all maps
    geoLayerObjects.sort((a, b) => a.zIndex - b.zIndex);
    labelLayerObjects.sort((a, b) => a.zIndex - b.zIndex);
    const layers = [
      ...geoLayerObjects.map(obj => obj.layer),
      ...labelLayerObjects.map(obj => obj.layer)
    ];

    // --- TOOLTIP (v58 Logic) ---
    const getTooltip = ({ object, layer }) => {
      if (!object || config.tooltip_mode === 'none') return null;

      // Ensure Tooltip ignores text layers so clicks/hovers pass through map objects below
      if (layer && layer.id && layer.id.includes('-labels')) return null;

      const layerMatch = layer && layer.id ? layer.id.match(/^layer-(\d+)-/) : null;
      const layerIdx = layerMatch ? parseInt(layerMatch[1]) : null;

      let layerDimIdx = 0;
      let activeMeasureIndices = [];
      if (layerIdx) {
        const dimStr = config[`layer${layerIdx}_dimension_idx`];
        if (dimStr !== undefined && dimStr !== null) {
          const parts = String(dimStr).split(',');
          const firstVal = parseInt(parts[0].trim());
          if (!isNaN(firstVal)) layerDimIdx = firstVal;
        }
        const measStr = config[`layer${layerIdx}_measure_idx`];
        if (measStr !== undefined && measStr !== null) {
          activeMeasureIndices = String(measStr).split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));
        } else {
          activeMeasureIndices = [layerIdx - 1]; // Default fallback
        }
      } else {
        activeMeasureIndices = queryResponse.fields.measure_like.map((_, i) => i);
      }

      const rawName = object.properties?._name || object.name || (object.properties && object.properties.name);
      const cleanName = this._normalizeName(rawName);

      let aggregatedData = null;
      if (this._processedData &&
        this._processedData.dataMaps &&
        this._processedData.dataMaps[layerDimIdx] &&
        this._processedData.dataMaps[layerDimIdx][cleanName]) {
        aggregatedData = this._processedData.dataMaps[layerDimIdx][cleanName];
      }

      let source = aggregatedData || (object.properties && object.properties._name ? {
        name: object.properties._name,
        values: object.properties._values,
        pivotData: object.properties._pivotData,
        allowedMeasures: object.properties._allowedMeasures
      } : object);

      const name = source.rawName || source.name;
      const values = source.values || source._values;
      const pivotData = source.pivotData || source._pivotData;

      const showAllPivots = layerIdx ? config[`layer${layerIdx}_show_all_pivots`] : true;
      const pivotIdx = layerIdx ? (Number(config[`layer${layerIdx}_pivot_idx`]) || 0) : 0;

      let html = "";
      if (config.tooltip_mode !== 'values') {
        html += `<div style="font-weight:bold; border-bottom:1px solid #ccc; margin-bottom:5px;">${name}</div>`;
      }

      const measures = queryResponse.fields.measure_like;

      if (config.tooltip_mode !== 'name') {
        measures.forEach((m, idx) => {
          if (!activeMeasureIndices.includes(idx)) return;

          if (pivotData && this._pivotInfo && this._pivotInfo.hasPivot) {
            html += `<div style="font-weight:bold; margin-top:5px;">${m.label_short || m.label}</div>`;
            html += `<div class="pivot-section">`;

            if (showAllPivots) {
              let dimensionFilteredTotal = 0;
              this._pivotInfo.pivotKeys.forEach((pk, pIdx) => {
                const pivotLabel = this._pivotInfo.pivotLabels[pIdx] || pk;
                const pData = pivotData[m.name] && pivotData[m.name][pk];
                let val = '0';
                if (pData) {
                  dimensionFilteredTotal += pData.value;
                  val = this._applyLookerFormat(pData.value, m.value_format);
                }
                html += `<div class="pivot-value"><span class="pivot-label">${pivotLabel}:</span><span style="font-weight:bold;">${val}</span></div>`;
              });

              const totalVal = this._applyLookerFormat(dimensionFilteredTotal, m.value_format);
              html += `<div class="pivot-value" style="border-top:1px solid #ddd; margin-top:3px; padding-top:3px;"><span class="pivot-label">Total:</span><span style="font-weight:bold;">${totalVal}</span></div>`;
            } else {
              const pk = this._pivotInfo.pivotKeys[pivotIdx];
              const pivotLabel = this._pivotInfo.pivotLabels[pivotIdx] || pk;
              const pData = pivotData[m.name] && pivotData[m.name][pk];
              let val = pData ? this._applyLookerFormat(pData.value, m.value_format) : '0';
              html += `<div class="pivot-value"><span class="pivot-label">${pivotLabel}:</span><span style="font-weight:bold;">${val}</span></div>`;
            }
            html += `</div>`;
          } else {
            const val = this._applyLookerFormat(values[idx], m.value_format);
            html += `<div style="display:flex; justify-content:space-between; gap:10px;"><span>${m.label_short || m.label}:</span><span style="font-weight:bold;">${val}</span></div>`;
          }
        });
      }

      return {
        html,
        style: {
          backgroundColor: config.tooltip_bg_color || '#fff',
          color: '#000',
          fontSize: '0.8em',
          padding: '8px',
          borderRadius: '4px',
          maxWidth: '300px'
        }
      };
    };

    // --- VIEW STATE ---
    const cfgLat = Number(config.center_lat ?? 46);
    const cfgLng = Number(config.center_lng ?? 2);
    const cfgZoom = Number(config.zoom ?? 4);
    const cfgPitch = Number(config.pitch) || 45;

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
      this._deck.setProps({ viewState: this._viewState });
    };

    if (!this._deck) {
      this._deck = new deck.DeckGL({
        container: this._container,
        mapStyle: config.map_style,
        mapboxApiAccessToken: config.mapbox_token,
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

  // --- NEW: Build TextLayer for on-map value labels ---
  _buildLabelLayer: function (idx, config, processed, queryResponse) {
    const rawM = config[`layer${idx}_measure_idx`];
    const measureStr = (rawM === undefined || rawM === null) ? String(idx - 1) : String(rawM);
    const measureIndices = measureStr.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));
    if (measureIndices.length === 0) measureIndices.push(0);

    const rawD = config[`layer${idx}_dimension_idx`];
    const dimStr = (rawD === undefined || rawD === null) ? "0" : String(rawD);
    const dimIndices = dimStr.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));

    const showAllPivots = config[`layer${idx}_show_all_pivots`];
    const pivotIdx = Number(config[`layer${idx}_pivot_idx`]) || 0;
    const hideNulls = config.hide_no_data;

    const pivotInfo = this._pivotInfo;
    const measures = queryResponse.fields.measure_like;

    const labelFontSize = Number(config[`layer${idx}_label_size`]) || 12;
    const labelColorHex = config[`layer${idx}_label_color`] || '#FFFFFF';
    const labelBgHex = config[`layer${idx}_label_bg_color`] || '#000000';
    const labelOffsetY = Number(config[`layer${idx}_label_offset_y`]) || 0;

    const labelColorRgb = this._hexToRgb(labelColorHex);
    const labelBgRgb = this._hexToRgb(labelBgHex);

    const getValue = (d) => {
      let totalValue = 0;
      measureIndices.forEach(mIdx => {
        if (mIdx < 0) return;
        if (!pivotInfo || !pivotInfo.hasPivot) {
          const arr = d.values || (d.properties && d.properties._values);
          if (arr && arr[mIdx] !== undefined) {
            totalValue += parseFloat(arr[mIdx]) || 0;
          }
        } else {
          if (showAllPivots) {
            const arr = d.values || (d.properties && d.properties._values);
            if (arr && arr[mIdx] !== undefined) totalValue += parseFloat(arr[mIdx]) || 0;
          } else {
            const mName = measures[mIdx] ? measures[mIdx].name : null;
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

    let rawPointData = [];

    if (processed.type === 'regions') {
      dimIndices.forEach(dimIdx => {
        const dataMap = processed.dataMaps ? processed.dataMaps[dimIdx] : null;
        if (!dataMap) return;

        const features = processed.autoFeatures?.[dimIdx] || processed.geojson?.features;
        if (features) {
          features.forEach(feature => {
            const props = feature.properties;
            let match = null;
            for (let key in props) {
              if (props[key]) {
                const cleanProp = this._normalizeName(props[key]);
                if (dataMap[cleanProp]) {
                  match = dataMap[cleanProp];
                  break;
                }
              }
            }
            if (match) {
              rawPointData.push({
                position: this._getCentroid(feature.geometry),
                values: match.values,
                pivotData: match.pivotData,
                name: match.rawName
              });
            }
          });
        }

        Object.keys(dataMap).forEach(key => {
          const item = dataMap[key];
          const pos = this._coordinate(item.rawName);
          if (pos) {
            rawPointData.push({
              position: pos,
              values: item.values,
              pivotData: item.pivotData,
              name: item.rawName.toString()
            });
          }
        });
      });
    } else {
      rawPointData = processed.data.map(p => ({ ...p }));
    }

    let labelData = rawPointData.filter(d =>
      d.position &&
      d.position.length === 2 &&
      !isNaN(d.position[0]) &&
      !isNaN(d.position[1]) &&
      d.position[1] >= -90 && d.position[1] <= 90
    );

    if (hideNulls) {
      labelData = labelData.filter(d => {
        const val = getValue(d);
        return val !== null && val !== undefined && !isNaN(val) && Math.abs(val) > 0;
      });
    }

    if (labelData.length === 0) return null;

    return new deck.TextLayer({
      id: `layer-${idx}-labels`,
      data: labelData,
      pickable: false,
      getPosition: d => [d.position[0], d.position[1], 0],
      getText: d => getFormattedValue(d),
      getSize: labelFontSize,
      getColor: [...labelColorRgb, 255],
      getBackgroundColor: [...labelBgRgb, 180],
      background: true,
      backgroundPadding: [4, 2, 4, 2],
      getTextAnchor: 'middle',
      getAlignmentBaseline: 'center',
      fontFamily: 'Arial, sans-serif',
      fontWeight: 'bold',
      getPixelOffset: [0, labelOffsetY],
      billboard: true,
      updateTriggers: {
        getText: [measureStr, showAllPivots, pivotIdx],
        getSize: [labelFontSize],
        getColor: [labelColorHex],
        getBackgroundColor: [labelBgHex],
        getPixelOffset: [labelOffsetY]
      }
    });
  },

  _validateLayerData: function (data, config, getValueFn) {
    if (!data || !Array.isArray(data) || data.length === 0) return [];

    let validData = data.filter(d =>
      d.position &&
      d.position.length === 2 &&
      !isNaN(d.position[0]) &&
      !isNaN(d.position[1]) &&
      d.position[1] >= -90 && d.position[1] <= 90
    );

    if (config.hide_no_data && getValueFn) {
      validData = validData.filter(d => {
        const val = getValueFn(d);
        return val !== null && val !== undefined && !isNaN(val) && Math.abs(val) > 0;
      });
    }

    return validData;
  },

  _buildSingleLayer: function (idx, config, processed, iconData, isCustomIcon) {
    const type = config[`layer${idx}_type`];

    const rawM = config[`layer${idx}_measure_idx`];
    const measureStr = (rawM === undefined || rawM === null) ? String(idx - 1) : String(rawM);
    const measureIndices = measureStr.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));
    if (measureIndices.length === 0) measureIndices.push(0);

    const rawD = config[`layer${idx}_dimension_idx`];
    const dimStr = (rawD === undefined || rawD === null) ? "0" : String(rawD);
    const dimIndices = dimStr.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));

    const showAllPivots = config[`layer${idx}_show_all_pivots`];
    const pivotIdx = Number(config[`layer${idx}_pivot_idx`]) || 0;
    const hideNulls = config.hide_no_data;

    const sizeByValue = config[`layer${idx}_size_by_value`] || false;
    const iconBillboard = config[`layer${idx}_icon_billboard`] !== false;

    const useGradient = config[`layer${idx}_use_gradient`];
    const startColorHex = config[`layer${idx}_color_main`];
    const endColorHex = config[`layer${idx}_gradient_end`];
    const startColor = this._hexToRgb(startColorHex);
    const radius = Number(config[`layer${idx}_radius`]) || 1000;
    const heightScale = Number(config[`layer${idx}_height`]) || 1000;
    const opacity = Number(config[`layer${idx}_opacity`]) || 0.7;

    const pivotInfo = this._pivotInfo;
    const queryResponse = this._queryResponse;
    const measures = queryResponse.fields.measure_like;

    const getValue = (d) => {
      let totalValue = 0;
      measureIndices.forEach(mIdx => {
        if (mIdx < 0) return;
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

    let rawPointData = [];
    if (processed.type === 'regions') {
      dimIndices.forEach(dimIdx => {
        const dataMap = processed.dataMaps ? processed.dataMaps[dimIdx] : null;
        if (!dataMap) return;

        const features = processed.autoFeatures?.[dimIdx] || processed.geojson?.features;
        if (features) {
          features.forEach(feature => {
            const props = feature.properties;
            let match = null;
            for (let key in props) {
              if (props[key]) {
                const cleanProp = this._normalizeName(props[key]);
                if (dataMap[cleanProp]) {
                  match = dataMap[cleanProp];
                  break;
                }
              }
            }
            if (match) {
              rawPointData.push({
                position: this._getCentroid(feature.geometry),
                values: match.values,
                pivotData: match.pivotData,
                drillLinks: match.drillLinks,
                name: match.rawName,
                feature: feature,
                allowedMeasures: measureIndices
              });
            }
          });
        }

        Object.keys(dataMap).forEach(key => {
          const item = dataMap[key];
          const pos = this._coordinate(item.rawName);
          if (pos) {
            rawPointData.push({
              position: pos,
              values: item.values,
              pivotData: item.pivotData,
              drillLinks: item.drillLinks,
              name: item.rawName.toString(),
              feature: null,
              allowedMeasures: measureIndices
            });
          }
        });
      });
    } else {
      rawPointData = processed.data.map(p => ({ ...p, allowedMeasures: measureIndices }));
    }

    const safePointData = this._validateLayerData(rawPointData, config, getValue);
    const id = `layer-${idx}-${type}`;
    const allVals = safePointData.map(d => getValue(d));
    const maxVal = Math.max(...allVals, 0.1);
    const updateTriggersBase = [measureStr, dimStr, useGradient, startColorHex, endColorHex, showAllPivots, pivotIdx, hideNulls, sizeByValue];

    // Never attach query data to cached boundaries shared by other layers or updates.
    const geoJsonFeatures = safePointData.filter(d => d.feature).map(d => ({
      ...d.feature,
      properties: { ...d.feature.properties, _values: d.values, _pivotData: d.pivotData,
        _drillLinks: d.drillLinks, _name: d.name, _allowedMeasures: d.allowedMeasures }
    }));

    const onClickHandler = (info) => {
      if (!info || !info.object) return;
      const obj = info.object;
      const props = obj.properties || obj;
      const pivotData = props._pivotData || props.pivotData;
      const drillLinks = props._drillLinks || props.drillLinks;
      let finalLinks = [];

      if (!pivotInfo.hasPivot && drillLinks) {
        measureIndices.forEach(mIdx => {
          if (drillLinks[mIdx] && drillLinks[mIdx].length > 0) {
            const mName = measures[mIdx] ? (measures[mIdx].label_short || measures[mIdx].label) : "Measure";
            drillLinks[mIdx].forEach(link => {
              finalLinks.push({ ...link, label: `${mName}: ${link.label}` });
            });
          }
        });
      }
      else if (pivotInfo.hasPivot && pivotData) {
        measureIndices.forEach(mIdx => {
          const mName = measures[mIdx] ? measures[mIdx].name : null;
          if (!mName || !pivotData[mName]) return;
          if (showAllPivots) {
            Object.values(pivotData[mName]).forEach(pVal => {
              if (pVal.links) finalLinks.push(...pVal.links);
            });
          } else {
            const pKey = pivotInfo.pivotKeys[pivotIdx];
            if (pKey && pivotData[mName][pKey] && pivotData[mName][pKey].links) {
              finalLinks.push(...pivotData[mName][pKey].links);
            }
          }
        });
      }

      if (finalLinks.length > 0) {
        LookerCharts.Utils.openDrillMenu({
          links: finalLinks,
          event: {
            pageX: info.x,
            pageY: info.y,
            clientX: info.x,
            clientY: info.y
          }
        });
      }
    };

    switch (type) {
      case 'geojson':
        if (processed.type !== 'regions') return null;
        if (geoJsonFeatures.length === 0) return null;
        return new deck.GeoJsonLayer({
          id: id,
          data: { type: "FeatureCollection", features: geoJsonFeatures },
          pickable: true,
          stroked: true,
          filled: true,
          getLineWidth: 1,
          getLineColor: [255, 255, 255],
          opacity: opacity,
          onClick: onClickHandler,
          getFillColor: d => {
            if (!useGradient) return startColor;
            const val = getValue(d);
            return this._interpolateColor(startColorHex, endColorHex, val / maxVal);
          },
          updateTriggers: { getFillColor: updateTriggersBase }
        });

      case 'column':
        if (safePointData.length === 0) return null;
        return new deck.ColumnLayer({
          id: id,
          data: safePointData,
          diskResolution: 6,
          radius: radius,
          extruded: true,
          pickable: true,
          getPosition: d => d.position,
          getFillColor: d => {
            if (!useGradient) return startColor;
            const val = getValue(d);
            return this._interpolateColor(startColorHex, endColorHex, val / maxVal);
          },
          getLineColor: [255, 255, 255],
          getElevation: d => getValue(d) * heightScale,
          elevationScale: 1,
          opacity: opacity,
          onClick: onClickHandler,
          updateTriggers: {
            getFillColor: updateTriggersBase,
            getElevation: [...updateTriggersBase, heightScale]
          }
        });

      case 'point':
        if (safePointData.length === 0) return null;
        return new deck.ScatterplotLayer({
          id: id,
          data: safePointData,
          pickable: true,
          opacity: opacity,
          stroked: true,
          filled: true,
          radiusScale: 1,
          radiusMinPixels: 2,
          getPosition: d => d.position,
          getRadius: d => {
            if (sizeByValue) return (Math.sqrt(getValue(d) / maxVal) * radius);
            return radius;
          },
          getFillColor: d => {
            if (!useGradient) return startColor;
            const val = getValue(d);
            return this._interpolateColor(startColorHex, endColorHex, val / maxVal);
          },
          getLineColor: [255, 255, 255],
          onClick: onClickHandler,
          updateTriggers: {
            getFillColor: updateTriggersBase,
            getRadius: [...updateTriggersBase, radius, sizeByValue]
          }
        });

      case 'bubble':
        if (safePointData.length === 0) return null;
        return new deck.ScatterplotLayer({
          id: id,
          data: safePointData,
          pickable: true,
          opacity: opacity,
          stroked: true,
          filled: true,
          radiusScale: 1,
          radiusMinPixels: 2,
          getPosition: d => d.position,
          getRadius: d => Math.sqrt(getValue(d) / maxVal) * radius,
          getFillColor: d => {
            if (!useGradient) return startColor;
            const val = getValue(d);
            return this._interpolateColor(startColorHex, endColorHex, val / maxVal);
          },
          getLineColor: [255, 255, 255],
          onClick: onClickHandler,
          updateTriggers: {
            getFillColor: updateTriggersBase,
            getRadius: [...updateTriggersBase, radius]
          }
        });

      case 'icon':
        if (safePointData.length === 0) return null;
        const groundedData = safePointData.map(d => ({
          ...d,
          position: [d.position[0], d.position[1], 0]
        }));

        const iconW = iconData ? iconData.width : 128;
        const iconH = iconData ? iconData.height : 128;

        const iconMapping = {
          marker: {
            x: 0,
            y: 0,
            width: iconW,
            height: iconH,
            mask: false,
            anchorY: iconH
          }
        };

        return new deck.IconLayer({
          id: id,
          data: groundedData,
          pickable: true,
          opacity: opacity,
          iconAtlas: iconData ? iconData.url : ICONS['factory'],
          iconMapping: iconMapping,
          getIcon: d => 'marker',
          getPosition: d => d.position,
          getSize: d => {
            const baseSize = radius / 100;
            if (sizeByValue) return baseSize * (getValue(d) / maxVal);
            return baseSize;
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

      case 'heatmap':
        if (safePointData.length === 0) return null;
        return new deck.HeatmapLayer({
          id: id,
          data: safePointData,
          pickable: true,
          getPosition: d => d.position,
          getWeight: d => getValue(d),
          radiusPixels: radius / 500,
          colorRange: this._generateColorRange(startColorHex, endColorHex),
          updateTriggers: { getWeight: updateTriggersBase }
        });

      default: return null;
    }
  },

  // --- UTILITIES (v58) ---

  // MOD: Added forceNoDecimals parameter for legend overrides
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

    // Only parse for decimals if we aren't forcing zero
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
        style: style,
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
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} fetching map boundaries`);
    let geojson = await res.json();
    if (geojson.type === 'Topology' && typeof topojson !== 'undefined') {
      const key = Object.keys(geojson.objects)[0];
      geojson = topojson.feature(geojson, geojson.objects[key]);
    }
    this._geojsonCache[url] = geojson;
    return geojson;
  },

  _getCentroid: function (geometry) {
    if (!geometry) return [0, 0];
    const coords = geometry.coordinates;
    if (geometry.type === 'Polygon') return this._polyAvg(coords[0]);
    else if (geometry.type === 'MultiPolygon') return this._polyAvg(coords[0][0]);
    return [0, 0];
  },

  _polyAvg: function (ring) {
    let x = 0, y = 0;
    if (!ring || !ring.length) return [0, 0];
    ring.forEach(p => { x += p[0]; y += p[1]; });
    return [x / ring.length, y / ring.length];
  },

  _normalizeName: function (name) {
    if (!name) return "";
    return name.toString().toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  },

  _hexToRgb: function (hex) {
    if (!hex) return [0, 0, 0];
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? [parseInt(result[1], 16), parseInt(result[2], 16), parseInt(result[3], 16)] : [0, 0, 0];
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
    const colors = [];
    for (let i = 0; i < 6; i++) {
      colors.push(this._interpolateColor(startHex, endHex, i / 5));
    }
    return colors;
  }
});
