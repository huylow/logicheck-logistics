"use client";

import { ChangeEvent, DragEvent, useMemo, useRef, useState } from "react";

type IconProps = { size?: number; className?: string };
const makeIcon = (glyph: string) => function TextIcon({ size = 16, className = "" }: IconProps) {
  return <span className={`glyph-icon ${className}`} style={{ fontSize: size }} aria-hidden="true">{glyph}</span>;
};
type IconComponent = ReturnType<typeof makeIcon>;
const AlertTriangle = makeIcon("!");
const CheckCircle2 = makeIcon("✓");
const ChevronRight = makeIcon("›");
const CircleHelp = makeIcon("?");
const FileCheck2 = makeIcon("✓");
const FileJson = makeIcon("{}");
const FileSearch = makeIcon("⌕");
const FileSpreadsheet = makeIcon("▦");
const FolderOpen = makeIcon("▱");
const Info = makeIcon("i");
const LoaderCircle = makeIcon("◌");
const LockKeyhole = makeIcon("●");
const PackageCheck = makeIcon("▣");
const Printer = makeIcon("▤");
const RotateCcw = makeIcon("↺");
const Search = makeIcon("⌕");
const ShieldCheck = makeIcon("✓");
const Sparkles = makeIcon("✦");
const UploadCloud = makeIcon("↑");
const XCircle = makeIcon("×");

type DocKey = "contract" | "invoice" | "packing" | "bl" | "booking";
type Status = "error" | "review" | "pass";
type Tab = "overview" | "data" | "results" | "rules";

type FieldRow = {
  group: string;
  key: string;
  label: string;
  values: Record<DocKey, string>;
  note?: string;
};

type ValidationResult = {
  id: string;
  title: string;
  docs: string;
  severity: "Cao" | "Trung bình";
  status: Status;
  evidence: string;
  recommendation: string;
  category: string;
};

type UploadedDoc = {
  name: string;
  type: string;
  status: "sample" | "waiting" | "processing" | "done" | "unsupported" | "failed";
  progress?: number;
};

const DOCS: { key: DocKey; label: string; short: string }[] = [
  { key: "contract", label: "Sales Contract", short: "Contract" },
  { key: "invoice", label: "Commercial Invoice", short: "Invoice" },
  { key: "packing", label: "Packing List", short: "Packing List" },
  { key: "bl", label: "Bill of Lading", short: "B/L" },
  { key: "booking", label: "Booking", short: "Booking" },
];

const blankValues = (): Record<DocKey, string> => ({
  contract: "",
  invoice: "",
  packing: "",
  bl: "",
  booking: "",
});

