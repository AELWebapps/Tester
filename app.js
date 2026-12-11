"use strict";

/*
 * PHOTO RECORD GENERATOR V35 - MOBILE PLATFORM REPLACEMENT TEMPLATE
 * Supported placeholders:
 * {{CHECKLIST_DATE}}, {{ARRIVAL_DATE}}, {{DEPARTURE_DATE}},
 * {{ARRIVAL_DATE_TIME}}, {{DEPARTURE_DATE_TIME}}, {{SERVICE_DATE}},
 * {{LAST_DATE_M}}, {{LOCATION}}, {{SUPPORTING_PHOTOS}}, {{MODEL}}, {{PHOTO_TABLE}}
 */

const STANDARD_PHOTO_TARGET_CM = 6;
const TWIPS_PER_CM = 1440 / 2.54;
const STANDARD_PHOTO_TARGET_TWIPS = STANDARD_PHOTO_TARGET_CM * TWIPS_PER_CM;
const CAPTION_FONT_HALF_POINTS = 20;
const CAPTION_LINE_HEIGHT_TWIPS = 220;
const CAPTION_IMAGE_GAP_TWIPS = 20;
const MOBILE_FIRST_PHOTO_TOP_CLEARANCE_TWIPS = 240;
const MOBILE_FIRST_PHOTO_HEIGHT_SCALE = 0.775;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeApp, { once: true });
} else {
  initializeApp();
}

