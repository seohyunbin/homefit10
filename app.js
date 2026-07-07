const STORAGE_KEYS = {
  selectedDate: "homefit_selected_date_v3",
  customVideos: "homefit_custom_videos_v1",
  headerPhotos: "homefit_header_photos_v1",
};

const SLOT_CONFIG = [
  { key: "morning", label: "morning", listId: "morningList" },
  { key: "faceMorning", label: "face", listId: "faceMorningList" },
  { key: "night", label: "night", listId: "nightList" },
  { key: "faceNight", label: "face", listId: "faceNightList" },
];

const DEFAULT_VIDEOS = {
  morning: [],
  faceMorning: [],
  night: [],
  faceNight: [],
};

const els = {
  weekBar: document.getElementById("weekBar"),
  selectedDateText: document.getElementById("selectedDateText"),
  routineGrid: document.getElementById("routineGrid"),
  videoModal: document.getElementById("videoModal"),
  modalBackdrop: document.getElementById("modalBackdrop"),
  closeModal: document.getElementById("closeModal"),
  cancelModal: document.getElementById("cancelModal"),
  videoForm: document.getElementById("videoForm"),
  videoModalTitle: document.getElementById("videoModalTitle"),
  videoSubmitButton: document.querySelector("#videoForm .primary-btn"),
  calendarModal: document.getElementById("calendarModal"),
  closeCalendarModal: document.getElementById("closeCalendarModal"),
  calendarPrevMonth: document.getElementById("calendarPrevMonth"),
  calendarNextMonth: document.getElementById("calendarNextMonth"),
  calendarGrid: document.getElementById("calendarGrid"),
  calendarMonthLabel: document.getElementById("calendarMonthLabel"),
  calendarModalSubtitle: document.getElementById("calendarModalSubtitle"),
  cropModal: document.getElementById("cropModal"),
  cropFrame: document.getElementById("cropFrame"),
  cropImage: document.getElementById("cropImage"),
  cropZoom: document.getElementById("cropZoom"),
  closeCropModal: document.getElementById("closeCropModal"),
  cancelCropModal: document.getElementById("cancelCropModal"),
  saveCropModal: document.getElementById("saveCropModal"),
  videoStartDateInput: document.querySelector("#videoForm input[name='startDate']"),
  videoEndDateInput: document.querySelector("#videoForm input[name='endDate']"),
  videoModalSlot: document.getElementById("videoModalSlot"),
  videoTemplate: document.getElementById("videoTemplate"),
  slotButtons: Array.from(document.querySelectorAll(".slot-add")),
  headerPhotoButtons: Array.from(document.querySelectorAll(".header-photo")),
  weekdayPicker: document.getElementById("weekdayPicker"),
  headerPhotoInputs: [
    document.getElementById("headerPhotoInput0"),
    document.getElementById("headerPhotoInput1"),
    document.getElementById("headerPhotoInput2"),
  ],
  headerPhotoPreviews: [
    document.getElementById("headerPhotoPreview0"),
    document.getElementById("headerPhotoPreview1"),
    document.getElementById("headerPhotoPreview2"),
  ],
  headerPhotoPlaceholders: [
    document.getElementById("headerPhotoPlaceholder0"),
    document.getElementById("headerPhotoPlaceholder1"),
    document.getElementById("headerPhotoPlaceholder2"),
  ],
  videoLists: {
    morning: document.getElementById("morningList"),
    faceMorning: document.getElementById("faceMorningList"),
    night: document.getElementById("nightList"),
    faceNight: document.getElementById("faceNightList"),
  },
};

const state = {
  today: startOfDay(new Date()),
  selectedDate: loadSelectedDate() ?? startOfDay(new Date()),
  customVideos: loadCustomVideos(),
  headerPhotos: loadHeaderPhotos(),
  activeSlot: "morning",
  drag: null,
  crop: null,
  editingVideo: null,
  videoModalMode: "add",
  calendarMonth: startOfMonth(loadSelectedDate() ?? startOfDay(new Date())),
};

let clockTimer = null;

init();

function init() {
  bindEvents();
  renderAll();
  updateClock();
  clockTimer = window.setInterval(updateClock, 30000);
  registerServiceWorker();
}

