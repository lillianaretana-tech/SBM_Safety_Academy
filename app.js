const SUPABASE_URL = "https://vgkyoyosjewdygxtnqvu.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZna3lveW9zamV3ZHlneHRucXZ1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI2NTAxNDAsImV4cCI6MjA5ODIyNjE0MH0.oDxSWg61UFLqMh2MeEW6yxarZAjobhEA6TWm0KS_7CA";

const STORAGE_EMPLOYEE_KEY = "sbmSafetyAcademyEmployee";
const STORAGE_PROGRESS_PREFIX = "sbmSafetyAcademyProgress:";
const STORAGE_WATCHED_PREFIX = "sbmSafetyAcademyWatched:";

// Porcentaje de la duracion real del video que hay que haber visto para que
// cuente como completado. Se mide en segundos efectivamente reproducidos, no
// en la posicion de la barra, para que adelantar el video no sirva de atajo.
const COMPLETION_THRESHOLD = 90;

const state = {
  supabase: null,
  employee: null,
  videos: [],
  categories: [],
  views: new Map(),
  localProgress: {},
  watchedSeconds: {},
  lastPosition: {},
  progressSync: {},
  currentVideo: null,
  adminRows: [],
  adminVideos: [],
  adminAuthenticated: false,
  access: null,
  librarySearch: "",
  libraryFilter: "todas",
  adminSearch: ""
};

const dom = {};

document.addEventListener("DOMContentLoaded", () => {
  cacheDom();
  bindEvents();
  boot();
});

function cacheDom() {
  Object.assign(dom, {
    appAlert: document.getElementById("appAlert"),
    registerPanel: document.getElementById("registerPanel"),
    learnerArea: document.getElementById("learnerArea"),
    employeeForm: document.getElementById("employeeForm"),
    fullName: document.getElementById("fullName"),
    cedula: document.getElementById("cedula"),
    projectSite: document.getElementById("projectSite"),
    sessionBadge: document.getElementById("sessionBadge"),
    learnerName: document.getElementById("learnerName"),
    learnerProject: document.getElementById("learnerProject"),
    changeUserBtn: document.getElementById("changeUserBtn"),
    metricPercent: document.getElementById("metricPercent"),
    metricCompleted: document.getElementById("metricCompleted"),
    metricPending: document.getElementById("metricPending"),
    progressSummary: document.getElementById("progressSummary"),
    progressBar: document.getElementById("progressBar"),
    completionPanel: document.getElementById("completionPanel"),
    nextTrainingPanel: document.getElementById("nextTrainingPanel"),
    nextTitle: document.getElementById("nextTitle"),
    nextDescription: document.getElementById("nextDescription"),
    continueNextBtn: document.getElementById("continueNextBtn"),
    videoViewer: document.getElementById("videoViewer"),
    backToLibraryBtn: document.getElementById("backToLibraryBtn"),
    viewerStatus: document.getElementById("viewerStatus"),
    viewerCategory: document.getElementById("viewerCategory"),
    viewerTitle: document.getElementById("viewerTitle"),
    viewerDescription: document.getElementById("viewerDescription"),
    trainingPlayer: document.getElementById("trainingPlayer"),
    externalPlayerWrap: document.getElementById("externalPlayerWrap"),
    externalOpenLink: document.getElementById("externalOpenLink"),
    docViewerWrap: document.getElementById("docViewerWrap"),
    docFrame: document.getElementById("docFrame"),
    docOpenLink: document.getElementById("docOpenLink"),
    docReadCheck: document.getElementById("docReadCheck"),
    viewerProgressBar: document.getElementById("viewerProgressBar"),
    viewerProgressText: document.getElementById("viewerProgressText"),
    completeVideoBtn: document.getElementById("completeVideoBtn"),
    openVideoLink: document.getElementById("openVideoLink"),
    viewerSignatureNote: document.getElementById("viewerSignatureNote"),
    videoList: document.getElementById("videoList"),
    emptyState: document.getElementById("emptyState"),
    reloadBtn: document.getElementById("reloadBtn"),
    adminOpenBtn: document.getElementById("adminOpenBtn"),
    adminModal: document.getElementById("adminModal"),
    adminCloseBtn: document.getElementById("adminCloseBtn"),
    adminPinForm: document.getElementById("adminPinForm"),
    adminPin: document.getElementById("adminPin"),
    adminContent: document.getElementById("adminContent"),
    adminRecordsTab: document.getElementById("adminRecordsTab"),
    adminVideosTab: document.getElementById("adminVideosTab"),
    adminRecordsPanel: document.getElementById("adminRecordsPanel"),
    adminVideosPanel: document.getElementById("adminVideosPanel"),
    adminTotalViews: document.getElementById("adminTotalViews"),
    adminCompletedViews: document.getElementById("adminCompletedViews"),
    adminPendingViews: document.getElementById("adminPendingViews"),
    filterPerson: document.getElementById("filterPerson"),
    filterProject: document.getElementById("filterProject"),
    filterVideo: document.getElementById("filterVideo"),
    adminRows: document.getElementById("adminRows"),
    adminEmpty: document.getElementById("adminEmpty"),
    exportCsvBtn: document.getElementById("exportCsvBtn"),
    newVideoBtn: document.getElementById("newVideoBtn"),
    videoAdminForm: document.getElementById("videoAdminForm"),
    adminVideoId: document.getElementById("adminVideoId"),
    adminVideoCategory: document.getElementById("adminVideoCategory"),
    adminVideoCode: document.getElementById("adminVideoCode"),
    adminVideoTitle: document.getElementById("adminVideoTitle"),
    adminVideoDescription: document.getElementById("adminVideoDescription"),
    adminVideoFilePath: document.getElementById("adminVideoFilePath"),
    adminVideoOrder: document.getElementById("adminVideoOrder"),
    adminVideoActive: document.getElementById("adminVideoActive"),
    cancelVideoEditBtn: document.getElementById("cancelVideoEditBtn"),
    adminVideoList: document.getElementById("adminVideoList"),
    librarySearch: document.getElementById("librarySearch"),
    librarySearchClear: document.getElementById("librarySearchClear"),
    librarySearchCount: document.getElementById("librarySearchCount"),
    adminVideoSearch: document.getElementById("adminVideoSearch"),
    adminVideoSearchClear: document.getElementById("adminVideoSearchClear"),
    adminVideoCount: document.getElementById("adminVideoCount"),
    adminVideoEmpty: document.getElementById("adminVideoEmpty")
  });
}

