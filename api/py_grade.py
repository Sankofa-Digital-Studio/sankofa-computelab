"""Deterministic Python MS Office Rubric Evaluator for Vercel Serverless Functions."""

from http.server import BaseHTTPRequestHandler
import base64
import hashlib
import io
import json
import os
import re

try:
    import openpyxl
except ImportError:  # pragma: no cover
    openpyxl = None

try:
    from docx import Document
    from docx.oxml.ns import qn
except ImportError:  # pragma: no cover
    Document = None
    qn = None


ALLOWED_FUNCTIONS = (
    "SUM",
    "AVERAGE",
    "COUNTIF",
    "COUNTA",
    "COUNT",
    "IF",
    "ROUND",
    "VLOOKUP",
    "XLOOKUP",
    "PMT",
    "FV",
    "MIN",
    "MAX",
)

CELL_REF_RE = re.compile(r"\$?[A-Z]{1,3}\$?[0-9]+")
RANGE_RE = re.compile(r"(\$?[A-Z]{1,3}\$?[0-9]+):(\$?[A-Z]{1,3}\$?[0-9]+)")


def _col_to_index(col_str: str) -> int:
    col = col_str.replace("$", "").upper()
    num = 0
    for ch in col:
        num = num * 26 + (ord(ch) - ord("A") + 1)
    return num


def _index_to_col(idx: int) -> str:
    out = []
    n = idx
    while n > 0:
        n, rem = divmod(n - 1, 26)
        out.append(chr(ord("A") + rem))
    return "".join(reversed(out))


def _expand_range(start_ref: str, end_ref: str):
    m1 = re.match(r"^\$?([A-Z]+)\$?([0-9]+)$", start_ref)
    m2 = re.match(r"^\$?([A-Z]+)\$?([0-9]+)$", end_ref)
    if not m1 or not m2:
        return []
    c1, r1 = _col_to_index(m1.group(1)), int(m1.group(2))
    c2, r2 = _col_to_index(m2.group(1)), int(m2.group(2))
    refs = []
    for r in range(min(r1, r2), min(max(r1, r2), min(r1, r2) + 250) + 1):
        for c in range(min(c1, c2), min(max(c1, c2), min(c1, c2) + 30) + 1):
            refs.append(f"{_index_to_col(c)}{r}")
    return refs


def _eval_simple_formula(formula: str, cell_values: dict):
    """Evaluate simple deterministic Excel formulas (SUM/AVERAGE/COUNT/COUNTA/ROUND/arithmetic)."""
    expr = formula.lstrip("=").strip()
    upper = expr.upper()

    def num_val(ref: str) -> float:
        clean = ref.replace("$", "")
        v = cell_values.get(clean)
        return float(v) if isinstance(v, (int, float)) and not isinstance(v, bool) else 0.0

    # Handle SUM(range), AVERAGE(range), MIN(range), MAX(range)
    agg_match = re.match(r"^(SUM|AVERAGE|MIN|MAX|COUNT)\(([^()]+)\)$", upper)
    if agg_match:
        fn_name = agg_match.group(1)
        arg_str = agg_match.group(2).strip()
        vals = []
        for part in [p.strip() for p in arg_str.split(",") if p.strip()]:
            rm = RANGE_RE.match(part)
            if rm:
                for ref in _expand_range(rm.group(1), rm.group(2)):
                    raw = cell_values.get(ref)
                    if isinstance(raw, (int, float)) and not isinstance(raw, bool):
                        vals.append(float(raw))
            elif CELL_REF_RE.match(part):
                raw = cell_values.get(part.replace("$", ""))
                if isinstance(raw, (int, float)) and not isinstance(raw, bool):
                    vals.append(float(raw))
        if not vals:
            return 0.0
        if fn_name == "SUM":
            return sum(vals)
        if fn_name == "AVERAGE":
            return sum(vals) / len(vals)
        if fn_name == "MIN":
            return min(vals)
        if fn_name == "MAX":
            return max(vals)
        if fn_name == "COUNT":
            return float(len(vals))

    # Safe single arithmetic expression with cell references (e.g., B2*$H$2)
    sanitized = expr.upper()
    if re.fullmatch(r"[0-9A-Z$+\-*/().\s]+", sanitized) and not re.search(r"[A-Z]+\(", sanitized):
        replaced = CELL_REF_RE.sub(lambda m: str(num_val(m.group(0))), sanitized)
        if re.fullmatch(r"[0-9.+\-*/()\s]+", replaced):
            try:
                return float(eval(replaced, {"__builtins__": {}}, {}))
            except Exception:
                return None
    return None