function initializeApp() {
  if (window.__photoRecordGeneratorInitialized) return;
  window.__photoRecordGeneratorInitialized = true;

  const elements = {
    standardReportMode: document.querySelector("#standardReportMode"),
    ngt1ReportMode: document.querySelector("#ngt1ReportMode"),
    airReportMode: document.querySelector("#airReportMode"),
    tdvecReportMode: document.querySelector("#tdvecReportMode"),
    mobileReportMode: document.querySelector("#mobileReportMode"),
    irrigationReportMode: document.querySelector("#irrigationReportMode"),
    templateUploadArea: document.querySelector("#templateUploadArea"),
    templateInput: document.querySelector("#templateInput"),
    chooseTemplateButton: document.querySelector("#chooseTemplateButton"),
    templateDropZone: document.querySelector("#templateDropZone"),
    templateSelectionName: document.querySelector("#templateSelectionName"),
    templateRequirement: document.querySelector("#templateRequirement"),
    irrigationPhotoTemplateArea: document.querySelector("#irrigationPhotoTemplateArea"),
    irrigationPhotoTemplateInput: document.querySelector("#irrigationPhotoTemplateInput"),
    chooseIrrigationPhotoTemplateButton: document.querySelector("#chooseIrrigationPhotoTemplateButton"),
    irrigationPhotoTemplateDropZone: document.querySelector("#irrigationPhotoTemplateDropZone"),
    irrigationPhotoTemplateSelectionName: document.querySelector("#irrigationPhotoTemplateSelectionName"),
    standardDatePanel: document.querySelector("#standardDatePanel"),
    serviceDateRows: document.querySelector("#serviceDateRows"),
    addServiceDateButton: document.querySelector("#addServiceDateButton"),
    ngt1DatePanel: document.querySelector("#ngt1DatePanel"),
    visitRows: document.querySelector("#visitRows"),
    addVisitButton: document.querySelector("#addVisitButton"),
    airDatePanel: document.querySelector("#airDatePanel"),
    airServiceDateTime: document.querySelector("#airServiceDateTime"),
    tdvecDatePanel: document.querySelector("#tdvecDatePanel"),
    tdvecVisitRows: document.querySelector("#tdvecVisitRows"),
    mobileDatePanel: document.querySelector("#mobileDatePanel"),
    mobileServiceDateRows: document.querySelector("#mobileServiceDateRows"),
    addMobileServiceDateButton: document.querySelector("#addMobileServiceDateButton"),
    irrigationDatePanel: document.querySelector("#irrigationDatePanel"),
    irrigationServiceDate: document.querySelector("#irrigationServiceDate"),
    modelField: document.querySelector("#modelField"),
    modelInput: document.querySelector("#model"),
    locationInput: document.querySelector("#location"),
    supportingPhotosInput: document.querySelector("#supportingPhotos"),
    standardLayoutPanel: document.querySelector("#standardLayoutPanel"),
    standardLayoutTitle: document.querySelector("#standardLayoutTitle"),
    standardPageCountInput: document.querySelector("#standardPageCount"),
    standardPageCounts: document.querySelector("#standardPageCounts"),
    distributePhotosButton: document.querySelector("#distributePhotosButton"),
    pagePlanSummary: document.querySelector("#pagePlanSummary"),
    ngt1LayoutPanel: document.querySelector("#ngt1LayoutPanel"),
    fixedLayoutPanel: document.querySelector("#fixedLayoutPanel"),
    fixedLayoutTitle: document.querySelector("#fixedLayoutTitle"),
    fixedLayoutDescription: document.querySelector("#fixedLayoutDescription"),
    layoutInputs: Array.from(document.querySelectorAll('input[name="photoLayout"]')),
    modeDescription: document.querySelector("#modeDescription"),
    photoInput: document.querySelector("#photoInput"),
    dropZone: document.querySelector("#dropZone"),
    previewGrid: document.querySelector("#previewGrid"),
    photoCount: document.querySelector("#photoCount"),
    captionControl: document.querySelector("#captionControl"),
    captionHelp: document.querySelector("#captionHelp"),
    clearButton: document.querySelector("#clearButton"),
    generateButton: document.querySelector("#generateButton"),
    status: document.querySelector("#status")
  };

  const missing = Object.entries(elements)
    .filter(([, value]) => !value || (Array.isArray(value) && value.length === 0))
    .map(([key]) => key);
  if (missing.length) {
    console.error("Missing page elements:", missing);
    return;
  }

  let photos = [];
  let serviceDateSequence = 0;
  let visitSequence = 0;
  let standardPagePlan = [0];
  let standardPagePlanManuallyEdited = false;
  let currentPhotoLayoutMetrics = getDefaultPhotoLayoutMetrics();
  let captionsEnabled = false;
  let selectedTemplateFile = null;
  let selectedIrrigationPhotoTemplateFile = null;
  let mobileServiceDateSequence = 0;

  // Only the Word-template picker receives a stable File System Access API ID.
  // Chromium uses that ID to reopen the folder used for the previous DOCX
  // selection. Photo files remain transient and are never written to web
  // storage or associated with a persistent picker ID by this app.
  const LAST_TEMPLATE_NAME_KEY = "photoRecordGenerator.lastTemplateName";
  const TEMPLATE_PICKER_ID = "photo-record-word-template";

  elements.addServiceDateButton.addEventListener("click", () => addServiceDateRow(true));
  elements.addVisitButton.addEventListener("click", () => addVisitRow(true));
  elements.standardReportMode.addEventListener("change", updateReportMode);
  elements.ngt1ReportMode.addEventListener("change", updateReportMode);
  elements.airReportMode.addEventListener("change", updateReportMode);
  elements.tdvecReportMode.addEventListener("change", updateReportMode);
  elements.mobileReportMode.addEventListener("change", updateReportMode);
  elements.irrigationReportMode.addEventListener("change", updateReportMode);
  elements.addMobileServiceDateButton.addEventListener("click", () => addMobileServiceDateRow(true));
  elements.layoutInputs.forEach(input => input.addEventListener("change", () => {
    updateLayoutDescription();
    renderPhotos();
  }));
  elements.standardPageCountInput.addEventListener("change", updateStandardPageCount);
  elements.standardPageCountInput.addEventListener("input", updateStandardPageCount);
  elements.distributePhotosButton.addEventListener("click", () => {
    standardPagePlanManuallyEdited = false;
    distributePhotosAcrossStandardPages();
  });
  elements.chooseTemplateButton.addEventListener("click", chooseWordTemplate);
  elements.templateInput.addEventListener("change", () => {
    const file = elements.templateInput.files[0];
    if (file) selectTemplateFile(file);
  });
  elements.chooseIrrigationPhotoTemplateButton.addEventListener("click", chooseIrrigationPhotoWordTemplate);
  elements.irrigationPhotoTemplateInput.addEventListener("change", () => {
    const file = elements.irrigationPhotoTemplateInput.files[0];
    if (file) selectIrrigationPhotoTemplateFile(file);
  });
  configureTemplateDropZone(elements.templateDropZone, chooseWordTemplate, selectTemplateFile);
  configureTemplateDropZone(elements.irrigationPhotoTemplateDropZone, chooseIrrigationPhotoWordTemplate, selectIrrigationPhotoTemplateFile);
  elements.captionControl.addEventListener("change", updatePhotoCaptionSetting);
  elements.photoInput.addEventListener("change", async event => {
    const input = event.currentTarget;
    try {
      await safelyAddFiles(input.files);
    } finally {
      // Do not retain a non-template file selection in the input. The photos
      // already added to the current report remain available in memory only.
      input.value = "";
    }
  });
  elements.clearButton.addEventListener("click", clearPhotos);
  elements.generateButton.addEventListener("click", generateReport);

  ["dragenter", "dragover"].forEach(eventName => {
    elements.dropZone.addEventListener(eventName, event => {
      event.preventDefault();
      event.stopPropagation();
      elements.dropZone.classList.add("dragging");
    });
  });
  ["dragleave", "dragend", "drop"].forEach(eventName => {
    elements.dropZone.addEventListener(eventName, event => {
      event.preventDefault();
      event.stopPropagation();
      elements.dropZone.classList.remove("dragging");
    });
  });
  elements.dropZone.addEventListener("drop", event => safelyAddFiles(event.dataTransfer.files));

  addServiceDateRow(false);
  addVisitRow(false);
  for (let index = 0; index < 4; index += 1) addTdvecVisitRow(index + 1);
  addMobileServiceDateRow(false);
  updateReportMode();
  updateLayoutDescription();
  renderStandardPagePlan();
  renderPhotos();

  if (typeof window.JSZip === "undefined") {
    elements.generateButton.disabled = true;
    setStatus("Word generation is unavailable because JSZip could not be loaded.", true);
  } else {
    setStatus("Ready.");
  }

  function addServiceDateRow(focusDate) {
    serviceDateSequence += 1;
    const row = document.createElement("div");
    row.className = "service-date-row";
    row.dataset.serviceDateId = String(serviceDateSequence);
    row.innerHTML = `
      <div class="visit-number">Date</div>
      <label>Service Date
        <input class="service-date" type="date">
      </label>
      <button class="small danger remove-service-date" type="button" aria-label="Remove this service date">Remove</button>`;
    row.querySelector(".remove-service-date").addEventListener("click", () => {
      row.remove();
      renumberServiceDates();
    });
    elements.serviceDateRows.append(row);
    renumberServiceDates();
    if (focusDate) row.querySelector(".service-date").focus();
  }

  function renumberServiceDates() {
    const rows = Array.from(elements.serviceDateRows.querySelectorAll(".service-date-row"));
    rows.forEach((row, index) => {
      row.querySelector(".visit-number").textContent = `Date ${index + 1}`;
      row.querySelector(".remove-service-date").disabled = rows.length === 1;
    });
  }

  function getServiceDates() {
    return Array.from(elements.serviceDateRows.querySelectorAll(".service-date"))
      .map(input => input.value);
  }

  function validateServiceDates(serviceDates) {
    if (!serviceDates.length || serviceDates.some(value => !value)) {
      throw new Error("Enter every Service Date, or remove unused date rows.");
    }
    serviceDates.forEach(parseDateOnly);
  }

  function addMobileServiceDateRow(focusDate) {
    const existingRows = elements.mobileServiceDateRows.querySelectorAll(".mobile-service-date-row");
    if (existingRows.length >= 5) {
      setStatus("Mobile Platform mode supports a maximum of five service dates.", true);
      return;
    }
    mobileServiceDateSequence += 1;
    const row = document.createElement("div");
    row.className = "service-date-row mobile-service-date-row";
    row.dataset.mobileServiceDateId = String(mobileServiceDateSequence);
    row.innerHTML = `
      <div class="visit-number">Date</div>
      <label>Service Date
        <input class="mobile-service-date" type="date">
      </label>
      <button class="small danger remove-mobile-service-date" type="button" aria-label="Remove this Mobile Platform service date">Remove</button>`;
    row.querySelector(".remove-mobile-service-date").addEventListener("click", () => {
      row.remove();
      renumberMobileServiceDates();
    });
    elements.mobileServiceDateRows.append(row);
    renumberMobileServiceDates();
    if (focusDate) row.querySelector(".mobile-service-date").focus();
  }

  function renumberMobileServiceDates() {
    const rows = Array.from(elements.mobileServiceDateRows.querySelectorAll(".mobile-service-date-row"));
    rows.forEach((row, index) => {
      row.querySelector(".visit-number").textContent = `Date ${index + 1}`;
      row.querySelector(".remove-mobile-service-date").disabled = rows.length === 1;
    });
    elements.addMobileServiceDateButton.disabled = rows.length >= 5;
  }

  function getMobileServiceDates() {
    return Array.from(elements.mobileServiceDateRows.querySelectorAll(".mobile-service-date"))
      .map(input => input.value);
  }

  function addVisitRow(focusArrival) {
    visitSequence += 1;
    const row = document.createElement("div");
    row.className = "visit-row";
    row.dataset.visitId = String(visitSequence);
    row.innerHTML = `
      <div class="visit-number">Visit</div>
      <label>Arrival Date and Time
        <input class="arrival-date-time" type="datetime-local" step="60">
      </label>
      <label>Departure Date and Time
        <input class="departure-date-time" type="datetime-local" step="60">
      </label>
      <button class="small danger remove-visit" type="button" aria-label="Remove this date pair">Remove</button>`;
    row.querySelector(".remove-visit").addEventListener("click", () => {
      row.remove();
      renumberVisits();
    });
    elements.visitRows.append(row);
    renumberVisits();
    if (focusArrival) row.querySelector(".arrival-date-time").focus();
  }

  function renumberVisits() {
    const rows = Array.from(elements.visitRows.querySelectorAll(".visit-row"));
    rows.forEach((row, index) => {
      row.querySelector(".visit-number").textContent = `Visit ${index + 1}`;
      row.querySelector(".remove-visit").disabled = rows.length === 1;
    });
  }

  function getVisits() {
    const rows = Array.from(elements.visitRows.querySelectorAll(".visit-row"));
    return rows.map((row, index) => ({
      number: index + 1,
      arrival: row.querySelector(".arrival-date-time").value,
      departure: row.querySelector(".departure-date-time").value
    }));
  }

  function validateVisits(visits) {
    if (!visits.length) throw new Error("Add at least one arrival/departure date pair.");
    for (const visit of visits) {
      if (!visit.arrival || !visit.departure) {
        throw new Error(`Enter both the arrival and departure date/time for Visit ${visit.number}.`);
      }
      const arrival = parseLocalDateTime(visit.arrival);
      const departure = parseLocalDateTime(visit.departure);
      if (departure.getTime() < arrival.getTime()) {
        throw new Error(`Visit ${visit.number}: departure cannot be earlier than arrival.`);
      }
    }
  }

  function addTdvecVisitRow(number) {
    const row = document.createElement("div");
    row.className = "visit-row tdvec-visit-row";
    row.innerHTML = `
      <div class="visit-number">Visit ${number}</div>
      <label>Arrival Date and Time
        <input class="tdvec-arrival-date-time" type="datetime-local" step="60">
      </label>
      <label>Department Date and Time
        <input class="tdvec-departure-date-time" type="datetime-local" step="60">
      </label>`;
    elements.tdvecVisitRows.append(row);
  }

  function getTdvecVisits() {
    return Array.from(elements.tdvecVisitRows.querySelectorAll(".tdvec-visit-row")).map((row, index) => ({
      number: index + 1,
      arrival: row.querySelector(".tdvec-arrival-date-time").value,
      departure: row.querySelector(".tdvec-departure-date-time").value
    }));
  }

  function getReportMode() {
    if (elements.ngt1ReportMode.checked) return "1-ngt1";
    if (elements.airReportMode.checked) return "06-air-compressor";
    if (elements.tdvecReportMode.checked) return "tdvec";
    if (elements.mobileReportMode.checked) return "mobile-platform";
    if (elements.irrigationReportMode.checked) return "irrigation-pump";
    return "standard";
  }

  function updateReportMode() {
    const mode = getReportMode();
    const standard = mode === "standard";
    const ngt1 = mode === "1-ngt1";
    const air = mode === "06-air-compressor";
    const tdvec = mode === "tdvec";
    const mobile = mode === "mobile-platform";
    const irrigation = mode === "irrigation-pump";
    elements.standardDatePanel.hidden = !standard;
    elements.ngt1DatePanel.hidden = !ngt1;
    elements.airDatePanel.hidden = !air;
    elements.tdvecDatePanel.hidden = !tdvec;
    elements.mobileDatePanel.hidden = !mobile;
    elements.irrigationDatePanel.hidden = !irrigation;
    elements.modelField.hidden = !mobile;
    elements.standardLayoutPanel.hidden = !(standard || irrigation);
    elements.ngt1LayoutPanel.hidden = !ngt1;
    elements.fixedLayoutPanel.hidden = !(air || tdvec || mobile);
    elements.irrigationPhotoTemplateArea.hidden = !irrigation;
    elements.captionHelp.hidden = !standard || !captionsEnabled;
    elements.captionControl.disabled = !standard;
    elements.templateUploadArea.hidden = false;
    elements.templateInput.disabled = false;
    selectedTemplateFile = null;
    selectedIrrigationPhotoTemplateFile = null;
    elements.templateInput.value = "";
    elements.irrigationPhotoTemplateInput.value = "";
    updateTemplateSelectionName();
    updateIrrigationPhotoTemplateSelectionName();
    currentPhotoLayoutMetrics = getDefaultPhotoLayoutMetrics();
    const requirements = {
      standard: "Select a compatible DOCX template from your device.",
      "1-ngt1": "Select the 1-NGT1.docx template from your device.",
      "06-air-compressor": "Select the 06 Air Compressor DOCX template containing two reports and two {{PHOTO_TABLE}} placeholders.",
      tdvec: "Select the TDVEC lift-platform DOCX template containing four checklists and one {{PHOTO_TABLE}} placeholder.",
      "mobile-platform": "Select Mobile_Platform_COMPACT_14AE.docx. The replacement template contains up to five checklists and two prepared {{PHOTO_TABLE}} photo pages.",
      "irrigation-pump": "Select the Irrigation Pump cover/checklist template here, then select the photo template below."
    };
    elements.templateRequirement.textContent = requirements[mode];
    const locations = {
      standard: "",
      "1-ngt1": "將軍澳入境事務處總部",
      "06-air-compressor": "運輸署車輛檢驗綜合大樓",
      tdvec: "運輸署車輛檢驗綜合大樓",
      "mobile-platform": "將軍澳入境事務處總部",
      "irrigation-pump": "將軍澳入境處 IRWUP-T1-01 & 02"
    };
    elements.locationInput.value = locations[mode];
    elements.locationInput.readOnly = irrigation;
    elements.standardLayoutTitle.textContent = irrigation ? "Irrigation Pump Photo Page Plan" : "Standard Photo Page Plan";
    if (air) {
      elements.fixedLayoutTitle.textContent = "06 Air Compressor Photo Layout";
      elements.fixedLayoutDescription.textContent = "Assign each photo to AC-1MF-01 or AC-2MF-01 in Step 3. Each section uses four photos per page.";
    } else if (tdvec) {
      elements.fixedLayoutTitle.textContent = "TDVEC Photo Layout";
      elements.fixedLayoutDescription.textContent = "All four service dates are grouped on each photo page. Photos use a fixed two-by-two layout, four per page.";
    } else if (mobile) {
      elements.fixedLayoutTitle.textContent = "Mobile Platform Photo Layout";
      elements.fixedLayoutDescription.textContent = "All service dates and the model repeat on additional photo pages. Photos use a fixed two-by-two layout, four per page.";
    }
    const modeNames = { standard: "Standard", "1-ngt1": "1-NGT1", "06-air-compressor": "06 Air Compressor", tdvec: "TDVEC", "mobile-platform": "Mobile Platform", "irrigation-pump": "Irrigation Pump" };
    setStatus(`${modeNames[mode]} mode selected. Choose the matching DOCX template${irrigation ? "s" : ""}.`);
    renderPhotos();
  }

  function updatePhotoCaptionSetting() {
    captionsEnabled = elements.captionControl.checked;
    elements.captionHelp.hidden = !captionsEnabled || getReportMode() !== "standard";
    updatePagePlanSummary();
    renderPhotos();
    setStatus(captionsEnabled
      ? "Words below photos enabled. Enter optional words on individual photo cards in Step 3."
      : "Words below photos disabled. No photo text will be generated.");
  }

  function updateStandardPageCount() {
    const requested = Number.parseInt(elements.standardPageCountInput.value, 10);
    if (!Number.isInteger(requested)) return;
    const pageCount = Math.max(1, Math.min(30, requested));
    elements.standardPageCountInput.value = String(pageCount);
    standardPagePlan = Array.from({ length: pageCount }, (_, index) => standardPagePlan[index] || 0);
    standardPagePlanManuallyEdited = false;
    distributePhotosAcrossStandardPages();
  }

  function distributePhotosAcrossStandardPages() {
    const pageCount = Math.max(1, Number.parseInt(elements.standardPageCountInput.value, 10) || 1);
    const base = Math.floor(photos.length / pageCount);
    const remainder = photos.length % pageCount;
    standardPagePlan = Array.from({ length: pageCount }, (_, index) => base + (index < remainder ? 1 : 0));
    renderStandardPagePlan();
    renderPhotos();
  }

  function renderStandardPagePlan() {
    elements.standardPageCounts.innerHTML = "";
    standardPagePlan.forEach((count, index) => {
      const label = document.createElement("label");
      label.className = "page-plan-count";
      label.textContent = `Photos on Page ${index + 1}`;
      const input = document.createElement("input");
      input.type = "number";
      input.min = "0";
      input.max = "30";
      input.inputMode = "numeric";
      input.value = String(count);
      input.dataset.pageIndex = String(index);
      input.addEventListener("input", () => {
        standardPagePlanManuallyEdited = true;
        standardPagePlan[index] = Math.max(0, Math.min(30, Number.parseInt(input.value, 10) || 0));
        updatePagePlanSummary();
        renderPhotos();
      });
      label.append(input);
      elements.standardPageCounts.append(label);
    });
    updatePagePlanSummary();
  }

  function updatePagePlanSummary() {
    const assigned = standardPagePlan.reduce((sum, count) => sum + count, 0);
    const countsMatch = assigned === photos.length && standardPagePlan.every(count => count > 0);
    const allocationResults = photos.length > 0 && countsMatch
      ? evaluateStandardPageAllocations(standardPagePlan, photos, currentPhotoLayoutMetrics, captionsEnabled)
      : [];
    const warningPages = allocationResults.filter(result => result.warning).map(result => result.pageNumber);
    const matches = countsMatch;
    const allocationMessage = warningPages.length
      ? ` Warning: Page${warningPages.length === 1 ? "" : "s"} ${warningPages.join(", ")} cannot keep every photo at the 6 cm × 6 cm target with the chosen allocation. The best-fit layout will still be generated; reduce that page's photo count or add a page for larger photos.`
      : "";
    elements.pagePlanSummary.textContent = `${standardPagePlan.length} page${standardPagePlan.length === 1 ? "" : "s"}; ${assigned} of ${photos.length} selected photos assigned.${!matches ? " Adjust the counts so every page has at least one photo and the total matches." : allocationMessage || " Page plan is ready and every photo meets the 6 cm × 6 cm target."}`;
    elements.pagePlanSummary.classList.toggle("error", photos.length > 0 && !matches);
    elements.pagePlanSummary.classList.toggle("warning", photos.length > 0 && matches && warningPages.length > 0);
  }

  function getStandardPagePlan() {
    return [...standardPagePlan];
  }

  function validateStandardPagePlan(pagePlan) {
    if (!pagePlan.length || pagePlan.some(count => !Number.isInteger(count) || count < 1 || count > 30)) {
      throw new Error("Each Standard photo page must contain between 1 and 30 photos.");
    }
    const assigned = pagePlan.reduce((sum, count) => sum + count, 0);
    if (assigned !== photos.length) {
      throw new Error(`The Standard page plan assigns ${assigned} photos, but ${photos.length} photos are selected.`);
    }
  }

  async function updateTemplateLayoutMetrics() {
    const file = getSelectedTemplateFile();
    currentPhotoLayoutMetrics = getDefaultPhotoLayoutMetrics();
    if (!file || typeof window.JSZip === "undefined") {
      updatePagePlanSummary();
      renderPhotos();
      return;
    }
    try {
      const zip = await window.JSZip.loadAsync(await file.arrayBuffer());
      const documentFile = zip.file("word/document.xml");
      if (documentFile) {
        currentPhotoLayoutMetrics = getTemplatePhotoLayoutMetrics(await documentFile.async("string"));
      }
    } catch (error) {
      console.warn("Could not read the selected template geometry; using Report checklist.docx defaults.", error);
    }
    updatePagePlanSummary();
    renderPhotos();
  }

  async function chooseWordTemplate() {
    if (typeof window.showOpenFilePicker !== "function") {
      elements.templateInput.click();
      return;
    }

    try {
      const handles = await window.showOpenFilePicker({
        id: TEMPLATE_PICKER_ID,
        multiple: false,
        excludeAcceptAllOption: true,
        types: [{
          description: "Word document template",
          accept: {
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"]
          }
        }]
      });
      if (!handles.length) return;
      selectTemplateFile(await handles[0].getFile());
    } catch (error) {
      if (error && error.name === "AbortError") return;
      console.warn("The remembered-folder template picker was unavailable; using the browser file input.", error);
      elements.templateInput.click();
    }
  }

  function configureTemplateDropZone(zone, browseFallback, selector) {
    const browse = event => {
      if (event) event.preventDefault();
      browseFallback();
    };
    zone.addEventListener("click", browse);
    zone.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") browse(event);
    });
    ["dragenter", "dragover"].forEach(eventName => zone.addEventListener(eventName, event => {
      event.preventDefault();
      event.stopPropagation();
      zone.classList.add("dragging");
    }));
    ["dragleave", "dragend", "drop"].forEach(eventName => zone.addEventListener(eventName, event => {
      event.preventDefault();
      event.stopPropagation();
      zone.classList.remove("dragging");
    }));
    zone.addEventListener("drop", event => {
      const files = Array.from(event.dataTransfer.files || []);
      if (files.length !== 1) {
        setStatus("Drop exactly one DOCX Word template.", true);
        return;
      }
      selector(files[0]);
    });
  }

  async function chooseIrrigationPhotoWordTemplate() {
    if (typeof window.showOpenFilePicker !== "function") {
      elements.irrigationPhotoTemplateInput.click();
      return;
    }
    try {
      const handles = await window.showOpenFilePicker({
        id: TEMPLATE_PICKER_ID,
        multiple: false,
        excludeAcceptAllOption: true,
        types: [{
          description: "Word document template",
          accept: { "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [".docx"] }
        }]
      });
      if (handles.length) selectIrrigationPhotoTemplateFile(await handles[0].getFile());
    } catch (error) {
      if (error && error.name === "AbortError") return;
      elements.irrigationPhotoTemplateInput.click();
    }
  }

  function selectTemplateFile(file) {
    if (!file || !/\.docx$/i.test(file.name)) {
      setStatus("The Word template must be a DOCX file.", true);
      return;
    }
    selectedTemplateFile = file;
    try {
      window.localStorage.setItem(LAST_TEMPLATE_NAME_KEY, file.name);
    } catch (error) {
      console.warn("Could not remember the last template name.", error);
    }
    updateTemplateSelectionName();
    updateTemplateLayoutMetrics();
    setStatus(`Word template selected: ${file.name}`);
  }

  function selectIrrigationPhotoTemplateFile(file) {
    if (!file || !/\.docx$/i.test(file.name)) {
      setStatus("The Irrigation Pump photo template must be a DOCX file.", true);
      return;
    }
    selectedIrrigationPhotoTemplateFile = file;
    try {
      window.localStorage.setItem(LAST_TEMPLATE_NAME_KEY, file.name);
    } catch (error) {
      console.warn("Could not remember the last template name.", error);
    }
    updateIrrigationPhotoTemplateSelectionName();
    setStatus(`Irrigation Pump photo template selected: ${file.name}`);
  }

  function getSelectedTemplateFile() {
    return selectedTemplateFile || elements.templateInput.files[0] || null;
  }

  function updateTemplateSelectionName() {
    if (selectedTemplateFile) {
      elements.templateSelectionName.textContent = `Selected: ${selectedTemplateFile.name}`;
      elements.templateSelectionName.classList.add("selected");
      return;
    }

    let lastTemplateName = "";
    try {
      lastTemplateName = window.localStorage.getItem(LAST_TEMPLATE_NAME_KEY) || "";
    } catch (error) {
      console.warn("Could not read the last template name.", error);
    }
    elements.templateSelectionName.textContent = lastTemplateName
      ? `No template selected. Last selected: ${lastTemplateName}`
      : "No template selected.";
    elements.templateSelectionName.classList.remove("selected");
  }

  function updateIrrigationPhotoTemplateSelectionName() {
    if (selectedIrrigationPhotoTemplateFile) {
      elements.irrigationPhotoTemplateSelectionName.textContent = `Selected: ${selectedIrrigationPhotoTemplateFile.name}`;
      elements.irrigationPhotoTemplateSelectionName.classList.add("selected");
    } else {
      elements.irrigationPhotoTemplateSelectionName.textContent = "No photo template selected.";
      elements.irrigationPhotoTemplateSelectionName.classList.remove("selected");
    }
  }

  function getLayout() {
    return elements.layoutInputs.find(input => input.checked)?.value || "standard";
  }

  function updateLayoutDescription() {
    const descriptions = {
      standard: "Standard layout: up to 9 photos per page.",
      "6": "6-photo layout: three rows by two columns, filled down the left column first and then down the right column.",
      "4": "4-photo layout: two columns by two rows per page.",
      "one-page": "One-page layout: all selected photos are fitted onto one page."
    };
    elements.modeDescription.textContent = descriptions[getLayout()];
  }

  async function safelyAddFiles(fileList) {
    try {
      await addFiles(fileList);
    } catch (error) {
      console.error("Photo selection failed:", error);
      setStatus(`Could not add photos: ${error.message}`, true);
    }
  }

  async function addFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const validFiles = files.filter(file =>
      ["image/jpeg", "image/jpg", "image/png"].includes(String(file.type).toLowerCase()) ||
      /\.(jpe?g|png)$/i.test(file.name)
    );
    const rejected = files.length - validFiles.length;
    let duplicates = 0;
    for (const file of validFiles) {
      const duplicate = photos.some(photo =>
        photo.file.name === file.name &&
        photo.file.size === file.size &&
        photo.file.lastModified === file.lastModified
      );
      if (duplicate) {
        duplicates += 1;
        continue;
      }
      setStatus(`Reading photo dimensions: ${file.name}`);
      const dimensions = await readPhotoDimensions(file);
      photos.push({ file, previewUrl: URL.createObjectURL(file), width: dimensions.width, height: dimensions.height, caption: "", airSection: "ac1" });
    }
    elements.photoInput.value = "";
    if (!standardPagePlanManuallyEdited) distributePhotosAcrossStandardPages();
    else updatePagePlanSummary();
    renderPhotos();
    let message = `${photos.length} photo${photos.length === 1 ? "" : "s"} selected.`;
    if (duplicates) message += ` ${duplicates} duplicate${duplicates === 1 ? " was" : "s were"} skipped.`;
    if (rejected) message += ` ${rejected} unsupported file${rejected === 1 ? " was" : "s were"} skipped.`;
    setStatus(message);
  }

  function clearPhotos() {
    photos.forEach(photo => URL.revokeObjectURL(photo.previewUrl));
    photos = [];
    elements.photoInput.value = "";
    if (!standardPagePlanManuallyEdited) distributePhotosAcrossStandardPages();
    else updatePagePlanSummary();
    renderPhotos();
    setStatus("All selected photos were cleared.");
  }

  function removePhoto(index) {
    if (!photos[index]) return;
    URL.revokeObjectURL(photos[index].previewUrl);
    photos.splice(index, 1);
    if (!standardPagePlanManuallyEdited) distributePhotosAcrossStandardPages();
    else updatePagePlanSummary();
    renderPhotos();
    setStatus(`${photos.length} photo${photos.length === 1 ? "" : "s"} selected.`);
  }

  function movePhoto(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= photos.length) return;
    [photos[index], photos[target]] = [photos[target], photos[index]];
    renderPhotos();
    setStatus("Photo order updated.");
  }

  function renderPhotos() {
    elements.photoCount.textContent = `${photos.length} photo${photos.length === 1 ? "" : "s"} selected`;
    elements.previewGrid.innerHTML = "";
    if (!photos.length) {
      const empty = document.createElement("p");
      empty.className = "empty-state";
      empty.textContent = "No photos selected.";
      elements.previewGrid.append(empty);
      return;
    }
    const groups = buildPreviewPageGroups();
    groups.forEach(group => {
      const page = document.createElement("section");
      page.className = `preview-page${group.unassigned ? " unassigned" : ""}${group.warning ? " warning" : ""}`;
      const header = document.createElement("div");
      header.className = "preview-page-header";
      const title = document.createElement("strong");
      title.textContent = group.unassigned ? "Unassigned Photos" : (group.title || `Photo Page ${group.pageNumber}${group.warning ? " — Size Warning" : ""}`);
      const detail = document.createElement("span");
      detail.textContent = group.warning
        ? "Some photos are below the 6 cm × 6 cm target — best-fit Word generation remains available"
        : group.entries.length
        ? `Starts with Photo ${group.entries[0].index + 1} • ${group.entries.length} photo${group.entries.length === 1 ? "" : "s"} • 6 cm × 6 cm target: met`
        : "No photo assigned to this page";
      header.append(title, detail);
      const grid = document.createElement("div");
      const usesVerticalSixOrder = getReportMode() === "1-ngt1" && getLayout() === "6" && !group.unassigned;
      grid.className = `preview-page-grid${usesVerticalSixOrder ? " vertical-six-order" : ""}`;
      if (!group.entries.length) {
        const emptyPage = document.createElement("p");
        emptyPage.className = "empty-state";
        emptyPage.textContent = group.emptyMessage || "This page has no photo. Adjust the Standard page plan.";
        grid.append(emptyPage);
      }
      group.entries.forEach(({ photo, index }, entryIndex) => {
      const card = document.createElement("article");
      card.className = `photo-card${entryIndex === 0 ? " page-start-photo" : ""}`;
      const image = document.createElement("img");
      image.src = photo.previewUrl;
      image.alt = `Selected photo ${index + 1}`;
      const body = document.createElement("div");
      body.className = "photo-body";
      if (entryIndex === 0) {
        const badge = document.createElement("span");
        badge.className = "page-start-badge";
        badge.textContent = group.unassigned ? "First unassigned photo" : `Starts Photo Page ${group.pageNumber}`;
        body.append(badge);
      }
      const name = document.createElement("p");
      name.className = "photo-name";
      name.textContent = photo.file.name;
      body.append(name);
      if (captionsEnabled && getReportMode() === "standard") {
        const captionLabel = document.createElement("label");
        captionLabel.className = "photo-caption-field";
        captionLabel.textContent = "Words under this photo";
        const captionInput = document.createElement("input");
        captionInput.type = "text";
        captionInput.maxLength = 160;
        captionInput.value = photo.caption || "";
        captionInput.placeholder = "Optional caption or note";
        captionInput.setAttribute("aria-label", `Words under photo ${index + 1}`);
        captionInput.addEventListener("input", () => {
          photo.caption = captionInput.value;
          updatePagePlanSummary();
        });
        captionInput.addEventListener("change", () => renderPhotos());
        captionLabel.append(captionInput);
        body.append(captionLabel);
      }
      if (getReportMode() === "06-air-compressor") {
        const sectionLabel = document.createElement("label");
        sectionLabel.className = "photo-caption-field";
        sectionLabel.textContent = "Report section";
        const sectionSelect = document.createElement("select");
        sectionSelect.setAttribute("aria-label", `Report section for photo ${index + 1}`);
        sectionSelect.innerHTML = '<option value="ac1">AC-1MF-01</option><option value="ac2">AC-2MF-01</option>';
        sectionSelect.value = photo.airSection || "ac1";
        sectionSelect.addEventListener("change", () => {
          photo.airSection = sectionSelect.value;
          renderPhotos();
        });
        sectionLabel.append(sectionSelect);
        body.append(sectionLabel);
      }
      const controls = document.createElement("div");
      controls.className = "photo-controls";
      controls.append(
        makeButton("←", `Move photo ${index + 1} earlier`, () => movePhoto(index, -1), "", index === 0),
        makeButton("→", `Move photo ${index + 1} later`, () => movePhoto(index, 1), "", index === photos.length - 1),
        makeButton("Remove", `Remove photo ${index + 1}`, () => removePhoto(index), "danger")
      );
      body.append(controls);
      card.append(image, body);
      grid.append(card);
      });
      page.append(header, grid);
      elements.previewGrid.append(page);
    });
  }

  function buildPreviewPageGroups() {
    const mode = getReportMode();
    const ngt1 = mode === "1-ngt1";
    if (mode === "06-air-compressor") {
      const groups = [];
      for (const section of ["ac1", "ac2"]) {
        const entries = photos.map((photo, index) => ({ photo, index })).filter(entry => entry.photo.airSection === section);
        if (!entries.length) {
          groups.push({
            pageNumber: 1,
            title: `${section === "ac1" ? "AC-1MF-01" : "AC-2MF-01"} — no photos assigned`,
            entries: [],
            unassigned: false,
            warning: false,
            emptyMessage: `Assign at least one photo to ${section === "ac1" ? "AC-1MF-01" : "AC-2MF-01"}.`
          });
        }
        for (let start = 0; start < entries.length; start += 4) {
          const pageNumber = Math.floor(start / 4) + 1;
          groups.push({
            pageNumber,
            title: `${section === "ac1" ? "AC-1MF-01" : "AC-2MF-01"} — Photo Page ${pageNumber}`,
            entries: entries.slice(start, start + 4),
            unassigned: false,
            warning: false
          });
        }
      }
      return groups;
    }
    if (mode === "tdvec" || mode === "mobile-platform") {
      const groups = [];
      for (let start = 0; start < photos.length; start += 4) {
        groups.push({ pageNumber: Math.floor(start / 4) + 1, entries: photos.slice(start, start + 4).map((photo, offset) => ({ photo, index: start + offset })), unassigned: false, warning: false });
      }
      return groups;
    }
    let counts;
    if (mode === "standard" || mode === "irrigation-pump") {
      counts = getStandardPagePlan();
    } else {
      const layout = getLayout();
      const pageSize = layout === "one-page" ? Math.max(photos.length, 1) : layout === "4" ? 4 : layout === "6" ? 6 : 9;
      counts = [];
      for (let remaining = photos.length; remaining > 0; remaining -= pageSize) counts.push(Math.min(pageSize, remaining));
    }
    const groups = [];
    let cursor = 0;
    const allocationResults = ngt1 ? [] : evaluateStandardPageAllocations(counts, photos, currentPhotoLayoutMetrics, captionsEnabled);
    counts.forEach((count, pageIndex) => {
      const entries = photos.slice(cursor, cursor + count).map((photo, offset) => ({ photo, index: cursor + offset }));
      groups.push({
        pageNumber: pageIndex + 1,
        entries,
        unassigned: false,
        warning: !ngt1 && allocationResults[pageIndex] && allocationResults[pageIndex].complete && allocationResults[pageIndex].warning
      });
      cursor += count;
    });
    if (cursor < photos.length) {
      groups.push({ pageNumber: null, entries: photos.slice(cursor).map((photo, offset) => ({ photo, index: cursor + offset })), unassigned: true });
    }
    return groups;
  }

  function makeButton(text, ariaLabel, handler, extraClass = "", disabled = false) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `small ${extraClass}`.trim();
    button.textContent = text;
    button.setAttribute("aria-label", ariaLabel);
    button.disabled = disabled;
    button.addEventListener("click", handler);
    return button;
  }

  async function generateReport() {
    const reportMode = getReportMode();
    const serviceDates = getServiceDates();
    const visits = getVisits();
    const tdvecVisits = getTdvecVisits();
    const mobileServiceDates = getMobileServiceDates();
    const irrigationServiceDate = elements.irrigationServiceDate.value;
    const model = elements.modelInput.value.trim();
    const airServiceDateTime = elements.airServiceDateTime.value;
    const location = elements.locationInput.value.trim();
    const supportingPhotos = elements.supportingPhotosInput.value.trim();
    const layout = getLayout();
    const standardPagePlanForReport = getStandardPagePlan();

    try {
      if (reportMode === "standard" || reportMode === "irrigation-pump") {
        if (reportMode === "standard") validateServiceDates(serviceDates);
        else {
          if (!irrigationServiceDate) throw new Error("Enter the Irrigation Pump Service Date.");
          parseDateOnly(irrigationServiceDate);
        }
        validateStandardPagePlan(standardPagePlanForReport);
      }
      else if (reportMode === "1-ngt1") validateVisits(visits);
      else if (reportMode === "06-air-compressor") {
        if (!airServiceDateTime) throw new Error("Enter the 06 Air Compressor Service Date and Time.");
        parseLocalDateTime(airServiceDateTime);
        const ac1Count = photos.filter(photo => photo.airSection === "ac1").length;
        const ac2Count = photos.filter(photo => photo.airSection === "ac2").length;
        if (!ac1Count || !ac2Count) throw new Error("Assign at least one photo to both AC-1MF-01 and AC-2MF-01.");
      } else if (reportMode === "tdvec") {
        validateVisits(tdvecVisits);
        if (tdvecVisits.length !== 4) throw new Error("TDVEC mode requires exactly four visits for the four lift-platform checklists.");
      } else if (reportMode === "mobile-platform") {
        validateServiceDates(mobileServiceDates);
        if (mobileServiceDates.length > 5) throw new Error("Mobile Platform mode supports a maximum of five service dates.");
        if (!model) throw new Error("Enter the Mobile Platform model.");
      }
      if (!location) throw new Error("Enter a location.");
      if (!supportingPhotos) throw new Error("Enter a Supporting Photos Name.");
      if (!photos.length) throw new Error("Select at least one photo.");
      if (reportMode === "1-ngt1" && layout === "one-page" && photos.length > 30) {
        throw new Error("The one-page layout supports a maximum of 30 photos.");
      }
      if (typeof window.JSZip === "undefined") throw new Error("JSZip is unavailable.");
      const file = getSelectedTemplateFile();
      if (!file) {
        const templateNames = {
          standard: "a Word template for Standard mode",
          "1-ngt1": "the 1-NGT1.docx template",
          "06-air-compressor": "the 06 Air Compressor DOCX template",
          tdvec: "the TDVEC lift-platform DOCX template",
          "mobile-platform": "the Mobile Platform DOCX template",
          "irrigation-pump": "the Irrigation Pump cover/checklist DOCX template"
        };
        throw new Error(`Choose ${templateNames[reportMode]}.`);
      }
      if (!/\.docx$/i.test(file.name)) throw new Error("The Word template must be a DOCX file.");
      if (reportMode === "irrigation-pump" && !selectedIrrigationPhotoTemplateFile) {
        throw new Error("Choose the Irrigation Pump photo DOCX template.");
      }
    } catch (error) {
      setStatus(error.message, true);
      return;
    }

    elements.generateButton.disabled = true;
    try {
      if (reportMode === "irrigation-pump") {
        await generateIrrigationPumpReports({
          coverTemplateFile: getSelectedTemplateFile(),
          photoTemplateFile: selectedIrrigationPhotoTemplateFile,
          serviceDate: irrigationServiceDate,
          location,
          supportingPhotos,
          pagePlan: standardPagePlanForReport
        });
        return;
      }
      setStatus("Opening the Word template...");
      const template = await loadTemplate(reportMode);
      const zip = await window.JSZip.loadAsync(template.bytes);
      const documentPath = "word/document.xml";
      const relationshipsPath = "word/_rels/document.xml.rels";
      const contentTypesPath = "[Content_Types].xml";
      const documentFile = zip.file(documentPath);
      const relationshipsFile = zip.file(relationshipsPath);
      const contentTypesFile = zip.file(contentTypesPath);
      if (!documentFile || !relationshipsFile || !contentTypesFile) throw new Error("The selected file is not a valid DOCX template.");

      let documentXml = await documentFile.async("string");
      let relationshipsXml = await relationshipsFile.async("string");
      let contentTypesXml = await contentTypesFile.async("string");
      const photoLayoutMetrics = getTemplatePhotoLayoutMetrics(documentXml);

      const values = reportMode === "standard"
        ? buildStandardDateValues(serviceDates)
        : reportMode === "1-ngt1"
          ? buildNgt1DateValues(visits)
          : reportMode === "06-air-compressor"
            ? buildAirDateValues(airServiceDateTime)
            : reportMode === "tdvec"
              ? buildTdvecDateValues(tdvecVisits)
              : buildMobileDateValues(mobileServiceDates);

      if (reportMode === "tdvec") {
        const sequentialDates = [
          values.groupedArrivalDateTimes,
          values.groupedDepartureDateTimes,
          ...values.checklistDates.flatMap(value => [value, value]),
          values.groupedServiceDates
        ];
        const sequentialReplacement = replaceTextPlaceholderSequential(documentXml, "{{SERVICE_DATE}}", sequentialDates);
        if (sequentialReplacement.count !== sequentialDates.length) {
          throw new Error(`The TDVEC template must contain ${sequentialDates.length} {{SERVICE_DATE}} placeholders in the sample order; found ${sequentialReplacement.count}.`);
        }
        documentXml = sequentialReplacement.xml;
      } else if (reportMode === "mobile-platform") {
        documentXml = removeUnusedMobileChecklistBlocks(documentXml, values.checklistDates.length);
        const serviceDatePlaceholderCount = countTextPlaceholderOccurrences(documentXml, "{{SERVICE_DATE}}");
        const lastDatePlaceholderCount = countTextPlaceholderOccurrences(documentXml, "{{LAST_DATE_M}}");
        const nativePhotoPageCount = countTextPlaceholderOccurrences(documentXml, "{{PHOTO_TABLE}}");
        if (nativePhotoPageCount < 1) {
          throw new Error("The Mobile Platform template must contain at least one {{PHOTO_TABLE}} placeholder.");
        }

        // Current COMPACT 14AE templates contain one service date and one month-end
        // date per checklist. Retain compatibility with the previous template, which
        // contained two service-date placeholders per checklist and no month-end field.
        const usesMonthEndTemplate = lastDatePlaceholderCount > 0;
        const checklistServiceDates = usesMonthEndTemplate
          ? values.checklistDates
          : values.checklistDates.flatMap(value => [value, value]);
        const sequentialDates = [
          ...checklistServiceDates,
          ...Array.from({ length: nativePhotoPageCount }, () => values.groupedServiceDates)
        ];
        if (serviceDatePlaceholderCount !== sequentialDates.length) {
          throw new Error(`The Mobile Platform template must contain ${sequentialDates.length} {{SERVICE_DATE}} placeholders in the sample order; found ${serviceDatePlaceholderCount}.`);
        }
        documentXml = replaceTextPlaceholderSequential(documentXml, "{{SERVICE_DATE}}", sequentialDates).xml;

        if (usesMonthEndTemplate) {
          if (lastDatePlaceholderCount !== values.lastDatesOfMonth.length) {
            throw new Error(`The Mobile Platform template must contain ${values.lastDatesOfMonth.length} {{LAST_DATE_M}} placeholders in the checklist order; found ${lastDatePlaceholderCount}.`);
          }
          documentXml = replaceTextPlaceholderSequential(documentXml, "{{LAST_DATE_M}}", values.lastDatesOfMonth).xml;
        }
      }
      const replacements = {
        "{{CHECKLIST_DATE}}": values.checklistDate,
        "{{ARRIVAL_DATE}}": values.groupedArrivalDates,
        "{{DEPARTURE_DATE}}": values.groupedDepartureDates,
        "{{ARRIVAL_DATE_TIME}}": values.groupedArrivalDateTimes,
        "{{DEPARTURE_DATE_TIME}}": values.groupedDepartureDateTimes,
        "{{SERVICE_DATE}}": values.groupedServiceDates,
        "{{LOCATION}}": location,
        "{{SUPPORTING_PHOTOS}}": supportingPhotos,
        "{{MODEL}}": model
      };
      for (const [placeholder, replacement] of Object.entries(replacements)) {
        if ((reportMode === "tdvec" || reportMode === "mobile-platform") && placeholder === "{{SERVICE_DATE}}") continue;
        documentXml = replaceTextPlaceholder(documentXml, placeholder, replacement).xml;
      }
      if (reportMode === "mobile-platform" && countTextPlaceholderOccurrences(documentXml, "{{PHOTO_TABLE}}") === 1) {
        // Word positions the first photo page slightly higher than LibreOffice.
        // Reserve clearance below the branded header and keep the four metadata
        // lines attached to the first table so that the 2 x 2 grid cannot be
        // pushed or split unexpectedly.
        documentXml = prepareMobileFirstPhotoPage(documentXml);
      }

      const imageRecords = [];
      for (let index = 0; index < photos.length; index += 1) {
        setStatus(`Processing photo ${index + 1} of ${photos.length}...`);
        const processed = await normalizeImage(photos[index].file, 1800, 1400);
        const mediaName = `generated_photo_${index + 1}.jpg`;
        const relationshipId = findAvailableRelationshipId(relationshipsXml, index);
        zip.file(`word/media/${mediaName}`, processed.bytes);
        relationshipsXml = addImageRelationship(relationshipsXml, relationshipId, mediaName);
        imageRecords.push({
          relationshipId,
          width: processed.width,
          height: processed.height,
          caption: reportMode === "standard" && captionsEnabled ? photos[index].caption.trim() : "",
          airSection: photos[index].airSection || "ac1"
        });
      }

      contentTypesXml = ensureJpegContentType(contentTypesXml);
      if (reportMode === "06-air-compressor") {
        const sections = [
          { key: "ac1", name: "AC-1MF-01" },
          { key: "ac2", name: "AC-2MF-01" }
        ];
        for (const section of sections) {
          const sectionImages = imageRecords.filter(image => image.airSection === section.key);
          const sectionXml = createFixedFourPhotoPages(sectionImages, values, location, supportingPhotos, reportMode, section.name);
          const replacement = replaceBlockPlaceholder(documentXml, "{{PHOTO_TABLE}}", sectionXml);
          if (!replacement.replaced) throw new Error("The 06 Air Compressor template must contain two {{PHOTO_TABLE}} placeholders.");
          documentXml = replacement.xml;
        }
        if (documentXml.includes("{{PHOTO_TABLE}}")) throw new Error("The 06 Air Compressor template contains more than two {{PHOTO_TABLE}} placeholders.");
      } else if (reportMode === "mobile-platform" && countTextPlaceholderOccurrences(documentXml, "{{PHOTO_TABLE}}") > 1) {
        documentXml = fillMobileNativePhotoPages(
          documentXml,
          imageRecords,
          values,
          location,
          supportingPhotos,
          photoLayoutMetrics
        );
      } else {
        const photoXml = createPhotoContentXml(
          imageRecords,
          values,
          location,
          supportingPhotos,
          layout,
          reportMode,
          standardPagePlanForReport,
          photoLayoutMetrics
        );
        const photoReplacement = replaceBlockPlaceholder(documentXml, "{{PHOTO_TABLE}}", photoXml);
        if (!photoReplacement.replaced) throw new Error("The Word template is missing the {{PHOTO_TABLE}} placeholder.");
        documentXml = photoReplacement.xml;
      }

      zip.file(documentPath, documentXml);
      zip.file(relationshipsPath, relationshipsXml);
      zip.file(contentTypesPath, contentTypesXml);

      setStatus("Creating the Word report...");
      const outputBlob = await zip.generateAsync({
        type: "blob",
        mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        compression: "DEFLATE",
        compressionOptions: { level: 6 }
      });
      const outputDate = reportMode === "standard"
        ? serviceDates[0]
        : reportMode === "1-ngt1"
          ? visits[0].arrival.slice(0, 10)
          : reportMode === "06-air-compressor"
            ? airServiceDateTime.slice(0, 10)
            : reportMode === "tdvec"
              ? tdvecVisits[0].arrival.slice(0, 10)
              : mobileServiceDates[0];
      const filename = reportMode === "06-air-compressor"
        ? `06_Air_Compressor_${outputDate}_${airServiceDateTime.slice(11, 16).replace(":", "")}.docx`
        : reportMode === "tdvec"
          ? `TDVEC_${outputDate}.docx`
          : reportMode === "mobile-platform"
            ? `Mobile_Platform_${outputDate}.docx`
            : `${safeFilename(location)}_${outputDate}.docx`;
      downloadBlob(outputBlob, filename);
      setStatus(`Report created: ${filename}`);
    } catch (error) {
      console.error("Report generation failed:", error);
      setStatus(`Could not create the report: ${error.message}`, true);
    } finally {
      elements.generateButton.disabled = false;
    }
  }

  async function loadTemplate(reportMode) {
    const file = getSelectedTemplateFile();
    return { bytes: await file.arrayBuffer(), name: file.name };
  }

  function buildStandardDateValues(serviceDates) {
    const dates = serviceDates.map(parseDateOnly);
    const groupedServiceDates = dates.map(formatStandardServiceDate).join(" ~ ");
    return {
      checklistDate: formatStandardServiceDate(dates[0]),
      groupedServiceDates,
      groupedArrivalDates: "",
      groupedDepartureDates: "",
      groupedArrivalDateTimes: "",
      groupedDepartureDateTimes: ""
    };
  }

  function buildNgt1DateValues(visits) {
    const arrivals = visits.map(visit => parseLocalDateTime(visit.arrival));
    const departures = visits.map(visit => parseLocalDateTime(visit.departure));
    const groupedArrivalDates = arrivals.map(formatLongDate).join(" ~ ");
    return {
      checklistDate: formatCompactDate(arrivals[0]),
      groupedServiceDates: groupedArrivalDates,
      groupedArrivalDates,
      groupedDepartureDates: departures.map(formatLongDate).join(" ~ "),
      groupedArrivalDateTimes: arrivals.map(formatDateTime).join(" ~ "),
      groupedDepartureDateTimes: departures.map(formatDateTime).join(" ~ ")
    };
  }

  function buildAirDateValues(value) {
    const service = parseLocalDateTime(value);
    const formatted = formatDateTime(service);
    return {
      checklistDate: formatCompactDate(service),
      checklistDates: [formatCompactDate(service)],
      groupedServiceDates: formatted,
      groupedArrivalDates: formatLongDate(service),
      groupedDepartureDates: "",
      groupedArrivalDateTimes: formatted,
      groupedDepartureDateTimes: ""
    };
  }

  function buildTdvecDateValues(tdvecVisits) {
    const arrivals = tdvecVisits.map(visit => parseLocalDateTime(visit.arrival));
    const departures = tdvecVisits.map(visit => parseLocalDateTime(visit.departure));
    return {
      checklistDate: formatCompactDate(arrivals[0]),
      checklistDates: arrivals.map(formatCompactDate),
      groupedServiceDates: arrivals.map(formatCompactDate).join(" ~ "),
      groupedArrivalDates: arrivals.map(formatLongDate).join(" ~ "),
      groupedDepartureDates: departures.map(formatLongDate).join(" ~ "),
      groupedArrivalDateTimes: arrivals.map(formatCompactDateTime).join(" ~ "),
      groupedDepartureDateTimes: departures.map(formatCompactDateTime).join(" ~ ")
    };
  }

  function buildMobileDateValues(serviceDates) {
    const dates = serviceDates.map(parseDateOnly);
    return {
      checklistDate: formatCompactDate(dates[0]),
      checklistDates: dates.map(formatCompactDate),
      lastDatesOfMonth: dates.map(date => formatCompactDate(getLastDateOfMonth(date))),
      groupedServiceDates: dates.map(formatLongDate).join(" ~ "),
      groupedArrivalDates: "",
      groupedDepartureDates: "",
      groupedArrivalDateTimes: "",
      groupedDepartureDateTimes: "",
      model: elements.modelInput.value.trim()
    };
  }

  async function generateIrrigationPumpReports({ coverTemplateFile, photoTemplateFile, serviceDate, location, supportingPhotos, pagePlan }) {
    const formattedDate = formatLongDate(parseDateOnly(serviceDate));
    const compactDate = formatCompactDate(parseDateOnly(serviceDate));
    setStatus("Creating the Irrigation Pump cover and checklist...");

    const coverZip = await window.JSZip.loadAsync(await coverTemplateFile.arrayBuffer());
    const coverDocumentFile = coverZip.file("word/document.xml");
    if (!coverDocumentFile) throw new Error("The Irrigation Pump cover/checklist file is not a valid DOCX template.");
    let coverDocumentXml = await coverDocumentFile.async("string");
    coverDocumentXml = replaceTextPlaceholder(coverDocumentXml, "{{SERVICE_DATE}}", compactDate).xml;
    coverZip.file("word/document.xml", coverDocumentXml);
    const coverBytes = await coverZip.generateAsync({ type: "uint8array", compression: "DEFLATE", compressionOptions: { level: 6 } });

    setStatus("Creating the Irrigation Pump photo report...");
    const photoZip = await window.JSZip.loadAsync(await photoTemplateFile.arrayBuffer());
    const documentPath = "word/document.xml";
    const relationshipsPath = "word/_rels/document.xml.rels";
    const contentTypesPath = "[Content_Types].xml";
    const documentFile = photoZip.file(documentPath);
    const relationshipsFile = photoZip.file(relationshipsPath);
    const contentTypesFile = photoZip.file(contentTypesPath);
    if (!documentFile || !relationshipsFile || !contentTypesFile) throw new Error("The Irrigation Pump photo file is not a valid DOCX template.");
    let documentXml = await documentFile.async("string");
    let relationshipsXml = await relationshipsFile.async("string");
    let contentTypesXml = await contentTypesFile.async("string");
    const photoLayoutMetrics = getTemplatePhotoLayoutMetrics(documentXml);
    const values = {
      checklistDate: compactDate,
      groupedServiceDates: formattedDate,
      groupedArrivalDates: "",
      groupedDepartureDates: "",
      groupedArrivalDateTimes: "",
      groupedDepartureDateTimes: ""
    };
    documentXml = replaceTextPlaceholder(documentXml, "{{SERVICE_DATE}}", formattedDate).xml;
    documentXml = replaceTextPlaceholder(documentXml, "{{LOCATION}}", location).xml;
    documentXml = replaceTextPlaceholder(documentXml, "{{SUPPORTING_PHOTOS}}", supportingPhotos).xml;

    const imageRecords = [];
    for (let index = 0; index < photos.length; index += 1) {
      setStatus(`Processing Irrigation Pump photo ${index + 1} of ${photos.length}...`);
      const processed = await normalizeImage(photos[index].file, 1800, 1400);
      const mediaName = `generated_photo_${index + 1}.jpg`;
      const relationshipId = findAvailableRelationshipId(relationshipsXml, index);
      photoZip.file(`word/media/${mediaName}`, processed.bytes);
      relationshipsXml = addImageRelationship(relationshipsXml, relationshipId, mediaName);
      imageRecords.push({ relationshipId, width: processed.width, height: processed.height, caption: "" });
    }
    contentTypesXml = ensureJpegContentType(contentTypesXml);
    const photoXml = createStandardCustomPhotoPages(imageRecords, values, location, supportingPhotos, pagePlan, photoLayoutMetrics);
    const photoReplacement = replaceBlockPlaceholder(documentXml, "{{PHOTO_TABLE}}", photoXml);
    if (!photoReplacement.replaced) throw new Error("The Irrigation Pump photo template is missing the {{PHOTO_TABLE}} placeholder.");
    photoZip.file(documentPath, photoReplacement.xml);
    photoZip.file(relationshipsPath, relationshipsXml);
    photoZip.file(contentTypesPath, contentTypesXml);
    const photoBytes = await photoZip.generateAsync({ type: "uint8array", compression: "DEFLATE", compressionOptions: { level: 6 } });

    const outputZip = new window.JSZip();
    outputZip.file(`Irrigation_Pump_Cover_Checklist_${serviceDate}.docx`, coverBytes);
    outputZip.file(`Irrigation_Pump_Photos_${serviceDate}.docx`, photoBytes);
    const outputBlob = await outputZip.generateAsync({ type: "blob", compression: "DEFLATE", compressionOptions: { level: 6 } });
    const filename = `Irrigation_Pump_${serviceDate}.zip`;
    downloadBlob(outputBlob, filename);
    setStatus(`Reports created: ${filename}`);
  }

  function setStatus(message, isError = false) {
    elements.status.textContent = message;
    elements.status.classList.toggle("error", isError);
  }
}