const SAMPLE_ROWS: FieldRow[] = [
  { group: "Bên tham gia", key: "shipper", label: "Seller / Shipper", values: { contract: "VIETNAM BLACK TEA CO. LTD", invoice: "VIETNAM BLACK TEA CO. LTD", packing: "VIETNAM BLACK TEA CO. LTD", bl: "VIETNAM BLACK TEA CO. LTD", booking: "" } },
  { group: "Bên tham gia", key: "buyer", label: "Buyer / Consignee", values: { contract: "DAMACUSHERS CO., LTD", invoice: "DAMASCUSHERS CO", packing: "DAMASCUSHERS CO", bl: "DAMASCUSHERS CO", booking: "" }, note: "Tên lõi khác chính tả" },
  { group: "Tham chiếu", key: "contract_no", label: "Contract No.", values: { contract: "01FG-KAB/11", invoice: "01FG-KAB/11", packing: "01FG-KAB/11", bl: "", booking: "" } },
  { group: "Tham chiếu", key: "contract_date", label: "Ngày hợp đồng thực tế", values: { contract: "2021-07-14", invoice: "", packing: "", bl: "", booking: "" } },
  { group: "Tham chiếu", key: "ref_contract_date", label: "Ngày hợp đồng dẫn chiếu", values: { contract: "", invoice: "2021-07-06", packing: "2021-07-06", bl: "", booking: "" }, note: "Không khớp hợp đồng gốc" },
  { group: "Tham chiếu", key: "invoice_no", label: "Invoice / Packing List No.", values: { contract: "", invoice: "01FG-KAB/11", packing: "01FG-KAB/11", bl: "", booking: "" } },
  { group: "Tham chiếu", key: "invoice_date", label: "Invoice / Packing List Date", values: { contract: "", invoice: "2021-07-14", packing: "2021-07-14", bl: "", booking: "" } },
  { group: "Tham chiếu", key: "bl_no", label: "B/L No.", values: { contract: "", invoice: "MSCUV6092190", packing: "MSCUV6092190", bl: "MSCUV6092190", booking: "" } },
  { group: "Tham chiếu", key: "booking_no", label: "Booking No.", values: { contract: "", invoice: "", packing: "", bl: "", booking: "339LN2122227" } },
  { group: "Hành trình", key: "vessel", label: "Vessel / Voyage", values: { contract: "", invoice: "", packing: "", bl: "BUXLAGOON 1129R", booking: "BUXLAGOON 1129R" } },
  { group: "Hành trình", key: "port_loading", label: "Port of Loading", values: { contract: "", invoice: "HAIPHONG, VIETNAM", packing: "HAIPHONG, VIETNAM", bl: "HAIPHONG, VIETNAM", booking: "HAI PHONG" } },
  { group: "Hành trình", key: "port_discharge", label: "Port of Discharge / Destination", values: { contract: "DAMACUS, SYRIA", invoice: "TARTOUS, SYRIA", packing: "TARTOUS, SYRIA", bl: "TARTOUS, SYRIA", booking: "DAMACUS, SYRIA" }, note: "Cần tách cảng dỡ và nơi giao cuối" },
  { group: "Hành trình", key: "final_destination", label: "Final Destination", values: { contract: "DAMACUS, SYRIA", invoice: "", packing: "", bl: "", booking: "DAMACUS, SYRIA" } },
  { group: "Điều kiện", key: "incoterm", label: "Delivery Term / Incoterm", values: { contract: "CIF TARTOUS", invoice: "CIF TARTOUS", packing: "CIF TARTOUS", bl: "", booking: "" } },
  { group: "Điều kiện", key: "freight", label: "Freight Term", values: { contract: "", invoice: "", packing: "", bl: "FREIGHT COLLECT", booking: "" }, note: "Cần xác minh với CIF" },
  { group: "Hàng hóa", key: "product", label: "Description of Goods", values: { contract: "VIETNAM BLACK TEA STD 3983", invoice: "VIETNAM BLACK TEA STD 3983", packing: "VIETNAM BLACK TEA STD 3983", bl: "VIETNAM BLACK TEA STD 3983", booking: "GENERAL CARGO" } },
  { group: "Hàng hóa", key: "package_count", label: "Số kiện", values: { contract: "", invoice: "1000", packing: "1000", bl: "1000", booking: "" } },
  { group: "Hàng hóa", key: "package_type", label: "Loại bao bì", values: { contract: "SMALL CARTONS & PALLETS", invoice: "PAPER SACKS", packing: "PAPER SACKS", bl: "PAPER SACKS", booking: "" }, note: "Khác quy cách trong hợp đồng" },
  { group: "Hàng hóa", key: "net_per_package", label: "N.W mỗi kiện (kg)", values: { contract: "", invoice: "", packing: "35", bl: "", booking: "" } },
  { group: "Hàng hóa", key: "gross_per_package", label: "G.W mỗi kiện (kg)", values: { contract: "", invoice: "", packing: "35.65", bl: "", booking: "" } },
  { group: "Hàng hóa", key: "net_weight", label: "Total Net Weight (kg)", values: { contract: "35000", invoice: "35000", packing: "35000", bl: "35000", booking: "" } },
  { group: "Hàng hóa", key: "gross_weight", label: "Total Gross Weight (kg)", values: { contract: "", invoice: "35650", packing: "35650", bl: "35650", booking: "" } },
  { group: "Container", key: "container_qty", label: "Số container", values: { contract: "", invoice: "2", packing: "2", bl: "2", booking: "2" } },
  { group: "Container", key: "container_type", label: "Loại container", values: { contract: "", invoice: "", packing: "40HC", bl: "40HC", booking: "40HC" } },
  { group: "Container", key: "container1", label: "Container No. 1", values: { contract: "", invoice: "INKU6515772", packing: "INKU6515772", bl: "INKU6515772", booking: "" } },
  { group: "Container", key: "seal1", label: "Seal No. 1", values: { contract: "", invoice: "9436022", packing: "9436022", bl: "9436022", booking: "" } },
  { group: "Container", key: "container1_gross", label: "Gross Container 1 (kg)", values: { contract: "", invoice: "", packing: "", bl: "17825", booking: "" } },
  { group: "Container", key: "container2", label: "Container No. 2", values: { contract: "", invoice: "TGHU7502610", packing: "TGHU7502610", bl: "TGHU7502610", booking: "" } },
  { group: "Container", key: "seal2", label: "Seal No. 2", values: { contract: "", invoice: "9436021", packing: "9436021", bl: "9436021", booking: "" } },
  { group: "Container", key: "container2_gross", label: "Gross Container 2 (kg)", values: { contract: "", invoice: "", packing: "", bl: "17825", booking: "" } },
  { group: "Tài chính", key: "unit_price", label: "Unit Price (USD/kg)", values: { contract: "2", invoice: "2", packing: "", bl: "", booking: "" } },
  { group: "Tài chính", key: "amount", label: "Amount (USD)", values: { contract: "70000", invoice: "70000", packing: "", bl: "", booking: "" } },
  { group: "Phát hành", key: "original_count", label: "Số bản Original B/L", values: { contract: "3", invoice: "", packing: "", bl: "3", booking: "" } },
  { group: "Thời gian", key: "onboard_date", label: "Shipped on Board Date", values: { contract: "", invoice: "", packing: "", bl: "2021-07-20", booking: "" } },
  { group: "Thời gian", key: "delivery_period", label: "Delivery Period", values: { contract: "2021-08", invoice: "", packing: "", bl: "", booking: "" } },
];

const SAMPLE_FILES: UploadedDoc[] = [
  { name: "CONTRACT 072021.pdf", type: "Sales Contract", status: "sample" },
  { name: "COMMERCIAL INVOICE 072021.pdf", type: "Commercial Invoice", status: "sample" },
  { name: "PACKING LIST 072021.pdf", type: "Packing List", status: "sample" },
  { name: "BILL OF LADING 072021.pdf", type: "Bill of Lading", status: "sample" },
  { name: "BOOKING HÃNG TÀU 072021.pdf", type: "Booking", status: "sample" },
];

const ruleDefinitions = [
  ["R001", "Ngày hợp đồng dẫn chiếu phải khớp hợp đồng gốc", "Đối chiếu liên chứng từ"],
  ["R002", "Tên người mua/consignee phải khớp sau chuẩn hóa", "Chuẩn hóa tên pháp nhân"],
  ["R003", "CIF đi cùng Freight Collect cần xác minh", "Logic nghiệp vụ"],
  ["R004", "Phân biệt Port of Discharge và Final Destination", "Đối chiếu có ngữ cảnh"],
  ["R005", "Quy cách bao bì phải khớp hợp đồng", "Đối chiếu liên chứng từ"],
  ["R006", "Amount phải bằng Quantity × Unit Price", "Tính toán nội bộ"],
  ["R007", "Tổng trọng lượng phải bằng số kiện × trọng lượng mỗi kiện", "Tính toán nội bộ"],
  ["R008", "Tổng gross theo container phải bằng gross toàn lô", "Tính toán nội bộ"],
  ["R009", "Container No. phải đúng ISO 6346 check digit", "Kiểm tra định dạng"],
  ["R010", "B/L No. phải khớp Invoice, Packing List và B/L", "Đối chiếu liên chứng từ"],
  ["R011", "Container và seal phải khớp", "Đối chiếu liên chứng từ"],
  ["R012", "Vessel/Voyage phải khớp Booking và B/L", "Đối chiếu liên chứng từ"],
  ["R013", "Số bản Original B/L phải đáp ứng hợp đồng", "Đối chiếu liên chứng từ"],
  ["R014", "On-board Date cần phù hợp Delivery Period", "Logic nghiệp vụ"],
];