def grade_xlsx_bytes(raw_bytes: bytes, file_name: str, rubric_id: str = "auto"):
    if openpyxl is None:
        raise RuntimeError("openpyxl is unavailable in Python runtime")

    wb_formulas = openpyxl.load_workbook(io.BytesIO(raw_bytes), data_only=False)
    wb_values = openpyxl.load_workbook(io.BytesIO(raw_bytes), data_only=True)

    sheets = []
    all_formulas = []
    function_counts = {}
    absolute_anchors = []
    numeric_cell_count = 0
    auto_filter_sheets = 0
    validation_count = 0
    landscape_or_fit_sheets = 0
    changed_fact_checks = []
    leak_warnings = []

    for sheet_name in wb_formulas.sheetnames:
        ws_f = wb_formulas[sheet_name]
        ws_v = wb_values[sheet_name] if sheet_name in wb_values.sheetnames else None
        populated = 0
        sheet_formulas = []
        sheet_numeric_inputs = {}

        for row in ws_f.iter_rows():
            for cell in row:
                val = cell.value
                if val is None or val == "":
                    continue
                populated += 1
                coord = cell.coordinate
                if isinstance(val, str) and val.startswith("="):
                    text = val.strip()
                    abs_refs = re.findall(r"\$[A-Z]{1,3}\$[0-9]+|\$[A-Z]{1,3}[0-9]+|[A-Z]{1,3}\$[0-9]+", text)
                    absolute_anchors.extend(abs_refs)
                    for fn in ALLOWED_FUNCTIONS:
                        hits = len(re.findall(rf"\b{fn}\s*\(", text, flags=re.IGNORECASE))
                        if hits:
                            function_counts[fn] = function_counts.get(fn, 0) + hits
                    sheet_formulas.append({"sheet": sheet_name, "cell": coord, "formula": text})
                elif isinstance(val, (int, float)) and not isinstance(val, bool):
                    numeric_cell_count += 1
                    sheet_numeric_inputs[coord] = float(val)

        # Deterministic changed-fact simulation: perturb first numeric input referenced by a formula
        if sheet_formulas and sheet_numeric_inputs and len(changed_fact_checks) < 3:
            for item in sheet_formulas:
                refs_in_formula = [
                    r.replace("$", "")
                    for r in CELL_REF_RE.findall(item["formula"])
                ]
                # Expand ranges inside formula too
                for rm in RANGE_RE.finditer(item["formula"]):
                    refs_in_formula.extend(_expand_range(rm.group(1), rm.group(2)))
                target_input = next((r for r in refs_in_formula if r in sheet_numeric_inputs), None)
                if not target_input:
                    continue
                baseline = _eval_simple_formula(item["formula"], sheet_numeric_inputs)
                perturbed_inputs = dict(sheet_numeric_inputs)
                orig_val = perturbed_inputs[target_input]
                perturbed_inputs[target_input] = orig_val + 10.0
                after = _eval_simple_formula(item["formula"], perturbed_inputs)
                if baseline is not None and after is not None:
                    cached = ws_v[item["cell"]].value if ws_v is not None else None
                    changed_fact_checks.append(
                        {
                            "sheet": sheet_name,
                            "formulaCell": item["cell"],
                            "formula": item["formula"],
                            "perturbedInputCell": target_input,
                            "originalInput": orig_val,
                            "newInput": perturbed_inputs[target_input],
                            "baselineOutput": round(baseline, 4),
                            "perturbedOutput": round(after, 4),
                            "cachedExcelValue": cached if isinstance(cached, (int, float, str)) else None,
                            "dynamicResponse": abs(after - baseline) > 1e-9,
                        }
                    )
                    break

        has_auto_filter = bool(ws_f.auto_filter and ws_f.auto_filter.ref)
        if has_auto_filter:
            auto_filter_sheets += 1
        validations = len(ws_f.data_validations.dataValidation) if ws_f.data_validations else 0
        validation_count += validations
        orientation = str(getattr(ws_f.page_setup, "orientation", "") or "")
        fit_to_width = getattr(ws_f.page_setup, "fitToWidth", None)
        fit_to_page = bool(getattr(ws_f.sheet_properties.pageSetUpPr, "fitToPage", False))
        if orientation == "landscape" or fit_to_width or fit_to_page:
            landscape_or_fit_sheets += 1

        sheets.append(
            {
                "name": sheet_name,
                "populatedCells": populated,
                "formulaCount": len(sheet_formulas),
                "hasAutoFilter": has_auto_filter,
                "validationCount": validations,
                "pageSetup": {
                    "orientation": orientation or "portrait/default",
                    "fitToWidth": fit_to_width,
                    "fitToPage": fit_to_page,
                },
            }
        )
        all_formulas.extend(sheet_formulas)

    if numeric_cell_count >= 4 and len(all_formulas) == 0:
        leak_warnings.append(
            {
                "leak": "EXCEL_FUNCTIONS",
                "severity": "high",
                "detail": f"Detected {numeric_cell_count} numeric values but 0 live Excel formulas (=SUM/=IF/=COUNTIF). Replace hardcoded totals with dynamic formulas.",
            }
        )
    if len(all_formulas) >= 3 and len(absolute_anchors) == 0:
        leak_warnings.append(
            {
                "leak": "EXCEL_REFERENCING",
                "severity": "medium",
                "detail": "Multiple formulas found with zero absolute ($) anchors. Verify fixed rate/control cells use $Column$Row.",
            }
        )
    if landscape_or_fit_sheets == 0 and sheets:
        leak_warnings.append(
            {
                "leak": "PRINT_OUTPUT",
                "severity": "low",
                "detail": "No worksheet sets Landscape orientation or Fit-to-1-Page-Wide scaling.",
            }
        )

    dynamic_passed = any(c["dynamicResponse"] for c in changed_fact_checks)
    checks = [
        {
            "id": "xlsx-live-formulas",
            "label": "Live Excel Formulas Present",
            "passed": len(all_formulas) > 0,
            "score": 4 if len(all_formulas) > 0 else 0,
            "maxScore": 4,
            "detail": f"{len(all_formulas)} live formula(s) detected via openpyxl.",
        },
        {
            "id": "xlsx-abs-anchors",
            "label": "Absolute Reference Anchors ($)",
            "passed": len(absolute_anchors) > 0 or len(all_formulas) < 2,
            "score": 2 if (len(absolute_anchors) > 0 or len(all_formulas) < 2) else 0,
            "maxScore": 2,
            "detail": f"{len(absolute_anchors)} absolute ($) reference(s).",
        },
        {
            "id": "xlsx-changed-fact",
            "label": "Changed-Fact Dynamic Recalculation",
            "passed": dynamic_passed or len(all_formulas) == 0,
            "score": 2 if dynamic_passed else (1 if len(all_formulas) > 0 else 0),
            "maxScore": 2,
            "detail": (
                f"Perturbing {changed_fact_checks[0]['perturbedInputCell']} updated {changed_fact_checks[0]['formulaCell']} ({changed_fact_checks[0]['baselineOutput']} -> {changed_fact_checks[0]['perturbedOutput']})."
                if changed_fact_checks
                else "No scalar numeric input perturbation target available."
            ),
        },
        {
            "id": "xlsx-print-setup",
            "label": "Print Scaling / Landscape Setup",
            "passed": landscape_or_fit_sheets > 0,
            "score": 2 if landscape_or_fit_sheets > 0 else 0,
            "maxScore": 2,
            "detail": f"{landscape_or_fit_sheets}/{len(sheets)} sheet(s) configured for print control.",
        },
    ]

    score = sum(c["score"] for c in checks)
    max_score = sum(c["maxScore"] for c in checks)
    percent = round((score / max_score) * 100) if max_score else 0

    return {
        "kind": "xlsx",
        "fileType": "xlsx",
        "evaluatorEngine": "python-openpyxl",
        "rubricId": rubric_id,
        "rubricScore": score,
        "rubricMax": max_score,
        "rubricPercent": percent,
        "checks": checks,
        "changedFactChecks": changed_fact_checks,
        "leakWarnings": leak_warnings,
        "formulas": all_formulas[:20],
        "detectedSignals": [
            f"Sheets: {', '.join(s['name'] for s in sheets) or 'Sheet1'}",
            f"Functions: {', '.join(function_counts.keys()) or 'None'}",
            f"Formulas: {len(all_formulas)} | Absolute refs ($): {len(absolute_anchors)}",
        ],
        "rubricMatches": [c["detail"] for c in checks if c["passed"]],
        "previewLines": [],
        "metrics": {
            "sheetCount": len(sheets),
            "sheets": [s["name"] for s in sheets],
            "formulaCount": len(all_formulas),
            "absoluteRefCount": len(absolute_anchors),
            "functionsUsed": list(function_counts.keys()),
            "autoFilterSheets": auto_filter_sheets,
            "validationCount": validation_count,
            "landscapeSheets": landscape_or_fit_sheets,
        },
        "summary": f"Python openpyxl: {len(sheets)} sheet(s), {len(all_formulas)} formula(s), {len(absolute_anchors)} $ anchor(s), rubric {score}/{max_score} ({percent}%).",
    }