function bindEvents() {
  els.slotButtons.forEach((button) => {
    button.addEventListener("click", () => {
      openModal(button.dataset.slot);
    });
  });

  els.headerPhotoButtons.forEach((button, index) => {
    button.addEventListener("click", () => els.headerPhotoInputs[index]?.click());
  });

  els.headerPhotoInputs.forEach((input, index) => {
    input.addEventListener("change", (event) => handleHeaderPhotoChange(event, index));
  });

  els.closeCalendarModal.addEventListener("click", closeCalendarModal);
  els.calendarPrevMonth.addEventListener("click", () => changeCalendarMonth(-1));
  els.calendarNextMonth.addEventListener("click", () => changeCalendarMonth(1));

  els.closeCropModal.addEventListener("click", closeCropModal);
  els.cancelCropModal.addEventListener("click", closeCropModal);
  els.saveCropModal.addEventListener("click", saveCropModal);
  els.cropZoom.addEventListener("input", handleCropZoomChange);
  els.cropFrame.addEventListener("pointerdown", handleCropPointerDown);

  els.closeModal.addEventListener("click", closeModal);
  els.cancelModal.addEventListener("click", closeModal);
  els.modalBackdrop.addEventListener("click", () => {
    if (!els.calendarModal.hidden) {
      closeCalendarModal();
      return;
    }
    if (!els.cropModal.hidden) {
      closeCropModal();
      return;
    }
    closeModal();
  });

  els.videoForm.addEventListener("submit", handleVideoFormSubmit);
  els.weekdayPicker.addEventListener("click", handleWeekdayPickerClick);
  els.videoLists.morning.addEventListener("dragover", handleListDragOver);
  els.videoLists.faceMorning.addEventListener("dragover", handleListDragOver);
  els.videoLists.night.addEventListener("dragover", handleListDragOver);
  els.videoLists.faceNight.addEventListener("dragover", handleListDragOver);
  els.videoLists.morning.addEventListener("drop", handleListDrop);
  els.videoLists.faceMorning.addEventListener("drop", handleListDrop);
  els.videoLists.night.addEventListener("drop", handleListDrop);
  els.videoLists.faceNight.addEventListener("drop", handleListDrop);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !els.videoModal.hidden) {
      closeModal();
    } else if (event.key === "Escape" && !els.calendarModal.hidden) {
      closeCalendarModal();
    } else if (event.key === "Escape" && !els.cropModal.hidden) {
      closeCropModal();
    }
  });
}

function renderAll() {
  renderWeekBar();
  renderTopSummary();
  renderHeaderPhotos();
  renderSlotLists();
}

function renderWeekBar() {
  els.weekBar.innerHTML = "";
  const start = startOfWeek(state.selectedDate);

  for (let index = 0; index < 7; index += 1) {
    const date = addDays(start, index);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "week-day";
    button.setAttribute("aria-label", formatLongDate(date));

    if (isSameDay(date, state.selectedDate)) button.classList.add("selected");
    if (isSameDay(date, state.today)) button.classList.add("today");

    button.addEventListener("click", () => {
      state.selectedDate = startOfDay(date);
      saveSelectedDate(state.selectedDate);
      renderAll();
    });

    const label = document.createElement("span");
    label.className = "week-day-name";
    label.textContent = formatWeekdayShort(date);

    const number = document.createElement("strong");
    number.className = "week-day-number";
    number.textContent = String(date.getDate());

    button.append(label, number);
    els.weekBar.appendChild(button);
  }

  const calendarButton = document.createElement("button");
  calendarButton.type = "button";
  calendarButton.className = "week-calendar-toggle";
  calendarButton.setAttribute("aria-label", "Open calendar");
  calendarButton.innerHTML = `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="5" width="18" height="16" rx="4" fill="none" stroke="currentColor" stroke-width="1.8" />
      <path d="M7 3v4M17 3v4M3 9h18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
    </svg>
  `;
  calendarButton.addEventListener("click", openCalendarModal);
  els.weekBar.appendChild(calendarButton);
}

