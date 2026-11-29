import ExcelJS from "exceljs";
import { EXCEL_COLUMNS } from "./config.js";

function cellValue(row, key) {
  const v = row[key];
  if (v === undefined || v === null || v === "") return "";
  if (Array.isArray(v)) return v.join(", ");
  if (typeof v === "boolean") return v ? "Yes" : "No";
  return v;
}

export async function buildWorkbook(rows) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "CNY 2027";
  wb.created = new Date();

  // ---------- Sheet 1: all responses ----------
  const ws = wb.addWorksheet("Responses", {
    views: [{ state: "frozen", ySplit: 1 }],
  });
  ws.columns = EXCEL_COLUMNS.map(([, label]) => ({
    header: label,
    key: label,
    width: Math.max(14, Math.min(42, label.length + 6)),
  }));

  rows.forEach((row) => {
    const obj = {};
    EXCEL_COLUMNS.forEach(([key, label]) => {
      obj[label] = cellValue(row, key);
    });
    ws.addRow(obj);
  });

  const header = ws.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFF6E9" }, size: 11 };
  header.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF7A1216" },
  };
  header.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  header.height = 30;
  if (rows.length) {
    ws.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: rows.length + 1, column: EXCEL_COLUMNS.length },
    };
  }
  ws.eachRow((r, i) => {
    if (i > 1) r.alignment = { vertical: "top", wrapText: true };
  });

  // ---------- Sheet 2: quick counts ----------
  const sum = wb.addWorksheet("Summary");
  sum.columns = [
    { header: "Metric", key: "Metric", width: 34 },
    { header: "Value", key: "Value", width: 16 },
  ];
  sum.getRow(1).font = { bold: true, color: { argb: "FFFFF6E9" } };
  sum.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF7A1216" },
  };
  sum.addRow({ Metric: "Total responses", Value: rows.length });
  sum.addRow({ Metric: "Generated at", Value: new Date().toLocaleString("en-GB") });
  sum.addRow({});

  const countBy = (key, title) => {
    const tally = new Map();
    rows.forEach((r) => {
      const val = r[key];
      const parts = Array.isArray(val) ? val : [val];
      parts.forEach((p) => {
        const k = String(p || "(blank)").trim() || "(blank)";
        tally.set(k, (tally.get(k) || 0) + 1);
      });
    });
    sum.addRow({ Metric: `--- ${title} ---`, Value: "" });
    [...tally.entries()]
      .sort((a, b) => b[1] - a[1])
      .forEach(([k, v]) => sum.addRow({ Metric: k, Value: v }));
    sum.addRow({});
  };

  countBy("department", "By department");
  countBy("position", "By position");
  countBy("tshirtSize", "T-shirt sizes (ordering)");
  countBy("foodPreference", "Dietary preferences");
  countBy("programme", "By programme");
  countBy("affiliation", "By affiliation");

  return await wb.xlsx.writeBuffer();
}