function parseWordXml(xml) {
  const documentNode = new DOMParser().parseFromString(xml, "application/xml");
  if (documentNode.getElementsByTagName("parsererror").length) throw new Error("The Word document contains invalid XML.");
  return documentNode;
}

function replaceTextPlaceholder(xml, placeholder, replacement) {
  const documentNode = parseWordXml(xml);
  const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  let count = 0;
  for (const paragraph of Array.from(documentNode.getElementsByTagNameNS(ns, "p"))) {
    const textNodes = Array.from(paragraph.getElementsByTagNameNS(ns, "t"));
    if (!textNodes.length) continue;
    const combined = textNodes.map(node => node.textContent || "").join("");
    if (!combined.includes(placeholder)) continue;
    count += combined.split(placeholder).length - 1;
    textNodes[0].textContent = combined.split(placeholder).join(replacement);
    textNodes.slice(1).forEach(node => { node.textContent = ""; });
  }
  return { xml: new XMLSerializer().serializeToString(documentNode), count };
}

function replaceTextPlaceholderSequential(xml, placeholder, replacements) {
  const documentNode = parseWordXml(xml);
  const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  let count = 0;
  for (const paragraph of Array.from(documentNode.getElementsByTagNameNS(ns, "p"))) {
    const textNodes = Array.from(paragraph.getElementsByTagNameNS(ns, "t"));
    if (!textNodes.length) continue;
    let combined = textNodes.map(node => node.textContent || "").join("");
    while (combined.includes(placeholder)) {
      const replacement = count < replacements.length ? replacements[count] : "";
      combined = combined.replace(placeholder, replacement);
      count += 1;
    }
    textNodes[0].textContent = combined;
    textNodes.slice(1).forEach(node => { node.textContent = ""; });
  }
  return { xml: new XMLSerializer().serializeToString(documentNode), count };
}