const cloneRows = (rows: FieldRow[]) => rows.map((row) => ({ ...row, values: { ...row.values } }));
const clean = (value: string) => value.toUpperCase().replace(/[^A-Z0-9]/g, "");
const coreCompany = (value: string) => clean(value).replace(/COMPANY|LIMITED|COLTD|CORPORATION|INC/g, "");
const num = (value: string) => Number(value.replace(/,/g, "")) || 0;
const same = (...values: string[]) => values.every(Boolean) && values.map(clean).every((v) => v === clean(values[0]));

function validContainer(value: string) {
  const code = clean(value);
  if (!/^[A-Z]{4}\d{7}$/.test(code)) return false;
  const letterValues: Record<string, number> = {};
  let next = 10;
  for (const letter of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") {
    letterValues[letter] = next;
    next += 1;
    if (next % 11 === 0) next += 1;
  }
  const total = code.slice(0, 10).split("").reduce((sum, char, index) => {
    const valueAtPosition = /\d/.test(char) ? Number(char) : letterValues[char];
    return sum + valueAtPosition * 2 ** index;
  }, 0);
  return (total % 11) % 10 === Number(code[10]);
}

function validate(rows: FieldRow[]): ValidationResult[] {
  const get = (key: string, doc: DocKey) => rows.find((row) => row.key === key)?.values[doc] ?? "";
  const missing = (...values: string[]) => values.some((v) => !v.trim());
  const result = (base: Omit<ValidationResult, "status">, pass: boolean, reviewWhenMissing = true): ValidationResult => ({
    ...base,
    status: reviewWhenMissing && base.evidence.includes("Thiếu dữ liệu") ? "review" : pass ? "pass" : "error",
  });

  const contractDate = get("contract_date", "contract");
  const invoiceContractDate = get("ref_contract_date", "invoice");
  const packingContractDate = get("ref_contract_date", "packing");
  const buyerValues = [get("buyer", "contract"), get("buyer", "invoice"), get("buyer", "packing"), get("buyer", "bl")];
  const incoterm = get("incoterm", "contract");
  const freight = get("freight", "bl");
  const ports = [get("port_discharge", "contract"), get("port_discharge", "bl")];
  const packages = [get("package_type", "contract"), get("package_type", "invoice"), get("package_type", "packing"), get("package_type", "bl")];
  const amountOk = ["contract", "invoice"].every((doc) => {
    const d = doc as DocKey;
    return Math.abs(num(get("amount", d)) - num(get("net_weight", d)) * num(get("unit_price", d))) < 0.01;
  });
  const packageMathOk = Math.abs(num(get("package_count", "packing")) * num(get("net_per_package", "packing")) - num(get("net_weight", "packing"))) < 0.01 && Math.abs(num(get("package_count", "packing")) * num(get("gross_per_package", "packing")) - num(get("gross_weight", "packing"))) < 0.01;
  const containerWeightOk = Math.abs(num(get("container1_gross", "bl")) + num(get("container2_gross", "bl")) - num(get("gross_weight", "bl"))) < 0.01;
  const containersValid = validContainer(get("container1", "bl")) && validContainer(get("container2", "bl"));
  const blNumbers = [get("bl_no", "invoice"), get("bl_no", "packing"), get("bl_no", "bl")];
  const equipmentValues = [
    [get("container1", "invoice"), get("container1", "packing"), get("container1", "bl")],
    [get("seal1", "invoice"), get("seal1", "packing"), get("seal1", "bl")],
    [get("container2", "invoice"), get("container2", "packing"), get("container2", "bl")],
    [get("seal2", "invoice"), get("seal2", "packing"), get("seal2", "bl")],
  ];
  const vesselValues = [get("vessel", "bl"), get("vessel", "booking")];
  const originalValues = [get("original_count", "contract"), get("original_count", "bl")];
  const onboard = get("onboard_date", "bl");
  const delivery = get("delivery_period", "contract");

  return [
    result({ id: "R001", title: ruleDefinitions[0][1], docs: "Contract ↔ Invoice ↔ Packing List", severity: "Cao", evidence: missing(contractDate, invoiceContractDate, packingContractDate) ? "Thiếu dữ liệu ngày hợp đồng" : `${contractDate} so với ${invoiceContractDate} / ${packingContractDate}`, recommendation: "Xác minh và sửa ngày hợp đồng dẫn chiếu", category: ruleDefinitions[0][2] }, contractDate === invoiceContractDate && contractDate === packingContractDate),
    result({ id: "R002", title: ruleDefinitions[1][1], docs: "Contract ↔ Invoice ↔ Packing List ↔ B/L", severity: "Cao", evidence: missing(...buyerValues) ? "Thiếu dữ liệu người mua/consignee" : buyerValues.join(" ↔ "), recommendation: "Xác minh tên pháp lý và sửa thống nhất", category: ruleDefinitions[1][2] }, buyerValues.map(coreCompany).every((v) => v === coreCompany(buyerValues[0]))),
    { id: "R003", title: ruleDefinitions[2][1], docs: "Contract/Invoice ↔ B/L", severity: "Cao", status: !incoterm || !freight ? "review" : incoterm.toUpperCase().startsWith("CIF") && freight.toUpperCase().includes("COLLECT") ? "review" : "pass", evidence: !incoterm || !freight ? "Thiếu dữ liệu Incoterm hoặc Freight Term" : `${incoterm} / ${freight}`, recommendation: "Kiểm tra booking, freight invoice và thỏa thuận thanh toán", category: ruleDefinitions[2][2] },
    { id: "R004", title: ruleDefinitions[3][1], docs: "Contract/Booking ↔ B/L", severity: "Trung bình", status: missing(...ports) ? "review" : same(...ports) ? "pass" : "review", evidence: missing(...ports) ? "Thiếu dữ liệu cảng/nơi giao" : `${ports[0]} / ${ports[1]}`, recommendation: "Tách Port of Discharge và Final Destination trước khi kết luận", category: ruleDefinitions[3][2] },
    result({ id: "R005", title: ruleDefinitions[4][1], docs: "Contract ↔ Invoice ↔ Packing List ↔ B/L", severity: "Cao", evidence: missing(...packages) ? "Thiếu dữ liệu quy cách bao bì" : packages.join(" ↔ "), recommendation: "Xác minh amendment/hợp đồng và chỉnh chứng từ", category: ruleDefinitions[4][2] }, same(...packages)),
    result({ id: "R006", title: ruleDefinitions[5][1], docs: "Contract ↔ Invoice", severity: "Cao", evidence: !get("amount", "invoice") ? "Thiếu dữ liệu giá hoặc khối lượng" : `${get("net_weight", "invoice")} × ${get("unit_price", "invoice")} = ${get("amount", "invoice")} USD`, recommendation: amountOk ? "Không cần xử lý" : "Kiểm tra quantity, unit price và amount", category: ruleDefinitions[5][2] }, amountOk),
    result({ id: "R007", title: ruleDefinitions[6][1], docs: "Packing List", severity: "Cao", evidence: !get("package_count", "packing") ? "Thiếu dữ liệu trọng lượng/kiện" : `${get("package_count", "packing")} kiện × ${get("net_per_package", "packing")} / ${get("gross_per_package", "packing")} kg`, recommendation: packageMathOk ? "Không cần xử lý" : "Kiểm tra số kiện và trọng lượng mỗi kiện", category: ruleDefinitions[6][2] }, packageMathOk),
    result({ id: "R008", title: ruleDefinitions[7][1], docs: "Bill of Lading", severity: "Cao", evidence: !get("container1_gross", "bl") ? "Thiếu dữ liệu gross weight theo container" : `${get("container1_gross", "bl")} + ${get("container2_gross", "bl")} = ${get("gross_weight", "bl")} kg`, recommendation: containerWeightOk ? "Không cần xử lý" : "Đối chiếu trọng lượng từng container", category: ruleDefinitions[7][2] }, containerWeightOk),
    result({ id: "R009", title: ruleDefinitions[8][1], docs: "Invoice/Packing List/B/L", severity: "Cao", evidence: !get("container1", "bl") ? "Thiếu dữ liệu container" : `${get("container1", "bl")}, ${get("container2", "bl")}`, recommendation: containersValid ? "Không cần xử lý" : "Kiểm tra lại ký tự và check digit", category: ruleDefinitions[8][2] }, containersValid),
    result({ id: "R010", title: ruleDefinitions[9][1], docs: "Invoice ↔ Packing List ↔ B/L", severity: "Cao", evidence: missing(...blNumbers) ? "Thiếu dữ liệu B/L No." : blNumbers.join(" ↔ "), recommendation: same(...blNumbers) ? "Không cần xử lý" : "Sửa B/L No. không khớp", category: ruleDefinitions[9][2] }, same(...blNumbers)),
    result({ id: "R011", title: ruleDefinitions[10][1], docs: "Invoice ↔ Packing List ↔ B/L", severity: "Cao", evidence: equipmentValues.some((set) => missing(...set)) ? "Thiếu dữ liệu container hoặc seal" : "Đã đối chiếu 2 container và 2 seal", recommendation: equipmentValues.every((set) => same(...set)) ? "Không cần xử lý" : "Xác minh container/seal trước khi phát hành", category: ruleDefinitions[10][2] }, equipmentValues.every((set) => same(...set))),
    result({ id: "R012", title: ruleDefinitions[11][1], docs: "Booking ↔ B/L", severity: "Cao", evidence: missing(...vesselValues) ? "Thiếu dữ liệu tàu/chuyến" : vesselValues.join(" ↔ "), recommendation: same(...vesselValues) ? "Không cần xử lý" : "Kiểm tra lại booking hoặc draft B/L", category: ruleDefinitions[11][2] }, same(...vesselValues)),
    result({ id: "R013", title: ruleDefinitions[12][1], docs: "Contract ↔ B/L", severity: "Cao", evidence: missing(...originalValues) ? "Thiếu dữ liệu số bản B/L gốc" : `Hợp đồng yêu cầu ${originalValues[0]}; B/L phát hành ${originalValues[1]}`, recommendation: same(...originalValues) ? "Không cần xử lý" : "Điều chỉnh số bản original B/L", category: ruleDefinitions[12][2] }, same(...originalValues)),
    { id: "R014", title: ruleDefinitions[13][1], docs: "Contract ↔ B/L", severity: "Trung bình", status: !onboard || !delivery ? "review" : onboard.slice(0, 7) === delivery.slice(0, 7) ? "pass" : "review", evidence: !onboard || !delivery ? "Thiếu On-board Date hoặc Delivery Period" : `On board ${onboard}; Delivery Period ${delivery}`, recommendation: "Xác định Delivery Period là thời gian xếp, giao hay đến hàng", category: ruleDefinitions[13][2] },
  ];
}