function renderTopSummary() {
  els.selectedDateText.textContent = formatSelectedDate(state.selectedDate);
}

function openCalendarModal() {
  state.calendarMonth = startOfMonth(state.selectedDate);
  renderCalendarModal();
  els.calendarModal.hidden = false;
  els.modalBackdrop.hidden = false;
}

function closeCalendarModal() {
  els.calendarModal.hidden = true;
  if (!els.videoModal.hidden || !els.cropModal.hidden) {
    els.modalBackdrop.hidden = false;
  } else {
    els.modalBackdrop.hidden = true;
  }
}

function changeCalendarMonth(delta) {
  state.calendarMonth = addMonths(state.calendarMonth, delta);
  renderCalendarModal();
}

function renderCalendarModal() {
  const monthStart = startOfMonth(state.calendarMonth);
  const gridStart = startOfWeek(monthStart);
  const gridEnd = addDays(startOfWeek(endOfMonth(monthStart)), 6);
  const monthLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(monthStart);

  els.calendarMonthLabel.textContent = monthLabel;
  els.calendarModalSubtitle.textContent = formatLongDate(state.selectedDate);
  els.calendarGrid.innerHTML = "";

  const cursor = new Date(gridStart);
  while (cursor <= gridEnd) {
    const date = startOfDay(cursor);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-day";
    button.dataset.date = formatDateKey(date);
    button.textContent = String(date.getDate());

    if (date.getMonth() !== monthStart.getMonth()) button.classList.add("outside");
    if (isSameDay(date, state.selectedDate)) button.classList.add("selected");
    if (isSameDay(date, state.today)) button.classList.add("today");

    button.addEventListener("click", () => {
      state.selectedDate = startOfDay(date);
      saveSelectedDate(state.selectedDate);
      state.calendarMonth = startOfMonth(state.selectedDate);
      closeCalendarModal();
      renderAll();
    });

    els.calendarGrid.appendChild(button);
    cursor.setDate(cursor.getDate() + 1);
  }
}

function renderSlotLists() {
  SLOT_CONFIG.forEach((slot) => {
    const container = els.videoLists[slot.key];
    const videos = getVideosForDate(state.selectedDate, slot.key);

    container.innerHTML = "";

    if (!videos.length) {
      const empty = document.createElement("li");
      empty.className = "empty-state";
      empty.textContent = "Tap + to add a video.";
      container.appendChild(empty);
      return;
    }

    videos.forEach((video) => {
      const node = els.videoTemplate.content.cloneNode(true);
      const item = node.querySelector(".video-card");
      const main = node.querySelector(".video-main");
      const handle = node.querySelector(".video-handle");
      const edit = node.querySelector(".video-edit");
      const title = node.querySelector(".video-title");
      const note = node.querySelector(".video-note");
      const thumb = node.querySelector(".video-thumb");

      title.textContent = video.title;
      note.textContent = video.memo?.trim() || " ";
      thumb.src = resolveThumbnailUrl(video.url);
      thumb.alt = video.title || "Workout thumbnail";

      main.addEventListener("click", () => {
        window.open(resolveVideoUrl(video), "_blank", "noopener,noreferrer");
      });

      handle.addEventListener("click", (event) => event.stopPropagation());
      edit.addEventListener("click", (event) => {
        event.stopPropagation();
        openEditModal(state.selectedDate, slot.key, video);
      });

      item.draggable = video.source === "custom";
      item.classList.toggle("is-custom", video.source === "custom");
      if (video.source === "custom") {
        item.addEventListener("dragstart", (event) => handleDragStart(event, state.selectedDate, slot.key, video.id));
        item.addEventListener("dragend", handleDragEnd);
        item.addEventListener("dragover", handleCardDragOver);
        item.addEventListener("drop", (event) => handleCardDrop(event, state.selectedDate, slot.key, video.id));
      } else {
        handle.hidden = true;
        edit.hidden = true;
      }

      item.dataset.source = video.source;
      item.dataset.slot = slot.key;
      item.dataset.videoId = video.id;
      container.appendChild(node);
    });
  });
}