function countTextPlaceholderOccurrences(xml, placeholder) {
  const documentNode = parseWordXml(xml);
  const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  let count = 0;
  for (const paragraph of Array.from(documentNode.getElementsByTagNameNS(ns, "p"))) {
    let combined = Array.from(paragraph.getElementsByTagNameNS(ns, "t"))
      .map(node => node.textContent || "")
      .join("");
    let index = combined.indexOf(placeholder);
    while (index >= 0) {
      count += 1;
      combined = combined.slice(index + placeholder.length);
      index = combined.indexOf(placeholder);
    }
  }
  return count;
}

function removeUnusedMobileChecklistBlocks(xml, checklistCount) {
  const documentNode = parseWordXml(xml);
  const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const body = documentNode.getElementsByTagNameNS(ns, "body")[0];
  if (!body) return xml;
  const children = Array.from(body.children);
  const starts = children
    .map((node, index) => ({ node, index }))
    .filter(item => item.node.textContent.includes("升降台例行保養檢查表"))
    .map(item => item.index);
  if (starts.length < 1 || checklistCount >= starts.length) return xml;
  const photoStart = children.findIndex((node, index) => index > starts[starts.length - 1] && node.textContent.includes("{{SUPPORTING_PHOTOS}}"));
  if (photoStart < 0) return xml;
  for (let index = starts[checklistCount]; index < photoStart; index += 1) {
    if (children[index] && children[index].parentNode === body) body.removeChild(children[index]);
  }
  return new XMLSerializer().serializeToString(documentNode);
}