def grade_docx_bytes(raw_bytes: bytes, file_name: str, rubric_id: str = "auto"):
    if Document is None:
        raise RuntimeError("python-docx is unavailable in Python runtime")

    doc = Document(io.BytesIO(raw_bytes))
    paragraphs = doc.paragraphs
    non_empty = [p.text for p in paragraphs if (p.text or "").strip()]
    word_count = sum(len(t.split()) for t in non_empty)

    heading_styles = {}
    for p in paragraphs:
        sname = getattr(p.style, "name", "") or ""
        if "heading" in sname.lower() or "title" in sname.lower():
            heading_styles[sname] = heading_styles.get(sname, 0) + 1

    xml_blob = "\n".join(part.element.xml for part in [doc] if hasattr(part, "element"))
    full_xml = "\n".join(
        [doc.element.xml]
        + [s.header._element.xml for s in doc.sections if s.header is not None]
        + [s.footer._element.xml for s in doc.sections if s.footer is not None]
    )

    # Reconstruct field instructions across split <w:r><w:instrText> runs
    merge_fields = []
    auto_page_fields = False
    buf = []
    in_field = False
    for el in doc.element.iter():
        tag = el.tag.split("}")[-1]
        if tag == "fldChar":
            ftype = el.get(qn("w:fldCharType")) if qn else el.attrib.get("{http://schemas.openxmlformats.org/wordprocessingml/2006/main}fldCharType", "")
            if ftype == "begin":
                in_field = True
                buf = []
            elif ftype in ("separate", "end") and in_field:
                instr = "".join(buf).strip()
                m = re.search(r"MERGEFIELD\s+([^\s\\]+)", instr, flags=re.IGNORECASE)
                if m and m.group(1) not in merge_fields:
                    merge_fields.append(m.group(1))
                if re.search(r"\b(PAGE|NUMPAGES)\b", instr, flags=re.IGNORECASE):
                    auto_page_fields = True
                in_field = False
                buf = []
        elif tag == "instrText" and in_field and el.text:
            buf.append(el.text)
        elif tag == "fldSimple":
            instr = (el.get(qn("w:instr")) if qn else "") or ""
            m = re.search(r"MERGEFIELD\s+([^\s\\]+)", instr, flags=re.IGNORECASE)
            if m and m.group(1) not in merge_fields:
                merge_fields.append(m.group(1))
            if re.search(r"\b(PAGE|NUMPAGES)\b", instr, flags=re.IGNORECASE):
                auto_page_fields = True

    # Also scan section headers & footers for PAGE / NUMPAGES / MERGEFIELD
    for sec in doc.sections:
        for hf in (sec.header, sec.footer):
            if hf is None:
                continue
            txt_xml = hf._element.xml
            if re.search(r"\b(PAGE|NUMPAGES)\b", txt_xml, flags=re.IGNORECASE):
                auto_page_fields = True
            for mf in re.findall(r"MERGEFIELD\s+([^\s\\<]+)", txt_xml, flags=re.IGNORECASE):
                if mf not in merge_fields:
                    merge_fields.append(mf)

    space_padding_hits = sum(1 for t in non_empty if re.search(r" {4,}", t))
    blank_runs = 0
    repeated_blank_blocks = 0
    for p in paragraphs:
        if not (p.text or "").strip():
            blank_runs += 1
            if blank_runs == 3:
                repeated_blank_blocks += 1
        else:
            blank_runs = 0

    page_break_count = len(re.findall(r'<w:br[^>]*w:type="page"', full_xml))
    tab_stop_count = len(re.findall(r"<w:tab\b", full_xml))
    table_count = len(doc.tables)

    leak_warnings = []
    if len(paragraphs) >= 3 and not heading_styles:
        leak_warnings.append(
            {
                "leak": "WORD_LAYOUT",
                "severity": "medium",
                "detail": "No built-in Word Heading styles applied. Apply Heading 1 / Heading 2 instead of manual bold formatting.",
            }
        )
    if space_padding_hits > 0:
        leak_warnings.append(
            {
                "leak": "WORD_LAYOUT",
                "severity": "medium",
                "detail": f"Detected {space_padding_hits} paragraph(s) using multiple consecutive spaces instead of tab stops or table columns.",
            }
        )
    if repeated_blank_blocks > 0 and page_break_count == 0:
        leak_warnings.append(
            {
                "leak": "WORD_LAYOUT",
                "severity": "low",
                "detail": "Repeated empty paragraphs detected without an explicit Page Break (Ctrl+Enter).",
            }
        )

    is_merge_rubric = rubric_id == "word-mail-merge" or len(merge_fields) > 0
    checks = [
        {
            "id": "docx-heading-styles",
            "label": "Built-in Heading / Title Style Tree",
            "passed": len(heading_styles) > 0,
            "score": 3 if len(heading_styles) > 0 else 0,
            "maxScore": 3,
            "detail": f"{sum(heading_styles.values())} styled heading(s): {', '.join(heading_styles.keys()) or 'None'}.",
        },
        {
            "id": "docx-structure",
            "label": "Tables, Tabs & Clean Alignment (No Space Padding)",
            "passed": space_padding_hits == 0 and (table_count > 0 or tab_stop_count > 0 or word_count > 0),
            "score": 3 if space_padding_hits == 0 else 1,
            "maxScore": 3,
            "detail": f"{table_count} table(s), {tab_stop_count} tab stop(s), {space_padding_hits} space-padding leak(s).",
        },
        {
            "id": "docx-fields-pages",
            "label": "Dynamic PAGE Fields / Merge Placeholders",
            "passed": auto_page_fields or len(merge_fields) > 0 or not is_merge_rubric,
            "score": 2 if (auto_page_fields or len(merge_fields) > 0) else 0,
            "maxScore": 2,
            "detail": f"Auto page fields: {'yes' if auto_page_fields else 'no'}; Merge fields: {', '.join(merge_fields) or 'none'}.",
        },
        {
            "id": "docx-pagination",
            "label": "Pagination Control (No Repeated Blank-Enter Runs)",
            "passed": repeated_blank_blocks == 0,
            "score": 2 if repeated_blank_blocks == 0 else 0,
            "maxScore": 2,
            "detail": f"{page_break_count} explicit page break(s), {repeated_blank_blocks} blank-run block(s).",
        },
    ]

    score = sum(c["score"] for c in checks)
    max_score = sum(c["maxScore"] for c in checks)
    percent = round((score / max_score) * 100) if max_score else 0

    return {
        "kind": "docx",
        "fileType": "docx",
        "evaluatorEngine": "python-docx",
        "rubricId": rubric_id,
        "rubricScore": score,
        "rubricMax": max_score,
        "rubricPercent": percent,
        "checks": checks,
        "changedFactChecks": [],
        "leakWarnings": leak_warnings,
        "formulas": [],
        "detectedSignals": [
            f"Styles: {', '.join(heading_styles.keys()) or 'Normal only'}",
            f"Tables: {table_count} | Page breaks: {page_break_count}",
            f"Merge fields: {', '.join(merge_fields) or 'None'}",
        ],
        "rubricMatches": [c["detail"] for c in checks if c["passed"]],
        "previewLines": [t[:140] for t in non_empty[:6]],
        "metrics": {
            "wordCount": word_count,
            "paragraphCount": len(paragraphs),
            "headingStyles": list(heading_styles.keys()),
            "tableCount": table_count,
            "tabCount": tab_stop_count,
            "pageBreakCount": page_break_count,
            "hasPageField": auto_page_fields,
            "mergeFields": merge_fields,
            "spacePaddingLines": space_padding_hits,
            "maxConsecutiveEmpty": 3 if repeated_blank_blocks > 0 else 0,
        },
        "summary": f"python-docx: {word_count} words, {len(heading_styles)} heading style type(s), {len(merge_fields)} merge field(s), rubric {score}/{max_score} ({percent}%).",
    }