function bindEvents() {
  on(dom.employeeForm, "submit", saveEmployee);
  on(dom.changeUserBtn, "click", changeUser);
  on(dom.reloadBtn, "click", refreshAll);
  on(dom.continueNextBtn, "click", openNextVideo);
  on(dom.backToLibraryBtn, "click", closeVideoViewer);
  on(dom.trainingPlayer, "loadedmetadata", restoreCurrentVideoPosition);
  on(dom.trainingPlayer, "play", () => startVideo(state.currentVideo?.id));
  on(dom.trainingPlayer, "timeupdate", handleCurrentVideoProgress);
  on(dom.trainingPlayer, "pause", syncCurrentVideoProgress);
  on(dom.trainingPlayer, "ended", finishVideoPlayback);
  on(dom.trainingPlayer, "error", () => {
    if (!state.currentVideo) return;
    showAlert(`El video ${getVideoCode(state.currentVideo)} no se pudo reproducir. Use "Abrir video en pestana nueva" o revise la ruta exacta en GitHub/Supabase.`);
  });
  on(dom.docReadCheck, "change", () => {
    if (dom.docReadCheck?.checked) startVideo(state.currentVideo?.id);
    updateCurrentViewer();
  });
  on(dom.librarySearch, "input", () => {
    state.librarySearch = dom.librarySearch.value;
    renderVideoLibrary();
  });
  on(dom.librarySearchClear, "click", () => {
    state.librarySearch = "";
    if (dom.librarySearch) dom.librarySearch.value = "";
    dom.librarySearch?.focus();
    renderVideoLibrary();
  });
  document.querySelectorAll("[data-library-filter]").forEach((boton) => {
    boton.addEventListener("click", () => {
      state.libraryFilter = boton.dataset.libraryFilter;
      document.querySelectorAll("[data-library-filter]").forEach((b) => {
        b.classList.toggle("is-active", b === boton);
      });
      renderVideoLibrary();
    });
  });
  on(dom.adminVideoSearch, "input", () => {
    state.adminSearch = dom.adminVideoSearch.value;
    renderAdminVideos();
  });
  on(dom.adminVideoSearchClear, "click", () => {
    state.adminSearch = "";
    if (dom.adminVideoSearch) dom.adminVideoSearch.value = "";
    dom.adminVideoSearch?.focus();
    renderAdminVideos();
  });
  on(dom.completeVideoBtn, "click", completeCurrentVideo);
  on(dom.adminOpenBtn, "click", openAdmin);
  on(dom.adminCloseBtn, "click", closeAdmin);
  on(dom.adminModal, "click", (event) => {
    if (event.target === dom.adminModal) closeAdmin();
  });
  on(dom.adminPinForm, "submit", unlockAdmin);
  on(dom.adminRecordsTab, "click", () => setAdminTab("records"));
  on(dom.adminVideosTab, "click", () => setAdminTab("videos"));
  [dom.filterPerson, dom.filterProject, dom.filterVideo, document.getElementById("reportMonth"), document.getElementById("reportYear")].forEach((control) => {
    on(control, "input", renderAdminRows);
    on(control, "change", renderAdminRows);
  });
  on(dom.exportCsvBtn, "click", exportExcel);
  on(dom.newVideoBtn, "click", startNewVideoForm);
  on(dom.cancelVideoEditBtn, "click", resetVideoForm);
  on(dom.videoAdminForm, "submit", saveAdminVideo);
}

async function boot() {
  initSupabase();
  restoreEmployee();
  await refreshAll();
}