function getVideosForDate(date, slotKey) {
  const dateKey = formatDateKey(date);
  const custom = state.customVideos[dateKey]?.[slotKey] ?? [];
  return [...DEFAULT_VIDEOS[slotKey], ...custom];
}

function openModal(slotKey) {
  state.activeSlot = slotKey;
  state.videoModalMode = "add";
  state.editingVideo = null;
  els.videoModalTitle.textContent = "Add a new video";
  els.videoSubmitButton.textContent = "Save video";
  els.videoModalSlot.textContent = `${formatSlotLabel(slotKey)} / ${formatLongDate(state.selectedDate)}`;
  els.videoForm.reset();
  if (els.videoStartDateInput) {
    const selectedKey = formatDateKey(state.selectedDate);
    els.videoStartDateInput.value = selectedKey;
    els.videoEndDateInput.value = selectedKey;
  }
  setWeekdaySelection([state.selectedDate.getDay()]);
  els.videoModal.hidden = false;
  els.modalBackdrop.hidden = false;
  requestAnimationFrame(() => {
    const firstInput = els.videoForm.querySelector("input[name='title']");
    firstInput?.focus();
  });
}

function openEditModal(date, slotKey, video) {
  state.activeSlot = slotKey;
  state.videoModalMode = "edit";
  state.editingVideo = {
    dateKey: formatDateKey(date),
    slotKey,
    id: video.id,
    seriesId: video.seriesId || null,
  };
  els.videoModalTitle.textContent = "Edit video";
  els.videoSubmitButton.textContent = "Update video";
  els.videoModalSlot.textContent = `${formatSlotLabel(slotKey)} / ${formatLongDate(date)}`;
  els.videoForm.reset();
  if (els.videoStartDateInput) {
    els.videoStartDateInput.value = video.startDate || formatDateKey(date);
    els.videoEndDateInput.value = video.endDate || formatDateKey(date);
  }
  const weekdaySelection = Array.isArray(video.weekdays) && video.weekdays.length
    ? video.weekdays
    : [date.getDay()];
  setWeekdaySelection(weekdaySelection);
  const titleInput = els.videoForm.querySelector("input[name='title']");
  const urlInput = els.videoForm.querySelector("input[name='url']");
  const memoInput = els.videoForm.querySelector("textarea[name='memo']");
  if (titleInput) titleInput.value = video.title || "";
  if (urlInput) urlInput.value = video.url || "";
  if (memoInput) memoInput.value = video.memo || "";
  els.videoModal.hidden = false;
  els.modalBackdrop.hidden = false;
  requestAnimationFrame(() => {
    const firstInput = els.videoForm.querySelector("input[name='title']");
    firstInput?.focus();
  });
}

function closeModal() {
  els.videoModal.hidden = true;
  els.modalBackdrop.hidden = true;
  els.videoForm.reset();
  state.videoModalMode = "add";
  state.editingVideo = null;
  els.videoModalTitle.textContent = "Add a new video";
  els.videoSubmitButton.textContent = "Save video";
}

