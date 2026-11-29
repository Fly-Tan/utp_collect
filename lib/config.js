// Shared field definitions for the form, the API and the Excel export.
// Single source of truth: edit here and everything updates.

export const SITE_TITLE = "CNY 2027";

export const PRIVACY_NOTICE = {
  en: "The information collected in this form will be used solely for the preparation and organisation of CNY 2027. It will not be shared with any third party outside the committee. By continuing, you confirm that the details you provide are accurate and consent to their collection for this purpose.",
  zh: "本表所收集的信息仅用于 CNY 2027 活动的筹备与组织，不会外传给委员会以外的任何第三方。继续即表示您确认所填信息真实准确，并同意我们为上述目的收集这些信息。",
};

export const PROGRAMMES = [
  ["Foundation in Business Management & Computing Stream", "商管与计算机预科"],
  ["Foundation in Engineering & Science Stream", "工程与理科预科"],
  ["Bachelor of Science (Hons) in Applied Chemistry", "应用化学荣誉理学士"],
  ["Bachelor in Business Management (Hons)", "商务管理荣誉学士"],
  ["Bachelor of Chemical Engineering with Honours", "化学工程荣誉学士"],
  ["Bachelor of Civil Engineering with Honours", "土木工程荣誉学士"],
  ["Bachelor of Computer Engineering with Honours", "计算机工程荣誉学士"],
  ["Bachelor of Computer Science (Hons)", "计算机科学荣誉学士"],
  ["Bachelor of Electrical and Electronics Engineering with Honours", "电气与电子工程荣誉学士"],
  ["Bachelor of Information Systems (Hons)", "信息系统荣誉学士"],
  ["Bachelor of Information Technology (Hons)", "信息技术荣誉学士"],
  ["Bachelor of Integrated Engineering with Honours", "综合工程荣誉学士"],
  ["Bachelor of Materials Engineering with Honours", "材料工程荣誉学士"],
  ["Bachelor of Mechanical Engineering with Honours", "机械工程荣誉学士"],
  ["Bachelor of Petroleum Engineering with Honours", "石油工程荣誉学士"],
  ["Bachelor of Science (Hons) in Industrial Physics", "工业物理荣誉理学士"],
  ["Bachelor of Science (Hons) in Petroleum Geoscience", "石油地球科学荣誉理学士"],
];

export const DEPARTMENTS = [
  ["Supervisor", "主管"],
  ["HICOM", "高层"],
  ["Activities and Games", "活动游戏部"],
  ["Ceremony & Protocol", "司仪礼宾部"],
  ["Logistics", "后勤保障部"],
  ["Media & Promotion", "媒体宣传部"],
  ["Public Relations & Sponsorship", "公关外联部"],
  ["Decoration", "美陈装潢部"],
  ["Food & Beverage", "餐饮茶歇部"],
];

export const POSITIONS = {
  Supervisor: [["Supervisor", "主管"]],
  HICOM: [
    ["Project Director", "活动总监"],
    ["Assistant Project Director I", "活动副总监 I"],
    ["Assistant Project Director II", "活动副总监 II"],
    ["Secretary I", "秘书 I"],
    ["Secretary II", "秘书 II"],
    ["Treasurer", "财务"],
  ],
};
export const DEFAULT_POSITIONS = [
  ["Head", "部长"],
  ["Vice Head", "副部长"],
  ["Member", "成员"],
];

export const AFFILIATIONS = [
  ["Malaysia", "马来西亚"],
  ["China", "中国"],
  ["Singapore", "新加坡"],
  ["Indonesia", "印度尼西亚"],
  ["Other", "其他"],
];

export const TSHIRT_SIZES = [
  ["XS", "XS"], ["S", "S"], ["M", "M"], ["L", "L"],
  ["XL", "XL"], ["XXL", "XXL"], ["Others", "其他"],
];