function removeUnusedMobileNativePhotoPages(xml, keepPageCount) {
  const documentNode = parseWordXml(xml);
  const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const body = documentNode.getElementsByTagNameNS(ns, "body")[0];
  if (!body) return xml;

  const children = Array.from(body.children);
  const placeholderIndices = children
    .map((node, index) => ({ node, index }))
    .filter(item => item.node.textContent.includes("{{PHOTO_TABLE}}"))
    .map(item => item.index);
  if (keepPageCount >= placeholderIndices.length) return xml;

  const firstUnusedPlaceholderIndex = placeholderIndices[Math.max(0, keepPageCount)];
  const previousPlaceholderIndex = keepPageCount > 0 ? placeholderIndices[keepPageCount - 1] : -1;
  let removalStartIndex = firstUnusedPlaceholderIndex;

  for (let index = firstUnusedPlaceholderIndex; index > previousPlaceholderIndex; index -= 1) {
    const node = children[index];
    const pageBreakBefore = Array.from(node.getElementsByTagNameNS(ns, "pageBreakBefore")).length > 0;
    const explicitPageBreak = Array.from(node.getElementsByTagNameNS(ns, "br")).some(br =>
      (br.getAttributeNS(ns, "type") || br.getAttribute("w:type")) === "page"
    );
    if (pageBreakBefore || explicitPageBreak) {
      removalStartIndex = index;
      break;
    }
  }

  for (let index = removalStartIndex; index < children.length; index += 1) {
    const node = children[index];
    if (!node || node.parentNode !== body) continue;
    // Keep the document section and body-level bookmark boundaries intact.
    if (node.namespaceURI === ns && ["sectPr", "bookmarkStart", "bookmarkEnd"].includes(node.localName)) continue;
    body.removeChild(node);
  }
  return new XMLSerializer().serializeToString(documentNode);
}