function handleVideoFormSubmit(event) {
  event.preventDefault();
  const formData = new FormData(els.videoForm);
  const startDateValue = String(formData.get("startDate") ?? "").trim();
  const endDateValue = String(formData.get("endDate") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const url = String(formData.get("url") ?? "").trim();
  const memo = String(formData.get("memo") ?? "").trim();
  const weekdays = getSelectedWeekdays();
  const activeWeekdays = weekdays.length ? weekdays : [state.selectedDate.getDay()];

  if (!startDateValue || !endDateValue || !title) return;

  const normalizedEndDateValue = compareDateKeys(endDateValue, startDateValue) < 0 ? startDateValue : endDateValue;
  const next = structuredCloneSafe(state.customVideos);

  if (state.videoModalMode === "edit" && state.editingVideo) {
    if (state.editingVideo.seriesId) {
      removeVideoSeries(next, state.editingVideo.seriesId);
    } else {
      removeSingleVideo(next, state.editingVideo.dateKey, state.editingVideo.slotKey, state.editingVideo.id);
    }
  }

  const seriesId = state.videoModalMode === "edit" && state.editingVideo?.seriesId
    ? state.editingVideo.seriesId
    : createId();

  for (const dateKey of expandDateRange(startDateValue, normalizedEndDateValue)) {
    const date = parseDateKey(dateKey);
    if (!activeWeekdays.includes(date.getDay())) continue;
    next[dateKey] ??= {};
    next[dateKey][state.activeSlot] ??= [];
    next[dateKey][state.activeSlot].push({
      id: createId(),
      seriesId,
      title,
      url,
      memo,
      source: "custom",
      startDate: startDateValue,
      endDate: normalizedEndDateValue,
      weekdays: activeWeekdays,
    });
  }

  state.customVideos = next;
  saveCustomVideos(next);
  closeModal();
  renderSlotLists();
}

async function handleHeaderPhotoChange(event, index) {
  const file = event.target.files?.[0];
  if (!file) return;
  event.target.value = "";
  try {
    await openHeaderPhotoCropper(file, index);
  } catch {
    // Ignore invalid image selections quietly.
  }
}

function handleDragStart(event, date, slotKey, videoId) {
  state.drag = {
    dateKey: formatDateKey(date),
    slotKey,
    videoId,
  };
  event.dataTransfer.effectAllowed = "move";
  event.dataTransfer.setData("text/plain", videoId);
  event.currentTarget.classList.add("dragging");
}

function handleDragEnd(event) {
  event.currentTarget.classList.remove("dragging");
  state.drag = null;
}

function handleListDragOver(event) {
  if (!state.drag) return;
  event.preventDefault();
}

function handleCardDragOver(event) {
  if (!state.drag) return;
  event.preventDefault();
}

function handleListDrop(event) {
  if (!state.drag) return;
  event.preventDefault();
  const slotKey = event.currentTarget.id.replace("List", "");
  moveVideoWithinList(state.drag.dateKey, state.drag.slotKey, state.drag.videoId, slotKey, null);
}

function handleCardDrop(event, date, slotKey, targetVideoId) {
  if (!state.drag) return;
  event.preventDefault();
  moveVideoWithinList(state.drag.dateKey, state.drag.slotKey, state.drag.videoId, slotKey, targetVideoId);
}

function moveVideoWithinList(dateKey, fromSlotKey, videoId, toSlotKey, targetVideoId) {
  const next = structuredCloneSafe(state.customVideos);
  next[dateKey] ??= {};
  next[dateKey][fromSlotKey] ??= [];
  next[dateKey][toSlotKey] ??= [];

  const sourceList = next[dateKey][fromSlotKey];
  const sourceIndex = sourceList.findIndex((video) => video.id === videoId);
  if (sourceIndex < 0) return;

  const [moved] = sourceList.splice(sourceIndex, 1);

  if (fromSlotKey === toSlotKey) {
    const sameList = next[dateKey][toSlotKey];
    if (!targetVideoId) {
      sameList.push(moved);
    } else if (targetVideoId !== videoId) {
      const targetIndex = sameList.findIndex((video) => video.id === targetVideoId);
      if (targetIndex >= 0) {
        sameList.splice(targetIndex, 0, moved);
      } else {
        sameList.push(moved);
      }
    } else {
      sameList.splice(sourceIndex, 0, moved);
    }
  } else {
    if (!sourceList.length) {
      delete next[dateKey][fromSlotKey];
    }

    const targetList = next[dateKey][toSlotKey];
    if (targetVideoId) {
      const targetIndex = targetList.findIndex((video) => video.id === targetVideoId);
      if (targetIndex >= 0) {
        targetList.splice(targetIndex, 0, moved);
      } else {
        targetList.push(moved);
      }
    } else {
      targetList.push(moved);
    }
  }

  state.customVideos = next;
  saveCustomVideos(next);
  renderSlotLists();
}

function handleWeekdayPickerClick(event) {
  const button = event.target.closest(".weekday-chip");
  if (!button) return;
  button.classList.toggle("selected");
}

function removeSingleVideo(data, dateKey, slotKey, videoId) {
  const slotList = data[dateKey]?.[slotKey];
  if (!slotList) return;
  data[dateKey][slotKey] = slotList.filter((video) => video.id !== videoId);
  if (!data[dateKey][slotKey].length) delete data[dateKey][slotKey];
  if (!Object.keys(data[dateKey]).length) delete data[dateKey];
}

function removeVideoSeries(data, seriesId) {
  Object.keys(data).forEach((dateKey) => {
    Object.keys(data[dateKey] ?? {}).forEach((slotKey) => {
      const nextList = (data[dateKey][slotKey] ?? []).filter((video) => video.seriesId !== seriesId);
      if (nextList.length) {
        data[dateKey][slotKey] = nextList;
      } else {
        delete data[dateKey][slotKey];
      }
    });
    if (!Object.keys(data[dateKey] ?? {}).length) {
      delete data[dateKey];
    }
  });
}

async function openHeaderPhotoCropper(file, index) {
  const imageUrl = await fileToDataUrl(file);
  const image = new Image();

  await new Promise((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error("Failed to load image"));
    image.src = imageUrl;
  });

  const frameSize = Math.max(1, els.cropFrame.getBoundingClientRect().width || 320);
  const baseScale = Math.max(frameSize / image.naturalWidth, frameSize / image.naturalHeight);

  state.crop = {
    index,
    imageUrl,
    image,
    frameSize,
    baseScale,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    dragging: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    startOffsetX: 0,
    startOffsetY: 0,
  };

  els.cropImage.src = imageUrl;
  els.cropZoom.value = "1";
  els.cropModal.hidden = false;
  els.modalBackdrop.hidden = false;
  requestAnimationFrame(() => renderCropper());
}