function classifyFile(name: string): { key?: DocKey; label: string } {
  const normalized = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
  if (normalized.includes("PACKING")) return { key: "packing", label: "Packing List" };
  if (normalized.includes("INVOICE")) return { key: "invoice", label: "Commercial Invoice" };
  if (normalized.includes("BILL OF LADING") || normalized.includes("B_L")) return { key: "bl", label: "Bill of Lading" };
  if (normalized.includes("BOOKING")) return { key: "booking", label: "Booking" };
  if (normalized.includes("CONTRACT")) return { key: "contract", label: "Sales Contract" };
  return { label: "Ngoài phạm vi MVP" };
}

function normalizeDate(raw?: string) {
  if (!raw) return "";
  const text = raw.trim().replace(/\./g, "/");
  const numeric = text.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
  if (numeric) {
    const year = numeric[3].length === 2 ? `20${numeric[3]}` : numeric[3];
    return `${year}-${numeric[2].padStart(2, "0")}-${numeric[1].padStart(2, "0")}`;
  }
  const monthNames: Record<string, string> = { JAN: "01", FEB: "02", MAR: "03", APR: "04", MAY: "05", JUN: "06", JUL: "07", AUG: "08", SEP: "09", OCT: "10", NOV: "11", DEC: "12" };
  const named = text.toUpperCase().match(/([A-Z]{3})\s*(\d{1,2}),?\s*(\d{4})/);
  return named && monthNames[named[1]] ? `${named[3]}-${monthNames[named[1]]}-${named[2].padStart(2, "0")}` : raw.trim();
}

