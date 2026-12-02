"use strict";

/*
 * PHOTO RECORD GENERATOR - STANDARD + 1-NGT1
 * Supported placeholders:
 * {{CHECKLIST_DATE}}, {{ARRIVAL_DATE}}, {{DEPARTURE_DATE}},
 * {{ARRIVAL_DATE_TIME}}, {{DEPARTURE_DATE_TIME}}, {{SERVICE_DATE}},
 * {{LOCATION}}, {{SUPPORTING_PHOTOS}}, {{PHOTO_TABLE}}
 */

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
    templateUploadArea: document.querySelector("#templateUploadArea"),
    templateInput: document.querySelector("#templateInput"),
    bundledTemplateNotice: document.querySelector("#bundledTemplateNotice"),
    visitRows: document.querySelector("#visitRows"),
    addVisitButton: document.querySelector("#addVisitButton"),
    locationInput: document.querySelector("#location"),
    supportingPhotosInput: document.querySelector("#supportingPhotos"),
    layoutInputs: Array.from(document.querySelectorAll('input[name="photoLayout"]')),
    modeDescription: document.querySelector("#modeDescription"),
    photoInput: document.querySelector("#photoInput"),
    dropZone: document.querySelector("#dropZone"),
    previewGrid: document.querySelector("#previewGrid"),
    photoCount: document.querySelector("#photoCount"),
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
  let visitSequence = 0;

  elements.addVisitButton.addEventListener("click", () => addVisitRow(true));
  elements.standardReportMode.addEventListener("change", updateReportMode);
  elements.ngt1ReportMode.addEventListener("change", updateReportMode);
  elements.layoutInputs.forEach(input => input.addEventListener("change", updateLayoutDescription));
  elements.photoInput.addEventListener("change", event => safelyAddFiles(event.target.files));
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

  addVisitRow(false);
  updateReportMode();
  updateLayoutDescription();
  renderPhotos();

  if (typeof window.JSZip === "undefined") {
    elements.generateButton.disabled = true;
    setStatus("Word generation is unavailable because JSZip could not be loaded.", true);
  } else {
    setStatus("Ready.");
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

  function updateReportMode() {
    const ngt1 = elements.ngt1ReportMode.checked;
    elements.templateUploadArea.hidden = ngt1;
    elements.bundledTemplateNotice.style.display = ngt1 ? "block" : "none";
    elements.templateInput.disabled = ngt1;
    if (ngt1 && !elements.locationInput.value.trim()) elements.locationInput.value = "NGT1";
    setStatus(ngt1 ? "1-NGT1 mode selected. The included template will be used." : "Standard mode selected. Choose a DOCX template.");
  }

  function getLayout() {
    return elements.layoutInputs.find(input => input.checked)?.value || "standard";
  }

  function updateLayoutDescription() {
    const descriptions = {
      standard: "Standard layout: up to 9 photos per page.",
      "6": "6-photo layout: two columns by three rows per page.",
      "4": "4-photo layout: two columns by two rows per page.",
      "one-page": "One-page layout: all selected photos are fitted onto one page."
    };
    elements.modeDescription.textContent = descriptions[getLayout()];
  }

  function safelyAddFiles(fileList) {
    try {
      addFiles(fileList);
    } catch (error) {
      console.error("Photo selection failed:", error);
      setStatus(`Could not add photos: ${error.message}`, true);
    }
  }

  function addFiles(fileList) {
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
      photos.push({ file, previewUrl: URL.createObjectURL(file) });
    }
    elements.photoInput.value = "";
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
    renderPhotos();
    setStatus("All selected photos were cleared.");
  }

  function removePhoto(index) {
    if (!photos[index]) return;
    URL.revokeObjectURL(photos[index].previewUrl);
    photos.splice(index, 1);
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
    photos.forEach((photo, index) => {
      const card = document.createElement("article");
      card.className = "photo-card";
      const image = document.createElement("img");
      image.src = photo.previewUrl;
      image.alt = `Selected photo ${index + 1}`;
      const body = document.createElement("div");
      body.className = "photo-body";
      const name = document.createElement("p");
      name.className = "photo-name";
      name.textContent = photo.file.name;
      const controls = document.createElement("div");
      controls.className = "photo-controls";
      controls.append(
        makeButton("←", `Move photo ${index + 1} earlier`, () => movePhoto(index, -1), "", index === 0),
        makeButton("→", `Move photo ${index + 1} later`, () => movePhoto(index, 1), "", index === photos.length - 1),
        makeButton("Remove", `Remove photo ${index + 1}`, () => removePhoto(index), "danger")
      );
      body.append(name, controls);
      card.append(image, body);
      elements.previewGrid.append(card);
    });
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
    const reportMode = elements.ngt1ReportMode.checked ? "1-ngt1" : "standard";
    const visits = getVisits();
    const location = elements.locationInput.value.trim();
    const supportingPhotos = elements.supportingPhotosInput.value.trim();
    const layout = getLayout();

    try {
      validateVisits(visits);
      if (!location) throw new Error("Enter a location.");
      if (!photos.length) throw new Error("Select at least one photo.");
      if (layout === "one-page" && photos.length > 30) throw new Error("The one-page layout supports a maximum of 30 photos.");
      if (typeof window.JSZip === "undefined") throw new Error("JSZip is unavailable.");
      if (reportMode === "standard") {
        const file = elements.templateInput.files[0];
        if (!file) throw new Error("Choose a Word template for Standard mode.");
        if (!/\.docx$/i.test(file.name)) throw new Error("The Word template must be a DOCX file.");
      }
    } catch (error) {
      setStatus(error.message, true);
      return;
    }

    elements.generateButton.disabled = true;
    try {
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

      const values = buildDateValues(visits);
      const replacements = {
        "{{CHECKLIST_DATE}}": values.checklistDate,
        "{{ARRIVAL_DATE}}": values.groupedArrivalDates,
        "{{DEPARTURE_DATE}}": values.groupedDepartureDates,
        "{{ARRIVAL_DATE_TIME}}": values.groupedArrivalDateTimes,
        "{{DEPARTURE_DATE_TIME}}": values.groupedDepartureDateTimes,
        "{{SERVICE_DATE}}": values.groupedArrivalDates,
        "{{LOCATION}}": location,
        "{{SUPPORTING_PHOTOS}}": supportingPhotos
      };
      for (const [placeholder, replacement] of Object.entries(replacements)) {
        documentXml = replaceTextPlaceholder(documentXml, placeholder, replacement).xml;
      }

      const imageRecords = [];
      for (let index = 0; index < photos.length; index += 1) {
        setStatus(`Processing photo ${index + 1} of ${photos.length}...`);
        const processed = await normalizeImage(photos[index].file, 1800, 1400);
        const mediaName = `generated_photo_${index + 1}.jpg`;
        const relationshipId = findAvailableRelationshipId(relationshipsXml, index);
        zip.file(`word/media/${mediaName}`, processed.bytes);
        relationshipsXml = addImageRelationship(relationshipsXml, relationshipId, mediaName);
        imageRecords.push({ relationshipId, width: processed.width, height: processed.height });
      }

      contentTypesXml = ensureJpegContentType(contentTypesXml);
      const photoXml = createPhotoContentXml(imageRecords, values, location, supportingPhotos, layout);
      const photoReplacement = replaceBlockPlaceholder(documentXml, "{{PHOTO_TABLE}}", photoXml);
      if (!photoReplacement.replaced) throw new Error("The Word template is missing the {{PHOTO_TABLE}} placeholder.");
      documentXml = photoReplacement.xml;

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
      const firstDate = visits[0].arrival.slice(0, 10);
      const layoutName = { standard: "Standard", "6": "6_Per_Page", "4": "4_Per_Page", "one-page": "One_Page" }[layout];
      const stem = reportMode === "1-ngt1" ? "1-NGT1" : removeFileExtension(template.name || "Photo_Record");
      const filename = `${safeFilename(stem)}_${firstDate}_${safeFilename(location)}_${layoutName}.docx`;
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
    if (reportMode === "1-ngt1") {
      const response = await fetch("./1-NGT1.docx");
      if (!response.ok) throw new Error("The included 1-NGT1 template could not be loaded.");
      return { bytes: await response.arrayBuffer(), name: "1-NGT1.docx" };
    }
    const file = elements.templateInput.files[0];
    return { bytes: await file.arrayBuffer(), name: file.name };
  }

  function buildDateValues(visits) {
    const arrivals = visits.map(visit => parseLocalDateTime(visit.arrival));
    const departures = visits.map(visit => parseLocalDateTime(visit.departure));
    return {
      checklistDate: formatCompactDate(arrivals[0]),
      groupedArrivalDates: arrivals.map(formatLongDate).join(" ~ "),
      groupedDepartureDates: departures.map(formatLongDate).join(" ~ "),
      groupedArrivalDateTimes: arrivals.map(formatDateTime).join(" ~ "),
      groupedDepartureDateTimes: departures.map(formatDateTime).join(" ~ ")
    };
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

function createPhotoContentXml(imageRecords, values, location, supportingPhotos, layout) {
  if (layout === "one-page") return createFitOnePageTable(imageRecords);
  const pageSize = layout === "4" ? 4 : layout === "6" ? 6 : 9;
  const columns = layout === "4" || layout === "6" ? 2 : 3;
  const fragments = [];
  for (let start = 0; start < imageRecords.length; start += pageSize) {
    if (start > 0) {
      fragments.push(createPageBreakXml());
      fragments.push(createPhotoPageHeaderXml(values, location, supportingPhotos));
    }
    fragments.push(createPhotoTable(imageRecords.slice(start, start + pageSize), columns, start, layout));
  }
  return fragments.join("");
}

function createPageBreakXml() {
  return '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
}

function createPhotoPageHeaderXml(values, location, supportingPhotos) {
  return [
    headerParagraph(`Supporting Photos: ${supportingPhotos}`, true, 24, 55),
    headerParagraph(`Arrival Date and Time: ${values.groupedArrivalDateTimes}`, false, 20, 20),
    headerParagraph(`Departure Date and Time: ${values.groupedDepartureDateTimes}`, false, 20, 20),
    headerParagraph(`Location: ${location}`, false, 20, 170)
  ].join("");
}

function headerParagraph(text, bold, size, after) {
  return `<w:p><w:pPr><w:spacing w:before="0" w:after="${after}"/></w:pPr><w:r><w:rPr>${bold ? "<w:b/>" : ""}<w:sz w:val="${size}"/></w:rPr><w:t xml:space="preserve">${escapeXml(text)}</w:t></w:r></w:p>`;
}

function createPhotoTable(imageRecords, columns, startingIndex, layout) {
  const tableWidth = 9000;
  const cellWidth = Math.floor(tableWidth / columns);
  const limits = layout === "4"
    ? { width: 3800000, height: 3000000 }
    : layout === "6"
      ? { width: 3750000, height: 2050000 }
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

function createPhotoCellXml(image, number, cellWidth, maxWidthEmu, maxHeightEmu) {
  const scale = Math.min(maxWidthEmu / image.width, maxHeightEmu / image.height);
  const cx = Math.max(1, Math.round(image.width * scale));
  const cy = Math.max(1, Math.round(image.height * scale));
  const drawingId = 10000 + number;
  const pictureId = 20000 + number;
  return `<w:tc><w:tcPr><w:tcW w:w="${cellWidth}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr><w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="0"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${drawingId}" name="Photo ${number}"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${pictureId}" name="Photo ${number}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${image.relationshipId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p></w:tc>`;
}

function createEmptyCellXml(cellWidth) {
  return `<w:tc><w:tcPr><w:tcW w:w="${cellWidth}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr><w:p/></w:tc>`;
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
  if (/<Default[^>]+Extension=["'](?:jpg|jpeg)["'][^>]*\/>/i.test(xml)) return xml;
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

function formatLongDate(date) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(date);
}

function formatCompactDate(date) {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}/${month}/${date.getFullYear()}`;
}

function formatDateTime(date) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).format(date).replace(" at ", ", ");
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

function removeFileExtension(filename) {
  return String(filename).replace(/\.[^.]+$/, "");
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