function closeCropModal() {
  els.cropModal.hidden = true;
  if (!els.videoModal.hidden) {
    els.modalBackdrop.hidden = false;
  } else {
    els.modalBackdrop.hidden = true;
  }
  window.removeEventListener("pointermove", handleCropPointerMove);
  window.removeEventListener("pointerup", handleCropPointerUp);
  window.removeEventListener("pointercancel", handleCropPointerUp);
  if (state.crop?.pointerId != null) {
    try {
      els.cropFrame.releasePointerCapture(state.crop.pointerId);
    } catch {}
  }
  if (state.crop) {
    state.crop.dragging = false;
  }
  els.cropImage.removeAttribute("src");
  state.crop = null;
}

function handleCropZoomChange(event) {
  if (!state.crop) return;
  state.crop.zoom = Number(event.target.value) || 1;
  clampCropOffsets();
  renderCropper();
}

function handleCropPointerDown(event) {
  if (!state.crop) return;
  event.preventDefault();
  state.crop.dragging = true;
  state.crop.pointerId = event.pointerId;
  state.crop.startX = event.clientX;
  state.crop.startY = event.clientY;
  state.crop.startOffsetX = state.crop.offsetX;
  state.crop.startOffsetY = state.crop.offsetY;
  event.currentTarget.setPointerCapture(event.pointerId);
  window.addEventListener("pointermove", handleCropPointerMove);
  window.addEventListener("pointerup", handleCropPointerUp);
  window.addEventListener("pointercancel", handleCropPointerUp);
}

function handleCropPointerMove(event) {
  if (!state.crop?.dragging) return;
  state.crop.offsetX = state.crop.startOffsetX + (event.clientX - state.crop.startX);
  state.crop.offsetY = state.crop.startOffsetY + (event.clientY - state.crop.startY);
  clampCropOffsets();
  renderCropper();
}

function handleCropPointerUp() {
  if (!state.crop) return;
  state.crop.dragging = false;
  if (state.crop.pointerId != null) {
    try {
      els.cropFrame.releasePointerCapture(state.crop.pointerId);
    } catch {}
  }
  state.crop.pointerId = null;
  window.removeEventListener("pointermove", handleCropPointerMove);
  window.removeEventListener("pointerup", handleCropPointerUp);
  window.removeEventListener("pointercancel", handleCropPointerUp);
}

