// Generates a sample RobotTrack workbook so you can preview the Excel layout.
// Fake data only — no real responses.
import fs from "node:fs/promises";
import { buildWorkbook } from "../lib/excel.js";
import { DEFAULT_QUESTIONS } from "../lib/defaults.js";

const config = { title: "RobotTrack", questions: DEFAULT_QUESTIONS };
const sample = [
  {
    fullName: "MUHAMMAD ALI BIN ABU", studentId: "2101234",
    utpEmail: "ali@utp.edu.my", contactNumber: "60123456789",
    yearCourse: "First Year First Sem in EE", department: "Technical", position: "Member",
    consent: "Agreed", submitTime: "2026-11-29 10:15:00",
    deviceType: "Mobile", browser: "Safari", operatingSystem: "iOS",
  },
  {
    fullName: "TAN WEI LING", studentId: "2109876",
    utpEmail: "weiling@utp.edu.my", contactNumber: "60198765432",
    yearCourse: "Second Year Second Sem in CS", department: "Media & Promotion", position: "Head",
    consent: "Agreed", submitTime: "2026-11-29 11:02:00",
    deviceType: "Desktop", browser: "Chrome", operatingSystem: "Windows",
  },
];

const buffer = await buildWorkbook(sample, config);
await fs.writeFile("sample-robotrack.xlsx", Buffer.from(buffer));
console.log("Wrote sample-robotrack.xlsx");
