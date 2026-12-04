"use strict";

/*
 * PHOTO RECORD GENERATOR V23
 * Required Word placeholders:
 * {{SERVICE_DATE}}, {{LOCATION}}, {{PHOTO_TABLE}}
 */

if (!window.__photoRecordAppRegistered) {
    window.__photoRecordAppRegistered = true;
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initializeApp, { once: true });
    } else {
      initializeApp();
    }
  }

function initializeApp() {
  const elements = {
    reportMode: document.querySelector("#reportMode"),
    templateInput: document.querySelector("#templateInput"),
    templateHint: document.querySelector("#templateHint"),
    photoInput: document.querySelector("#photoInput"),
    serviceDateInput: document.querySelector("#serviceDate"),
    serviceDates: document.querySelector("#serviceDates"),
    addServiceDateButton: document.querySelector("#addServiceDateButton"),
    standardDateFields: document.querySelector("#standardDateFields"),
    ngt1DateFields: document.querySelector("#ngt1DateFields"),
    ngt1DatePairs: document.querySelector("#ngt1DatePairs"),
    addNgt1DatePairButton: document.querySelector("#addNgt1DatePairButton"),
    airDateFields: document.querySelector("#airDateFields"),
    airServiceDate: document.querySelector("#airServiceDate"),
    airServiceTime: document.querySelector("#airServiceTime"),
    commonReportFields: document.querySelector("#commonReportFields"),
    layoutModes: document.querySelector("#layoutModes"),
    locationInput: document.querySelector("#location"),
    supportingPhotosInput: document.querySelector("#supportingPhotos"),
    fitOnePageMode: document.querySelector("#fitOnePageMode"),
    sixPhotosPerPageMode: document.querySelector("#sixPhotosPerPageMode"),
    fourPhotosPerPageMode: document.querySelector("#fourPhotosPerPageMode"),
    modeDescription: document.querySelector("#modeDescription"),
    previewGrid: document.querySelector("#previewGrid"),
    photoCount: document.querySelector("#photoCount"),
    dropZone: document.querySelector("#dropZone"),
    clearButton: document.querySelector("#clearButton"),
    generateButton: document.querySelector("#generateButton"),
    status: document.querySelector("#status")
  };

  const missingElements = Object.entries(elements)
    .filter(([, element]) => !element)
    .map(([name]) => name);

  if (missingElements.length > 0) {
    console.error("Missing HTML elements:", missingElements);
    alert("應用程式無法啟動，因為缺少以下 HTML 元素：\n\n" + missingElements.join("\n"));
    return;
  }

  let photos = [];

  elements.reportMode.addEventListener("change", () => {
    updateModeFields();
    renderPhotos();
  });
  elements.addServiceDateButton.addEventListener("click", addServiceDateInput);
  elements.addNgt1DatePairButton.addEventListener("click", addNgt1DatePairInput);
  elements.photoInput.addEventListener("change", (event) => safelyAddFiles(event.target.files));
  elements.clearButton.addEventListener("click", clearPhotos);
  elements.generateButton.addEventListener("click", generateReport);

  function setLayoutMode(selectedMode) {
    const modes = [elements.fitOnePageMode, elements.sixPhotosPerPageMode, elements.fourPhotosPerPageMode];
    modes.forEach((mode) => {
      if (mode !== selectedMode) mode.checked = false;
      mode.disabled = Boolean(selectedMode.checked && mode !== selectedMode);
    });
    updateModeDescription();
  }

  elements.fitOnePageMode.addEventListener("change", () => setLayoutMode(elements.fitOnePageMode));
  elements.sixPhotosPerPageMode.addEventListener("change", () => setLayoutMode(elements.sixPhotosPerPageMode));
  elements.fourPhotosPerPageMode.addEventListener("change", () => setLayoutMode(elements.fourPhotosPerPageMode));

  ["dragenter", "dragover"].forEach((eventName) => {
    elements.dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      event.stopPropagation();
      elements.dropZone.classList.add("dragging");
    });
  });

  ["dragleave", "dragend", "drop"].forEach((eventName) => {
    elements.dropZone.addEventListener(eventName, (event) => {
      event.preventDefault();
      event.stopPropagation();
      elements.dropZone.classList.remove("dragging");
    });
  });

  elements.dropZone.addEventListener("drop", (event) => safelyAddFiles(event.dataTransfer.files));

  if (typeof JSZip === "undefined") {
    setStatus("JSZip 載入失敗，請檢查網路連線或 index.html 內的 JSZip script。", true);
    elements.generateButton.disabled = true;
  } else {
    setStatus("應用程式已準備就緒。");
  }

  updateModeFields();
  updateModeDescription();
  renderPhotos();

  function addServiceDateInput() {
    const row = document.createElement("div");
    row.className = "service-date-row";
    const input = document.createElement("input");
    input.type = "date";
    input.className = "service-date-input";
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "small danger";
    removeButton.textContent = "Remove";
    removeButton.addEventListener("click", () => row.remove());
    row.append(input, removeButton);
    elements.serviceDates.append(row);
    input.focus();
  }

  function addNgt1DatePairInput() {
    const row = document.createElement("div");
    row.className = "date-pair-row";
    row.innerHTML = `
      <label>Arrival Date<input class="arrival-date-input" type="date"></label>
      <label>Arrival Time<input class="arrival-time-input" type="time"></label>
      <label>Departure Date<input class="departure-date-input" type="date"></label>
      <label>Departure Time<input class="departure-time-input" type="time"></label>`;
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "small danger";
    removeButton.textContent = "Remove";
    removeButton.addEventListener("click", () => row.remove());
    row.append(removeButton);
    elements.ngt1DatePairs.append(row);
    row.querySelector("input").focus();
  }

  function getServiceDates() {
    return Array.from(elements.serviceDates.querySelectorAll(".service-date-input"))
      .map((input) => input.value)
      .filter(Boolean);
  }

  function getNgt1DatePairs() {
    return Array.from(elements.ngt1DatePairs.querySelectorAll(".date-pair-row")).map((row) => ({
      arrivalDate: row.querySelector(".arrival-date-input")?.value || "",
      arrivalTime: row.querySelector(".arrival-time-input")?.value || "",
      departureDate: row.querySelector(".departure-date-input")?.value || "",
      departureTime: row.querySelector(".departure-time-input")?.value || ""
    }));
  }

  function updateModeFields() {
    const mode = elements.reportMode.value;
    elements.standardDateFields.classList.toggle("hidden", mode !== "standard");
    elements.ngt1DateFields.classList.toggle("hidden", mode !== "ngt1");
    elements.airDateFields.classList.toggle("hidden", mode !== "air");
    elements.commonReportFields.classList.toggle("hidden", mode === "air");
    elements.layoutModes.classList.toggle("hidden", mode === "air");

    const hints = {
      standard: "Use Report checklist.docx for Standard mode.",
      ngt1: "Use 1-NGT1.docx. Arrival and departure date/time fields are preserved.",
      air: "Use 06 Air Compressor Template.docx. Service time is shared by both reports."
    };
    elements.templateHint.textContent = hints[mode];
    updateModeDescription();
  }

  function updateModeDescription() {
    if (elements.reportMode.value === "air") {
      elements.modeDescription.textContent = "06 Air Compressor uses a fixed 2 x 2 layout with four photos per page.";
      return;
    }
    elements.modeDescription.textContent = elements.fitOnePageMode.checked
      ? "Single-page mode: rows, columns and photo sizes are calculated automatically."
      : elements.sixPhotosPerPageMode.checked
        ? "6-photo mode: up to six photos per page in a 2 x 3 layout."
        : elements.fourPhotosPerPageMode.checked
          ? "4-photo mode: up to four photos per page in a 2 x 2 layout."
          : "Standard layout: up to nine photos per page.";
  }

  function safelyAddFiles(fileList) {
    try {
      addFiles(fileList);
    } catch (error) {
      console.error("Photo-selection error:", error);
      setStatus(`選擇相片失敗：${error.message}`, true);
    }
  }

  function addFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) {
      setStatus("尚未選擇任何檔案。", true);
      return;
    }

    const validFiles = files.filter((file) =>
      ["image/jpeg", "image/jpg", "image/png"].includes(String(file.type).toLowerCase()) ||
      /\.(jpg|jpeg|png)$/i.test(file.name)
    );
    const rejectedCount = files.length - validFiles.length;

    if (validFiles.length === 0) {
      elements.photoInput.value = "";
      setStatus("沒有選擇支援的相片格式。請使用 JPG、JPEG 或 PNG 檔案。", true);
      return;
    }

    let duplicateCount = 0;
    for (const file of validFiles) {
      const duplicate = photos.some((photo) =>
        photo.file.name === file.name &&
        photo.file.size === file.size &&
        photo.file.lastModified === file.lastModified
      );
      if (duplicate) {
        duplicateCount += 1;
        continue;
      }
      photos.push({
        id: createId(),
        file,
        caption: removeFileExtension(file.name),
        section: "ac1",
        previewUrl: URL.createObjectURL(file)
      });
    }

    elements.photoInput.value = "";
    renderPhotos();

    let message = `已選擇 ${photos.length} 張相片。`;
    if (duplicateCount > 0) message += ` 已略過 ${duplicateCount} 個重複檔案。`;
    if (rejectedCount > 0) message += ` 已略過 ${rejectedCount} 個不支援的檔案。`;
    setStatus(message);
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  }

  function removeFileExtension(filename) {
    return String(filename).replace(/\.[^.]+$/, "");
  }

  function clearPhotos() {
    photos.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
    photos = [];
    renderPhotos();
    setStatus("已清除所有已選擇的相片。");
  }

  function removePhoto(index) {
    if (!photos[index]) return;
    URL.revokeObjectURL(photos[index].previewUrl);
    photos.splice(index, 1);
    renderPhotos();
    setStatus(`已選擇 ${photos.length} 張相片。`);
  }

  function movePhoto(index, direction) {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= photos.length) return;
    [photos[index], photos[targetIndex]] = [photos[targetIndex], photos[index]];
    renderPhotos();
    setStatus("相片次序已更新。");
  }

  function renderPhotos() {
    const isAir = elements.reportMode.value === "air";
    const ac1Count = photos.filter((photo) => photo.section === "ac1").length;
    const ac2Count = photos.filter((photo) => photo.section === "ac2").length;
    elements.photoCount.textContent = isAir
      ? `${photos.length} photos · AC-1: ${ac1Count} · AC-2: ${ac2Count}`
      : `${photos.length} photos selected`;
    elements.previewGrid.innerHTML = "";

    if (photos.length === 0) {
      const emptyState = document.createElement("p");
      emptyState.className = "empty-state";
      emptyState.textContent = "No photos selected.";
      elements.previewGrid.append(emptyState);
      return;
    }

    const orderedPhotos = isAir
      ? ["ac1", "ac2"].flatMap((section) => photos.filter((photo) => photo.section === section))
      : photos;
    let lastSection = "";
    if (isAir && ac1Count === 0) {
      const emptyAc1 = document.createElement("p");
      emptyAc1.className = "section-summary";
      emptyAc1.textContent = "AC-1MF-01 · 0 photos · 4 per page";
      elements.previewGrid.append(emptyAc1);
    }

    orderedPhotos.forEach((photo) => {
      const index = photos.indexOf(photo);
      if (isAir && photo.section !== lastSection) {
        const heading = document.createElement("p");
        heading.className = "section-summary";
        const count = photos.filter((item) => item.section === photo.section).length;
        heading.textContent = `${photo.section === "ac1" ? "AC-1MF-01" : "AC-2MF-01"} · ${count} photo${count === 1 ? "" : "s"} · 4 per page`;
        elements.previewGrid.append(heading);
        lastSection = photo.section;
      }

      const card = document.createElement("article");
      card.className = "photo-card";
      const image = document.createElement("img");
      image.src = photo.previewUrl;
      image.alt = `Selected photo ${index + 1}`;
      const body = document.createElement("div");
      body.className = "photo-body";
      const title = document.createElement("strong");
      title.textContent = isAir
        ? `${photo.section === "ac1" ? "AC-1MF-01" : "AC-2MF-01"} photo`
        : `Photo ${index + 1}`;
      const filename = document.createElement("p");
      filename.textContent = photo.file.name;
      filename.style.wordBreak = "break-word";

      if (isAir) {
        const sectionLabel = document.createElement("label");
        sectionLabel.className = "air-section-control";
        sectionLabel.textContent = "Report section";
        const sectionSelect = document.createElement("select");
        sectionSelect.innerHTML = '<option value="ac1">AC-1MF-01</option><option value="ac2">AC-2MF-01</option>';
        sectionSelect.value = photo.section;
        sectionSelect.addEventListener("change", (event) => {
          photo.section = event.target.value;
          renderPhotos();
        });
        sectionLabel.append(sectionSelect);
        body.append(sectionLabel);
      }

      const captionInput = document.createElement("input");
      captionInput.type = "text";
      captionInput.placeholder = "Photo caption";
      captionInput.value = photo.caption;
      captionInput.addEventListener("input", (event) => { photo.caption = event.target.value; });
      const controls = document.createElement("div");
      controls.className = "photo-controls";
      const sectionPhotos = isAir ? photos.filter((item) => item.section === photo.section) : photos;
      const sectionIndex = sectionPhotos.indexOf(photo);
      const moveEarlier = () => movePhotoWithinList(photo, -1, isAir);
      const moveLater = () => movePhotoWithinList(photo, 1, isAir);
      const moveLeftButton = makeButton("←", "Move photo earlier", moveEarlier);
      moveLeftButton.disabled = sectionIndex === 0;
      const moveRightButton = makeButton("→", "Move photo later", moveLater);
      moveRightButton.disabled = sectionIndex === sectionPhotos.length - 1;
      const removeButton = makeButton("Remove", "Remove photo", () => removePhoto(index), "danger");
      controls.append(moveLeftButton, moveRightButton, removeButton);
      body.append(title, filename, captionInput, controls);
      card.append(image, body);
      elements.previewGrid.append(card);
    });

    if (isAir && ac2Count === 0) {
      const emptyAc2 = document.createElement("p");
      emptyAc2.className = "section-summary";
      emptyAc2.textContent = "AC-2MF-01 · 0 photos · 4 per page";
      elements.previewGrid.append(emptyAc2);
    }
  }

  function movePhotoWithinList(photo, direction, sectionOnly) {
    const list = sectionOnly ? photos.filter((item) => item.section === photo.section) : photos;
    const position = list.indexOf(photo);
    const target = list[position + direction];
    if (!target) return;
    const index = photos.indexOf(photo);
    const targetIndex = photos.indexOf(target);
    [photos[index], photos[targetIndex]] = [photos[targetIndex], photos[index]];
    renderPhotos();
    setStatus("Photo order updated.");
  }

  function makeButton(text, ariaLabel, clickHandler, extraClass = "") {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `small ${extraClass}`.trim();
    button.textContent = text;
    button.setAttribute("aria-label", ariaLabel);
    button.addEventListener("click", clickHandler);
    return button;
  }

  async function generateReport() {
    const mode = elements.reportMode.value;
    const templateFile = elements.templateInput.files[0];
    const serviceDates = getServiceDates();
    const ngt1Pairs = getNgt1DatePairs();
    const location = elements.locationInput.value.trim();
    const supportingPhotos = elements.supportingPhotosInput.value.trim();
    const fitOnePage = mode !== "air" && elements.fitOnePageMode.checked;
    const sixPhotosPerPage = mode !== "air" && elements.sixPhotosPerPageMode.checked;
    const fourPhotosPerPage = mode === "air" || elements.fourPhotosPerPageMode.checked;

    if (!templateFile) return setStatus("Select the Word template first.", true);
    if (!/\.docx$/i.test(templateFile.name)) return setStatus("The template must be a .docx file.", true);
    if (photos.length === 0) return setStatus("Select at least one photo.", true);
    if (typeof JSZip === "undefined") return setStatus("JSZip is unavailable.", true);

    let primaryDate = "";
    let formattedServiceDate = "";
    if (mode === "standard") {
      primaryDate = serviceDates[0] || "";
      if (!primaryDate) return setStatus("Enter at least one service date.", true);
      if (!location) return setStatus("Enter a location.", true);
      formattedServiceDate = serviceDates.map(formatNumericDate).join(" ~ ");
    } else if (mode === "ngt1") {
      const completedPairs = ngt1Pairs.filter((pair) => Object.values(pair).some(Boolean));
      if (completedPairs.length === 0) return setStatus("Enter at least one arrival and departure date/time pair.", true);
      if (completedPairs.some((pair) => Object.values(pair).some((value) => !value))) {
        return setStatus("Complete every arrival and departure date and time.", true);
      }
      primaryDate = completedPairs[0].arrivalDate;
      if (!location) return setStatus("Enter a location.", true);
      formattedServiceDate = completedPairs.map((pair) =>
        `Arrival: ${formatNumericDate(pair.arrivalDate)} ${pair.arrivalTime} · Departure: ${formatNumericDate(pair.departureDate)} ${pair.departureTime}`
      ).join(" | ");
    } else {
      primaryDate = elements.airServiceDate.value;
      const serviceTime = elements.airServiceTime.value;
      if (!primaryDate) return setStatus("Select the 06 Air Compressor service date.", true);
      if (!serviceTime) return setStatus("Select the 06 Air Compressor service time.", true);
      const ac1Count = photos.filter((photo) => photo.section === "ac1").length;
      const ac2Count = photos.filter((photo) => photo.section === "ac2").length;
      if (!ac1Count || !ac2Count) return setStatus("Assign at least one photo to each compressor section.", true);
      formattedServiceDate = `${formatNumericDate(primaryDate)} ${serviceTime}`;
    }

    if (fitOnePage && photos.length > 30) {
      return setStatus("Single-page mode supports up to 30 photos.", true);
    }

    elements.generateButton.disabled = true;
    try {
      setStatus(`Preparing ${photos.length} photos...`);
      const zip = await JSZip.loadAsync(await templateFile.arrayBuffer());
      const documentPath = "word/document.xml";
      const relationshipsPath = "word/_rels/document.xml.rels";
      const contentTypesPath = "[Content_Types].xml";
      const documentFile = zip.file(documentPath);
      const relationshipsFile = zip.file(relationshipsPath);
      const contentTypesFile = zip.file(contentTypesPath);
      if (!documentFile || !relationshipsFile || !contentTypesFile) throw new Error("The selected file is not a valid Word template.");

      let documentXml = await documentFile.async("string");
      let relationshipsXml = await relationshipsFile.async("string");
      let contentTypesXml = await contentTypesFile.async("string");
      documentXml = replaceTextPlaceholder(documentXml, "{{SERVICE_DATE}}", formattedServiceDate);
      if (mode !== "air") {
        documentXml = replaceTextPlaceholder(documentXml, "{{LOCATION}}", location);
        documentXml = replaceTextPlaceholder(documentXml, "{{SUPPORTING_PHOTOS}}", supportingPhotos);
      }

      const imageRecords = [];
      for (let index = 0; index < photos.length; index += 1) {
        setStatus(`Processing photo ${index + 1} of ${photos.length}...`);
        const processedImage = await normalizeImage(photos[index].file, 1800, 1400);
        const mediaName = `photo_${index + 1}.jpg`;
        const relationshipId = findAvailableRelationshipId(relationshipsXml, index);
        zip.file(`word/media/${mediaName}`, processedImage.bytes);
        relationshipsXml = addImageRelationship(relationshipsXml, relationshipId, mediaName);
        imageRecords.push({
          relationshipId,
          width: processedImage.width,
          height: processedImage.height,
          caption: photos[index].caption.trim(),
          section: photos[index].section
        });
      }

      contentTypesXml = ensureJpegContentType(contentTypesXml);
      if (mode === "air") {
        const ac1Records = imageRecords.filter((record) => record.section === "ac1");
        const ac2Records = imageRecords.filter((record) => record.section === "ac2");
        documentXml = replaceBlockPlaceholder(documentXml, "{{PHOTO_TABLE}}",
          createAirSectionPages(ac1Records, formattedServiceDate, "AC-1MF-01", 0));
        documentXml = replaceBlockPlaceholder(documentXml, "{{PHOTO_TABLE}}",
          createAirSectionPages(ac2Records, formattedServiceDate, "AC-2MF-01", ac1Records.length));
      } else {
        const generatedPhotoXml = createPhotoContentXml(
          imageRecords, formattedServiceDate, location, fitOnePage,
          sixPhotosPerPage, fourPhotosPerPage, supportingPhotos
        );
        documentXml = replaceBlockPlaceholder(documentXml, "{{PHOTO_TABLE}}", generatedPhotoXml);
      }

      if (documentXml.includes("{{PHOTO_TABLE}}") || documentXml.includes("{{SERVICE_DATE}}")) {
        throw new Error("The template still contains unresolved placeholders.");
      }
      zip.file(documentPath, documentXml);
      zip.file(relationshipsPath, relationshipsXml);
      zip.file(contentTypesPath, contentTypesXml);
      setStatus("Creating Word document...");
      const outputBlob = await zip.generateAsync({
        type: "blob",
        mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      });

      let filename;
      if (mode === "air") {
        filename = `06_Air_Compressor_${primaryDate}_${elements.airServiceTime.value.replace(":", "")}.docx`;
      } else {
        filename = `${safeFilename(location)}_${primaryDate}.docx`;
      }
      downloadBlob(outputBlob, filename);
      setStatus(`Report generated: ${filename}`);
    } catch (error) {
      console.error("Generation error:", error);
      setStatus(`Report generation failed: ${error.message}`, true);
    } finally {
      elements.generateButton.disabled = false;
    }
  }

  function parseWordXml(xml) {
    const documentNode = new DOMParser().parseFromString(xml, "application/xml");
    if (documentNode.getElementsByTagName("parsererror").length > 0) {
      throw new Error("Word 文件的 XML 格式無效。");
    }
    return documentNode;
  }

  function findParagraphContaining(documentNode, placeholder) {
    const wordNamespace = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const paragraphs = Array.from(documentNode.getElementsByTagNameNS(wordNamespace, "p"));
    return paragraphs.find((paragraph) => paragraph.textContent.includes(placeholder));
  }

  // Supports placeholders split into several Word runs.
  // Replaces every occurrence, including placeholders split across Word runs.
  function replaceTextPlaceholder(xml, placeholder, replacement) {
    const documentNode = parseWordXml(xml);
    const wordNamespace =
      "http://schemas.openxmlformats.org/wordprocessingml/2006/main";
    const paragraphs = Array.from(
      documentNode.getElementsByTagNameNS(wordNamespace, "p")
    );

    let replacementCount = 0;

    paragraphs.forEach((paragraph) => {
      const textNodes = Array.from(
        paragraph.getElementsByTagNameNS(wordNamespace, "t")
      );
      if (textNodes.length === 0) return;

      const combinedText = textNodes
        .map((node) => node.textContent)
        .join("");
      if (!combinedText.includes(placeholder)) return;

      const occurrences = combinedText.split(placeholder).length - 1;
      const replacedText = combinedText.split(placeholder).join(replacement);

      textNodes[0].textContent = replacedText;
      textNodes.slice(1).forEach((node) => {
        node.textContent = "";
      });
      replacementCount += occurrences;
    });

    if (replacementCount === 0) {
      throw new Error(`Word 範本缺少 ${placeholder}。`);
    }

    console.log(`${placeholder}: replaced ${replacementCount} occurrence(s).`);
    return new XMLSerializer().serializeToString(documentNode);
  }

  function replaceBlockPlaceholder(xml, placeholder, generatedXml) {
    const parser = new DOMParser();
    const documentNode = parseWordXml(xml);
    const placeholderParagraph = findParagraphContaining(documentNode, placeholder);
    if (!placeholderParagraph || !placeholderParagraph.parentNode) {
      throw new Error(`Word 範本缺少 ${placeholder}。`);
    }

    const fragmentDocument = parser.parseFromString(
      `<root
        xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
        xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
        xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"
        xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
        xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"
      >${generatedXml}</root>`,
      "application/xml"
    );

    if (fragmentDocument.getElementsByTagName("parsererror").length > 0) {
      console.error(new XMLSerializer().serializeToString(fragmentDocument));
      throw new Error("產生的相片 XML 格式無效。");
    }

    const generatedElements = Array.from(fragmentDocument.documentElement.children);
    if (generatedElements.length === 0) throw new Error("未能產生相片版面。");

    const parent = placeholderParagraph.parentNode;
    generatedElements.forEach((element) => {
      parent.insertBefore(documentNode.importNode(element, true), placeholderParagraph);
    });
    parent.removeChild(placeholderParagraph);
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
    if (!context) throw new Error("無法使用圖片處理 Canvas。");
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(
        (result) => result ? resolve(result) : reject(new Error(`無法處理 ${file.name}。`)),
        "image/jpeg",
        0.86
      );
    });
    return { bytes: await blob.arrayBuffer(), width, height };
  }

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      const url = URL.createObjectURL(file);
      image.onload = () => {
        URL.revokeObjectURL(url);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error(`無法讀取 ${file.name}。`));
      };
      image.src = url;
    });
  }

  function createPhotoContentXml(imageRecords, serviceDate, location, fitOnePage, sixPhotosPerPage, fourPhotosPerPage, supportingPhotos) {
    if (fitOnePage) return createFitOnePageTable(imageRecords);
    if (sixPhotosPerPage) return createSixPhotoPages(imageRecords, serviceDate, location, supportingPhotos);
    if (fourPhotosPerPage) return createFourPhotoPages(imageRecords, serviceDate, location, supportingPhotos);
    return createStandardPhotoPages(imageRecords, serviceDate, location, supportingPhotos);
  }

  function createAirSectionPages(imageRecords, serviceDate, sectionName, numberingOffset) {
    const fragments = [];
    for (let start = 0; start < imageRecords.length; start += 4) {
      if (start > 0) {
        fragments.push(createPageBreakXml());
        fragments.push(createAirPageHeaderXml(serviceDate, sectionName));
      }
      fragments.push(createStandardTable(imageRecords.slice(start, start + 4), 2, numberingOffset + start));
    }
    return fragments.join("");
  }

  function createAirPageHeaderXml(serviceDate, sectionName) {
    return `
      <w:p><w:pPr><w:spacing w:before="0" w:after="60"/></w:pPr>
        <w:r><w:rPr><w:b/><w:sz w:val="24"/></w:rPr><w:t>${escapeXml(`06 Air Compressor · ${sectionName}`)}</w:t></w:r>
      </w:p>
      <w:p><w:pPr><w:spacing w:before="0" w:after="200"/></w:pPr>
        <w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:t>${escapeXml(`Service date and time: ${serviceDate}`)}</w:t></w:r>
      </w:p>`;
  }

  function createFourPhotoPages(imageRecords, serviceDate, location, supportingPhotos) {
    const fragments = [];
    for (let start = 0; start < imageRecords.length; start += 4) {
      if (start > 0) {
        fragments.push(createPageBreakXml());
        fragments.push(createPhotoPageHeaderXml(serviceDate, location, supportingPhotos));
      }
      fragments.push(createStandardTable(imageRecords.slice(start, start + 4), 2, start));
    }
    return fragments.join("");
  }

  function createSixPhotoPages(imageRecords, serviceDate, location, supportingPhotos) {
    const fragments = [];
    for (let start = 0; start < imageRecords.length; start += 6) {
      if (start > 0) {
        fragments.push(createPageBreakXml());
        fragments.push(createPhotoPageHeaderXml(serviceDate, location, supportingPhotos));
      }
      fragments.push(createStandardTable(imageRecords.slice(start, start + 6), 2, start));
    }
    return fragments.join("");
  }

  function createStandardPhotoPages(imageRecords, serviceDate, location, supportingPhotos) {
    if (imageRecords.length <= 8) return createStandardTable(imageRecords, 2, 0);

    const fragments = [];
    for (let start = 0; start < imageRecords.length; start += 9) {
      if (start > 0) {
        fragments.push(createPageBreakXml());
        fragments.push(createPhotoPageHeaderXml(serviceDate, location, supportingPhotos));
      }
      fragments.push(createStandardTable(imageRecords.slice(start, start + 9), 3, start));
    }
    return fragments.join("");
  }

  function createPageBreakXml() {
    return `<w:p><w:r><w:br w:type="page"/></w:r></w:p>`;
  }

  function createPhotoPageHeaderXml(serviceDate, location, supportingPhotos) {
    return `
      <w:p><w:pPr><w:spacing w:before="0" w:after="60"/></w:pPr>
        <w:r><w:rPr><w:b/><w:sz w:val="24"/></w:rPr><w:t>${escapeXml(`Supporting Photos: ${supportingPhotos || ""}`)}</w:t></w:r>
      </w:p>
      <w:p><w:pPr><w:spacing w:before="0" w:after="20"/></w:pPr>
        <w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:t>${escapeXml(`Service Date: ${serviceDate}`)}</w:t></w:r>
      </w:p>
      <w:p><w:pPr><w:spacing w:before="0" w:after="240"/></w:pPr>
        <w:r><w:rPr><w:sz w:val="20"/></w:rPr><w:t>${escapeXml(`Location: ${location}`)}</w:t></w:r>
      </w:p>`;
  }

  function createStandardTable(imageRecords, columns, startingIndex) {
    const tableWidth = 8600;
    const cellWidth = Math.floor(tableWidth / columns);
    const rows = [];

    for (let index = 0; index < imageRecords.length; index += columns) {
      const cells = [];
      for (let column = 0; column < columns; column += 1) {
        const localIndex = index + column;
        const photo = imageRecords[localIndex];
        cells.push(photo ? createPhotoCellXml({
          imageRecord: photo,
          imageNumber: startingIndex + localIndex + 1,
          cellWidth,
          maximumWidthEmu: columns === 3 ? 1630000 : 2550000,
          maximumHeightEmu: columns === 3 ? 1510000 : 2150000,
          captionFontSize: columns === 3 ? 16 : 18
        }) : createEmptyCellXml(cellWidth));
      }
      rows.push(`<w:tr><w:trPr><w:cantSplit/></w:trPr>${cells.join("")}</w:tr>`);
    }
    return createTableXml({ tableWidth, columns, cellWidth, rows });
  }

  function calculateFitLayout(photoCount) {
    const tableWidth = 8600;
    const availableHeight = 7600;
    const maximumColumns = Math.min(photoCount, 6);
    let bestLayout = null;

    for (let columns = 1; columns <= maximumColumns; columns += 1) {
      const rows = Math.ceil(photoCount / columns);
      const cellWidth = Math.floor(tableWidth / columns);
      const rowHeight = Math.floor(availableHeight / rows);
      const usableWidth = cellWidth - 220;
      const usableHeight = rowHeight - 450;
      if (usableWidth <= 0 || usableHeight <= 0) continue;

      const photoHeight = Math.min(usableHeight, usableWidth * 0.75);
      const photoWidth = Math.min(usableWidth, photoHeight / 0.75);
      const score = photoWidth * photoHeight;
      if (!bestLayout || score > bestLayout.score) {
        bestLayout = { columns, rows, cellWidth, rowHeight, photoWidth, photoHeight, score };
      }
    }
    if (!bestLayout) throw new Error("無法計算適合單頁顯示的版面配置。");
    return bestLayout;
  }

  function createFitOnePageTable(imageRecords) {
    const tableWidth = 8600;
    const layout = calculateFitLayout(imageRecords.length);
    const { columns, cellWidth, rowHeight, photoWidth, photoHeight } = layout;
    const maximumWidthEmu = Math.max(100000, Math.floor(photoWidth * 635));
    const maximumHeightEmu = Math.max(100000, Math.floor(photoHeight * 635));
    const captionFontSize = columns === 3 ? 16 : columns === 4 ? 14 : columns >= 5 ? 12 : 18;
    const rows = [];

    for (let index = 0; index < imageRecords.length; index += columns) {
      const cells = [];
      for (let column = 0; column < columns; column += 1) {
        const photoIndex = index + column;
        const photo = imageRecords[photoIndex];
        cells.push(photo ? createPhotoCellXml({
          imageRecord: photo,
          imageNumber: photoIndex + 1,
          cellWidth,
          maximumWidthEmu,
          maximumHeightEmu,
          captionFontSize
        }) : createEmptyCellXml(cellWidth));
      }
      rows.push(`<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${rowHeight}" w:hRule="exact"/></w:trPr>${cells.join("")}</w:tr>`);
    }
    return createTableXml({ tableWidth, columns, cellWidth, rows });
  }

  function createTableXml({ tableWidth, columns, cellWidth, rows }) {
    const gridColumns = Array.from({ length: columns }, () => `<w:gridCol w:w="${cellWidth}"/>`).join("");
    return `
      <w:tbl>
        <w:tblPr>
          <w:tblW w:w="${tableWidth}" w:type="dxa"/>
          <w:tblLayout w:type="fixed"/><w:jc w:val="center"/><w:tblInd w:w="0" w:type="dxa"/>
          <w:tblCellMar>
            <w:top w:w="40" w:type="dxa"/><w:left w:w="50" w:type="dxa"/>
            <w:bottom w:w="40" w:type="dxa"/><w:right w:w="50" w:type="dxa"/>
          </w:tblCellMar>
          <w:tblBorders>
            <w:top w:val="single" w:sz="4" w:color="B7C4CE"/>
            <w:left w:val="single" w:sz="4" w:color="B7C4CE"/>
            <w:bottom w:val="single" w:sz="4" w:color="B7C4CE"/>
            <w:right w:val="single" w:sz="4" w:color="B7C4CE"/>
            <w:insideH w:val="single" w:sz="4" w:color="B7C4CE"/>
            <w:insideV w:val="single" w:sz="4" w:color="B7C4CE"/>
          </w:tblBorders>
        </w:tblPr>
        <w:tblGrid>${gridColumns}</w:tblGrid>
        ${rows.join("")}
      </w:tbl>`;
  }

  function createPhotoCellXml({
    imageRecord,
    imageNumber,
    cellWidth,
    maximumWidthEmu,
    maximumHeightEmu,
    captionFontSize
  }) {
    const scale = Math.min(
      maximumWidthEmu / imageRecord.width,
      maximumHeightEmu / imageRecord.height
    );
    const cx = Math.max(1, Math.round(imageRecord.width * scale));
    const cy = Math.max(1, Math.round(imageRecord.height * scale));
    const drawingId = 1000 + imageNumber;
    const pictureId = 2000 + imageNumber;

    return `
      <w:tc>
        <w:tcPr><w:tcW w:w="${cellWidth}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr>
        <w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="10"/></w:pPr>
          <w:r><w:drawing>
            <wp:inline distT="0" distB="0" distL="0" distR="0">
              <wp:extent cx="${cx}" cy="${cy}"/>
              <wp:docPr id="${drawingId}" name="Photo ${imageNumber}"/>
              <wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>
              <a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">
                <pic:pic>
                  <pic:nvPicPr><pic:cNvPr id="${pictureId}" name="Photo ${imageNumber}"/><pic:cNvPicPr/></pic:nvPicPr>
                  <pic:blipFill><a:blip r:embed="${imageRecord.relationshipId}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>
                  <pic:spPr>
                    <a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm>
                    <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
                  </pic:spPr>
                </pic:pic>
              </a:graphicData></a:graphic>
            </wp:inline>
          </w:drawing></w:r>
        </w:p>
        <w:p><w:pPr><w:jc w:val="center"/><w:spacing w:before="0" w:after="0"/></w:pPr>
          <w:r><w:rPr><w:sz w:val="${captionFontSize}"/></w:rPr><w:t xml:space="preserve">${escapeXml(imageRecord.caption)}</w:t></w:r>
        </w:p>
      </w:tc>`;
  }

  function createEmptyCellXml(cellWidth) {
    return `<w:tc><w:tcPr><w:tcW w:w="${cellWidth}" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr><w:p/></w:tc>`;
  }

  function findAvailableRelationshipId(relationshipsXml, offset) {
    let number = 5000 + offset;
    while (relationshipsXml.includes(`Id="rId${number}"`)) number += 1;
    return `rId${number}`;
  }

  function addImageRelationship(relationshipsXml, relationshipId, mediaName) {
    if (!relationshipsXml.includes("</Relationships>")) {
      throw new Error("Word relationships 檔案格式無效。");
    }
    const relationship = `<Relationship Id="${relationshipId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${mediaName}"/>`;
    return relationshipsXml.replace("</Relationships>", `${relationship}</Relationships>`);
  }

  function ensureJpegContentType(contentTypesXml) {
    if (/<Default[^>]+Extension=["'](?:jpg|jpeg)["'][^>]*\/>/i.test(contentTypesXml)) {
      return contentTypesXml;
    }
    if (!contentTypesXml.includes("</Types>")) {
      throw new Error("Word content-types 檔案格式無效。");
    }
    return contentTypesXml.replace(
      "</Types>",
      '<Default Extension="jpg" ContentType="image/jpeg"/></Types>'
    );
  }

  function formatNumericDate(value) {
    const [year, month, day] = String(value).split("-").map(Number);
    const date = new Date(year, month - 1, day);
    if (!year || !month || !day || Number.isNaN(date.getTime())) throw new Error("Invalid service date.");
    return `${day}/${month}/${String(year).slice(-2)}`;
  }

  function formatDate(value) {
    return formatNumericDate(value);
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
    return cleaned || "Location";
  }

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function setStatus(message, isError = false) {
    elements.status.textContent = message;
    elements.status.style.color = isError ? "#a83232" : "#1f6f43";
  }
}