async function saveCropModal() {
  if (!state.crop) return;
  const outputSize = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = outputSize;
  canvas.height = outputSize;
  const context = canvas.getContext("2d");
  if (!context) return;

  const scaleToOutput = outputSize / state.crop.frameSize;
  const width = state.crop.image.naturalWidth * state.crop.baseScale * state.crop.zoom * scaleToOutput;
  const height = state.crop.image.naturalHeight * state.crop.baseScale * state.crop.zoom * scaleToOutput;
  const x = ((state.crop.frameSize - state.crop.image.naturalWidth * state.crop.baseScale * state.crop.zoom) / 2 + state.crop.offsetX) * scaleToOutput;
  const y = ((state.crop.frameSize - state.crop.image.naturalHeight * state.crop.baseScale * state.crop.zoom) / 2 + state.crop.offsetY) * scaleToOutput;

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, outputSize, outputSize);
  context.drawImage(state.crop.image, x, y, width, height);

  const next = [...state.headerPhotos];
  next[state.crop.index] = canvas.toDataURL("image/jpeg", 0.92);
  state.headerPhotos = next;
  saveHeaderPhotos(next);
  closeCropModal();
  renderHeaderPhotos();
}


function renderCropper() {
  if (!state.crop) return;

  const frameSize = Math.max(1, els.cropFrame.getBoundingClientRect().width || state.crop.frameSize || 320);
  state.crop.frameSize = frameSize;

  const scale = state.crop.baseScale * state.crop.zoom;
  const width = state.crop.image.naturalWidth * scale;
  const height = state.crop.image.naturalHeight * scale;
  const centeredX = (frameSize - width) / 2;
  const centeredY = (frameSize - height) / 2;
  const x = centeredX + state.crop.offsetX;
  const y = centeredY + state.crop.offsetY;

  els.cropImage.style.width = `${width}px`;
  els.cropImage.style.height = `${height}px`;
  els.cropImage.style.left = `${x}px`;
  els.cropImage.style.top = `${y}px`;
  els.cropImage.style.cursor = state.crop.dragging ? "grabbing" : "grab";
}

function clampCropOffsets() {
  if (!state.crop) return;
  const frameSize = Math.max(1, state.crop.frameSize || els.cropFrame.getBoundingClientRect().width || 320);
  const scale = state.crop.baseScale * state.crop.zoom;
  const width = state.crop.image.naturalWidth * scale;
  const height = state.crop.image.naturalHeight * scale;
  const maxOffsetX = Math.max(0, (width - frameSize) / 2);
  const maxOffsetY = Math.max(0, (height - frameSize) / 2);
  state.crop.offsetX = clamp(state.crop.offsetX, -maxOffsetX, maxOffsetX);
  state.crop.offsetY = clamp(state.crop.offsetY, -maxOffsetY, maxOffsetY);
}