function replaceBlockPlaceholder(xml, placeholder, generatedXml) {
  const documentNode = parseWordXml(xml);
  const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const paragraph = Array.from(documentNode.getElementsByTagNameNS(ns, "p"))
    .find(item => item.textContent.includes(placeholder));
  if (!paragraph || !paragraph.parentNode) return { xml, replaced: false };
  const fragment = new DOMParser().parseFromString(
    `<root xmlns:w="${ns}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">${generatedXml}</root>`,
    "application/xml"
  );
  if (fragment.getElementsByTagName("parsererror").length) throw new Error("The generated photo layout contains invalid XML.");
  const parent = paragraph.parentNode;
  Array.from(fragment.documentElement.children).forEach(node => parent.insertBefore(documentNode.importNode(node, true), paragraph));
  parent.removeChild(paragraph);
  return { xml: new XMLSerializer().serializeToString(documentNode), replaced: true };
}

function prepareMobileFirstPhotoPage(xml) {
  const documentNode = parseWordXml(xml);
  const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
  const paragraphs = Array.from(documentNode.getElementsByTagNameNS(ns, "p"));
  const photoTableIndex = paragraphs.findIndex(paragraph => paragraph.textContent.includes("{{PHOTO_TABLE}}"));
  if (photoTableIndex < 0) return xml;

  const headerStartIndex = paragraphs.findIndex((paragraph, index) =>
    index < photoTableIndex && paragraph.textContent.includes("Supporting Photos:")
  );
  if (headerStartIndex < 0) return xml;

  const paragraphPropertyOrder = [
    "pStyle", "keepNext", "keepLines", "pageBreakBefore", "framePr", "widowControl",
    "numPr", "suppressLineNumbers", "pBdr", "shd", "tabs", "suppressAutoHyphens",
    "kinsoku", "wordWrap", "overflowPunct", "topLinePunct", "autoSpaceDE", "autoSpaceDN",
    "bidi", "adjustRightInd", "snapToGrid", "spacing", "ind", "contextualSpacing",
    "mirrorIndents", "suppressOverlap", "jc", "textDirection", "textAlignment",
    "textboxTightWrap", "outlineLvl", "divId", "cnfStyle", "rPr", "sectPr", "pPrChange"
  ];
  const propertyRank = localName => {
    const rank = paragraphPropertyOrder.indexOf(localName);
    return rank < 0 ? paragraphPropertyOrder.length : rank;
  };
  const getOrCreateProperty = (properties, localName) => {
    let child = Array.from(properties.children)
      .find(node => node.namespaceURI === ns && node.localName === localName);
    if (child) return child;
    child = documentNode.createElementNS(ns, `w:${localName}`);
    const insertBefore = Array.from(properties.children)
      .find(node => propertyRank(node.localName) > propertyRank(localName));
    if (insertBefore) properties.insertBefore(child, insertBefore);
    else properties.appendChild(child);
    return child;
  };

  for (let index = headerStartIndex; index < photoTableIndex; index += 1) {
    const paragraph = paragraphs[index];
    let properties = Array.from(paragraph.children)
      .find(node => node.namespaceURI === ns && node.localName === "pPr");
    if (!properties) {
      properties = documentNode.createElementNS(ns, "w:pPr");
      paragraph.insertBefore(properties, paragraph.firstChild);
    }
    getOrCreateProperty(properties, "keepNext");
    getOrCreateProperty(properties, "keepLines");
    if (index === headerStartIndex) {
      const spacing = getOrCreateProperty(properties, "spacing");
      const currentBefore = Number.parseInt(
        spacing.getAttributeNS(ns, "before") || spacing.getAttribute("w:before") || "0",
        10
      );
      spacing.setAttributeNS(ns, "w:before", String(Math.max(
        Number.isFinite(currentBefore) ? currentBefore : 0,
        MOBILE_FIRST_PHOTO_TOP_CLEARANCE_TWIPS
      )));
    }
  }

  return new XMLSerializer().serializeToString(documentNode);
}

async function normalizeImage(file, maxWidth, maxHeight) {
  const image = await loadImage(file);
  const scale = Math.min(1, maxWidth / image.naturalWidth, maxHeight / image.naturalHeight);
  const width = Math.max(1, Math.round(image.naturalWidth * scale));
  const height = Math.max(1, Math.round(image.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Image processing is not available in this browser.");
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);
  const blob = await new Promise((resolve, reject) => {
    canvas.toBlob(result => result ? resolve(result) : reject(new Error(`Could not process ${file.name}.`)), "image/jpeg", 0.88);
  });
  return { bytes: await blob.arrayBuffer(), width, height };
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const url = URL.createObjectURL(file);
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error(`Could not read ${file.name}.`)); };
    image.src = url;
  });
}

async function readPhotoDimensions(file) {
  const image = await loadImage(file);
  return { width: image.naturalWidth, height: image.naturalHeight };
}

function evaluateStandardPageAllocations(pagePlan, photoList, photoLayoutMetrics, includeCaptions = false) {
  const results = [];
  let start = 0;
  pagePlan.forEach((count, pageIndex) => {
    const pagePhotos = photoList.slice(start, start + count).map(photo => ({
      ...photo,
      caption: includeCaptions ? String(photo.caption || "").trim() : ""
    }));
    let layout = null;
    if (count > 0 && pagePhotos.length === count && pagePhotos.every(photo => photo.width > 0 && photo.height > 0)) {
      layout = calculateAdaptivePhotoLayout(pagePhotos, pageIndex > 0, photoLayoutMetrics, false);
    }
    results.push({
      pageNumber: pageIndex + 1,
      complete: pagePhotos.length === count && count > 0,
      valid: Boolean(layout),
      warning: Boolean(layout && !layout.meetsTarget),
      layout
    });
    start += count;
  });
  return results;
}

function createPhotoContentXml(imageRecords, values, location, supportingPhotos, layout, reportMode, standardPagePlan = [], photoLayoutMetrics = null) {
  if (reportMode === "standard") {
    return createStandardCustomPhotoPages(imageRecords, values, location, supportingPhotos, standardPagePlan, photoLayoutMetrics);
  }
  if (reportMode === "tdvec") {
    return createFixedFourPhotoPages(imageRecords, values, location, supportingPhotos, reportMode, "TDVEC Lift Platform");
  }
  if (reportMode === "mobile-platform") {
    return createFixedFourPhotoPages(imageRecords, values, location, supportingPhotos, reportMode, values.model || "", photoLayoutMetrics);
  }
  if (layout === "one-page") return createFitOnePageTable(imageRecords);
  const pageSize = layout === "4" ? 4 : layout === "6" ? 6 : 9;
  const columns = layout === "4" || layout === "6" ? 2 : 3;
  const fragments = [];
  for (let start = 0; start < imageRecords.length; start += pageSize) {
    if (start > 0) {
      fragments.push(createPageBreakXml());
      fragments.push(createHeaderSpacerXml());
      fragments.push(createPhotoPageHeaderXml(values, location, supportingPhotos, reportMode));
    }
    fragments.push(createPhotoTable(imageRecords.slice(start, start + pageSize), columns, start, layout));
  }
  return fragments.join("");
}

function fillMobileNativePhotoPages(documentXml, imageRecords, values, location, supportingPhotos, photoLayoutMetrics = null) {
  const nativePageCount = countTextPlaceholderOccurrences(documentXml, "{{PHOTO_TABLE}}");
  if (nativePageCount < 2) {
    throw new Error("The replacement Mobile Platform template must contain two prepared {{PHOTO_TABLE}} photo pages.");
  }

  const requiredNativePages = Math.min(nativePageCount, Math.max(1, Math.ceil(imageRecords.length / 4)));
  let resultXml = removeUnusedMobileNativePhotoPages(documentXml, requiredNativePages);
  const metrics = photoLayoutMetrics || getDefaultPhotoLayoutMetrics();
  const nativeTableHeight = Math.max(7200, Math.min(9000, Math.floor(
    metrics.firstPagePhotoHeight * MOBILE_FIRST_PHOTO_HEIGHT_SCALE
  )));

  for (let pageIndex = 0; pageIndex < requiredNativePages; pageIndex += 1) {
    const start = pageIndex * 4;
    let pageXml = createPhotoTable(
      imageRecords.slice(start, start + 4),
      2,
      start,
      "4",
      nativeTableHeight
    );

    if (pageIndex === requiredNativePages - 1 && imageRecords.length > requiredNativePages * 4) {
      pageXml += createMobileContinuationPhotoPages(
        imageRecords.slice(requiredNativePages * 4),
        requiredNativePages * 4,
        values,
        location,
        supportingPhotos,
        metrics
      );
    }

    const replacement = replaceBlockPlaceholder(resultXml, "{{PHOTO_TABLE}}", pageXml);
    if (!replacement.replaced) {
      throw new Error("The replacement Mobile Platform template has fewer usable {{PHOTO_TABLE}} placeholders than expected.");
    }
    resultXml = replacement.xml;
  }

  if (resultXml.includes("{{PHOTO_TABLE}}")) {
    throw new Error("The replacement Mobile Platform template contains an unused {{PHOTO_TABLE}} placeholder.");
  }
  return resultXml;
}

function createMobileContinuationPhotoPages(imageRecords, startingIndex, values, location, supportingPhotos, photoLayoutMetrics = null) {
  const fragments = [];
  const metrics = photoLayoutMetrics || getDefaultPhotoLayoutMetrics();
  const tableHeight = Math.max(7200, Math.min(9000, Math.floor(
    metrics.repeatedPagePhotoHeight * MOBILE_FIRST_PHOTO_HEIGHT_SCALE
  )));
  for (let offset = 0; offset < imageRecords.length; offset += 4) {
    fragments.push(createPhotoPageHeaderXml(values, location, supportingPhotos, "mobile-platform", values.model || ""));
    fragments.push(createPhotoTable(
      imageRecords.slice(offset, offset + 4),
      2,
      startingIndex + offset,
      "4",
      tableHeight
    ));
  }
  return fragments.join("");
}