def evaluate_office_payload(payload: dict):
    file_name = str(payload.get("fileName") or "submission.bin")
    b64 = str(payload.get("contentBase64") or "")
    rubric_id = str(payload.get("rubricId") or "auto")
    raw_bytes = base64.b64decode(b64)
    digest = hashlib.sha256(raw_bytes).hexdigest()
    lower = file_name.lower()

    if lower.endswith((".xlsx", ".xlsm")):
        graded = grade_xlsx_bytes(raw_bytes, file_name, rubric_id=rubric_id)
    elif lower.endswith(".docx"):
        graded = grade_docx_bytes(raw_bytes, file_name, rubric_id=rubric_id)
    else:
        raise ValueError("Python grader handles .xlsx/.xlsm and .docx binary packages.")

    return {
        "ok": True,
        "fileName": file_name,
        "byteSize": len(raw_bytes),
        "sha256": digest,
        "studentCode": payload.get("studentCode") or "local-learner",
        "receiptReferenceId": payload.get("receiptReferenceId") or "",
        **graded,
    }


class handler(BaseHTTPRequestHandler):
    def _send_json(self, status_code: int, body: dict):
        encoded = json.dumps(body).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(encoded)

    def do_GET(self):
        self._send_json(
            200,
            {
                "ok": True,
                "service": "sankofa-computelab-py-grade",
                "openpyxl": openpyxl is not None,
                "pythonDocx": Document is not None,
            },
        )

    def do_POST(self):
        if os.environ.get("VERCEL_ENV") == "preview":
            self._send_json(403, {"ok": False, "error": "Local practice preview."})
            return
        try:
            length = int(self.headers.get("Content-Length") or "0")
            raw_body = self.rfile.read(length) if length > 0 else b"{}"
            payload = json.loads(raw_body.decode("utf-8"))
            result = evaluate_office_payload(payload)
            self._send_json(200, result)
        except Exception as exc:
            self._send_json(400, {"ok": False, "error": str(exc)})
