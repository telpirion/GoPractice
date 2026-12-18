(() => {
  "use strict";

  const TYPE_LABELS = {
    multiple_choice: "Multiple Choice",
    true_false: "True / False",
    code_reading: "Code Reading",
    multiple_answers: "Multiple Answers",
  };

  const LANG_KEYWORDS = {
    go: new Set([
      "break", "case", "chan", "const", "continue", "default", "defer", "else",
      "fallthrough", "for", "func", "go", "goto", "if", "import", "interface",
      "map", "package", "range", "return", "select", "struct", "switch", "type", "var",
    ]),
    python: new Set([
      "and", "as", "assert", "async", "await", "break", "class", "continue", "def",
      "del", "elif", "else", "except", "finally", "for", "from", "if", "import",
      "in", "is", "lambda", "not", "or", "pass", "raise", "return", "try", "while", "with", "yield",
    ]),
    javascript: new Set([
      "async", "await", "break", "case", "catch", "class", "const", "continue", "default",
      "delete", "do", "else", "export", "extends", "finally", "for", "from", "function",
      "if", "import", "in", "instanceof", "let", "new", "of", "return", "static", "super",
      "switch", "this", "throw", "try", "typeof", "var", "void", "while", "yield",
    ]),
    java: new Set([
      "abstract", "break", "case", "catch", "class", "continue", "default", "do", "else",
      "enum", "extends", "final", "finally", "for", "if", "implements", "import", "instanceof",
      "interface", "new", "package", "private", "protected", "public", "record", "return",
      "sealed", "static", "super", "switch", "this", "throw", "throws", "try", "var", "void", "while",
    ]),
    kotlin: new Set([
      "abstract", "as", "break", "by", "catch", "class", "companion", "const", "continue",
      "data", "do", "else", "enum", "finally", "for", "fun", "if", "import", "in", "init",
      "interface", "internal", "is", "lateinit", "object", "open", "override", "package",
      "private", "protected", "public", "return", "sealed", "super", "suspend", "this",
      "throw", "try", "val", "var", "when", "while",
    ]),
    csharp: new Set([
      "abstract", "as", "async", "await", "base", "break", "case", "catch", "class", "const",
      "continue", "default", "do", "else", "enum", "finally", "for", "foreach", "if", "in",
      "interface", "internal", "is", "lock", "namespace", "new", "out", "override", "private",
      "protected", "public", "readonly", "record", "ref", "return", "sealed", "static",
      "struct", "switch", "this", "throw", "try", "typeof", "using", "var", "virtual", "void", "while",
    ]),
    cpp: new Set([
      "auto", "break", "case", "catch", "class", "const", "constexpr", "continue", "default",
      "delete", "do", "else", "enum", "explicit", "extern", "for", "friend", "if", "include",
      "inline", "namespace", "new", "noexcept", "nullptr", "operator", "override", "private",
      "protected", "public", "return", "sizeof", "static", "struct", "switch", "template",
      "this", "throw", "try", "typedef", "typename", "using", "virtual", "void", "while",
    ]),
    bash: new Set(["if", "then", "else", "fi", "for", "in", "do", "done", "export", "cd", "return", "exit"]),
  };

  const LANG_TYPES = {
    go: new Set([
      "any", "bool", "byte", "comparable", "error", "false", "float32", "float64",
      "int", "int8", "int16", "int32", "int64", "nil", "rune", "string", "true",
      "uint", "uint8", "uint16", "uint32", "uint64", "uintptr",
    ]),
    python: new Set(["True", "False", "None", "int", "str", "float", "bool", "list", "dict", "set", "tuple", "bytes", "object"]),
    javascript: new Set(["true", "false", "null", "undefined", "NaN", "Infinity", "Array", "Map", "Set", "Object", "Promise", "String", "Number", "Boolean"]),
    java: new Set(["boolean", "byte", "char", "double", "false", "float", "int", "long", "null", "short", "String", "true", "List", "Map", "Set", "Optional"]),
    kotlin: new Set(["Any", "Boolean", "Byte", "Char", "Double", "false", "Float", "Int", "List", "Long", "Map", "Nothing", "null", "Set", "Short", "String", "true", "Unit"]),
    csharp: new Set(["bool", "byte", "char", "decimal", "double", "false", "float", "int", "long", "null", "object", "short", "string", "Task", "true", "uint", "ulong"]),
    cpp: new Set(["bool", "char", "double", "false", "float", "int", "int64_t", "long", "short", "size_t", "std", "string", "true", "uint32_t", "uint64_t", "unsigned", "vector"]),
  };

  const state = {
    manifest: null,
    lessonCache: new Map(),
    quizCache: new Map(),
    completed: new Set(),
    history: [],
    activeQuiz: null,
    reviewAttempt: null,
    selectedModules: new Set(),
    navFilter: "all",
    reviewFilter: "all",
    currentLessonId: null,
    timerId: null,
    modalAction: null,
  };

  const $ = (id) => document.getElementById(id);

  function storageKey(suffix) {
    const prefix = (state.manifest && state.manifest.course && state.manifest.course.storage_prefix) || "study_guide_v1";
    return `${prefix}_${suffix}`;
  }

  function loadJSONStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }

  function saveJSONStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {
      // Ignore storage quota or private-mode failures.
    }
  }

  function isSafeHref(href) {
    if (typeof href !== "string") return false;
    const trimmed = href.trim();
    if (!trimmed) return false;
    const lower = trimmed.toLowerCase();
    if (lower.startsWith("https://") || lower.startsWith("http://") || lower.startsWith("#")) {
      return true;
    }
    if (trimmed.startsWith("//")) return false;
    const first = trimmed.split("/")[0].split("?")[0].split("#")[0];
    return !first.includes(":");
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function showAlert(message) {
    const box = $("globalAlert");
    box.textContent = message;
    box.classList.remove("hidden");
  }

  function clearAlert() {
    const box = $("globalAlert");
    box.textContent = "";
    box.classList.add("hidden");
  }

  function findClosingDelim(text, start, delim) {
    const n = text.length;
    const dlen = delim.length;
    let i = start;
    while (i <= n - dlen) {
      if (text[i] === "`") {
        const endCode = text.indexOf("`", i + 1);
        if (endCode !== -1) {
          i = endCode + 1;
          continue;
        }
      }
      if (text.startsWith(delim, i)) {
        if (dlen === 1 && i + 1 < n && text[i + 1] === "*") {
          i += 2;
          continue;
        }
        if (i > start && !/\s/.test(text[i - 1])) {
          return i;
        }
      }
      i++;
    }
    return -1;
  }

  function appendInlineText(parent, text) {
    if (!text) return;
    const n = text.length;
    let i = 0;
    let buf = "";

    const flush = () => {
      if (buf) {
        parent.appendChild(document.createTextNode(buf));
        buf = "";
      }
    };

    while (i < n) {
      const ch = text[i];
      if (ch === "`") {
        const end = text.indexOf("`", i + 1);
        if (end !== -1) {
          flush();
          parent.appendChild(el("code", "inline-code", text.slice(i + 1, end)));
          i = end + 1;
          continue;
        }
      }
      if (text.startsWith("**", i) && i + 2 < n && !/\s/.test(text[i + 2])) {
        const end = findClosingDelim(text, i + 2, "**");
        if (end !== -1) {
          flush();
          const strong = document.createElement("strong");
          appendInlineText(strong, text.slice(i + 2, end));
          parent.appendChild(strong);
          i = end + 2;
          continue;
        }
      }
      if (ch === "*" && i + 1 < n && text[i + 1] !== "*" && !/\s/.test(text[i + 1])) {
        const end = findClosingDelim(text, i + 1, "*");
        if (end !== -1) {
          flush();
          const em = document.createElement("em");
          appendInlineText(em, text.slice(i + 1, end));
          parent.appendChild(em);
          i = end + 1;
          continue;
        }
      }
      buf += ch;
      i++;
    }
    flush();
  }

  function appendRuns(parent, runs) {
    if (!Array.isArray(runs)) return;
    for (const run of runs) {
      if (run.t === "text") {
        parent.appendChild(document.createTextNode(run.v || ""));
      } else if (run.t === "code") {
        parent.appendChild(el("code", "inline-code", run.v || ""));
      } else if (run.t === "strong") {
        const strong = document.createElement("strong");
        if (Array.isArray(run.children)) appendRuns(strong, run.children);
        else strong.textContent = run.v || "";
        parent.appendChild(strong);
      } else if (run.t === "em") {
        const em = document.createElement("em");
        if (Array.isArray(run.children)) appendRuns(em, run.children);
        else em.textContent = run.v || "";
        parent.appendChild(em);
      } else if (run.t === "link" && isSafeHref(run.href)) {
        const a = document.createElement("a");
        if (Array.isArray(run.children)) appendRuns(a, run.children);
        else a.textContent = run.v || run.href;
        a.setAttribute("href", run.href);
        if (run.href.startsWith("http://") || run.href.startsWith("https://")) {
          a.setAttribute("target", "_blank");
          a.setAttribute("rel", "noopener noreferrer");
        }
        parent.appendChild(a);
      } else {
        parent.appendChild(document.createTextNode(run.v || ""));
      }
    }
  }

  function normalizeLang(lang) {
    const l = (lang || "text").toLowerCase();
    if (l === "sh" || l === "shell" || l === "zsh") return "bash";
    if (l === "py") return "python";
    if (l === "js" || l === "ts" || l === "typescript" || l === "jsx" || l === "tsx") return "javascript";
    if (l === "kt" || l === "kts") return "kotlin";
    if (l === "cs" || l === "c#") return "csharp";
    if (l === "c" || l === "c++" || l === "cc" || l === "cxx" || l === "h" || l === "hpp") return "cpp";
    return l;
  }

  function appendHighlightedCode(codeEl, source, rawLang) {
    const lang = normalizeLang(rawLang);
    const text = String(source || "");
    if (lang === "text" || lang === "makefile") {
      codeEl.textContent = text;
      return;
    }

    let tokenRe;
    if (lang === "json") {
      tokenRe = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b/g;
    } else if (lang === "bash") {
      tokenRe = /(#[^\n]*)|("(?:\\.|[^"\\])*"|'[^']*')|\b([A-Za-z_][A-Za-z0-9_]*)\b/g;
    } else if (lang === "python") {
      tokenRe = /(#[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(\d+(?:_\d+)*(?:\.\d+)?)\b|\b([A-Za-z_][A-Za-z0-9_]*)\b/g;
    } else {
      // Go and C-family fallback
      tokenRe = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`[^`]*`|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(0[xXoObB][0-9a-fA-F_]+|\d+(?:_\d+)*(?:\.\d+)?)\b|\b([A-Za-z_][A-Za-z0-9_]*)\b/g;
    }

    const keywords = LANG_KEYWORDS[lang] || new Set();
    const types = LANG_TYPES[lang] || new Set();
    let pos = 0;
    let m;

    while ((m = tokenRe.exec(text)) !== null) {
      if (m.index > pos) {
        codeEl.appendChild(document.createTextNode(text.slice(pos, m.index)));
      }
      if (lang === "json") {
        if (m[1]) {
          codeEl.appendChild(el("span", m[2] ? "tok-kw" : "tok-str", m[1]));
          if (m[2]) codeEl.appendChild(document.createTextNode(m[2]));
        } else if (m[3]) {
          codeEl.appendChild(el("span", "tok-type", m[3]));
        } else {
          codeEl.appendChild(el("span", "tok-num", m[0]));
        }
      } else if (lang === "bash") {
        if (m[1]) codeEl.appendChild(el("span", "tok-com", m[1]));
        else if (m[2]) codeEl.appendChild(el("span", "tok-str", m[2]));
        else if (m[3] && keywords.has(m[3])) codeEl.appendChild(el("span", "tok-kw", m[3]));
        else codeEl.appendChild(document.createTextNode(m[0]));
      } else {
        if (m[1]) codeEl.appendChild(el("span", "tok-com", m[1]));
        else if (m[2]) codeEl.appendChild(el("span", "tok-str", m[2]));
        else if (m[3]) codeEl.appendChild(el("span", "tok-num", m[3]));
        else if (m[4] && keywords.has(m[4])) codeEl.appendChild(el("span", "tok-kw", m[4]));
        else if (m[4] && types.has(m[4])) codeEl.appendChild(el("span", "tok-type", m[4]));
        else codeEl.appendChild(document.createTextNode(m[0]));
      }
      pos = m.index + m[0].length;
    }
    if (pos < text.length) {
      codeEl.appendChild(document.createTextNode(text.slice(pos)));
    }
  }

  function makeCopyButton(value) {
    const btn = el("button", "copy-mini-btn", "Copy");
    btn.type = "button";
    btn.addEventListener("click", async () => {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(value);
          btn.textContent = "Copied";
        } else {
          btn.textContent = "Select text";
        }
      } catch (_) {
        btn.textContent = "Copy failed";
      }
      window.setTimeout(() => {
        btn.textContent = "Copy";
      }, 1500);
    });
    return btn;
  }

  function buildCodeBlock(code, lang) {
    const wrap = el("div", "code-block");
    const head = el("div", "code-block-head");
    head.appendChild(el("span", "", lang || "text"));
    head.appendChild(makeCopyButton(code));
    wrap.appendChild(head);

    const pre = document.createElement("pre");
    const codeEl = document.createElement("code");
    appendHighlightedCode(codeEl, code, lang);
    pre.appendChild(codeEl);
    wrap.appendChild(pre);
    return wrap;
  }

  function openModal(title, message, confirmLabel, danger, onConfirm) {
    $("modalTitle").textContent = title;
    $("modalMessage").textContent = message;
    const confirmBtn = $("modalConfirmBtn");
    confirmBtn.textContent = confirmLabel;
    confirmBtn.className = danger ? "btn btn-danger" : "btn btn-primary";
    state.modalAction = onConfirm;
    $("confirmModal").classList.remove("hidden");
    confirmBtn.focus();
  }

  function closeModal() {
    state.modalAction = null;
    $("confirmModal").classList.add("hidden");
  }

  function closeMobileSidebar() {
    $("courseSidebar").classList.remove("is-open");
    $("sidebarBackdrop").classList.add("hidden");
    $("sidebarToggleBtn").setAttribute("aria-expanded", "false");
  }

  function formatDuration(seconds) {
    const s = Math.max(0, Math.floor(seconds));
    const mins = Math.floor(s / 60);
    const rem = s % 60;
    return mins > 0 ? `${mins}m ${String(rem).padStart(2, "0")}s` : `${rem}s`;
  }

  function groupedLessons() {
    const order = (state.manifest.course && state.manifest.course.group_order) || [];
    const map = new Map();
    for (const g of order) map.set(g, []);
    for (const lesson of state.manifest.lessons) {
      if (!map.has(lesson.group)) map.set(lesson.group, []);
      map.get(lesson.group).push(lesson);
    }
    return Array.from(map.entries()).filter(([, items]) => items.length > 0);
  }

  function isTodoLesson(lesson) {
    return Boolean(lesson && lesson.status === "todo");
  }

  function updateChrome() {
    const { course, lessons, total_questions } = state.manifest;
    const readyCount = lessons.filter((l) => !isTodoLesson(l)).length;
    const quizLessons = lessons.filter((l) => l.question_count > 0).length;
    document.title = course.title;
    $("brandBadgeText").textContent = course.badge || course.title;
    $("courseTitle").textContent = course.title;
    $("courseSubtitle").textContent = course.subtitle || "";
    $("courseDisclaimer").textContent = course.disclaimer || "";
    $("quizBankSummary").textContent =
      `Canvas-style interactive quiz covering ${total_questions} questions across ${quizLessons || readyCount} lessons. Progress stays in your browser.`;

    const repoLink = $("topNavRepo");
    if (isSafeHref(course.repo_url)) {
      repoLink.setAttribute("href", course.repo_url);
      repoLink.classList.remove("hidden");
    } else {
      repoLink.classList.add("hidden");
    }

    const siteLink = $("topNavSite");
    if (isSafeHref(course.site_url)) {
      siteLink.setAttribute("href", course.site_url);
      siteLink.textContent = course.site_label || "Study Hub";
      siteLink.classList.remove("hidden");
    }
  }

  function updateProgressWidgets() {
    const lessons = state.manifest.lessons;
    const ready = lessons.filter((l) => !isTodoLesson(l));
    const todoCount = lessons.length - ready.length;
    const total = ready.length;
    const done = ready.filter((l) => state.completed.has(l.id)).length;

    $("progressCount").textContent = `${done} / ${total}`;
    const bar = $("progressBar");
    bar.max = Math.max(1, total);
    bar.value = done;
    if (done === total && total > 0) {
      $("progressSub").textContent = todoCount > 0 ? `All ready lessons complete (${todoCount} TODO).` : "All lessons marked complete.";
    } else {
      $("progressSub").textContent = todoCount > 0 ? `${todoCount} manual TODO stub${todoCount === 1 ? "" : "s"} queued.` : "Saved locally in your browser.";
    }

    $("statLessons").textContent = String(total);
    const todoSub = $("statTodoSub");
    if (todoSub) {
      if (todoCount > 0) {
        todoSub.textContent = `+ ${todoCount} TODO stub${todoCount === 1 ? "" : "s"}`;
        todoSub.classList.remove("hidden");
      } else {
        todoSub.classList.add("hidden");
      }
    }
    $("statCompleted").textContent = String(done);
    $("statQuestions").textContent = String(state.manifest.total_questions || 0);

    if (state.history.length > 0) {
      const best = Math.max(...state.history.map((h) => h.percent));
      $("statBestScore").textContent = `${best}%`;
    } else {
      $("statBestScore").textContent = "--";
    }

    const nextUnread = ready.find((l) => !state.completed.has(l.id)) || ready[0] || lessons[0];
    const startBtn = $("startContinueBtn");
    if (nextUnread) {
      startBtn.textContent = done > 0 && done < total ? `Continue: Lesson ${nextUnread.number}` : "Start Learning";
      startBtn.onclick = () => {
        window.location.hash = `#lesson/${encodeURIComponent(nextUnread.id)}`;
      };
    }

    if (state.currentLessonId && state.currentLessonId !== "cheat-sheet") {
      syncCompleteButton(state.currentLessonId);
    }
  }

  function renderSidebar() {
    const container = $("sidebarLessonGroups");
    container.replaceChildren();
    for (const [groupName, items] of groupedLessons()) {
      const section = el("div", "sidebar-group");
      section.appendChild(el("h3", "sidebar-group-title", groupName));
      for (const lesson of items) {
        const a = el("a", "side-lesson-link");
        a.href = `#lesson/${encodeURIComponent(lesson.id)}`;
        a.dataset.lessonId = lesson.id;
        const todo = isTodoLesson(lesson);
        const done = !todo && state.completed.has(lesson.id);
        const dotClass = done ? "status-dot is-done" : (todo ? "status-dot is-todo" : "status-dot");
        const dot = el("span", dotClass, done ? "\u2713" : "");
        dot.setAttribute("aria-hidden", "true");
        a.appendChild(dot);
        a.appendChild(el("span", "", `${String(lesson.number).padStart(2, "0")}. ${lesson.title}`));
        a.addEventListener("click", closeMobileSidebar);
        section.appendChild(a);
      }
      container.appendChild(section);
    }
  }

  function highlightActiveNav(activeKey, lessonId) {
    ["topNavModules", "topNavCheat", "topNavQuiz"].forEach((id) => $(id).classList.remove("is-active"));
    ["sideLinkModules", "sideLinkCheat", "sideLinkQuiz"].forEach((id) => $(id).classList.remove("is-active"));
    if (activeKey === "modules" || activeKey === "lesson") {
      $("topNavModules").classList.add("is-active");
    }
    if (activeKey === "modules") $("sideLinkModules").classList.add("is-active");
    if (activeKey === "cheat") {
      $("topNavCheat").classList.add("is-active");
      $("sideLinkCheat").classList.add("is-active");
    }
    if (activeKey === "quiz") {
      $("topNavQuiz").classList.add("is-active");
      $("sideLinkQuiz").classList.add("is-active");
    }
    document.querySelectorAll(".side-lesson-link").forEach((link) => {
      link.classList.toggle("is-active", activeKey === "lesson" && link.dataset.lessonId === lessonId);
    });
  }

  function renderModulesView() {
    const container = $("modulesContainer");
    container.replaceChildren();
    for (const [groupName, items] of groupedLessons()) {
      const box = el("div", "card module-box");
      const head = el("div", "module-box-head");
      head.appendChild(el("h2", "module-box-title", groupName));
      const readyInGroup = items.filter((l) => !isTodoLesson(l));
      const todoInGroup = items.length - readyInGroup.length;
      const doneInGroup = readyInGroup.filter((l) => state.completed.has(l.id)).length;
      const groupSummary = todoInGroup > 0
        ? `${doneInGroup} / ${readyInGroup.length} done (${todoInGroup} TODO)`
        : `${doneInGroup} / ${items.length} done`;
      head.appendChild(el("span", "meta-text", groupSummary));
      box.appendChild(head);

      for (const lesson of items) {
        const todo = isTodoLesson(lesson);
        const row = el("div", todo ? "module-row is-todo" : "module-row");
        const left = el("div", "module-row-left");
        left.appendChild(el("span", "module-num", String(lesson.number).padStart(2, "0")));

        const textWrap = document.createElement("div");
        const titleLink = el("a", "module-row-title", lesson.title);
        titleLink.href = `#lesson/${encodeURIComponent(lesson.id)}`;
        textWrap.appendChild(titleLink);
        textWrap.appendChild(el("p", "module-row-sub", lesson.subtitle));
        left.appendChild(textWrap);
        row.appendChild(left);

        const right = el("div", "module-row-right");
        if (todo) {
          right.appendChild(el("span", "pill pill-amber", "TODO"));
        }
        if (lesson.optional) {
          right.appendChild(el("span", "pill pill-muted", "Optional"));
        }
        right.appendChild(el("span", "meta-text", `${lesson.estimated_minutes} min`));
        if (lesson.question_count > 0) {
          right.appendChild(el("span", "pill pill-muted", `${lesson.question_count} Qs`));
        }
        if (!todo && state.completed.has(lesson.id)) {
          right.appendChild(el("span", "pill pill-green", "Done"));
        }
        row.appendChild(right);
        box.appendChild(row);
      }
      container.appendChild(box);
    }
  }

  function syncCompleteButton(lessonId) {
    const btn = $("toggleCompleteBtn");
    const done = state.completed.has(lessonId);
    btn.setAttribute("aria-pressed", String(done));
    btn.textContent = done ? "\u2713 Completed" : "Mark Complete";
    btn.className = done ? "btn btn-success" : "btn btn-secondary";
  }

  function renderBlocks(container, blocks) {
    container.replaceChildren();
    for (const block of blocks) {
      if (block.type === "heading") {
        const level = Math.min(4, Math.max(2, block.level || 2));
        const h = document.createElement(`h${level}`);
        if (block.id) h.id = block.id;
        appendRuns(h, block.runs);
        container.appendChild(h);
      } else if (block.type === "paragraph") {
        const p = document.createElement("p");
        appendRuns(p, block.runs);
        container.appendChild(p);
      } else if (block.type === "code") {
        container.appendChild(buildCodeBlock(block.code, block.lang));
      } else if (block.type === "blockquote") {
        const bq = document.createElement("blockquote");
        appendRuns(bq, block.runs);
        container.appendChild(bq);
      } else if (block.type === "hr") {
        container.appendChild(document.createElement("hr"));
      } else if (block.type === "list") {
        const listEl = document.createElement(block.ordered ? "ol" : "ul");
        for (const item of block.items || []) {
          const li = document.createElement("li");
          for (const part of item.parts || []) {
            if (part.type === "runs") {
              const span = document.createElement("span");
              appendRuns(span, part.runs);
              li.appendChild(span);
            } else if (part.type === "code") {
              li.appendChild(buildCodeBlock(part.code, part.lang));
            }
          }
          listEl.appendChild(li);
        }
        container.appendChild(listEl);
      } else if (block.type === "table") {
        const wrap = el("div", "table-wrap");
        const table = document.createElement("table");
        const thead = document.createElement("thead");
        const hr = document.createElement("tr");
        for (const cellRuns of block.headers || []) {
          const th = document.createElement("th");
          appendRuns(th, cellRuns);
          hr.appendChild(th);
        }
        thead.appendChild(hr);
        table.appendChild(thead);

        const tbody = document.createElement("tbody");
        for (const rowCells of block.rows || []) {
          const tr = document.createElement("tr");
          for (const cellRuns of rowCells) {
            const td = document.createElement("td");
            appendRuns(td, cellRuns);
            tr.appendChild(td);
          }
          tbody.appendChild(tr);
        }
        table.appendChild(tbody);
        wrap.appendChild(table);
        container.appendChild(wrap);
      }
    }
  }

  function makeCommandChip(label, cmd) {
    const chip = el("div", "cmd-chip");
    chip.appendChild(el("span", "cmd-label", label));
    chip.appendChild(el("code", "cmd-text", cmd));
    chip.appendChild(makeCopyButton(cmd));
    return chip;
  }

  async function loadLessonEntry(entry, isCheatSheet) {
    clearAlert();
    let doc = state.lessonCache.get(entry.id);
    if (!doc) {
      const res = await fetch(`./${entry.lesson_file}`, { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status} loading ${entry.lesson_file}`);
      doc = await res.json();
      state.lessonCache.set(entry.id, doc);
    }

    state.currentLessonId = entry.id;
    const { course, lessons } = state.manifest;

    const todo = !isCheatSheet && isTodoLesson(entry);
    $("lessonGroupPill").textContent = isCheatSheet ? "Quick Reference" : `Lesson ${String(entry.number).padStart(2, "0")} / ${entry.group}`;
    $("lessonOptionalPill").classList.toggle("hidden", !entry.optional);
    const todoPill = $("lessonTodoPill");
    if (todoPill) todoPill.classList.toggle("hidden", !todo);
    const todoBanner = $("lessonTodoBanner");
    if (todoBanner) todoBanner.classList.toggle("hidden", !todo);
    $("lessonDuration").textContent = `${entry.estimated_minutes} min read`;
    $("lessonTitle").textContent = entry.title;
    $("lessonSubtitle").textContent = entry.subtitle;

    const completeBtn = $("toggleCompleteBtn");
    if (isCheatSheet || todo) {
      completeBtn.classList.add("hidden");
    } else {
      completeBtn.classList.remove("hidden");
      syncCompleteButton(entry.id);
    }

    const cmdBar = $("lessonCommands");
    cmdBar.replaceChildren();
    if (entry.test) cmdBar.appendChild(makeCommandChip("Test", entry.test));
    if (entry.run && entry.run !== entry.test) cmdBar.appendChild(makeCommandChip("Run", entry.run));

    const linksBar = $("lessonLinks");
    linksBar.replaceChildren();
    if (isSafeHref(course.repo_url)) {
      const branch = course.repo_branch || "main";
      const exLink = el("a", "", `Open ${entry.exercise}/ on GitHub`);
      exLink.href = `${course.repo_url}/tree/${encodeURIComponent(branch)}/${entry.exercise}`;
      exLink.target = "_blank";
      exLink.rel = "noopener noreferrer";
      linksBar.appendChild(exLink);

      const mdLink = el("a", "", `View raw ${entry.source_md}`);
      mdLink.href = `${course.repo_url}/blob/${encodeURIComponent(branch)}/${entry.source_md}`;
      mdLink.target = "_blank";
      mdLink.rel = "noopener noreferrer";
      linksBar.appendChild(mdLink);
    }

    const tagsBar = $("lessonTags");
    tagsBar.replaceChildren();
    for (const tag of entry.tags || []) {
      tagsBar.appendChild(el("span", "pill pill-muted", `#${tag}`));
    }

    const tocEl = $("lessonToc");
    tocEl.replaceChildren();
    const tocItems = (doc.toc || []).filter((t) => t.level === 2);
    if (tocItems.length > 1) {
      tocEl.appendChild(el("span", "toc-label", "On this page:"));
      for (const t of tocItems) {
        const a = el("a", "", t.text);
        a.href = `#${t.id}`;
        a.addEventListener("click", (e) => {
          e.preventDefault();
          const target = document.getElementById(t.id);
          if (target) target.scrollIntoView({ behavior: "smooth" });
        });
        tocEl.appendChild(a);
      }
      tocEl.classList.remove("hidden");
    } else {
      tocEl.classList.add("hidden");
    }

    renderBlocks($("lessonBody"), doc.blocks || []);

    const cta = $("lessonQuizCta");
    if (!isCheatSheet && entry.question_count > 0) {
      $("lessonQuizCtaText").textContent = `${entry.question_count} targeted questions covering this exercise and its pitfalls.`;
      $("launchLessonQuizBtn").onclick = () => {
        state.selectedModules = new Set([entry.id]);
        $("quizModeSelect").value = "practice";
        $("quizCountSelect").value = "all";
        window.location.hash = "#quiz";
        startQuizFromSelection();
      };
      cta.classList.remove("hidden");
    } else {
      cta.classList.add("hidden");
    }

    const prevLink = $("prevLessonLink");
    const nextLink = $("nextLessonLink");
    if (isCheatSheet) {
      prevLink.href = "#modules";
      prevLink.textContent = "\u2190 Back to Modules";
      prevLink.classList.remove("hidden");
      nextLink.href = "#quiz";
      nextLink.textContent = "Practice Quiz \u2192";
      nextLink.classList.remove("hidden");
    } else {
      const idx = lessons.findIndex((l) => l.id === entry.id);
      if (idx > 0) {
        const prev = lessons[idx - 1];
        prevLink.href = `#lesson/${encodeURIComponent(prev.id)}`;
        prevLink.textContent = `\u2190 ${String(prev.number).padStart(2, "0")}. ${prev.title}`;
        prevLink.classList.remove("hidden");
      } else {
        prevLink.classList.add("hidden");
      }
      if (idx >= 0 && idx < lessons.length - 1) {
        const next = lessons[idx + 1];
        nextLink.href = `#lesson/${encodeURIComponent(next.id)}`;
        nextLink.textContent = `${String(next.number).padStart(2, "0")}. ${next.title} \u2192`;
        nextLink.classList.remove("hidden");
      } else {
        nextLink.href = "#quiz";
        nextLink.textContent = "Finish with Practice Quiz \u2192";
        nextLink.classList.remove("hidden");
      }
    }

    window.scrollTo({ top: 0 });
  }

  /* ========================================================================
     Practice Quiz Engine
     ======================================================================== */
  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function renderQuizSetup() {
    $("quizSetupScreen").classList.remove("hidden");
    $("quizActiveScreen").classList.add("hidden");
    $("quizReviewScreen").classList.add("hidden");
    stopTimer();

    const banner = $("resumeBanner");
    if (state.activeQuiz) {
      const answered = Object.keys(state.activeQuiz.answers).filter((k) => {
        const v = state.activeQuiz.answers[k];
        return Array.isArray(v) ? v.length > 0 : Boolean(v);
      }).length;
      $("resumeBannerMeta").textContent =
        `${state.activeQuiz.mode === "practice" ? "Practice" : "Exam"} mode -- ${answered} of ${state.activeQuiz.questions.length} answered.`;
      banner.classList.remove("hidden");
    } else {
      banner.classList.add("hidden");
    }

    const grid = $("quizModuleGrid");
    grid.replaceChildren();
    for (const lesson of state.manifest.lessons) {
      if (!lesson.quiz_file || lesson.question_count === 0) continue;
      const label = el("label", "module-check");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = state.selectedModules.has(lesson.id);
      cb.addEventListener("change", () => {
        if (cb.checked) state.selectedModules.add(lesson.id);
        else state.selectedModules.delete(lesson.id);
        updateMatchingCount();
      });
      label.appendChild(cb);

      const info = document.createElement("div");
      info.appendChild(el("span", "module-check-title", `${String(lesson.number).padStart(2, "0")}. ${lesson.title}`));
      const sub = `${lesson.question_count} questions${lesson.optional ? " (optional)" : ""}`;
      info.appendChild(el("span", "meta-text", sub));
      label.appendChild(info);
      grid.appendChild(label);
    }

    updateMatchingCount();
    renderHistory();
  }

  function updateMatchingCount() {
    const count = state.manifest.lessons
      .filter((l) => state.selectedModules.has(l.id))
      .reduce((acc, l) => acc + (l.question_count || 0), 0);
    $("matchingCountText").textContent = `${count} matching question${count === 1 ? "" : "s"} selected`;
    $("startQuizBtn").disabled = count === 0;
  }

  function renderHistory() {
    const wrap = $("historyContainer");
    wrap.replaceChildren();
    if (state.history.length === 0) {
      wrap.appendChild(el("p", "meta-text", "No completed attempts yet."));
      return;
    }

    const table = el("table", "history-table");
    const thead = document.createElement("thead");
    const hr = document.createElement("tr");
    ["Date", "Mode", "Score", "Time", ""].forEach((h) => hr.appendChild(el("th", "", h)));
    thead.appendChild(hr);
    table.appendChild(thead);

    const tbody = document.createElement("tbody");
    for (const attempt of state.history.slice(0, 15)) {
      const tr = document.createElement("tr");
      tr.appendChild(el("td", "", new Date(attempt.finishedAt).toLocaleString()));
      tr.appendChild(el("td", "", attempt.mode === "practice" ? "Practice" : "Exam"));
      tr.appendChild(el("td", "", `${attempt.percent}% (${attempt.earnedPoints}/${attempt.totalPoints} pts)`));
      tr.appendChild(el("td", "", formatDuration(attempt.elapsedSeconds)));
      const actionTd = document.createElement("td");
      const btn = el("button", "btn-link", "Review");
      btn.type = "button";
      btn.addEventListener("click", () => {
        state.reviewAttempt = attempt;
        state.reviewFilter = "all";
        renderQuizReview();
      });
      actionTd.appendChild(btn);
      tr.appendChild(actionTd);
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    wrap.appendChild(table);
  }

  async function loadQuizQuestions(lesson) {
    if (state.quizCache.has(lesson.id)) return state.quizCache.get(lesson.id);
    const res = await fetch(`./${lesson.quiz_file}`, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status} loading ${lesson.quiz_file}`);
    const data = await res.json();
    state.quizCache.set(lesson.id, data);
    return data;
  }

  async function startQuizFromSelection() {
    clearAlert();
    const chosenLessons = state.manifest.lessons.filter((l) => state.selectedModules.has(l.id) && l.quiz_file);
    if (chosenLessons.length === 0) return;

    try {
      const batches = await Promise.all(chosenLessons.map(loadQuizQuestions));
      let pool = batches.flat().map((q) => ({ ...q, options: q.options.slice() }));
      const shouldShuffle = $("quizShuffleCheck").checked;
      if (shouldShuffle) {
        pool = shuffle(pool);
        for (const q of pool) {
          if (q.type !== "true_false") q.options = shuffle(q.options);
        }
      }

      const countVal = $("quizCountSelect").value;
      if (countVal !== "all") {
        const limit = parseInt(countVal, 10);
        if (Number.isFinite(limit) && limit > 0) pool = pool.slice(0, limit);
      }

      const timerMins = parseInt($("quizTimerSelect").value, 10) || 0;
      const now = Date.now();
      state.activeQuiz = {
        id: `attempt_${now}`,
        mode: $("quizModeSelect").value,
        startedAt: now,
        deadlineAt: timerMins > 0 ? now + timerMins * 60 * 1000 : null,
        currentIndex: 0,
        questions: pool,
        answers: {},
        checked: {},
        flagged: {},
      };
      state.navFilter = "all";
      saveJSONStorage(storageKey("active_quiz"), state.activeQuiz);
      renderActiveQuiz();
    } catch (err) {
      showAlert(`Could not start quiz: ${err.message}`);
    }
  }

  function isQuestionAnswered(quiz, q) {
    const val = quiz.answers[q.id];
    return Array.isArray(val) ? val.length > 0 : Boolean(val);
  }

  function isQuestionCorrect(q, answer) {
    if (q.type === "multiple_answers") {
      const expected = new Set(q.correct_option_ids || []);
      const got = new Set(Array.isArray(answer) ? answer : []);
      if (expected.size !== got.size) return false;
      for (const id of expected) {
        if (!got.has(id)) return false;
      }
      return true;
    }
    return answer === q.correct_option_id;
  }

  function stopTimer() {
    if (state.timerId !== null) {
      window.clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function startTimer() {
    stopTimer();
    const badge = $("examTimer");
    if (!state.activeQuiz || !state.activeQuiz.deadlineAt) {
      badge.classList.add("hidden");
      return;
    }
    badge.classList.remove("hidden");
    const tick = () => {
      if (!state.activeQuiz || !state.activeQuiz.deadlineAt) {
        stopTimer();
        return;
      }
      const remaining = Math.ceil((state.activeQuiz.deadlineAt - Date.now()) / 1000);
      if (remaining <= 0) {
        badge.textContent = "0m 00s";
        stopTimer();
        submitActiveQuiz();
        return;
      }
      badge.textContent = formatDuration(remaining);
      badge.classList.toggle("is-low", remaining <= 60);
    };
    tick();
    state.timerId = window.setInterval(tick, 1000);
  }

  function renderActiveQuiz() {
    const quiz = state.activeQuiz;
    if (!quiz || quiz.questions.length === 0) {
      renderQuizSetup();
      return;
    }

    $("quizSetupScreen").classList.add("hidden");
    $("quizActiveScreen").classList.remove("hidden");
    $("quizReviewScreen").classList.add("hidden");
    startTimer();

    const q = quiz.questions[quiz.currentIndex];
    const isPractice = quiz.mode === "practice";
    const isChecked = isPractice && Boolean(quiz.checked[q.id]);
    const isFlagged = Boolean(quiz.flagged[q.id]);

    $("questionCounter").textContent = `Question ${quiz.currentIndex + 1} of ${quiz.questions.length}`;
    $("questionPoints").textContent = `${q.points || 1} pt${(q.points || 1) === 1 ? "" : "s"}`;
    $("questionType").textContent = TYPE_LABELS[q.type] || q.type;
    $("questionTopic").textContent = q.topic || "";

    const flagBtn = $("flagQuestionBtn");
    flagBtn.textContent = isFlagged ? "Flagged" : "Flag for review";
    flagBtn.setAttribute("aria-pressed", String(isFlagged));
    flagBtn.classList.toggle("is-flagged", isFlagged);

    const promptEl = $("questionPrompt");
    promptEl.replaceChildren();
    appendInlineText(promptEl, q.prompt);

    const codeWrap = $("questionCodeWrap");
    codeWrap.replaceChildren();
    if (q.code) {
      codeWrap.appendChild(buildCodeBlock(q.code, q.lang || state.manifest.course.default_lang || "text"));
      codeWrap.classList.remove("hidden");
    } else {
      codeWrap.classList.add("hidden");
    }

    const optsEl = $("questionOptions");
    optsEl.replaceChildren();
    const isMulti = q.type === "multiple_answers";
    const currentAns = quiz.answers[q.id];
    const correctSet = new Set(isMulti ? q.correct_option_ids || [] : [q.correct_option_id]);

    for (const opt of q.options) {
      const selected = isMulti ? Array.isArray(currentAns) && currentAns.includes(opt.id) : currentAns === opt.id;
      const row = el("label", "option-row");
      if (selected) row.classList.add("is-selected");
      if (isChecked) {
        if (correctSet.has(opt.id)) row.classList.add("is-correct");
        else if (selected) row.classList.add("is-wrong");
      }

      const input = document.createElement("input");
      input.type = isMulti ? "checkbox" : "radio";
      input.name = `q_${q.id}`;
      input.value = opt.id;
      input.checked = selected;
      input.addEventListener("change", () => {
        if (isMulti) {
          const next = new Set(Array.isArray(quiz.answers[q.id]) ? quiz.answers[q.id] : []);
          if (input.checked) next.add(opt.id);
          else next.delete(opt.id);
          quiz.answers[q.id] = Array.from(next);
        } else {
          quiz.answers[q.id] = opt.id;
        }
        delete quiz.checked[q.id];
        saveJSONStorage(storageKey("active_quiz"), quiz);
        renderActiveQuiz();
      });
      row.appendChild(input);

      const body = el("div", "option-body");
      appendInlineText(body, opt.text);
      if (isChecked && opt.rationale) {
        const rat = el("div", "option-rationale");
        appendInlineText(rat, opt.rationale);
        body.appendChild(rat);
      }
      row.appendChild(body);
      optsEl.appendChild(row);
    }

    const checkRow = $("practiceCheckRow");
    if (isPractice) {
      checkRow.classList.remove("hidden");
      $("checkAnswerBtn").disabled = !isQuestionAnswered(quiz, q);
    } else {
      checkRow.classList.add("hidden");
    }

    const fb = $("questionFeedback");
    fb.replaceChildren();
    if (isChecked) {
      const correct = isQuestionCorrect(q, currentAns);
      fb.className = correct ? "feedback-box is-correct" : "feedback-box is-wrong";
      fb.appendChild(el("strong", "", correct ? "Correct." : "Not quite."));
      const p = document.createElement("p");
      appendInlineText(p, q.solution);
      fb.appendChild(p);
    } else {
      fb.className = "feedback-box hidden";
    }

    $("prevQuestionBtn").disabled = quiz.currentIndex === 0;
    const nextBtn = $("nextQuestionBtn");
    if (quiz.currentIndex === quiz.questions.length - 1) {
      nextBtn.textContent = "Review & Submit";
    } else {
      nextBtn.textContent = "Next \u2192";
    }

    $("examModeLabel").textContent = isPractice ? "Practice mode (instant feedback)" : "Exam mode (graded at end)";
    renderQuestionNav();
  }

  function renderQuestionNav() {
    const quiz = state.activeQuiz;
    const grid = $("questionNavGrid");
    grid.replaceChildren();

    document.querySelectorAll("[data-nav-filter]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.navFilter === state.navFilter);
    });

    let answeredCount = 0;
    let flaggedCount = 0;
    quiz.questions.forEach((q, idx) => {
      const answered = isQuestionAnswered(quiz, q);
      const flagged = Boolean(quiz.flagged[q.id]);
      if (answered) answeredCount++;
      if (flagged) flaggedCount++;

      if (state.navFilter === "unanswered" && answered) return;
      if (state.navFilter === "flagged" && !flagged) return;

      const btn = el("button", "q-nav-btn", String(idx + 1));
      btn.type = "button";
      btn.setAttribute("aria-label", `Jump to question ${idx + 1}`);
      if (answered) btn.classList.add("is-answered");
      if (flagged) btn.classList.add("is-flagged");
      if (idx === quiz.currentIndex) btn.classList.add("is-current");
      btn.addEventListener("click", () => {
        quiz.currentIndex = idx;
        saveJSONStorage(storageKey("active_quiz"), quiz);
        renderActiveQuiz();
      });
      grid.appendChild(btn);
    });

    $("navSummaryText").textContent = `${answeredCount}/${quiz.questions.length} answered, ${flaggedCount} flagged`;
  }

  function submitActiveQuiz() {
    const quiz = state.activeQuiz;
    if (!quiz) return;
    stopTimer();

    let earnedPoints = 0;
    let totalPoints = 0;
    let correctCount = 0;

    const results = quiz.questions.map((q) => {
      const pts = q.points || 1;
      totalPoints += pts;
      const answer = quiz.answers[q.id] ?? null;
      const correct = isQuestionCorrect(q, answer);
      if (correct) {
        earnedPoints += pts;
        correctCount++;
      }
      return {
        question: q,
        answer,
        correct,
        flagged: Boolean(quiz.flagged[q.id]),
      };
    });

    const finishedAt = Date.now();
    const attempt = {
      id: quiz.id,
      mode: quiz.mode,
      startedAt: quiz.startedAt,
      finishedAt,
      elapsedSeconds: Math.max(1, Math.round((finishedAt - quiz.startedAt) / 1000)),
      earnedPoints,
      totalPoints,
      correctCount,
      totalQuestions: quiz.questions.length,
      percent: totalPoints > 0 ? Math.round((earnedPoints / totalPoints) * 100) : 0,
      results,
    };

    state.history.unshift(attempt);
    state.history = state.history.slice(0, 25);
    state.activeQuiz = null;
    state.reviewAttempt = attempt;
    state.reviewFilter = "all";

    saveJSONStorage(storageKey("history"), state.history);
    window.localStorage.removeItem(storageKey("active_quiz"));
    updateProgressWidgets();
    renderQuizReview();
  }

  function renderQuizReview() {
    const attempt = state.reviewAttempt;
    if (!attempt) {
      renderQuizSetup();
      return;
    }

    $("quizSetupScreen").classList.add("hidden");
    $("quizActiveScreen").classList.add("hidden");
    $("quizReviewScreen").classList.remove("hidden");
    stopTimer();

    $("reviewMeta").textContent =
      `${attempt.mode === "practice" ? "Practice" : "Exam"} mode -- submitted ${new Date(attempt.finishedAt).toLocaleString()}`;
    $("reviewScorePct").textContent = `${attempt.percent}%`;
    $("reviewPoints").textContent = `${attempt.earnedPoints} / ${attempt.totalPoints}`;
    $("reviewCorrect").textContent = `${attempt.correctCount} / ${attempt.totalQuestions}`;
    $("reviewElapsed").textContent = formatDuration(attempt.elapsedSeconds);

    const byLesson = new Map();
    for (const r of attempt.results) {
      const lid = r.question.lesson_id || "general";
      if (!byLesson.has(lid)) byLesson.set(lid, { correct: 0, total: 0 });
      const entry = byLesson.get(lid);
      entry.total++;
      if (r.correct) entry.correct++;
    }

    const breakdown = $("reviewBreakdown");
    breakdown.replaceChildren();
    for (const [lid, counts] of byLesson.entries()) {
      const lesson = state.manifest.lessons.find((l) => l.id === lid);
      const row = el("div", "breakdown-row");
      const label = lesson ? el("a", "", `${String(lesson.number).padStart(2, "0")}. ${lesson.title}`) : el("span", "", lid);
      if (lesson) label.href = `#lesson/${encodeURIComponent(lesson.id)}`;
      row.appendChild(label);

      const bar = document.createElement("progress");
      bar.className = "progress-bar";
      bar.max = counts.total;
      bar.value = counts.correct;
      row.appendChild(bar);

      row.appendChild(el("span", "meta-text", `${counts.correct} / ${counts.total}`));
      breakdown.appendChild(row);
    }

    renderReviewItems();
  }

  function renderReviewItems() {
    const attempt = state.reviewAttempt;
    document.querySelectorAll("[data-review-filter]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.reviewFilter === state.reviewFilter);
    });

    const wrap = $("reviewItemsContainer");
    wrap.replaceChildren();
    const filtered = attempt.results.filter((r) => {
      if (state.reviewFilter === "incorrect") return !r.correct;
      if (state.reviewFilter === "flagged") return r.flagged;
      return true;
    });

    if (filtered.length === 0) {
      wrap.appendChild(el("p", "meta-text", "No questions match this filter."));
      return;
    }

    filtered.forEach((r) => {
      const q = r.question;
      const num = attempt.results.indexOf(r) + 1;
      const card = el("div", `card review-item ${r.correct ? "is-correct" : "is-wrong"}`);

      const head = el("div", "question-head");
      const left = el("div", "question-head-left");
      left.appendChild(el("strong", "", `Question ${num}`));
      left.appendChild(el("span", r.correct ? "pill pill-green" : "pill pill-red", r.correct ? "Correct" : "Incorrect"));
      if (r.flagged) left.appendChild(el("span", "pill pill-amber", "Flagged"));
      left.appendChild(el("span", "meta-text", q.topic || ""));
      head.appendChild(left);
      head.appendChild(el("span", "meta-text", `${r.correct ? q.points || 1 : 0} / ${q.points || 1} pts`));
      card.appendChild(head);

      const prompt = el("div", "question-prompt");
      appendInlineText(prompt, q.prompt);
      card.appendChild(prompt);

      if (q.code) {
        card.appendChild(buildCodeBlock(q.code, q.lang || state.manifest.course.default_lang || "text"));
      }

      const isMulti = q.type === "multiple_answers";
      const correctSet = new Set(isMulti ? q.correct_option_ids || [] : [q.correct_option_id]);
      const chosenSet = new Set(isMulti ? (Array.isArray(r.answer) ? r.answer : []) : (r.answer ? [r.answer] : []));

      const opts = el("div", "options-list");
      for (const opt of q.options) {
        const chosen = chosenSet.has(opt.id);
        const isCorrectOpt = correctSet.has(opt.id);
        const row = el("div", "option-row");
        if (isCorrectOpt) row.classList.add("is-correct");
        else if (chosen) row.classList.add("is-wrong");

        const marker = chosen ? (isCorrectOpt ? "\u2713" : "\u2717") : (isCorrectOpt ? "\u2192" : "\u2022");
        row.appendChild(el("strong", "", marker));

        const body = el("div", "option-body");
        appendInlineText(body, opt.text);
        if (opt.rationale) {
          const rat = el("div", "option-rationale");
          appendInlineText(rat, opt.rationale);
          body.appendChild(rat);
        }
        row.appendChild(body);
        opts.appendChild(row);
      }
      card.appendChild(opts);

      const sol = el("div", "review-solution");
      sol.appendChild(el("strong", "", "Summary: "));
      appendInlineText(sol, q.solution);
      card.appendChild(sol);

      const lesson = state.manifest.lessons.find((l) => l.id === q.lesson_id);
      if (lesson) {
        const ref = el("div", "review-ref");
        const a = el("a", "", `Review Lesson ${String(lesson.number).padStart(2, "0")}: ${lesson.title}`);
        a.href = `#lesson/${encodeURIComponent(lesson.id)}`;
        ref.appendChild(a);
        card.appendChild(ref);
      }
      wrap.appendChild(card);
    });
  }

  /* ========================================================================
     Routing & Events
     ======================================================================== */
  function showOnlyView(viewId) {
    ["viewModules", "viewLesson", "viewQuiz"].forEach((id) => {
      $(id).classList.toggle("hidden", id !== viewId);
    });
  }

  async function handleRoute() {
    if (!state.manifest) return;
    closeMobileSidebar();
    const hash = window.location.hash || "#modules";

    if (hash === "#cheat-sheet" && state.manifest.cheat_sheet) {
      showOnlyView("viewLesson");
      highlightActiveNav("cheat", "cheat-sheet");
      $("crumbCurrent").textContent = "Quick Reference";
      try {
        await loadLessonEntry(state.manifest.cheat_sheet, true);
      } catch (err) {
        showAlert(`Could not load quick reference: ${err.message}`);
      }
      return;
    }

    if (hash === "#quiz") {
      showOnlyView("viewQuiz");
      highlightActiveNav("quiz", null);
      $("crumbCurrent").textContent = "Practice Quiz";
      if (state.activeQuiz && !$("quizActiveScreen").classList.contains("hidden")) {
        return;
      }
      renderQuizSetup();
      return;
    }

    if (hash.startsWith("#lesson/")) {
      const id = decodeURIComponent(hash.slice("#lesson/".length));
      const entry = state.manifest.lessons.find((l) => l.id === id);
      if (entry) {
        showOnlyView("viewLesson");
        highlightActiveNav("lesson", entry.id);
        $("crumbCurrent").textContent = `Lesson ${String(entry.number).padStart(2, "0")}: ${entry.title}`;
        try {
          await loadLessonEntry(entry, false);
        } catch (err) {
          showAlert(`Could not load lesson: ${err.message}`);
        }
        return;
      }
    }

    showOnlyView("viewModules");
    highlightActiveNav("modules", null);
    $("crumbCurrent").textContent = "Overview";
    renderModulesView();
  }

  function bindEvents() {
    window.addEventListener("hashchange", handleRoute);
    $("brandHomeBtn").addEventListener("click", () => {
      window.location.hash = "#modules";
    });
    $("sidebarToggleBtn").addEventListener("click", () => {
      const open = $("courseSidebar").classList.toggle("is-open");
      $("sidebarBackdrop").classList.toggle("hidden", !open);
      $("sidebarToggleBtn").setAttribute("aria-expanded", String(open));
    });
    $("sidebarBackdrop").addEventListener("click", closeMobileSidebar);

    $("toggleCompleteBtn").addEventListener("click", () => {
      const id = state.currentLessonId;
      if (!id || id === "cheat-sheet") return;
      if (state.completed.has(id)) state.completed.delete(id);
      else state.completed.add(id);
      saveJSONStorage(storageKey("completed"), Array.from(state.completed));
      renderSidebar();
      highlightActiveNav("lesson", id);
      updateProgressWidgets();
    });

    $("selectCoreBtn").addEventListener("click", () => {
      state.selectedModules = new Set(state.manifest.lessons.filter((l) => !l.optional && l.quiz_file).map((l) => l.id));
      renderQuizSetup();
    });
    $("selectAllBtn").addEventListener("click", () => {
      state.selectedModules = new Set(state.manifest.lessons.filter((l) => l.quiz_file).map((l) => l.id));
      renderQuizSetup();
    });
    $("selectNoneBtn").addEventListener("click", () => {
      state.selectedModules.clear();
      renderQuizSetup();
    });

    $("startQuizBtn").addEventListener("click", startQuizFromSelection);
    $("resumeQuizBtn").addEventListener("click", renderActiveQuiz);
    $("discardQuizBtn").addEventListener("click", () => {
      openModal("Discard unfinished quiz?", "Your in-progress answers will be cleared.", "Discard", true, () => {
        state.activeQuiz = null;
        window.localStorage.removeItem(storageKey("active_quiz"));
        renderQuizSetup();
      });
    });

    $("flagQuestionBtn").addEventListener("click", () => {
      const quiz = state.activeQuiz;
      if (!quiz) return;
      const q = quiz.questions[quiz.currentIndex];
      if (quiz.flagged[q.id]) delete quiz.flagged[q.id];
      else quiz.flagged[q.id] = true;
      saveJSONStorage(storageKey("active_quiz"), quiz);
      renderActiveQuiz();
    });

    $("checkAnswerBtn").addEventListener("click", () => {
      const quiz = state.activeQuiz;
      if (!quiz) return;
      const q = quiz.questions[quiz.currentIndex];
      quiz.checked[q.id] = true;
      saveJSONStorage(storageKey("active_quiz"), quiz);
      renderActiveQuiz();
    });

    $("prevQuestionBtn").addEventListener("click", () => {
      if (!state.activeQuiz || state.activeQuiz.currentIndex === 0) return;
      state.activeQuiz.currentIndex--;
      saveJSONStorage(storageKey("active_quiz"), state.activeQuiz);
      renderActiveQuiz();
    });

    $("nextQuestionBtn").addEventListener("click", () => {
      const quiz = state.activeQuiz;
      if (!quiz) return;
      if (quiz.currentIndex < quiz.questions.length - 1) {
        quiz.currentIndex++;
        saveJSONStorage(storageKey("active_quiz"), quiz);
        renderActiveQuiz();
      } else {
        promptSubmitQuiz();
      }
    });

    $("openSubmitModalBtn").addEventListener("click", promptSubmitQuiz);
    $("exitQuizBtn").addEventListener("click", () => {
      stopTimer();
      if (state.activeQuiz) saveJSONStorage(storageKey("active_quiz"), state.activeQuiz);
      renderQuizSetup();
    });

    document.querySelectorAll("[data-nav-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.navFilter = btn.dataset.navFilter;
        renderQuestionNav();
      });
    });

    document.querySelectorAll("[data-review-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.reviewFilter = btn.dataset.reviewFilter;
        renderReviewItems();
      });
    });

    $("retakeQuizBtn").addEventListener("click", () => {
      state.reviewAttempt = null;
      renderQuizSetup();
    });

    $("openResetModalBtn").addEventListener("click", () => {
      openModal(
        "Reset local progress?",
        "This clears completed lesson checkmarks, any unfinished quiz, and your quiz attempt history in this browser.",
        "Reset All",
        true,
        () => {
          state.completed.clear();
          state.history = [];
          state.activeQuiz = null;
          state.reviewAttempt = null;
          window.localStorage.removeItem(storageKey("completed"));
          window.localStorage.removeItem(storageKey("history"));
          window.localStorage.removeItem(storageKey("active_quiz"));
          renderSidebar();
          updateProgressWidgets();
          handleRoute();
        }
      );
    });

    $("modalCancelBtn").addEventListener("click", closeModal);
    $("modalConfirmBtn").addEventListener("click", () => {
      const fn = state.modalAction;
      closeModal();
      if (typeof fn === "function") fn();
    });
    $("confirmModal").addEventListener("click", (e) => {
      if (e.target === $("confirmModal")) closeModal();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !$("confirmModal").classList.contains("hidden")) {
        closeModal();
      }
    });
  }

  function promptSubmitQuiz() {
    const quiz = state.activeQuiz;
    if (!quiz) return;
    const unanswered = quiz.questions.filter((q) => !isQuestionAnswered(quiz, q)).length;
    const msg =
      unanswered > 0
        ? `You still have ${unanswered} unanswered question${unanswered === 1 ? "" : "s"}. Submit and grade anyway?`
        : "All questions are answered. Ready to submit and view your graded summary?";
    openModal("Submit Quiz?", msg, "Submit Quiz", false, submitActiveQuiz);
  }

  async function init() {
    bindEvents();
    try {
      const res = await fetch("./data/manifest.json", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status} loading data/manifest.json`);
      state.manifest = await res.json();

      const savedCompleted = loadJSONStorage(storageKey("completed"), []);
      state.completed = new Set(Array.isArray(savedCompleted) ? savedCompleted : []);
      const savedHistory = loadJSONStorage(storageKey("history"), []);
      state.history = Array.isArray(savedHistory) ? savedHistory : [];
      state.activeQuiz = loadJSONStorage(storageKey("active_quiz"), null);

      state.selectedModules = new Set(
        state.manifest.lessons.filter((l) => !l.optional && l.quiz_file).map((l) => l.id)
      );

      updateChrome();
      renderSidebar();
      updateProgressWidgets();
      await handleRoute();
    } catch (err) {
      showAlert(
        `Could not load the study guide manifest (./data/manifest.json). If opening locally, serve docs/ over HTTP (for example: make serve-guide). Details: ${err.message}`
      );
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