function createFixedFourPhotoPages(imageRecords, values, location, supportingPhotos, reportMode, sectionName = "", photoLayoutMetrics = null) {
  const fragments = [];
  const firstPageTableHeight = reportMode === "mobile-platform"
    ? Math.max(7200, Math.min(9000, Math.floor(
      (photoLayoutMetrics || getDefaultPhotoLayoutMetrics()).firstPagePhotoHeight * MOBILE_FIRST_PHOTO_HEIGHT_SCALE
    )))
    : null;
  for (let start = 0; start < imageRecords.length; start += 4) {
    if (start > 0) {
      if (reportMode === "mobile-platform") {
        // Put the page break directly on the first metadata paragraph. This
        // prevents an orphaned header or spacer from landing over the footer.
        fragments.push(createPhotoPageHeaderXml(values, location, supportingPhotos, reportMode, sectionName));
      } else {
        fragments.push(createPageBreakXml());
        fragments.push(createHeaderSpacerXml());
        fragments.push(createPhotoPageHeaderXml(values, location, supportingPhotos, reportMode, sectionName));
      }
    }
    // The template's first photo page already contains its branded header and
    // metadata paragraphs. Use its smaller measured photo area only on that
    // page; continuation pages retain the established four-photo dimensions.
    const pageTableHeight = start === 0 ? firstPageTableHeight : null;
    fragments.push(createPhotoTable(imageRecords.slice(start, start + 4), 2, start, "4", pageTableHeight));
  }
  return fragments.join("");
}

function createStandardCustomPhotoPages(imageRecords, values, location, supportingPhotos, pagePlan, photoLayoutMetrics) {
  const fragments = [];
  let start = 0;
  pagePlan.forEach((count, pageIndex) => {
    const pagePhotos = imageRecords.slice(start, start + count);
    if (pageIndex > 0) {
      fragments.push(createPageBreakXml());
      fragments.push(createHeaderSpacerXml());
      fragments.push(createPhotoPageHeaderXml(values, location, supportingPhotos, "standard"));
    }
    fragments.push(createAdaptivePhotoTable(pagePhotos, start, pageIndex > 0, photoLayoutMetrics));
    start += count;
  });
  return fragments.join("");
}

function createAdaptivePhotoTable(imageRecords, startingIndex, hasRepeatedHeader, photoLayoutMetrics = null) {
  if (!imageRecords.length) throw new Error("A Standard photo page has no photos.");
  const best = calculateAdaptivePhotoLayout(imageRecords, hasRepeatedHeader, photoLayoutMetrics, false);
  if (!best) {
    throw new Error("The Standard photo page layout could not be calculated.");
  }

  let photoOffset = 0;
  const rowXml = [];
  best.rows.forEach(row => {
    // Keep the same slot width on every row. A partial final row must not
    // stretch its last one or two photos across the unused slots.
    const gridSpan = best.gridUnits / best.columns;
    const cells = row.photos.map((photo, column) => {
      const dimensions = row.dimensions[column];
      return createPhotoCellXml(
        photo,
        startingIndex + photoOffset + column + 1,
        Math.floor(row.cellWidth),
        Math.floor(dimensions.width * 635),
        Math.floor(dimensions.height * 635),
        gridSpan,
        photo.caption || ""
      );
    });
    for (let column = row.photos.length; column < best.columns; column += 1) {
      cells.push(createAdaptiveEmptyCellXml(Math.floor(row.cellWidth), gridSpan));
    }
    photoOffset += row.photos.length;
    rowXml.push(`<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${Math.floor(row.rowHeight)}" w:hRule="exact"/></w:trPr>${cells.join("")}</w:tr>`);
  });

  return createAdaptiveTableXml(best.tableWidth, best.gridUnits, rowXml);
}

function calculateAdaptivePhotoLayout(imageRecords, hasRepeatedHeader, photoLayoutMetrics = null, requireTarget = false) {
  if (!imageRecords.length) return null;
  const metrics = photoLayoutMetrics || getDefaultPhotoLayoutMetrics();
  const tableWidth = metrics.tableWidth;
  const availableHeight = hasRepeatedHeader ? metrics.repeatedPagePhotoHeight : metrics.firstPagePhotoHeight;
  const gridUnits = 60;
  const horizontalCellInset = 8;
  const verticalCellInset = 8;
  const candidates = [];
  const maxColumns = Math.min(imageRecords.length, 6);

  for (let columns = 1; columns <= maxColumns; columns += 1) {
    const rows = [];
    const cellWidth = tableWidth / columns;
    const usableWidth = Math.max(1, cellWidth - horizontalCellInset);
    for (let start = 0; start < imageRecords.length; start += columns) {
      const photos = imageRecords.slice(start, start + columns);
      const count = photos.length;
      const naturalHeight = Math.max(...photos.map(photo => {
        const aspectRatio = Math.max(0.01, photo.width / photo.height);
        return usableWidth / aspectRatio;
      }));
      const captionHeight = Math.max(0, ...photos.map(photo => estimateCaptionHeightTwips(photo.caption, usableWidth)));
      rows.push({ photos, count, cellWidth, usableWidth, naturalHeight, captionHeight });
    }

    const photoRowsAvailableHeight = availableHeight;
    let candidateFeasible = true;
    rows.forEach(row => {
      if (requireTarget) {
        const requiredHeights = row.photos.map(photo => {
          const aspectRatio = Math.max(0.01, photo.width / photo.height);
          const requiredWidth = STANDARD_PHOTO_TARGET_TWIPS * Math.max(1, aspectRatio);
          if (requiredWidth > row.usableWidth + 0.01) candidateFeasible = false;
          return STANDARD_PHOTO_TARGET_TWIPS * Math.max(1, 1 / aspectRatio);
        });
        row.minimumHeight = Math.max(...requiredHeights) + row.captionHeight + verticalCellInset;
      } else {
        row.minimumHeight = row.captionHeight + 80;
      }
      row.targetHeight = row.naturalHeight + row.captionHeight + verticalCellInset;
    });
    const totalMinimumHeight = rows.reduce((sum, row) => sum + row.minimumHeight, 0);
    if (!candidateFeasible || totalMinimumHeight > photoRowsAvailableHeight + 0.01) continue;
    const totalGrowthCapacity = rows.reduce((sum, row) => sum + Math.max(0, row.targetHeight - row.minimumHeight), 0);
    const availableGrowth = Math.max(0, photoRowsAvailableHeight - totalMinimumHeight);
    const growthScale = totalGrowthCapacity > 0 ? Math.min(1, availableGrowth / totalGrowthCapacity) : 0;
    const areas = [];
    let usedHeight = 0;

    rows.forEach(row => {
      row.rowHeight = row.minimumHeight + Math.max(0, row.targetHeight - row.minimumHeight) * growthScale;
      row.usableHeight = Math.max(1, row.rowHeight - row.captionHeight - verticalCellInset);
      row.dimensions = row.photos.map(photo => {
        const aspectRatio = Math.max(0.01, photo.width / photo.height);
        const width = Math.min(row.usableWidth, row.usableHeight * aspectRatio);
        const height = width / aspectRatio;
        areas.push(width * height);
        return { width, height };
      });
      usedHeight += row.rowHeight;
    });

    const meetsTarget = !rows.some(row => row.dimensions.some(dimensions =>
      dimensions.width + 0.01 < STANDARD_PHOTO_TARGET_TWIPS ||
      dimensions.height + 0.01 < STANDARD_PHOTO_TARGET_TWIPS
    ));
    if (requireTarget && !meetsTarget) {
      continue;
    }

    const totalArea = areas.reduce((sum, area) => sum + area, 0);
    const geometricMeanArea = Math.exp(areas.reduce((sum, area) => sum + Math.log(Math.max(1, area)), 0) / areas.length);
    const fillRatio = Math.min(1, usedHeight / availableHeight);
    const balance = Math.min(...areas) / Math.max(...areas);
    // Prioritize consistently large photos, then reward total occupied area.
    // Every row uses the candidate column width, so a partial final row keeps
    // photo dimensions comparable with the rows above it.
    const score = geometricMeanArea * areas.length * (0.75 + 0.25 * fillRatio) + totalArea * 0.12;
    candidates.push({ rows, columns, score, totalArea, geometricMeanArea, fillRatio, balance, tableWidth, gridUnits, meetsTarget });
  }

  // Prefer a 6 cm × 6 cm-compliant arrangement whenever one exists.
  // Only fall back to the largest non-compliant best fit when the chosen
  // photos-per-page allocation makes the target impossible.
  const targetCandidates = candidates.filter(candidate => candidate.meetsTarget);
  const best = (targetCandidates.length ? targetCandidates : candidates)
    .sort((left, right) => right.score - left.score)[0];
  return best || null;
}

function estimateCaptionHeightTwips(caption, usableWidth) {
  const text = String(caption || "").trim();
  if (!text) return 0;
  const averageCharacterWidth = 100;
  const charactersPerLine = Math.max(8, Math.floor(usableWidth / averageCharacterWidth));
  const lines = Math.max(1, Math.ceil(text.length / charactersPerLine));
  return lines * CAPTION_LINE_HEIGHT_TWIPS + CAPTION_IMAGE_GAP_TWIPS;
}

function createAdaptiveTableXml(tableWidth, gridUnits, rows) {
  const gridWidth = Math.floor(tableWidth / gridUnits);
  const grid = Array.from({ length: gridUnits }, () => `<w:gridCol w:w="${gridWidth}"/>`).join("");
  return `<w:tbl><w:tblPr><w:tblW w:w="${tableWidth}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:jc w:val="center"/><w:tblCellSpacing w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="6" w:type="dxa"/><w:left w:w="6" w:type="dxa"/><w:bottom w:w="6" w:type="dxa"/><w:right w:w="6" w:type="dxa"/></w:tblCellMar><w:tblBorders><w:top w:val="single" w:sz="4" w:space="0" w:color="D9D9D9"/><w:left w:val="single" w:sz="4" w:space="0" w:color="D9D9D9"/><w:bottom w:val="single" w:sz="4" w:space="0" w:color="D9D9D9"/><w:right w:val="single" w:sz="4" w:space="0" w:color="D9D9D9"/><w:insideH w:val="single" w:sz="4" w:space="0" w:color="D9D9D9"/><w:insideV w:val="single" w:sz="4" w:space="0" w:color="D9D9D9"/></w:tblBorders></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${rows.join("")}</w:tbl>`;
}

function getTemplatePhotoLayoutMetrics(documentXml) {
  const defaults = getDefaultPhotoLayoutMetrics();
  try {
    const documentNode = parseWordXml(documentXml);
    const ns = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const sectionNodes = Array.from(documentNode.getElementsByTagNameNS(ns, "sectPr"));
    const section = sectionNodes[sectionNodes.length - 1];
    if (!section) return defaults;
    const pageSize = section.getElementsByTagNameNS(ns, "pgSz")[0];
    const pageMargins = section.getElementsByTagNameNS(ns, "pgMar")[0];
    if (!pageSize || !pageMargins) return defaults;
    const attributeNumber = (node, name, fallback) => {
      const value = Number.parseInt(node.getAttributeNS(ns, name) || node.getAttribute(`w:${name}`), 10);
      return Number.isFinite(value) ? value : fallback;
    };
    const pageWidth = attributeNumber(pageSize, "w", defaults.pageWidth);
    const pageHeight = attributeNumber(pageSize, "h", defaults.pageHeight);
    const left = attributeNumber(pageMargins, "left", defaults.leftMargin);
    const right = attributeNumber(pageMargins, "right", defaults.rightMargin);
    const top = attributeNumber(pageMargins, "top", defaults.topMargin);
    const bottom = attributeNumber(pageMargins, "bottom", defaults.bottomMargin);
    const bodyWidth = Math.max(6500, pageWidth - left - right);
    const bodyHeight = Math.max(9000, pageHeight - top - bottom);
    return {
      pageWidth,
      pageHeight,
      leftMargin: left,
      rightMargin: right,
      topMargin: top,
      bottomMargin: bottom,
      tableWidth: Math.floor(bodyWidth - 12),
      // Report checklist.docx has three header lines above {{PHOTO_TABLE}} and a branded footer.
      // These ratios use nearly all remaining body area while reserving enough space for both.
      firstPagePhotoHeight: Math.floor(bodyHeight * 0.72),
      repeatedPagePhotoHeight: Math.floor(bodyHeight * 0.745)
    };
  } catch (error) {
    console.warn("Could not read template page geometry; using A4 photo-layout defaults.", error);
    return defaults;
  }
}

function getDefaultPhotoLayoutMetrics() {
  return {
    pageWidth: 11907,
    pageHeight: 16840,
    leftMargin: 567,
    rightMargin: 567,
    topMargin: 567,
    bottomMargin: 482,
    tableWidth: 10761,
    firstPagePhotoHeight: 11369,
    repeatedPagePhotoHeight: 11764
  };
}

function createPageBreakXml() {
  return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
}

function createHeaderSpacerXml() {
  return '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="360" w:lineRule="exact"/></w:pPr><w:r><w:t xml:space="preserve"> </w:t></w:r></w:p>';
}