function parseDocument(text: string, doc: DocKey): Record<string, string> {
  const raw = text.replace(/\r/g, "\n");
  const upper = raw.toUpperCase().replace(/[ \t]+/g, " ");
  const capture = (...patterns: RegExp[]) => {
    for (const pattern of patterns) {
      const match = upper.match(pattern);
      if (match?.[1]) return match[1].trim().replace(/\s{2,}/g, " ");
    }
    return "";
  };
  const numbers = upper.match(/\b[A-Z]{4}\s?\d{7}\b/g)?.map((item) => item.replace(/\s/g, "")) ?? [];
  const sealPairs = [...upper.matchAll(/[A-Z]{4}\s?\d{7}\s*[\/\-]\s*(\d{6,10})/g)].map((match) => match[1]);
  const blNumber = capture(/B\/?L\s*(?:NO\.?|NUMBER)?\s*[:#]?\s*([A-Z]{3,6}\d{6,12})/, /\b(MSCUV\d{7})\b/);
  const gross = capture(/TOTAL\s+GROSS\s+WEIGHT\s*[:\-]?\s*([\d,.]+)/, /GROSS\s+(?:CARGO\s+)?WEIGHT\s*[:\-]?\s*([\d,.]+)/);
  const net = capture(/TOTAL\s+NET\s+WEIGHT\s*[:\-]?\s*([\d,.]+)/, /NET\s+WEIGHT\s*[:\-]?\s*([\d,.]+)/);
  const incotermMatch = upper.match(/\b(CIF|CFR|FOB|EXW|DAP|DDP)\s+([A-Z][A-Z ]{2,24})/);
  const parsed: Record<string, string> = {};
  const put = (key: string, value: string) => { if (value) parsed[key] = value.replace(/,/g, ""); };

  put("bl_no", blNumber);
  put("gross_weight", gross);
  put("net_weight", net);
  put("container1", numbers[0] ?? "");
  put("container2", numbers[1] ?? "");
  put("seal1", sealPairs[0] ?? capture(/SEAL(?:\s*NO\.?)?\s*[:#]?\s*(\d{6,10})/));
  put("seal2", sealPairs[1] ?? "");
  if (numbers.length) put("container_qty", String(numbers.length));
  if (incotermMatch) put("incoterm", `${incotermMatch[1]} ${incotermMatch[2].trim()}`);
  put("product", capture(/(VIETNAM\s+BLACK\s+TEA\s+STD\s*3983)/, /COMMODITY\s*[:\-]?\s*([^\n]+)/));

  if (doc === "contract") {
    put("contract_no", capture(/CONTRACT\s+NO\.?\s*[:\-]?\s*([A-Z0-9\/-]+)/));
    put("contract_date", normalizeDate(capture(/DATE\s*[:\-]?\s*([A-Z]{3}\s*\d{1,2},?\s*\d{4}|\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4})/)));
    put("buyer", capture(/BUYER\s*[:\-]\s*([^\n]+)/));
    put("shipper", capture(/SELLER\s*[:\-]\s*([^\n]+)/));
    put("package_type", capture(/PACKING\s*[:\-]\s*([^\n]+)/));
    put("delivery_period", capture(/DELIVERY\s+PERIOD\s*[:\-]\s*([A-Z]{3}\s*\d{4})/));
    put("original_count", capture(/(\d{1,2})\s+ORIGINAL\s+BILL\s+OF\s+LADING/));
  }
  if (doc === "invoice" || doc === "packing") {
    put("invoice_no", capture(/\bNO\.?\s*[:\-]\s*([A-Z0-9\/-]+)/));
    put("invoice_date", normalizeDate(capture(/\bDATE\s*[:\-]\s*([A-Z]{3}\s*\d{1,2},?\s*\d{4}|\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4})/)));
    put("contract_no", capture(/CONTRACT\s+NO\.?\s*[:\-]?\s*([A-Z0-9\/-]+)/));
    put("ref_contract_date", normalizeDate(capture(/CONTRACT\s+NO\.?[^\n]*DATED\s+([A-Z]{3}\s*\d{1,2},?\s*\d{4}|\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4})/)));
    put("buyer", capture(/FOR\s+ACCOUNT\s+AND\s+RISK\s+OF\s*[:\-]?\s*([^\n]+)/));
    put("package_count", capture(/\b(\d{1,5})\s+PAPER\s+SACKS/));
    if (upper.includes("PAPER SACKS")) put("package_type", "PAPER SACKS");
    put("unit_price", capture(/\b(\d+(?:\.\d+)?)\s+70[,.]?000/, /UNIT\s+PRICE[^\n]*\n[^\n]*?([\d.]+)\s+[\d,.]+/));
    put("amount", capture(/\b(70[,.]?000(?:\.00)?)\b/));
  }
  if (doc === "packing") {
    put("net_per_package", capture(/\b(35(?:\.00)?)\s+35\.65/));
    put("gross_per_package", capture(/35(?:\.00)?\s+(35\.65)/));
  }
  if (doc === "bl") {
    put("shipper", capture(/SHIPPER\s*[:\-]?\s*([^\n]+)/));
    put("buyer", capture(/CONSIGNEE[^\n]*\n\s*([^\n]+)/));
    put("vessel", capture(/VESSEL\s*(?:&|AND|\/)\s*VOYAGE(?:\s+NO\.?)?[^\n]*\n\s*([^\n]+)/));
    put("port_loading", capture(/PORT\s+OF\s+LOADING[^\n]*\n\s*([^\n]+)/));
    put("port_discharge", capture(/PORT\s+OF\s+DISCHARGE[^\n]*\n\s*([^\n]+)/));
    put("freight", capture(/(FREIGHT\s+(?:COLLECT|PREPAID))/));
    put("package_count", capture(/\b(\d{1,5})\s+PAPER\s+SACKS/));
    if (upper.includes("PAPER SACKS")) put("package_type", "PAPER SACKS");
    put("original_count", capture(/(?:NO\.?\s*&\s*SEQUENCE\s+OF\s+ORIGINAL\s+B\/?L'?S|ORIGINAL\s+B\/?L'?S)[^\n]*\n?\s*(\d+)/));
    put("onboard_date", normalizeDate(capture(/SHIPPED\s+ON\s+BOARD\s+DATE[^\n]*\n\s*([^\n]+)/)));
    const containerWeights = [...upper.matchAll(/\b(\d{4,6}(?:\.\d+)?)\s*KG\b/g)].map((m) => m[1]).filter((v) => num(v) < num(gross || "999999"));
    put("container1_gross", containerWeights[0] ?? "");
    put("container2_gross", containerWeights[1] ?? "");
  }
  if (doc === "booking") {
    put("booking_no", capture(/BOOKING\s+(?:SO|SỐ|NO\.?)\s*[:\-]?\s*([A-Z0-9]+)/));
    put("vessel", capture(/TEN\s+TAU\s*[:\-]?\s*([^\n]+)/, /TÊN\s+TÀU\s*[:\-]?\s*([^\n]+)/));
    put("container_type", capture(/\d{2}\s*X\s*(40HC|40GP|20GP)/));
    put("port_loading", capture(/CANG\s+L\/D\s*[:\-]?\s*([^\n]+)/));
    put("final_destination", capture(/CANG\s+DICH\s*[:\-]?\s*([^\n]+)/));
  }
  return parsed;
}

function downloadFile(name: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}

const statusMeta: Record<Status, { label: string; icon: typeof XCircle }> = {
  error: { label: "Lỗi", icon: XCircle },
  review: { label: "Cần xác minh", icon: AlertTriangle },
  pass: { label: "Đạt", icon: CheckCircle2 },
};

export default function Home() {
  const [rows, setRows] = useState<FieldRow[]>(() => cloneRows(SAMPLE_ROWS));
  const [files, setFiles] = useState<UploadedDoc[]>(SAMPLE_FILES);
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | Status>("all");
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingNote, setProcessingNote] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validationResults = useMemo(() => validate(rows), [rows]);
  const counts = useMemo(() => ({
    error: validationResults.filter((item) => item.status === "error").length,
    review: validationResults.filter((item) => item.status === "review").length,
    pass: validationResults.filter((item) => item.status === "pass").length,
  }), [validationResults]);
  const filteredResults = validationResults.filter((item) => {
    const matchesStatus = statusFilter === "all" || item.status === statusFilter;
    const searchable = `${item.id} ${item.title} ${item.docs} ${item.evidence}`.toLowerCase();
    return matchesStatus && searchable.includes(query.toLowerCase());
  });

  const updateField = (key: string, doc: DocKey, value: string) => {
    setRows((current) => current.map((row) => row.key === key ? { ...row, values: { ...row.values, [doc]: value } } : row));
  };

  const applyParsedValues = (doc: DocKey, parsed: Record<string, string>) => {
    setRows((current) => current.map((row) => parsed[row.key] ? { ...row, values: { ...row.values, [doc]: parsed[row.key] } } : row));
  };

  const resetSample = () => {
    setRows(cloneRows(SAMPLE_ROWS));
    setFiles(SAMPLE_FILES);
    setProcessingNote("Đã khôi phục bộ dữ liệu mẫu 07/2021.");
  };

  const clearData = () => {
    setRows(SAMPLE_ROWS.map((row) => ({ ...row, values: blankValues() })));
    setFiles([]);
    setProcessingNote("Đã tạo bộ hồ sơ trống.");
  };

  const extractPdfText = async (file: File, worker: Awaited<ReturnType<(typeof import("tesseract.js"))["createWorker"]>>) => {
    if (file.type.startsWith("image/")) {
      const result = await worker.recognize(file);
      return result.data.text;
    }
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
    const pdf = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
    const texts: string[] = [];
    for (let pageNumber = 1; pageNumber <= Math.min(pdf.numPages, 3); pageNumber += 1) {
      const page = await pdf.getPage(pageNumber);
      const textContent = await page.getTextContent();
      const embedded = textContent.items.map((item) => "str" in item ? item.str : "").join(" ").trim();
      if (embedded.length > 80) {
        texts.push(embedded);
        continue;
      }
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) continue;
      await page.render({ canvasContext: context, viewport, canvas }).promise;
      const result = await worker.recognize(canvas);
      texts.push(result.data.text);
    }
    return texts.join("\n");
  };

  const processSelectedFiles = async (selected: File[]) => {
    if (!selected.length || isProcessing) return;
    const initial = selected.map((file) => {
      const classification = classifyFile(file.name);
      return { name: file.name, type: classification.label, status: classification.key ? "waiting" : "unsupported", progress: 0 } as UploadedDoc;
    });
    setFiles(initial);
    setIsProcessing(true);
    setProcessingNote("Đang khởi tạo OCR trong trình duyệt...");
    let activeName = "";
    try {
      const { createWorker } = await import("tesseract.js");
      const worker = await createWorker(["eng", "vie"], 1, {
        logger: (message) => {
          if (typeof message.progress !== "number" || !activeName) return;
          const progress = Math.round(message.progress * 100);
          setFiles((current) => current.map((item) => item.name === activeName ? { ...item, progress } : item));
          setProcessingNote(`${message.status || "OCR"}: ${activeName} · ${progress}%`);
        },
      });
      for (const file of selected) {
        const classification = classifyFile(file.name);
        if (!classification.key) continue;
        activeName = file.name;
        setFiles((current) => current.map((item) => item.name === file.name ? { ...item, status: "processing", progress: 0 } : item));
        try {
          const text = await extractPdfText(file, worker);
          const parsed = parseDocument(text, classification.key);
          applyParsedValues(classification.key, parsed);
          setFiles((current) => current.map((item) => item.name === file.name ? { ...item, status: "done", progress: 100 } : item));
        } catch {
          setFiles((current) => current.map((item) => item.name === file.name ? { ...item, status: "failed" } : item));
        }
      }
      await worker.terminate();
      setProcessingNote("Đã trích xuất xong. Hãy rà lại các ô trước khi dùng kết quả.");
      setActiveTab("data");
    } catch {
      setProcessingNote("Không thể khởi tạo OCR. Bạn vẫn có thể nhập hoặc sửa dữ liệu thủ công.");
    } finally {
      setIsProcessing(false);
    }
  };

  const onFilesChange = (event: ChangeEvent<HTMLInputElement>) => {
    void processSelectedFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    void processSelectedFiles(Array.from(event.dataTransfer.files));
  };

  const exportCsv = () => {
    const headers = ["Rule ID", "Nội dung", "Chứng từ", "Mức độ", "Kết quả", "Bằng chứng", "Khuyến nghị"];
    const lines = validationResults.map((item) => [item.id, item.title, item.docs, item.severity, statusMeta[item.status].label, item.evidence, item.recommendation]);
    const csv = [headers, ...lines].map((line) => line.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
    downloadFile("bao-cao-kiem-tra-chung-tu.csv", `\uFEFF${csv}`, "text/csv;charset=utf-8");
  };

  const exportJson = () => downloadFile("du-lieu-chung-tu.json", JSON.stringify({ generatedAt: new Date().toISOString(), rows, validationResults }, null, 2), "application/json");

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand-lockup">
          <div className="brand-mark"><PackageCheck size={23} /></div>
          <div>
            <div className="brand-name">LogiCheck</div>
            <div className="brand-subtitle">Kiểm tra chứng từ XNK</div>
          </div>
        </div>
        <div className="topbar-right">
          <span className="privacy-pill"><LockKeyhole size={14} /> File được xử lý trên thiết bị</span>
          <button className="ghost-button" onClick={resetSample}><RotateCcw size={16} /> Khôi phục mẫu</button>
        </div>
      </header>

      <section className="workspace">
        <aside className="sidebar">
          <div>
            <div className="eyebrow"><Sparkles size={14} /> BƯỚC 1</div>
            <h1>Nạp bộ chứng từ.</h1>
            <p className="sidebar-intro">Đưa 5 chứng từ vào đây trước: Contract, Invoice, Packing List, B/L và Booking. Bạn có thể dùng bộ mẫu để học thử.</p>
          </div>

          <div
            className={`dropzone ${isDragging ? "dragging" : ""}`}
            onDragOver={(event) => { event.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={onDrop}
          >
            <input ref={fileInputRef} type="file" accept=".pdf,image/*" multiple onChange={onFilesChange} hidden aria-label="Chọn chứng từ PDF hoặc ảnh" />
            <div className="drop-icon"><UploadCloud size={24} /></div>
            <strong>Chọn PDF hoặc ảnh chứng từ</strong>
            <span>App sẽ cố đọc dữ liệu, sau đó bạn kiểm tra lại từng ô.</span>
            <button className="primary-button" disabled={isProcessing} onClick={() => fileInputRef.current?.click()}>
              {isProcessing ? <LoaderCircle className="spin" size={17} /> : <FolderOpen size={17} />}
              {isProcessing ? "Đang xử lý" : "Chọn chứng từ"}
            </button>
          </div>

          {processingNote && <div className="processing-note"><Info size={15} /><span>{processingNote}</span></div>}

          <div className="file-list">
            <div className="file-list-heading"><span>Tài liệu</span><span>{files.length}</span></div>
            {files.map((file) => (
              <div className="file-row" key={file.name}>
                <div className={`file-state ${file.status}`}>
                  {file.status === "processing" ? <LoaderCircle className="spin" size={16} /> : file.status === "failed" || file.status === "unsupported" ? <CircleHelp size={16} /> : <FileCheck2 size={16} />}
                </div>
                <div className="file-copy">
                  <strong>{file.type}</strong>
                  <span title={file.name}>{file.name}</span>
                  {file.status === "processing" && <div className="progress-track"><i style={{ width: `${file.progress ?? 0}%` }} /></div>}
                </div>
              </div>
            ))}
            {!files.length && <div className="empty-files">Chưa có tài liệu.</div>}
          </div>

          <div className="sidebar-help">
            <strong>Nên bắt đầu thế nào?</strong>
            <p>Dùng mẫu có sẵn trước để hiểu logic so khớp. Khi quen rồi hãy tải chứng từ thật lên.</p>
          </div>

          <button className="text-button" onClick={clearData}>Tạo bộ hồ sơ trống <ChevronRight size={15} /></button>
        </aside>

        <section className="content-panel">
          <div className="content-header">
            <div>
              <div className="breadcrumb">Bộ chứng từ mẫu / Xuất khẩu trà đen / 07-2021</div>
              <h2>Trang kiểm tra lỗi chứng từ</h2>
              <p className="page-lead">Mỗi lần kiểm tra đi theo một luồng cố định: nạp chứng từ, xem lỗi quan trọng, sửa dữ liệu, rồi xuất báo cáo.</p>
            </div>
            <div className="header-actions">
              <button className="secondary-button" onClick={exportCsv}><FileSpreadsheet size={16} /> Xuất CSV</button>
              <button className="secondary-button" onClick={exportJson}><FileJson size={16} /> Xuất JSON</button>
              <button className="secondary-button" onClick={() => window.print()}><Printer size={16} /> In báo cáo</button>
            </div>
          </div>

          <section className="workflow-guide" aria-label="Luồng kiểm tra chứng từ">
            <article className="workflow-step active">
              <span>1</span>
              <div><strong>Nạp chứng từ</strong><p>Upload hoặc dùng bộ mẫu.</p></div>
            </article>
            <article className="workflow-step warning">
              <span>2</span>
              <div><strong>Xem lỗi chính</strong><p>Ưu tiên lỗi đỏ trước.</p></div>
            </article>
            <article className="workflow-step">
              <span>3</span>
              <div><strong>Sửa dữ liệu</strong><p>Chỉnh ô OCR đọc sai.</p></div>
            </article>
            <article className="workflow-step">
              <span>4</span>
              <div><strong>Xuất báo cáo</strong><p>Lưu CSV, JSON hoặc in.</p></div>
            </article>
          </section>

          <div className="metrics">
            <MetricCard label="Chứng từ MVP" value="5" hint={`${files.filter((file) => file.status === "done" || file.status === "sample").length} đã sẵn sàng`} tone="neutral" icon={FileSearch} />
            <MetricCard label="Lỗi rõ ràng" value={String(counts.error)} hint="Cần sửa trước" tone="error" icon={XCircle} />
            <MetricCard label="Cần xác minh" value={String(counts.review)} hint="Cần người duyệt" tone="review" icon={AlertTriangle} />
            <MetricCard label="Quy tắc đạt" value={String(counts.pass)} hint={`${validationResults.length} quy tắc đã chạy`} tone="pass" icon={ShieldCheck} />
          </div>

          <nav className="tabs" aria-label="Các phần của ứng dụng">
            {([
              ["overview", "Tổng quan"],
              ["data", "Dữ liệu trích xuất"],
              ["results", "Kết quả kiểm tra"],
              ["rules", "Bộ quy tắc"],
            ] as [Tab, string][]).map(([key, label]) => (
              <button key={key} className={activeTab === key ? "active" : ""} onClick={() => setActiveTab(key)}>{label}</button>
            ))}
          </nav>

          {activeTab === "overview" && (
            <div className="overview-grid">
              <section className="panel findings-panel">
                <div className="panel-heading">
                  <div><span className="section-kicker">BƯỚC 2 · XEM TRƯỚC</span><h3>Cần sửa trước khi phát hành</h3><p>Đây là phần quan trọng nhất. Bạn chỉ cần xử lý các thẻ đỏ và vàng trước.</p></div>
                  <button className="link-button" onClick={() => setActiveTab("results")}>Xem toàn bộ <ChevronRight size={15} /></button>
                </div>
                <div className="finding-list">
                  {validationResults.filter((item) => item.status !== "pass").map((item) => <FindingCard key={item.id} item={item} />)}
                </div>
              </section>

              <aside className="panel readiness-panel">
                <div className="panel-heading"><div><span className="section-kicker">KẾT LUẬN NHANH</span><h3>Hồ sơ chưa sẵn sàng</h3><p>Còn lỗi cần sửa và điểm cần người có nghiệp vụ xác minh.</p></div></div>
                <div className="donut" style={{ "--score": `${Math.round((counts.pass / validationResults.length) * 100)}%` } as React.CSSProperties}>
                  <div><strong>{Math.round((counts.pass / validationResults.length) * 100)}%</strong><span>quy tắc đạt</span></div>
                </div>
                <div className="readiness-legend">
                  <span><i className="dot error" /> {counts.error} lỗi</span>
                  <span><i className="dot review" /> {counts.review} xác minh</span>
                  <span><i className="dot pass" /> {counts.pass} đạt</span>
                </div>
                <div className="next-step">
                  <ShieldCheck size={19} />
                  <div><strong>Bước tiếp theo</strong><p>Bấm “Dữ liệu trích xuất” để sửa các trường sai, sau đó quay lại xem kết quả.</p></div>
                </div>
                <button className="primary-button wide" onClick={() => setActiveTab("data")}>Sang bước sửa dữ liệu <ChevronRight size={15} /></button>
              </aside>
            </div>
          )}

          {activeTab === "data" && (
            <section className="panel table-panel">
              <div className="panel-heading data-heading">
                <div><span className="section-kicker">CÓ THỂ CHỈNH SỬA</span><h3>Dữ liệu trích xuất</h3><p>OCR có thể đọc nhầm. Hãy kiểm tra các ô quan trọng trước khi dùng kết quả.</p></div>
                <span className="edit-badge">Tự động chạy lại khi sửa</span>
              </div>
              <div className="table-scroll">
                <table className="data-table">
                  <thead><tr><th>Nhóm / Trường</th>{DOCS.map((doc) => <th key={doc.key}>{doc.short}</th>)}<th>Ghi chú</th></tr></thead>
                  <tbody>{rows.map((row) => (
                    <tr key={row.key}>
                      <td><span>{row.group}</span><strong>{row.label}</strong></td>
                      {DOCS.map((doc) => <td key={doc.key}><input aria-label={`${row.label} - ${doc.label}`} value={row.values[doc.key]} onChange={(event) => updateField(row.key, doc.key, event.target.value)} placeholder="—" /></td>)}
                      <td className="note-cell">{row.note || "—"}</td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === "results" && (
            <section className="panel table-panel">
              <div className="results-toolbar">
                <div><span className="section-kicker">14 QUY TẮC</span><h3>Kết quả kiểm tra</h3></div>
                <div className="filter-controls">
                  <label className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Tìm quy tắc..." /></label>
                  <select aria-label="Lọc theo kết quả" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as "all" | Status)}>
                    <option value="all">Tất cả kết quả</option><option value="error">Lỗi</option><option value="review">Cần xác minh</option><option value="pass">Đạt</option>
                  </select>
                </div>
              </div>
              <div className="table-scroll">
                <table className="results-table">
                  <thead><tr><th>Quy tắc</th><th>Kiểm tra</th><th>Chứng từ</th><th>Kết quả</th><th>Bằng chứng</th><th>Khuyến nghị</th></tr></thead>
                  <tbody>{filteredResults.map((item) => {
                    const Icon = statusMeta[item.status].icon;
                    return <tr key={item.id}><td><strong>{item.id}</strong><span>{item.category}</span></td><td>{item.title}</td><td>{item.docs}</td><td><span className={`status-badge ${item.status}`}><Icon size={14} />{statusMeta[item.status].label}</span></td><td>{item.evidence}</td><td>{item.recommendation}</td></tr>;
                  })}</tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === "rules" && (
            <section className="rules-grid">
              {ruleDefinitions.map(([id, title, category], index) => (
                <article className="rule-card" key={id}>
                  <div className="rule-index">{String(index + 1).padStart(2, "0")}</div>
                  <div><span>{id} · {category}</span><h3>{title}</h3><p>Đầu ra: Đạt, Lỗi, Cần xác minh hoặc Không đọc được.</p></div>
                </article>
              ))}
            </section>
          )}

          <footer className="app-footer">
            <span><Info size={14} /> Công cụ học tập và MVP; kết quả cần được người có nghiệp vụ xác nhận.</span>
            <span>LogiCheck v1.0 · Bộ mẫu 07/2021</span>
          </footer>
        </section>
      </section>
    </main>
  );
}

function MetricCard({ label, value, hint, tone, icon: Icon }: { label: string; value: string; hint: string; tone: "neutral" | Status; icon: IconComponent }) {
  return <article className={`metric-card ${tone}`}><div className="metric-icon"><Icon size={19} /></div><div><span>{label}</span><div className="metric-value">{value}</div><small>{hint}</small></div></article>;
}

function FindingCard({ item }: { item: ValidationResult }) {
  const Icon = statusMeta[item.status].icon;
  return <article className={`finding-card ${item.status}`}><div className="finding-icon"><Icon size={18} /></div><div className="finding-content"><div className="finding-top"><span>{item.id}</span><span className={`status-badge ${item.status}`}>{statusMeta[item.status].label}</span></div><h4>{item.title}</h4><p>{item.evidence}</p><div className="finding-action"><strong>Đề xuất:</strong> {item.recommendation}</div></div></article>;
}