export const FOOD_OPTIONS = [
  ["None", "无"],
  ["Vegetarian", "素食"],
  ["Vegan", "纯素"],
  ["Seafood allergy", "海鲜过敏"],
  ["Nut allergy", "坚果过敏"],
  ["Pork-free", "不吃猪肉"],
  ["Halal only", "仅清真"],
  ["Others", "其他"],
];

export const GENDERS = [["Male", "男"], ["Female", "女"], ["Other", "其他"]];
export const YEARS = [["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["Foundation", "预科"]];
export const SEMESTERS = [["1", "1"], ["2", "2"], ["3", "3"]];

// type: text | email | tel | radio | checkbox | select
export const QUESTIONS = [
  { id: "fullName",    en: "Full name *",              zh: "全名 *",              type: "text",     required: true, placeholder: "As per IC / passport" },
  { id: "chineseName", en: "Chinese name",             zh: "华语名",              type: "text",     placeholder: "中文姓名" },
  { id: "nickName",    en: "Nick name",                zh: "昵称",                type: "text" },
  { id: "gender",      en: "Gender *",                 zh: "性别 *",              type: "radio",    required: true, options: GENDERS },
  { id: "studentId",   en: "Student ID *",             zh: "学号 *",              type: "text",     required: true, pattern: "^\\d{7,15}$", hint: "7–15 digits" },
  { id: "email",       en: "Email *",                  zh: "邮箱 *",              type: "email",    required: true },
  { id: "programme",   en: "Programme of study *",     zh: "就读科系 *",          type: "select",   required: true, options: PROGRAMMES },
  { id: "yearOfStudy", en: "Current year of study *",  zh: "当前就读年份 *",      type: "radio",    required: true, options: YEARS },
  { id: "semester",    en: "Current semester *",       zh: "当前就读学期 *",      type: "radio",    required: true, options: SEMESTERS },
  { id: "contactNumber", en: "Contact Number *",       zh: "联系电话 *",          type: "tel",      required: true, prefix: "+60", pattern: "^60\\d{8,10}$", hint: "Malaysia number, e.g. 60123456789" },
  { id: "department",  en: "Department *",             zh: "部门 *",              type: "select",   required: true, options: DEPARTMENTS, controls: "position" },
  { id: "position",    en: "Position *",               zh: "职位 *",              type: "select",   required: true, dynamic: "position" },
  { id: "affiliation", en: "You are from *",           zh: "你来自 *",            type: "checkbox", required: true, options: AFFILIATIONS },
  { id: "tshirtSize",  en: "T-shirt Size *",           zh: "衣服尺码 *",          type: "radio",    required: true, options: TSHIRT_SIZES, other: true },
  { id: "foodPreference", en: "Food allergies / Dietary Preference *", zh: "食物过敏 / 饮食偏好 *", type: "checkbox", required: true, options: FOOD_OPTIONS, other: true },
];

export const EXCEL_COLUMNS = [
  ["fullName", "Full name"],
  ["chineseName", "Chinese name"],
  ["nickName", "Nick name"],
  ["gender", "Gender"],
  ["studentId", "Student ID"],
  ["email", "Email"],
  ["programme", "Programme of study"],
  ["yearOfStudy", "Year of study"],
  ["semester", "Semester"],
  ["contactNumber", "Contact number"],
  ["department", "Department"],
  ["position", "Position"],
  ["affiliation", "You are from"],
  ["tshirtSize", "T-shirt size"],
  ["foodPreference", "Food preference"],
  ["privacyAgreed", "Privacy agreed"],
  ["submitTime", "Submit time"],
  ["deviceType", "Device type"],
  ["operatingSystem", "Operating system"],
  ["browser", "Browser"],
  ["language", "Language"],
  ["timezone", "Timezone"],
  ["ipAddress", "IP address"],
];

export function positionsFor(department) {
  return POSITIONS[department] || DEFAULT_POSITIONS;
}
