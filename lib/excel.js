import ExcelJS from "exceljs";

function cellValue(v) {
  if (v === undefined || v === null || v === "") return "";
  if (Array.isArray(v)) return v.join(", ");
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return v;
}

export async function buildWorkbook(rows, config) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "UTP STLELAB Club · Form Platform";
  wb.created = new Date();
  const title = (config && config.title) || "Event";

  // ---------- Responses ----------
  const ws = wb.addWorksheet("Responses", { views: [{ state: "frozen", ySplit: 1 }] });
  const questions = (config && config.questions) || [];
  const columns = [
    ...questions.map((q) => ({ header: q.label || q.id, key: q.id, width: Math.max(16, Math.min(46, String(q.label || q.id).length + 8)) })),
    { header: "Submit time", key: "__submitTime", width: 22 },
    { header: "Device", key: "__device", width: 14 },
    { header: "Browser", key: "__browser", width: 14 },
    { header: "OS", key: "__os", width: 14 },
  ];
  ws.columns = columns;

  rows.forEach((r) => {
    const obj = {};
    questions.forEach((q) => { obj[q.id] = cellValue(r[q.id]); });
    obj.__submitTime = r.submitTime || "";
    obj.__device = r.deviceType || "";
    obj.__browser = r.browser || "";
    obj.__os = r.operatingSystem || "";
    ws.addRow(obj);
  });

  const header = ws.getRow(1);
  header.font = { bold: true, color: { argb: "FFF4F6F5" }, size: 11 };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF12121C" } };
  header.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  header.height = 32;
  if (rows.length) {
    ws.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: rows.length + 1, column: columns.length },
    };
  }
  ws.eachRow((r, i) => { if (i > 1) r.alignment = { vertical: "top", wrapText: true }; });

  // ---------- Summary ----------
  const sum = wb.addWorksheet("Summary");
  sum.columns = [
    { header: "Metric", key: "Metric", width: 40 },
    { header: "Value", key: "Value", width: 18 },
  ];
  sum.getRow(1).font = { bold: true, color: { argb: "FFF4F6F5" } };
  sum.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF12121C" } };
  sum.addRow({ Metric: `Event: ${title}`, Value: "" });
  sum.addRow({ Metric: "Total responses", Value: rows.length });
  sum.addRow({ Metric: "Generated at", Value: new Date().toLocaleString("en-GB") });
  sum.addRow({});

  questions
    .filter((q) => ["radio", "checkbox", "select", "consent"].includes(q.type))
    .forEach((q) => {
      const tally = new Map();
      rows.forEach((r) => {
        const v = r[q.id];
        const parts = Array.isArray(v) ? v : [v];
        parts.forEach((p) => {
          const k = String(cellValue(p) || "(blank)").trim() || "(blank)";
          tally.set(k, (tally.get(k) || 0) + 1);
        });
      });
      sum.addRow({ Metric: `--- ${q.label || q.id} ---`, Value: "" });
      [...tally.entries()].sort((a, b) => b[1] - a[1])
        .forEach(([k, v]) => sum.addRow({ Metric: k, Value: v }));
      sum.addRow({});
    });

  return await wb.xlsx.writeBuffer();
}
