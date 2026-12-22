looker.plugins.visualizations.add({
  id: 'table_vis',
  label: 'Table',
  options: {
    table_title: { type: 'string', label: 'Table Title', default: 'My Table' }
  },

  create: function(element) {
    element.style.overflow = 'auto';
  },

  updateAsync: function(data, element, config, queryResponse, details, done) {
    try {
      this.clearErrors();
      element.replaceChildren();
      const fields = queryResponse?.fields;
      const dimensions = fields?.dimension_like || fields?.dimensions || [];
      const measures = fields?.measure_like || fields?.measures || [];
      const columns = dimensions.map(field => ({ field }));
      const pivots = queryResponse?.pivots || [];
      for (const field of measures) {
        if (pivots.length) {
          for (const pivot of pivots) columns.push({ field, pivot });
        } else {
          columns.push({ field });
        }
      }
      if (!columns.length || !data?.length) {
        this.addError({ title: 'No data', message: 'Run a query with at least one field and one row.' });
        return;
      }
      const append = (parent, tag) => parent.appendChild(document.createElement(tag));
      const table = append(element, 'table');
      if (config?.table_title) append(table, 'caption').textContent = config.table_title;
      const header = append(append(table, 'thead'), 'tr');
      for (const { field, pivot } of columns) {
        const label = field.label_short || field.label || field.name;
        append(header, 'th').textContent = pivot ? `${label}: ${pivot.key}` : label;
      }
      const body = append(table, 'tbody');
      for (const record of data) {
        const row = append(body, 'tr');
        for (const { field, pivot } of columns) {
          const cell = pivot ? record[field.name]?.[pivot.key] : record[field.name];
          const td = append(row, 'td');
          td.textContent = cell?.rendered ?? cell?.value ?? '';
          if (cell?.links?.length && typeof LookerCharts !== 'undefined' && LookerCharts.Utils?.openDrillMenu) {
            td.style.cursor = 'pointer';
            td.addEventListener('click', event => LookerCharts.Utils.openDrillMenu({ links: cell.links, event }));
          }
        }
      }
    } finally {
      done();
    }
  }
});