function createPhotoPageHeaderXml(values, location, supportingPhotos, reportMode, sectionName = "") {
  if (reportMode === "standard") {
    return [
      headerParagraph(`Supporting Photos: ${supportingPhotos}`, false, 22, 0),
      headerParagraph(`Service Date: ${values.groupedServiceDates}`, false, 22, 0),
      headerParagraph(`Location: ${location}`, false, 22, 0)
    ].join("");
  }
  if (reportMode === "06-air-compressor") {
    return [
      headerParagraph(`Supporting Photos: ${supportingPhotos}`, true, 24, 30),
      headerParagraph(`Equipment: ${sectionName}`, false, 20, 15),
      headerParagraph(`Service Date and Time: ${values.groupedServiceDates}`, false, 20, 15),
      headerParagraph(`Location: ${location}`, false, 20, 120)
    ].join("");
  }
  if (reportMode === "tdvec") {
    return [
      headerParagraph(`Supporting Photos: ${supportingPhotos}`, true, 24, 30),
      headerParagraph(`Service Date: ${values.groupedServiceDates}`, false, 20, 15),
      headerParagraph(`Location: ${location}`, false, 20, 120)
    ].join("");
  }
  if (reportMode === "mobile-platform") {
    return [
      headerParagraph(`Supporting Photos: ${supportingPhotos}`, false, 20, 15, { pageBreakBefore: true, keepNext: true }),
      headerParagraph(`Service date: ${values.groupedServiceDates}`, false, 20, 15, { keepNext: true }),
      headerParagraph(`Location: ${location}`, false, 20, 15, { keepNext: true }),
      headerParagraph(`Model : ${sectionName || values.model || ""}`, false, 20, 60, { keepNext: true })
    ].join("");
  }
  return [
    headerParagraph(`Supporting Photos: ${supportingPhotos}`, true, 24, 55),
    headerParagraph(`Arrival Date and Time: ${values.groupedArrivalDateTimes}`, false, 20, 20),
    headerParagraph(`Departure Date and Time: ${values.groupedDepartureDateTimes}`, false, 20, 20),
    headerParagraph(`Location: ${location}`, false, 20, 170)
  ].join("");
}

function headerParagraph(text, bold, size, after, options = {}) {
  const pagination = `${options.pageBreakBefore ? "<w:pageBreakBefore/>" : ""}${options.keepNext ? "<w:keepNext/><w:keepLines/>" : ""}`;
  return `<w:p><w:pPr>${pagination}<w:spacing w:before="0" w:after="${after}"/></w:pPr><w:r><w:rPr>${bold ? "<w:b/>" : ""}<w:sz w:val="${size}"/></w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
}

function createPhotoTable(imageRecords, columns, startingIndex, layout, tableHeightTwips = null) {
  if (layout === "6") {
    return createSixPhotoVerticalTable(imageRecords, startingIndex);
  }

  const tableWidth = 9000;
  const cellWidth = Math.floor(tableWidth / columns);
  const rowHeightTwips = layout === "4" && Number.isFinite(tableHeightTwips)
    ? Math.max(3000, Math.floor(tableHeightTwips / 2))
    : null;
  const firstPageMaxHeightEmu = rowHeightTwips
    ? Math.max(1, Math.floor((rowHeightTwips - 120) * 635))
    : null;
  const limits = layout === "4"
    ? { width: 3800000, height: firstPageMaxHeightEmu ? Math.min(3000000, firstPageMaxHeightEmu) : 3000000 }
    : { width: 2450000, height: 1900000 };
  const rows = [];
  for (let index = 0; index < imageRecords.length; index += columns) {
    const cells = [];
    for (let column = 0; column < columns; column += 1) {
      const photo = imageRecords[index + column];
      cells.push(photo
        ? createPhotoCellXml(photo, startingIndex + index + column + 1, cellWidth, limits.width, limits.height)
        : createEmptyCellXml(cellWidth));
    }
    const exactHeight = rowHeightTwips
      ? `<w:trHeight w:val="${rowHeightTwips}" w:hRule="exact"/>`
      : "";
    rows.push(`<w:tr><w:trPr><w:cantSplit/>${exactHeight}</w:trPr>${cells.join("")}</w:tr>`);
  }
  return createTableXml(tableWidth, columns, cellWidth, rows);
}

function createSixPhotoVerticalTable(imageRecords, startingIndex) {
  const tableWidth = 9000;
  const columns = 2;
  const rowsPerColumn = 3;
  const cellWidth = Math.floor(tableWidth / columns);
  const limits = { width: 3750000, height: 2050000 };
  const rows = [];

  // Fill the left column from top to bottom (photos 1-3), then the right
  // column from top to bottom (photos 4-6). Keep all three rows on partial
  // final pages so the slot positions stay predictable.
  for (let row = 0; row < rowsPerColumn; row += 1) {
    const cells = [];
    for (let column = 0; column < columns; column += 1) {
      const recordIndex = column * rowsPerColumn + row;
      const photo = imageRecords[recordIndex];
      cells.push(photo
        ? createPhotoCellXml(photo, startingIndex + recordIndex + 1, cellWidth, limits.width, limits.height)
        : createEmptyCellXml(cellWidth));
    }
    rows.push(`<w:tr><w:trPr><w:cantSplit/></w:trPr>${cells.join("")}</w:tr>`);
  }

  return createTableXml(tableWidth, columns, cellWidth, rows);
}

function createFitOnePageTable(imageRecords) {
  const tableWidth = 9000;
  const availableHeight = 7600;
  let best = null;
  const maxColumns = Math.min(imageRecords.length, 6);
  for (let columns = 1; columns <= maxColumns; columns += 1) {
    const rows = Math.ceil(imageRecords.length / columns);
    const cellWidth = Math.floor(tableWidth / columns);
    const rowHeight = Math.floor(availableHeight / rows);
    const usableWidth = cellWidth - 130;
    const usableHeight = rowHeight - 110;
    if (usableWidth <= 0 || usableHeight <= 0) continue;
    const photoWidth = Math.min(usableWidth, usableHeight * 1.45);
    const photoHeight = Math.min(usableHeight, usableWidth / 1.45);
    const score = photoWidth * photoHeight;
    if (!best || score > best.score) best = { columns, rows, cellWidth, rowHeight, photoWidth, photoHeight, score };
  }
  if (!best) throw new Error("A one-page layout could not be calculated.");
  const rows = [];
  for (let index = 0; index < imageRecords.length; index += best.columns) {
    const cells = [];
    for (let column = 0; column < best.columns; column += 1) {
      const photo = imageRecords[index + column];
      cells.push(photo
        ? createPhotoCellXml(photo, index + column + 1, best.cellWidth, Math.floor(best.photoWidth * 635), Math.floor(best.photoHeight * 635))
        : createEmptyCellXml(best.cellWidth));
    }
    rows.push(`<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${best.rowHeight}" w:hRule="exact"/></w:trPr>${cells.join("")}</w:tr>`);
  }
  return createTableXml(tableWidth, best.columns, best.cellWidth, rows);
}

function createTableXml(tableWidth, columns, cellWidth, rows) {
  const grid = Array.from({ length: columns }, () => `<w:gridCol w:w="${cellWidth}"/>`).join("");
  return `<w:tbl><w:tblPr><w:tblW w:w="${tableWidth}" w:type="dxa"/><w:tblLayout w:type="fixed"/><w:jc w:val="center"/><w:tblCellMar><w:top w:w="30" w:type="dxa"/><w:left w:w="35" w:type="dxa"/><w:bottom w:w="30" w:type="dxa"/><w:right w:w="35" w:type="dxa"/></w:tblCellMar><w:tblBorders><w:top w:val="single" w:sz="3" w:color="C5D1D9"/><w:left w:val="single" w:sz="3" w:color="C5D1D9"/><w:bottom w:val="single" w:sz="3" w:color="C5D1D9"/><w:right w:val="single" w:sz="3" w:color="C5D1D9"/><w:insideH w:val="single" w:sz="3" w:color="C5D1D9"/><w:insideV w:val="single" w:sz="3" w:color="C5D1D9"/></w:tblBorders></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${rows.join("")}</w:tbl>`;
}

function createPhotoCellXml(image, number, cellWidth, maxWidthEmu, maxHeightEmu, gridSpan = 1, caption = "") {
  const scale = Math.min(maxWidthEmu / image.width, maxHeightEmu / image.height);
  const cx = Math.max(1, Math.round(image.width * scale));
  const cy = Math.max(1, Math.round(image.height * scale));
  const drawingId = 10000 + number;
  const pictureId = 20000 + number;
  const spanXml = gridSpan > 1 ? `<w:gridSpan w:val="${gridSpan}"/>` : "";
  const captionText = String(caption || "").trim();
  const captionXml = captionText
    ? `<w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="${CAPTION_IMAGE_GAP_TWIPS}" w:after="0" w:line="${CAPTION_LINE_HEIGHT_TWIPS}" w:lineRule="exact"/></w:pPr><w:r><w:rPr><w:sz w:val="${CAPTION_FONT_HALF_POINTS}"/><w:szCs w:val="${CAPTION_FONT_HALF_POINTS}"/></w:rPr><w:t xml:space="preserve">${escapeXml(captionText)}</w:t></w:r></w:p>`
    : "";
  return `<w:tc><w:tcPr><w:tcW w:w="${cellWidth}" w:type="dxa"/>${spanXml}<w:tcMar><w:top w:w="6" w:type="dxa"/><w:left w:w="6" w:type="dxa"/><w:bottom w:w="6" w:type="dxa"/><w:right w:w="6" w:type="dxa"/></w:tcMar><w:vAlign w:val="center"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="0"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${drawingId}" name="Photo ${number}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${pictureId}" name="Photo ${number}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${image.relationshipId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>${captionXml}</w:tc>`;
}

function createEmptyCellXml(cellWidth) {
  return `<w:tc><w:tcPr><w:tcW w:w="${cellWidth}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr><w:p/></w:tc>`;
}

function createAdaptiveEmptyCellXml(cellWidth, gridSpan) {
  const spanXml = gridSpan > 1 ? `<w:gridSpan w:val="${gridSpan}"/>` : "";
  return `<w:tc><w:tcPr><w:tcW w:w="${cellWidth}" w:type="dxa"/>${spanXml}<w:tcMar><w:top w:w="6" w:type="dxa"/><w:left w:w="6" w:type="dxa"/><w:bottom w:w="6" w:type="dxa"/><w:right w:w="6" w:type="dxa"/></w:tcMar><w:vAlign w:val="center"/></w:tcPr><w:p/></w:tc>`;
}

function findAvailableRelationshipId(xml, offset) {
  let number = 7000 + offset;
  while (xml.includes(`Id="rId${number}"`)) number += 1;
  return `rId${number}`;
}

function addImageRelationship(xml, relationshipId, mediaName) {
  if (!xml.includes("</Relationships>")) throw new Error("The Word relationship file is invalid.");
  const relationship = `<Relationship Id="${relationshipId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${mediaName}"/>`;
  return xml.replace("</Relationships>", `${relationship}</Relationships>`);
}

function ensureJpegContentType(xml) {
  if (/<Default[^>]+Extension=["']jpg["'][^>]*\/>/i.test(xml)) return xml;
  if (!xml.includes("</Types>")) throw new Error("The Word content-type file is invalid.");
  return xml.replace("</Types>", '<Default Extension="jpg" ContentType="image/jpeg"/></Types>');
}

function parseLocalDateTime(value) {
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!match) throw new Error("A date/time value is invalid.");
  const [, year, month, day, hour, minute] = match.map(Number);
  const date = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (Number.isNaN(date.getTime())) throw new Error("A date/time value is invalid.");
  return date;
}

function parseDateOnly(value) {
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) throw new Error("A Service Date is invalid.");
  const [, year, month, day] = match.map(Number);
  const date = new Date(year, month - 1, day, 0, 0, 0, 0);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    throw new Error("A Service Date is invalid.");
  }
  return date;
}

function formatLongDate(date) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

function formatStandardServiceDate(date) {
  const year = String(date.getFullYear()).slice(-2);
  return `${date.getDate()}/${date.getMonth() + 1}/${year}`;
}

function formatCompactDate(date) {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${date.getFullYear()}`;
}

function getLastDateOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

function formatDateTime(date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).format(date).replace(" at ", ", ");
}

function formatCompactDateTime(date) {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const hour = String(date.getHours()).padStart(2, "0");
  const minute = String(date.getMinutes()).padStart(2, "0");
  return `${day}/${month}/${date.getFullYear()} ${hour}:${minute}`;
}

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function safeFilename(value) {
  const cleaned = String(value)
    .replace(/[<>:"/\\|?*\u0000-\u001F]+/g, "_")
    .replace(/\s+/g, "_")
    .replace(/^_+|_+$/g, "");
  return cleaned || "Report";
}


function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