function compareDateKeys(left, right) {
  const a = parseDateKey(left);
  const b = parseDateKey(right);
  return a.getTime() - b.getTime();
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function resolveVideoUrl(video) {
  const url = video.url?.trim();
  if (url) return url;
  const query = video.title?.trim() || "homefit workout";
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

function resolveThumbnailUrl(url) {
  const videoId = extractYouTubeVideoId(url);
  if (videoId) {
    return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
  }
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(createFallbackThumbnailSvg())}`;
}

function extractYouTubeVideoId(url) {
  const value = String(url || "").trim();
  if (!value) return "";

  const patterns = [
    /(?:youtube\.com\/watch\?v=)([A-Za-z0-9_-]{6,})/i,
    /(?:youtu\.be\/)([A-Za-z0-9_-]{6,})/i,
    /(?:youtube\.com\/shorts\/)([A-Za-z0-9_-]{6,})/i,
  ];

  for (const pattern of patterns) {
    const match = value.match(pattern);
    if (match?.[1]) return match[1];
  }

  try {
    const parsed = new URL(value);
    const id = parsed.searchParams.get("v");
    if (id) return id;
  } catch {
    return "";
  }

  return "";
}

function createFallbackThumbnailSvg() {
  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#f4b9cc"/>
          <stop offset="100%" stop-color="#f4f1a4"/>
        </linearGradient>
      </defs>
      <rect width="320" height="180" rx="24" fill="url(#g)"/>
      <circle cx="160" cy="90" r="34" fill="#ffffff" fill-opacity="0.55"/>
      <polygon points="150,72 150,108 182,90" fill="#4b3144"/>
    </svg>
  `.trim();
}

function renderHeaderPhotos() {
  els.headerPhotoPreviews.forEach((preview, index) => {
    const placeholder = els.headerPhotoPlaceholders[index];
    const photo = state.headerPhotos[index];
    if (photo) {
      preview.src = photo;
      preview.classList.remove("hidden");
      placeholder.classList.add("hidden");
    } else {
      preview.removeAttribute("src");
      preview.classList.add("hidden");
      placeholder.classList.remove("hidden");
    }
  });
}

function setWeekdaySelection(days) {
  const selected = new Set((days || []).map(Number));
  els.weekdayPicker.querySelectorAll(".weekday-chip").forEach((button) => {
    const day = Number(button.dataset.day);
    button.classList.toggle("selected", selected.has(day));
  });
}

function getSelectedWeekdays() {
  return Array.from(els.weekdayPicker.querySelectorAll(".weekday-chip.selected")).map((button) => Number(button.dataset.day));
}

function expandDateRange(startDateKey, endDateKey) {
  const start = parseDateKey(startDateKey);
  const end = parseDateKey(endDateKey);
  const result = [];
  let cursor = startOfDay(start);
  while (cursor <= end) {
    result.push(formatDateKey(cursor));
    cursor = addDays(cursor, 1);
  }
  return result;
}

function startOfMonth(date) {
  const next = startOfDay(date);
  next.setDate(1);
  return next;
}

function endOfMonth(date) {
  const next = startOfMonth(date);
  next.setMonth(next.getMonth() + 1);
  next.setDate(0);
  return startOfDay(next);
}

function addMonths(date, months) {
  const next = startOfMonth(date);
  next.setMonth(next.getMonth() + months);
  return next;
}

function formatSlotLabel(slotKey) {
  const map = {
    morning: "Morning",
    faceMorning: "Face",
    night: "Night",
    faceNight: "Face",
  };
  return map[slotKey] || slotKey;
}

function formatSelectedDate(date) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatLongDate(date) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  }).format(date);
}

function formatWeekdayShort(date) {
  return new Intl.DateTimeFormat("en-US", { weekday: "short" })
    .format(date)
    .toUpperCase();
}

function formatWeekdayFull(date) {
  return new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(date);
}

function formatClock(date) {
  return new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatTimeLabel(timeString) {
  const [hours, minutes] = String(timeString).split(":").map(Number);
  const date = new Date();
  date.setHours(hours, minutes, 0, 0);
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

function timeToMinutes(timeString) {
  const [hours, minutes] = String(timeString)
    .split(":")
    .map((value) => Number(value) || 0);
  return hours * 60 + minutes;
}

function startOfDay(date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

function startOfWeek(date) {
  const day = startOfDay(date).getDay();
  return addDays(date, -day);
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return startOfDay(next);
}

function parseDateKey(dateKey) {
  const [year, month, day] = String(dateKey)
    .split("-")
    .map((value) => Number(value) || 0);
  return startOfDay(new Date(year, month - 1, day));
}

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate()
  );
}

function formatDateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function loadSelectedDate() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.selectedDate);
    if (!raw) return null;
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime()) ? null : startOfDay(parsed);
  } catch {
    return null;
  }
}

function saveSelectedDate(date) {
  localStorage.setItem(STORAGE_KEYS.selectedDate, date.toISOString());
}

function loadCustomVideos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.customVideos);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveCustomVideos(data) {
  localStorage.setItem(STORAGE_KEYS.customVideos, JSON.stringify(data));
}

function loadHeaderPhotos() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.headerPhotos);
    if (!raw) return [null, null, null];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [null, null, null];
    return [parsed[0] || null, parsed[1] || null, parsed[2] || null];
  } catch {
    return [null, null, null];
  }
}

function saveHeaderPhotos(data) {
  localStorage.setItem(STORAGE_KEYS.headerPhotos, JSON.stringify(data));
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function structuredCloneSafe(value) {
  if (typeof structuredClone === "function") {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value));
}

function createId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `video-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function updateClock() {
  if (!state.selectedDate) return;
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  navigator.serviceWorker.register("./sw.js").catch(() => {});
}