function initSupabase() {
  if (!window.supabase || !window.supabase.createClient) {
    showAlert("No se pudo cargar Supabase JS. Revise la conexion a internet o el CDN configurado.");
    return;
  }
  state.supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

function restoreEmployee() {
  const saved = safeJsonParse(localStorage.getItem(STORAGE_EMPLOYEE_KEY), null);
  if (!saved || !saved.id) return;
  state.employee = saved;
  dom.fullName.value = saved.full_name || "";
  dom.cedula.value = saved.cedula || "";
  // Si el proyecto guardado ya no esta en la lista, queda vacio para que la
  // persona elija uno valido.
  const proyectoGuardado = saved.project_site || "";
  dom.projectSite.value = proyectoGuardado;
  if (dom.projectSite.value !== proyectoGuardado) dom.projectSite.value = "";
  loadLocalProgress();
  updateSession();
}

async function refreshAll() {
  clearAlert();
  await Promise.all([loadCategories(), loadVideos()]);
  if (state.employee) await loadViews();
  renderLearnerExperience();
}

async function saveEmployee(event) {
  event.preventDefault();
  if (!requireSupabase()) return;

  const payload = {
    full_name: dom.fullName.value.trim(),
    cedula: dom.cedula.value.trim(),
    project_site: dom.projectSite.value.trim(),
    updated_at: new Date().toISOString()
  };

  if (!payload.full_name || !payload.cedula || !payload.project_site) {
    showAlert("Complete nombre, cedula y proyecto/site para continuar.");
    return;
  }

  setFormBusy(true);
  const { data, error } = await state.supabase
    .rpc("ehs_register_employee", {
      p_full_name: payload.full_name,
      p_cedula: payload.cedula,
      p_project_site: payload.project_site
    });
  setFormBusy(false);

  if (error) {
    showAlert(`No se pudo guardar el colaborador: ${error.message}`);
    return;
  }

  const employee = Array.isArray(data) ? data[0] : data;
  if (!employee?.id) {
    showAlert("No se pudo confirmar el registro del colaborador. Intente nuevamente.");
    return;
  }

  state.employee = employee;
  localStorage.setItem(STORAGE_EMPLOYEE_KEY, JSON.stringify(employee));
  loadLocalProgress();
  updateSession();
  await loadViews();
  renderLearnerExperience();
}

function changeUser() {
  state.watchedSeconds = {};
  state.lastPosition = {};
  localStorage.removeItem(STORAGE_EMPLOYEE_KEY);
  state.employee = null;
  state.views = new Map();
  state.localProgress = {};
  state.currentVideo = null;
  if (dom.trainingPlayer) {
    dom.trainingPlayer.pause();
    dom.trainingPlayer.removeAttribute("src");
    dom.trainingPlayer.load();
  }
  if (dom.employeeForm) dom.employeeForm.reset();
  renderLearnerExperience();
}

async function loadCategories() {
  state.categories = [];
  if (!requireSupabase(false)) return;
  const { data, error } = await state.supabase
    .from("ehs_training_categories")
    .select("id, name, description, sort_order, active")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  if (error) {
    showAlert(`No se pudieron cargar las categorias: ${error.message}`);
    return;
  }
  state.categories = data || [];
}

async function loadVideos() {
  state.videos = [];
  if (!requireSupabase(false)) return;
  const { data, error } = await state.supabase
    .from("ehs_training_videos")
    .select("id, category_id, video_code, title, description, file_path, active, sort_order, ehs_training_categories(name)")
    .eq("active", true)
    .order("sort_order", { ascending: true })
    .order("video_code", { ascending: true });
  if (error) {
    showAlert(`No se pudieron cargar los videos: ${error.message}`);
    return;
  }
  state.videos = data || [];
}

async function loadViews() {
  state.views = new Map();
  if (!state.employee || !requireSupabase(false)) return;
  const { data, error } = await state.supabase
    .rpc("ehs_my_views", { p_employee_id: state.employee.id });
  if (error) {
    showAlert(`No se pudo cargar el progreso personal: ${error.message}`);
    return;
  }
  (data || []).forEach((view) => state.views.set(view.video_id, view));
}

function renderLearnerExperience() {
  updateSession();
  renderProgress();
  renderNextTraining();
  renderVideoLibrary();
  updateCurrentViewer();
}

function updateSession() {
  const hasEmployee = Boolean(state.employee);
  toggleHidden(dom.registerPanel, hasEmployee);
  toggleHidden(dom.learnerArea, !hasEmployee);

  if (!hasEmployee) {
    setText(dom.sessionBadge, "Sin registro");
    setClassName(dom.sessionBadge, "status-pill pending");
    return;
  }

  setText(dom.sessionBadge, `Registrado: ${state.employee.full_name}`);
  setClassName(dom.sessionBadge, "status-pill completed");
  setText(dom.learnerName, state.employee.full_name || "colaborador");
  setText(dom.learnerProject, `Proyecto: ${state.employee.project_site || "--"}`);
}

function renderProgress() {
  const total = state.videos.length;
  const completed = state.videos.filter((video) => state.views.get(video.id)?.completed).length;
  const pending = Math.max(0, total - completed);
  const percent = total ? Math.round((completed / total) * 100) : 0;

  setText(dom.metricPercent, `${percent}%`);
  setText(dom.metricCompleted, `${completed} de ${total}`);
  setText(dom.metricPending, `${pending}`);
  setText(dom.progressSummary, `${completed} de ${total} completados`);
  setWidth(dom.progressBar, `${percent}%`);
  toggleHidden(dom.completionPanel, !(total > 0 && completed === total));
}

function renderNextTraining() {
  const next = getNextPendingVideo();
  toggleHidden(dom.nextTrainingPanel, !next);
  if (!next) return;
  setText(dom.nextTitle, `${getVideoCode(next)} - ${next.title || "Capacitacion"}`);
  setText(dom.nextDescription, next.description || (isDocTraining(next) ? "Documento pendiente de lectura en tu ruta." : "Continua con la siguiente capacitacion pendiente de tu ruta."));
  if (dom.continueNextBtn) dom.continueNextBtn.textContent = isDocTraining(next) ? "Leer documento" : "Continuar";
  if (dom.continueNextBtn) dom.continueNextBtn.disabled = false;
}

function getNextPendingVideo() {
  return state.videos.find((video) => !state.views.get(video.id)?.completed) || null;
}

function openNextVideo() {
  const next = getNextPendingVideo();
  if (next) openVideo(next.id);
}

function renderVideoLibrary() {
  if (!dom.videoList) return;
  dom.videoList.innerHTML = "";

  const visibles = state.videos.filter((video) => {
    if (!coincideBusqueda(video, state.librarySearch)) return false;
    if (state.libraryFilter === "todas") return true;
    const completada = Boolean(state.views.get(video.id)?.completed);
    return state.libraryFilter === "completadas" ? completada : !completada;
  });

  const hayBusqueda = Boolean(state.librarySearch) || state.libraryFilter !== "todas";
  toggleHidden(dom.emptyState, state.videos.length > 0);
  toggleHidden(dom.librarySearchCount, !hayBusqueda);
  if (hayBusqueda) {
    setText(
      dom.librarySearchCount,
      visibles.length === 0
        ? "No hay capacitaciones que coincidan con la busqueda."
        : `${visibles.length} de ${state.videos.length} capacitaciones.`
    );
  }
  toggleHidden(dom.librarySearchClear, !state.librarySearch);

  visibles.forEach((video) => {
    const view = state.views.get(video.id);
    const progress = getVideoProgress(video.id, view);
    const status = getStatus(progress, view, video);
    const esDoc = isDocTraining(video);
    const card = document.createElement("article");
    card.className = esDoc ? "video-card doc-card" : "video-card";
    card.innerHTML = `
      <div class="video-body">
        <div class="video-meta">
          <span class="category-chip">${escapeHtml(getCategoryName(video))}</span>
          <span class="code-chip">${escapeHtml(getVideoCode(video))}</span>
          <span class="format-chip">${esDoc ? "PDF" : "Video"}</span>
          <span class="status-pill ${status.className}">${status.label}</span>
        </div>
        <div>
          <h3>${escapeHtml(video.title || "Capacitacion sin titulo")}</h3>
          <p class="muted">${escapeHtml(video.description || "Sin descripcion.")}</p>
        </div>
        <p class="muted">${esDoc ? "Documento de lectura" : `Contenido visto: <strong>${Math.round(progress)}%</strong>`}</p>
        <div class="video-actions">
          <button class="primary-btn" type="button" data-open-video="${escapeAttribute(video.id)}">${esDoc ? "Leer documento" : "Ver video"}</button>
          <a class="secondary-btn" href="${escapeAttribute(video.file_path || "#")}" target="_blank" rel="noopener">${esDoc ? "Abrir documento" : "Abrir video en pestana nueva"}</a>
        </div>
        <p class="muted">Debe firmar RH-F-05 al completar esta capacitacion.</p>
      </div>
    `;
    card.querySelector("[data-open-video]").addEventListener("click", () => openVideo(video.id));
    dom.videoList.appendChild(card);
  });
}

function openVideo(videoId) {
  const video = state.videos.find((item) => item.id === videoId);
  if (!video) {
    showAlert("No se encontro la capacitacion seleccionada.");
    return;
  }
  state.currentVideo = video;
  toggleHidden(dom.videoViewer, false);
  resetExternalPlayer();
  if (isDocTraining(video)) {
    toggleHidden(dom.trainingPlayer, true);
    toggleHidden(dom.externalPlayerWrap, true);
    toggleHidden(dom.docViewerWrap, false);
    if (dom.docFrame) dom.docFrame.src = video.file_path || "about:blank";
    if (dom.docOpenLink) dom.docOpenLink.href = video.file_path || "#";
    if (dom.docReadCheck) dom.docReadCheck.checked = Boolean(state.views.get(video.id)?.completed);
    startVideo(video.id);
  } else if (isExternalVideo(video.file_path)) {
    toggleHidden(dom.trainingPlayer, true);
    toggleHidden(dom.externalPlayerWrap, false);
    toggleHidden(dom.docViewerWrap, true);
    if (dom.externalOpenLink) dom.externalOpenLink.href = video.file_path || "#";
    startVideo(video.id);
    window.open(video.file_path, "_blank", "noopener");
  } else if (dom.trainingPlayer) {
    toggleHidden(dom.trainingPlayer, false);
    toggleHidden(dom.externalPlayerWrap, true);
    toggleHidden(dom.docViewerWrap, true);
    dom.trainingPlayer.src = video.file_path || "";
    dom.trainingPlayer.load();
  }
  updateCurrentViewer();
  if (dom.videoViewer) dom.videoViewer.scrollIntoView({ behavior: "smooth", block: "start" });
}

function closeVideoViewer() {
  syncCurrentVideoProgress();
  if (dom.trainingPlayer) dom.trainingPlayer.pause();
  resetExternalPlayer();
  toggleHidden(dom.videoViewer, true);
}

function updateCurrentViewer() {
  const video = state.currentVideo;
  if (!video) return;

  const view = state.views.get(video.id);
  const progress = getVideoProgress(video.id, view);
  const status = getStatus(progress, view, video);

  setClassName(dom.viewerStatus, `status-pill ${status.className}`);
  setText(dom.viewerStatus, status.label);
  setText(dom.viewerCategory, getCategoryName(video));
  setText(dom.viewerTitle, `${getVideoCode(video)} - ${video.title || "Capacitacion"}`);
  setText(dom.viewerDescription, video.description || "Sin descripcion.");
  if (dom.openVideoLink) dom.openVideoLink.href = video.file_path || "#";
  const esDoc = isDocTraining(video);
  setWidth(dom.viewerProgressBar, `${esDoc && !view?.completed ? 0 : Math.min(100, Math.round(progress))}%`);
  if (esDoc && !view?.completed) {
    setText(dom.viewerProgressText, "Documento de lectura: lealo completo y marque la casilla de confirmacion para poder completarlo.");
  } else if (esDoc) {
    setText(dom.viewerProgressText, "Documento leido y registrado.");
  } else if (isExternalVideo(video.file_path) && !view?.completed) {
    setText(dom.viewerProgressText, "Video externo: se abre en una pestana nueva. Al terminar de verlo, regrese y marque como completado.");
  } else {
    setText(
      dom.viewerProgressText,
      view?.completed
        ? `Contenido visto: ${Math.round(progress)}%. Capacitacion completada.`
        : `Contenido visto: ${Math.round(progress)}%. Se cuenta el tiempo reproducido, no la posicion de la barra. Al llegar al ${COMPLETION_THRESHOLD}% se marca completado.`
    );
  }
  setText(
    dom.viewerSignatureNote,
    esDoc
      ? "El registro digital no sustituye la firma fisica. Debe firmar RH-F-05 por la lectura de este documento."
      : isExternalVideo(video.file_path)
        ? "El registro digital no sustituye la firma fisica. Estos videos Vimeo pueden firmarse juntos en una hoja regular de capacitacion."
        : "El registro digital no sustituye la firma fisica. Debe firmar RH-F-05."
  );
  if (dom.openVideoLink) {
    dom.openVideoLink.textContent = esDoc ? "Abrir documento en pestana nueva" : "Abrir video en pestana nueva";
  }
  if (dom.completeVideoBtn) {
    if (esDoc) {
      dom.completeVideoBtn.disabled = Boolean(view?.completed) || !dom.docReadCheck?.checked || !state.employee;
    } else if (isExternalVideo(video.file_path)) {
      dom.completeVideoBtn.disabled = Boolean(view?.completed);
    } else {
      dom.completeVideoBtn.disabled = !isCompleteButtonEnabled(progress, view);
    }
    dom.completeVideoBtn.textContent = view?.completed
      ? "Completado"
      : esDoc
        ? "Marcar como leido"
        : "Marcar como completado";
  }
}

async function startVideo(videoId) {
  if (!videoId || !state.employee || !requireSupabase(false)) return;
  if (state.views.has(videoId)) return;

  const { data, error } = await state.supabase.rpc("ehs_save_view", {
    p_employee_id: state.employee.id,
    p_video_id: videoId,
    p_progress: getVideoProgress(videoId),
    p_completed: false,
    p_signature_ack: false
  });
  if (!error && data) state.views.set(videoId, data);
}

function finishVideoPlayback() {
  // El video llego al final. Se completa automaticamente solo si de verdad vio
  // la mayor parte del contenido; si llego al final adelantando la barra, la
  // cobertura va a ser baja y se le pide ver lo que falta.
  const video = state.currentVideo;
  const player = dom.trainingPlayer;
  if (!video || !player.duration || Number.isNaN(player.duration)) return;

  const cobertura = calcularCobertura(video.id, player.duration);
  state.localProgress[video.id] = cobertura;
  saveLocalProgress();
  saveWatchedSeconds(true);
  updateCurrentViewer();
  renderVideoLibrary();

  if (cobertura >= COMPLETION_THRESHOLD) {
    completeCurrentVideo();
  } else {
    const falta = Math.max(0, Math.round(COMPLETION_THRESHOLD - cobertura));
    showAlert(`El video termino, pero solo se reprodujo el ${Math.round(cobertura)}% del contenido. Debe ver el ${falta}% que falta para que cuente como completado.`);
    syncPartialProgress(video.id, cobertura, true);
  }
}

function handleCurrentVideoProgress(forceComplete = false) {
  const video = state.currentVideo;
  const player = dom.trainingPlayer;
  if (!video || !player.duration || Number.isNaN(player.duration)) return;
  if (player.seeking) return;

  // Cobertura = segundos distintos reproducidos / duracion. Adelantar la barra
  // no suma segundos, asi que no sirve para completar.
  const cobertura = registrarSegundoVisto(video.id, player.currentTime, player.duration);
  saveWatchedSeconds();

  const nextProgress = forceComplete === true ? Math.max(cobertura, 100) : cobertura;
  if (!state.localProgress[video.id] || nextProgress > state.localProgress[video.id]) {
    state.localProgress[video.id] = nextProgress;
    saveLocalProgress();
  }
  updateCurrentViewer();
  renderVideoLibrary();
  syncPartialProgress(video.id, nextProgress, forceComplete === true);
}

function syncCurrentVideoProgress() {
  const video = state.currentVideo;
  if (video && isDocTraining(video)) return;
  if (video && isExternalVideo(video.file_path)) {
    syncPartialProgress(video.id, getVideoProgress(video.id), true);
    return;
  }
  const player = dom.trainingPlayer;
  if (!video || !player.duration || Number.isNaN(player.duration)) return;
  saveWatchedSeconds(true);
  const cobertura = calcularCobertura(video.id, player.duration);
  if (cobertura > 0) syncPartialProgress(video.id, cobertura, true);
}

function restoreCurrentVideoPosition() {
  const video = state.currentVideo;
  if (video && (isExternalVideo(video.file_path) || isDocTraining(video))) return;
  const player = dom.trainingPlayer;
  if (!video || !player.duration || Number.isNaN(player.duration)) return;

  const view = state.views.get(video.id);
  if (view?.completed) return;

  // Se retoma en la ultima posicion real donde iba, no en el porcentaje de
  // cobertura, porque no son lo mismo cuando el video se vio salteado.
  const ultima = Number(state.lastPosition[video.id] || 0);
  if (ultima < 3) return;

  const resumeAt = Math.max(0, ultima - 5);
  if (resumeAt > 0 && resumeAt < player.duration - 1) player.currentTime = resumeAt;
}

function resetExternalPlayer() {
  if (dom.externalOpenLink) dom.externalOpenLink.href = "#";
  if (dom.docFrame) dom.docFrame.src = "about:blank";
  if (dom.docOpenLink) dom.docOpenLink.href = "#";
  if (dom.docReadCheck) dom.docReadCheck.checked = false;
}

async function syncPartialProgress(videoId, progress, force = false) {
  if (!state.employee || !requireSupabase(false)) return;
  const existing = state.views.get(videoId);
  if (existing?.completed) return;

  const now = Date.now();
  const last = state.progressSync[videoId] || { at: 0, progress: Number(existing?.progress_percent || 0) };
  const roundedProgress = Math.min(100, Math.round(progress));
  const progressedEnough = roundedProgress >= last.progress + 5;
  const waitedEnough = now - last.at >= 12000;

  if (!force && roundedProgress < 1) return;
  if (!force && !progressedEnough && !waitedEnough) return;

  const { data, error } = await state.supabase.rpc("ehs_save_view", {
    p_employee_id: state.employee.id,
    p_video_id: videoId,
    p_progress: Math.max(Number(existing?.progress_percent || 0), roundedProgress),
    p_completed: false,
    p_signature_ack: false
  });

  if (!error && data) {
    state.views.set(videoId, data);
    state.progressSync[videoId] = { at: now, progress: Number(data.progress_percent || roundedProgress) };
    renderProgress();
    renderNextTraining();
  }
}

async function completeCurrentVideo() {
  const video = state.currentVideo;
  if (!video) return;
  if (!state.employee) {
    showAlert("Primero registre el colaborador para guardar el avance personal.");
    return;
  }
  if (!requireSupabase()) return;

  if (isDocTraining(video) && !dom.docReadCheck?.checked && !state.views.get(video.id)?.completed) {
    showAlert("Marque la casilla de confirmacion de lectura antes de completar el documento.");
    return;
  }

  const progress = isDocTraining(video) ? 100 : Math.max(COMPLETION_THRESHOLD, getVideoProgress(video.id));
  const { data, error } = await state.supabase.rpc("ehs_save_view", {
    p_employee_id: state.employee.id,
    p_video_id: video.id,
    p_progress: progress,
    p_completed: true,
    p_signature_ack: true
  });
  if (error) {
    showAlert(`No se pudo guardar la capacitacion completada: ${error.message}`);
    return;
  }

  state.views.set(video.id, data);
  state.progressSync[video.id] = { at: Date.now(), progress: Number(data.progress_percent || progress) };
  state.localProgress[video.id] = Math.max(state.localProgress[video.id] || 0, progress);
  saveLocalProgress();
  renderLearnerExperience();
}

function getVideoProgress(videoId, view = state.views.get(videoId)) {
  return Math.max(Number(view?.progress_percent || 0), Number(state.localProgress[videoId] || 0));
}

function getVideoCode(video) {
  return video?.video_code || video?.code || "";
}

function getCategoryName(video) {
  return video?.ehs_training_categories?.name || state.categories.find((item) => item.id === video?.category_id)?.name || "EHS";
}

// Normaliza para buscar sin tildes ni mayusculas: "limpieza de baNos" encuentra
// "Limpieza de Banos" y viceversa.
function normalizarBusqueda(texto) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

// Coincide si TODAS las palabras del termino aparecen en algun campo del video.
function coincideBusqueda(video, termino, incluirRuta = false) {
  const q = normalizarBusqueda(termino);
  if (!q) return true;
  const campos = [
    video.title,
    video.description,
    getVideoCode(video),
    getCategoryName(video)
  ];
  if (incluirRuta) campos.push(video.file_path);
  const heno = normalizarBusqueda(campos.filter(Boolean).join(" "));
  return q.split(/\s+/).every((palabra) => heno.includes(palabra));
}

function isDirectVideoFile(filePath) {
  // Archivo de video reproducible directamente: local en videos/ o URL directa
  // a un .mp4 (por ejemplo Supabase Storage). Estos van al reproductor embebido
  // y llevan seguimiento real de avance.
  return /\.(mp4|webm|ogg|ogv|mov|m4v)($|[?#])/i.test(String(filePath || ""));
}

function isExternalVideo(filePath) {
  // Enlace a una PAGINA externa (Vimeo, YouTube): se abre en pestana nueva.
  // Una URL que apunta a un archivo de video NO cuenta como externa.
  if (isDirectVideoFile(filePath)) return false;
  return /^https?:\/\//i.test(String(filePath || ""));
}

function isPdfDoc(filePath) {
  return /\.pdf($|[?#])/i.test(String(filePath || ""));
}

function isDocTraining(video) {
  return isPdfDoc(video?.file_path);
}

function getStatus(progress, view, video = null) {
  if (view?.completed) return { label: "Completado", className: "completed" };
  if (video && isDocTraining(video)) return { label: "Pendiente", className: "pending" };
  if (progress > 0) return { label: "En progreso", className: "in-progress" };
  return { label: "Pendiente", className: "pending" };
}

function isCompleteButtonEnabled(progress, view) {
  return Boolean(state.employee && !view?.completed && progress >= COMPLETION_THRESHOLD);
}

function loadLocalProgress() {
  state.localProgress = safeJsonParse(localStorage.getItem(progressStorageKey()), {});
  const guardado = safeJsonParse(localStorage.getItem(watchedStorageKey()), {});
  state.watchedSeconds = {};
  state.lastPosition = {};
  Object.keys(guardado || {}).forEach((videoId) => {
    const item = guardado[videoId] || {};
    state.watchedSeconds[videoId] = new Set(Array.isArray(item.s) ? item.s : []);
    state.lastPosition[videoId] = Number(item.p || 0);
  });
}

let ultimoGuardadoSegundos = 0;

function saveWatchedSeconds(forzar = false) {
  if (!state.employee) return;
  const ahora = Date.now();
  if (!forzar && ahora - ultimoGuardadoSegundos < 5000) return;
  ultimoGuardadoSegundos = ahora;
  const salida = {};
  Object.keys(state.watchedSeconds).forEach((videoId) => {
    salida[videoId] = {
      s: Array.from(state.watchedSeconds[videoId] || []),
      p: Number(state.lastPosition[videoId] || 0)
    };
  });
  try {
    localStorage.setItem(watchedStorageKey(), JSON.stringify(salida));
  } catch (error) {
    console.warn("No se pudo guardar el detalle de segundos vistos.", error);
  }
}

function watchedStorageKey() {
  return `${STORAGE_WATCHED_PREFIX}${state.employee?.cedula || "anon"}`;
}

// Marca el segundo actual como visto y devuelve la cobertura real en %.
function registrarSegundoVisto(videoId, currentTime, duration) {
  if (!videoId || !duration || Number.isNaN(duration)) return 0;
  if (!state.watchedSeconds[videoId]) state.watchedSeconds[videoId] = new Set();
  state.watchedSeconds[videoId].add(Math.floor(currentTime));
  state.lastPosition[videoId] = currentTime;
  return calcularCobertura(videoId, duration);
}

function calcularCobertura(videoId, duration) {
  const total = Math.max(1, Math.floor(duration));
  const vistos = state.watchedSeconds[videoId]?.size || 0;
  return Math.min(100, (vistos / total) * 100);
}

function saveLocalProgress() {
  if (!state.employee) return;
  localStorage.setItem(progressStorageKey(), JSON.stringify(state.localProgress));
}

function progressStorageKey() {
  return `${STORAGE_PROGRESS_PREFIX}${state.employee?.cedula || "anon"}`;
}

async function openAdmin() {
  toggleHidden(dom.adminModal, false);
  if (dom.adminPin) dom.adminPin.focus();
  if (state.adminAuthenticated) await loadAdminData();
}

function closeAdmin() {
  toggleHidden(dom.adminModal, true);
  lockAdmin();
}

// Al cerrar el panel se vuelve a pedir el codigo y se borran los datos de memoria.
function lockAdmin() {
  state.adminAuthenticated = false;
  state.access = null;
  state.adminRows = [];
  if (dom.adminRows) dom.adminRows.innerHTML = "";
  toggleHidden(dom.adminPinForm, false);
  toggleHidden(dom.adminContent, true);
  if (window.SBMAccess) window.SBMAccess.reset();
}

async function unlockAdmin(event) {
  event.preventDefault();
  if (!requireSupabase()) return;
  const code = dom.adminPin.value.trim();
  const { data, error } = await state.supabase.rpc("ehs_login", { p_code: code });
  dom.adminPin.value = "";
  if (error || !data) {
    showAlert("No se pudo validar el codigo. Revise la conexion e intente de nuevo.");
    return;
  }
  if (!data.ok) {
    showAlert(data.error === "locked"
      ? "Demasiados intentos fallidos. Espere unos 10 minutos e intente de nuevo."
      : "Codigo incorrecto.");
    return;
  }
  state.access = { code, role: data.role, name: data.name, projects: data.projects || [] };
  state.adminAuthenticated = true;
  applyAccessUi();
  toggleHidden(dom.adminPinForm, true);
  toggleHidden(dom.adminContent, false);
  setAdminTab("records");
  await loadAdminData();
}

// El administrador ve todo; el supervisor solo registros y matriz de sus proyectos.
function applyAccessUi() {
  const isAdmin = state.access?.role === "admin";
  toggleHidden(dom.adminVideosTab, !isAdmin);
  const accessTab = document.getElementById("adminAccessTab");
  if (accessTab) toggleHidden(accessTab, !isAdmin);
  const who = document.getElementById("adminWho");
  if (who) {
    who.textContent = isAdmin
      ? `Ingreso: ${state.access.name} (administrador)`
      : `Ingreso: ${state.access.name} - ${state.access.projects.join(", ")}`;
  }
}

function setAdminTab(tab) {
  const isRecords = tab === "records";
  const isVideos = tab === "videos";
  toggleClass(dom.adminRecordsTab, "active", isRecords);
  toggleClass(dom.adminVideosTab, "active", isVideos);
  toggleHidden(dom.adminRecordsPanel, !isRecords);
  toggleHidden(dom.adminVideosPanel, !isVideos);
  if (window.SBMAccess) window.SBMAccess.setTab(tab);
}

async function loadAdminData() {
  if (state.access?.role === "admin") {
    await Promise.all([loadAdminRows(), loadAdminVideos()]);
    populateCategorySelect();
  } else {
    await loadAdminRows();
  }
}

async function loadAdminRows() {
  if (!requireSupabase()) return;
  if (!state.access) return;

  // El servidor valida el codigo y devuelve solo lo que corresponde:
  // todo para el administrador, solo los proyectos asignados para un supervisor.
  const { data, error } = await state.supabase.rpc("ehs_records", { p_code: state.access.code });
  if (error || !data) {
    showAlert(`No se pudieron cargar los registros: ${error ? error.message : "sin respuesta"}`);
    return;
  }
  if (!data.ok) {
    showAlert(data.error === "locked"
      ? "Demasiados intentos fallidos. Espere unos 10 minutos."
      : "La sesion ya no es valida. Cierre el panel e ingrese de nuevo.");
    return;
  }

  state.adminRows = data.rows || [];
  const projectSelect = dom.filterProject;
  const previous = projectSelect.value;
  projectSelect.replaceChildren(new Option("Todos los proyectos", ""));
  [...new Set(state.adminRows.map(r => r.ehs_employees?.project_site).filter(Boolean))].sort((a,b)=>a.localeCompare(b)).forEach(p=>projectSelect.add(new Option(p,p)));
  projectSelect.value = previous;
  if (window.SBMMatriz) window.SBMMatriz.refresh();
  populateVideoFilter();
  renderAdminSummary();
  renderAdminRows();
}

async function loadAdminVideos() {
  if (!requireSupabase()) return;
  const { data, error } = await state.supabase
    .from("ehs_training_videos")
    .select("id, category_id, video_code, title, description, file_path, active, sort_order, ehs_training_categories(name)")
    .order("sort_order", { ascending: true })
    .order("video_code", { ascending: true });

  if (error) {
    showAlert(`No se pudieron cargar las capacitaciones del administrador: ${error.message}`);
    return;
  }

  state.adminVideos = data || [];
  renderAdminVideos();
}

function renderAdminSummary() {
  const total = state.adminRows.length;
  const completed = state.adminRows.filter((row) => row.completed).length;
  setText(dom.adminTotalViews, total);
  setText(dom.adminCompletedViews, completed);
  setText(dom.adminPendingViews, Math.max(0, total - completed));
}

function populateVideoFilter() {
  if (!dom.filterVideo) return;
  const current = dom.filterVideo.value;
  const options = new Map();
  [...state.videos, ...state.adminVideos].forEach((video) => {
    if (video?.id) options.set(video.id, `${getVideoCode(video)} - ${video.title}`);
  });

  dom.filterVideo.innerHTML = '<option value="">Todos los videos</option>';
  [...options.entries()].sort((a, b) => a[1].localeCompare(b[1])).forEach(([id, label]) => {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = label;
    dom.filterVideo.appendChild(option);
  });
  dom.filterVideo.value = current;
}

function getFilteredAdminRows() {
  const person = normalize(dom.filterPerson.value);
  const project = normalize(dom.filterProject.value);
  const videoId = dom.filterVideo.value;
  const month = document.getElementById("reportMonth").value;
  const year = document.getElementById("reportYear").value;

  return state.adminRows.filter((row) => {
    const employee = row.ehs_employees || {};
    const video = row.ehs_training_videos || {};
    const personText = normalize(`${employee.full_name || ""} ${employee.cedula || ""}`);
    const projectText = normalize(employee.project_site || "");
    const stamp = row.completed_at || row.updated_at;
    const date = stamp ? new Date(stamp) : null;
    const parts = date && Number.isFinite(date.getTime()) ? new Intl.DateTimeFormat("en-US", {timeZone:"America/Costa_Rica", year:"numeric", month:"numeric"}).formatToParts(date) : [];
    const part = type => parts.find(p=>p.type===type)?.value;
    return (!month || part("month") === month) && (!year || part("year") === year)
      && (!person || personText.includes(person))
      && (!project || projectText === project)
      && (!videoId || video.id === videoId);
  });
}

function renderAdminRows() {
  const rows = getFilteredAdminRows();
  if (!dom.adminRows) return;
  dom.adminRows.innerHTML = "";
  rows.forEach((row) => {
    const employee = row.ehs_employees || {};
    const video = row.ehs_training_videos || {};
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${escapeHtml(employee.full_name || "")}</td>
      <td>${escapeHtml(employee.cedula || "")}</td>
      <td>${escapeHtml(employee.project_site || "")}</td>
      <td>${escapeHtml(`${getVideoCode(video)} - ${video.title || ""}`)}</td>
      <td>${escapeHtml(formatDate(row.completed_at || row.updated_at))}</td>
      <td>${Math.round(Number(row.progress_percent || 0))}%</td>
    `;
    dom.adminRows.appendChild(tr);
  });
  toggleHidden(dom.adminEmpty, rows.length > 0);
}

async function exportExcel() {
  const rows = getFilteredAdminRows();
  if (!rows.length) { showAlert("No hay registros para los filtros seleccionados."); return; }
  const period = `${document.getElementById("reportYear").value || "todos"}-${document.getElementById("reportMonth").value.padStart(2,"0") || "todos"}`;
  const projectName = (dom.filterProject.value || "Todos").replace(/[^\p{L}\p{N}_-]+/gu,"_");
  const filename = `SBM_Capacitaciones_${projectName}_${period}`;
  const headers = ["Colaborador", "Cedula", "Proyecto", "Video", "Fecha", "Porcentaje", "Completado"];
  const body = rows.map((row) => {
    const employee = row.ehs_employees || {};
    const video = row.ehs_training_videos || {};
    return [
      employee.full_name || "",
      employee.cedula || "",
      employee.project_site || "",
      `${getVideoCode(video)} - ${video.title || ""}`,
      formatDate(row.completed_at || row.updated_at),
      Math.round(Number(row.progress_percent || 0)),
      row.completed ? "si" : "no"
    ];
  });

  if (!window.ExcelJS) {
    const csv = [headers, ...body].map((line) => line.map(csvCell).join(",")).join("\n");
    downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), `${filename}.csv`);
    return;
  }

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "SBM Safety Academy";
  workbook.created = new Date();
  const summary = workbook.addWorksheet("Resumen");
  const records = workbook.addWorksheet("Registros", { views: [{ state: "frozen", ySplit: 1 }] });
  const completed = body.filter((row) => row[6] === "si").length;

  summary.mergeCells("A1:D1");
  summary.getCell("A1").value = "SBM Safety Academy - Registros";
  summary.getCell("A1").font = { bold: true, size: 16, color: { argb: "FFFFFFFF" } };
  summary.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF111827" } };
  summary.addRow([]);
  summary.addRow(["Fecha de exportacion", new Date(), "Total registros", body.length]);
  summary.addRow(["Completados", completed, "Pendientes", body.length - completed]);
  summary.addRow(["Periodo", period, "Proyecto", dom.filterProject.value || "Todos"]);
  summary.addRow(["Colaboradores únicos", new Set(body.map(r=>r[1] || r[0])).size]);
  summary.addRow(["Proyecto", "Registros", "Completados", "Pendientes"]);
  const groups = new Map();
  body.forEach(r=>{const p=r[2] || "Sin proyecto"; if(!groups.has(p)) groups.set(p,[]); groups.get(p).push(r);});
  for(const [p, rr] of groups){const n=rr.filter(r=>r[6]==="si").length; summary.addRow([p,rr.length,n,rr.length-n]);}
  summary.getRow(7).font={bold:true};
  summary.getRow(1).height=28;
  summary.getColumn(1).width = 24;
  summary.getColumn(2).width = 22;
  summary.getColumn(3).width = 18;
  summary.getColumn(4).width = 16;
  summary.getCell("B3").numFmt = "yyyy-mm-dd hh:mm";

  records.addRow(headers);
  body.forEach((row) => records.addRow(row));
  records.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } };
  records.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1F2937" } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
  });
  records.columns = headers.map((header, index) => {
    const longest = body.reduce((max,row)=>Math.max(max,String(row[index] ?? "").length),header.length);
    return { width: Math.min(Math.max(longest + 3, 14), 44) };
  });
  records.eachRow((row, rowNumber) => {
    row.eachCell((cell) => {
      cell.alignment = { vertical: "top", wrapText: true };
      cell.border = { bottom: { style: "hair", color: { argb: "FFE5E7EB" } } };
      if (rowNumber > 1 && rowNumber % 2 === 0) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
    });
  });

  records.pageSetup = {orientation:"landscape", fitToPage:true, fitToWidth:1, fitToHeight:0, printTitlesRow:"1:1"};
  let sheetIndex=0;
  for (const [project, rr] of groups) {
    const sheet=workbook.addWorksheet(`P${++sheetIndex} ${project.replace(/[\\/?*:\[\]]/g," ")}`.slice(0,31), {views:[{state:"frozen",ySplit:1}]});
    sheet.columns=records.columns.map(c=>({width:c.width}));
    sheet.addRow(headers); rr.forEach(r=>sheet.addRow(r));
    sheet.autoFilter={from:{row:1,column:1},to:{row:1,column:headers.length}};
    sheet.eachRow((row,n)=>row.eachCell((cell,i)=>{cell.style={...records.getRow(n===1?1:2).getCell(i).style}; if(n>1) cell.fill={type:"pattern",pattern:"solid",fgColor:{argb:n%2===0?"FFF8FAFC":"FFFFFFFF"}};}));
    sheet.pageSetup={orientation:"landscape",fitToPage:true,fitToWidth:1,fitToHeight:0,printTitlesRow:"1:1"};
  }
  const buffer = await workbook.xlsx.writeBuffer();
  downloadBlob(new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `${filename}.xlsx`);
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function populateCategorySelect() {
  if (!dom.adminVideoCategory) return;
  dom.adminVideoCategory.innerHTML = "";
  state.categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = category.name;
    dom.adminVideoCategory.appendChild(option);
  });
  if (!state.categories.length) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Sin categorias disponibles";
    dom.adminVideoCategory.appendChild(option);
  }
}

function renderAdminVideos() {
  if (!dom.adminVideoList) return;
  dom.adminVideoList.innerHTML = "";

  const visibles = state.adminVideos.filter((video) =>
    coincideBusqueda(video, state.adminSearch, true)
  );

  toggleHidden(dom.adminVideoEmpty, state.adminVideos.length > 0);
  toggleHidden(dom.adminVideoCount, !state.adminSearch);
  toggleHidden(dom.adminVideoSearchClear, !state.adminSearch);
  if (state.adminSearch) {
    setText(
      dom.adminVideoCount,
      visibles.length === 0
        ? "Ninguna capacitacion coincide con la busqueda."
        : `${visibles.length} de ${state.adminVideos.length} capacitaciones.`
    );
  }

  visibles.forEach((video) => {
    const card = document.createElement("article");
    card.className = "admin-video-card";
    card.innerHTML = `
      <div>
        <div class="video-meta">
          <span class="category-chip">${escapeHtml(getCategoryName(video))}</span>
          <span class="code-chip">${escapeHtml(getVideoCode(video))}</span>
          <span class="status-pill ${video.active ? "completed" : "pending"}">${video.active ? "Activo" : "Inactivo"}</span>
        </div>
        <h3>${escapeHtml(video.title || "Capacitacion")}</h3>
        <p class="muted">${escapeHtml(video.file_path || "")}</p>
      </div>
      <div class="admin-video-actions">
        <button class="secondary-btn" type="button" data-edit-video="${escapeAttribute(video.id)}">Editar datos</button>
        <button class="secondary-btn" type="button" data-toggle-video="${escapeAttribute(video.id)}">${video.active ? "Desactivar" : "Activar"}</button>
      </div>
    `;
    card.querySelector("[data-edit-video]").addEventListener("click", () => editAdminVideo(video.id));
    card.querySelector("[data-toggle-video]").addEventListener("click", () => toggleAdminVideo(video.id));
    dom.adminVideoList.appendChild(card);
  });
}

function startNewVideoForm() {
  resetVideoForm();
  toggleHidden(dom.videoAdminForm, false);
  if (dom.adminVideoCode) dom.adminVideoCode.focus();
}

function editAdminVideo(videoId) {
  const video = state.adminVideos.find((item) => item.id === videoId);
  if (!video) return;
  dom.adminVideoId.value = video.id;
  dom.adminVideoCategory.value = video.category_id || "";
  dom.adminVideoCode.value = getVideoCode(video);
  dom.adminVideoTitle.value = video.title || "";
  dom.adminVideoDescription.value = video.description || "";
  dom.adminVideoFilePath.value = video.file_path || "";
  dom.adminVideoOrder.value = Number(video.sort_order || 0);
  dom.adminVideoActive.checked = Boolean(video.active);
  toggleHidden(dom.videoAdminForm, false);
  if (dom.videoAdminForm) dom.videoAdminForm.scrollIntoView({ behavior: "smooth", block: "start" });
}

function resetVideoForm() {
  if (dom.videoAdminForm) dom.videoAdminForm.reset();
  if (dom.adminVideoId) dom.adminVideoId.value = "";
  if (dom.adminVideoOrder) dom.adminVideoOrder.value = 0;
  if (dom.adminVideoActive) dom.adminVideoActive.checked = true;
  if (state.categories[0] && dom.adminVideoCategory) dom.adminVideoCategory.value = state.categories[0].id;
  toggleHidden(dom.videoAdminForm, true);
}

async function saveAdminVideo(event) {
  event.preventDefault();
  if (!requireSupabase()) return;
  if (!dom.adminVideoCategory.value) {
    showAlert("Debe existir al menos una categoria para guardar una capacitacion.");
    return;
  }

  if (state.access?.role !== "admin") {
    showAlert("Solo el administrador puede cambiar las capacitaciones.");
    return;
  }

  const id = dom.adminVideoId.value;
  const payload = {
    category_id: dom.adminVideoCategory.value,
    video_code: dom.adminVideoCode.value.trim(),
    title: dom.adminVideoTitle.value.trim(),
    description: dom.adminVideoDescription.value.trim(),
    file_path: dom.adminVideoFilePath.value.trim(),
    sort_order: Number(dom.adminVideoOrder.value || 0),
    active: dom.adminVideoActive.checked
  };

  if (!payload.video_code || !payload.title || !payload.file_path) {
    showAlert("Complete codigo, titulo y file_path para guardar la capacitacion.");
    return;
  }

  // El servidor valida el codigo del administrador antes de guardar.
  const { data: saved, error } = await state.supabase.rpc("ehs_video_save", {
    p_code: state.access.code,
    p_id: id || null,
    p_category_id: payload.category_id,
    p_video_code: payload.video_code,
    p_title: payload.title,
    p_description: payload.description,
    p_file_path: payload.file_path,
    p_sort_order: payload.sort_order,
    p_active: payload.active
  });
  if (error || !saved || !saved.ok) {
    showAlert(`No se pudo guardar la capacitacion. ${error ? error.message : (saved && saved.error) || ""}`);
    return;
  }

  resetVideoForm();
  await Promise.all([loadVideos(), loadAdminVideos()]);
  populateVideoFilter();
  renderLearnerExperience();
}

async function toggleAdminVideo(videoId) {
  if (!requireSupabase()) return;
  const video = state.adminVideos.find((item) => item.id === videoId);
  if (!video) return;

  if (state.access?.role !== "admin") return;
  const { data: res, error } = await state.supabase.rpc("ehs_video_toggle", { p_code: state.access.code, p_id: videoId });
  if (error || !res || !res.ok) {
    showAlert(`No se pudo cambiar el estado del video. ${error ? error.message : (res && res.error) || ""}`);
    return;
  }

  await Promise.all([loadVideos(), loadAdminVideos()]);
  renderLearnerExperience();
}

function setFormBusy(isBusy) {
  if (!dom.employeeForm) return;
  dom.employeeForm.querySelectorAll("input, button").forEach((el) => {
    el.disabled = isBusy;
  });
}

function requireSupabase(show = true) {
  const ready = Boolean(state.supabase);
  if (!ready && show) showAlert("Supabase no esta disponible. Revise la conexion de red y la anon key configurada.");
  return ready;
}

function showAlert(message) {
  if (!dom.appAlert) {
    console.error(message);
    return;
  }
  dom.appAlert.textContent = message;
  dom.appAlert.classList.remove("hidden");
  dom.appAlert.scrollIntoView({ behavior: "smooth", block: "start" });
}

function clearAlert() {
  setText(dom.appAlert, "");
  toggleHidden(dom.appAlert, true);
}

function on(element, eventName, handler) {
  if (element) element.addEventListener(eventName, handler);
}

function setText(element, value) {
  if (element) element.textContent = value;
}

function setClassName(element, value) {
  if (element) element.className = value;
}

function setWidth(element, value) {
  if (element) element.style.width = value;
}

function toggleHidden(element, shouldHide) {
  toggleClass(element, "hidden", shouldHide);
}

function toggleClass(element, className, force) {
  if (element) element.classList.toggle(className, force);
}

function safeJsonParse(value, fallback) {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

function normalize(value) {
  return String(value || "").trim().toLowerCase();
}

function formatDate(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("es-GT", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(new Date(value));
}

function csvCell(value) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttribute(value) {
  return escapeHtml(value);
}
