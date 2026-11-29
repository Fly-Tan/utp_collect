// Generates a sample workbook so you can preview the Excel layout locally.
// Uses fake data only — no real responses.
import fs from "node:fs/promises";
import { buildWorkbook } from "../lib/excel.js";

const sample = [
  {
    fullName: "TAN WEI LING", chineseName: "陈慧玲", nickName: "Ling",
    gender: "Female", studentId: "2101234", email: "ling@example.edu.my",
    programme: "Bachelor of Computer Science (Hons)", yearOfStudy: "2", semester: "1",
    contactNumber: "+60123456789", department: "Media & Promotion", position: "Head",
    affiliation: ["Malaysia"], tshirtSize: "M", foodPreference: ["Vegetarian"],
    privacyAgreed: true, submitTime: "2026-11-29 10:15:00",
    deviceType: "Mobile", operatingSystem: "iOS", browser: "Safari",
    language: "en-MY", timezone: "Asia/Kuala_Lumpur", ipAddress: "",
  },
  {
    fullName: "LIM JIA HAO", chineseName: "林家豪", nickName: "Hao",
    gender: "Male", studentId: "2109876", email: "hao@example.edu.my",
    programme: "Bachelor of Civil Engineering with Honours", yearOfStudy: "3", semester: "2",
    contactNumber: "+60198765432", department: "Food & Beverage", position: "Member",
    affiliation: ["China", "Malaysia"], tshirtSize: "L",
    foodPreference: ["Seafood allergy", "Others: no pork"],
    privacyAgreed: true, submitTime: "2026-11-29 11:02:00",
    deviceType: "Desktop", operatingSystem: "Windows", browser: "Chrome",
    language: "en-MY", timezone: "Asia/Kuala_Lumpur", ipAddress: "",
  },
];

const buffer = await buildWorkbook(sample);
await fs.writeFile("sample-responses.xlsx", Buffer.from(buffer));
console.log("Wrote sample-responses.xlsx");
