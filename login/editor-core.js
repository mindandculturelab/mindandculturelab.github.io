(function (global) {
  var USER = "alissa.rivero";
  var PASS_HASH = "9f79d46789159fde2ce018beb8417f80b6856be31d861688b59a2db120ae7e2b";
  var SESSION_KEY = "maclab-editor";
  var TOKEN_KEY = "maclab-github-token";
  var DRAFT_KEY = "maclab-editor-drafts";
  var REPO = "mindandculturelab/mindandculturelab.github.io";

  function sha256(text) {
    var data = new TextEncoder().encode(text);
    return crypto.subtle.digest("SHA-256", data).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (byte) {
        return ("0" + byte.toString(16)).slice(-2);
      }).join("");
    });
  }

  function depthPrefix() {
    var path = window.location.pathname || "/";
    if (/\/index\.html$/i.test(path)) {
      path = path.replace(/\/index\.html$/i, "/");
    }
    var parts = path.split("/").filter(Boolean);
    if (parts.length && /\.html$/i.test(parts[parts.length - 1])) {
      parts.pop();
    }
    return parts.length ? "../".repeat(parts.length) : "";
  }

  function jsonText(value) {
    return JSON.stringify(value, null, 2) + "\n";
  }

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getPath(obj, path) {
    return String(path || "").split(".").reduce(function (acc, key) {
      if (acc == null) return null;
      return acc[key];
    }, obj);
  }

  function setPath(obj, path, value) {
    var parts = String(path || "").split(".");
    if (!parts.length || parts[0] === "") return;
    var cursor = obj;
    for (var i = 0; i < parts.length - 1; i += 1) {
      var key = parts[i];
      var next = parts[i + 1];
      if (/^\d+$/.test(next)) {
        if (!Array.isArray(cursor[key])) cursor[key] = cursor[key] || [];
      } else if (!cursor[key] || typeof cursor[key] !== "object") {
        cursor[key] = {};
      }
      cursor = cursor[key];
    }
    cursor[parts[parts.length - 1]] = value;
  }

  function isLoggedIn() {
    try {
      return sessionStorage.getItem(SESSION_KEY) === "1";
    } catch (err) {
      return false;
    }
  }

  function setLoggedIn(on) {
    try {
      if (on) sessionStorage.setItem(SESSION_KEY, "1");
      else sessionStorage.removeItem(SESSION_KEY);
    } catch (err) {}
  }

  function getToken() {
    try {
      return localStorage.getItem(TOKEN_KEY) || "";
    } catch (err) {
      return "";
    }
  }

  function setToken(token) {
    try {
      if (token) localStorage.setItem(TOKEN_KEY, token);
      else localStorage.removeItem(TOKEN_KEY);
    } catch (err) {}
  }

  function loadDrafts() {
    try {
      var raw = sessionStorage.getItem(DRAFT_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (err) {
      return null;
    }
  }

  function saveDrafts(drafts) {
    try {
      if (!drafts) sessionStorage.removeItem(DRAFT_KEY);
      else sessionStorage.setItem(DRAFT_KEY, JSON.stringify(drafts));
    } catch (err) {}
  }

  function clearDrafts() {
    saveDrafts(null);
  }

  function gh(token, method, path, body) {
    return fetch("https://api.github.com" + path, {
      method: method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: "Bearer " + token,
        "X-GitHub-Api-Version": "2022-11-28",
        "Content-Type": "application/json"
      },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (response) {
      return response.text().then(function (text) {
        var data = {};
        if (text) {
          try {
            data = JSON.parse(text);
          } catch (err) {
            data = {};
          }
        }
        if (!response.ok) {
          var message = data && data.message ? data.message : "GitHub returned " + response.status;
          if (response.status === 401 || response.status === 403) {
            message = "GitHub did not accept that token. It needs contents access to this repository.";
          }
          var error = new Error(message);
          error.status = response.status;
          throw error;
        }
        return data;
      });
    });
  }

  function createPublisher() {
    var baseSha = "";
    var publishing = false;

    function rememberBase() {
      var headers = { Accept: "application/vnd.github+json" };
      var token = getToken();
      if (token) headers.Authorization = "Bearer " + token;
      return fetch("https://api.github.com/repos/" + REPO + "/git/ref/heads/main", { headers: headers })
        .then(function (response) {
          if (!response.ok) throw new Error("ref");
          return response.json();
        })
        .then(function (ref) {
          if (!baseSha) baseSha = ref.object.sha;
          return baseSha;
        })
        .catch(function () {
          return "";
        });
    }

    function publishFiles(token, message, files) {
      return gh(token, "GET", "/repos/" + REPO + "/git/ref/heads/main").then(function (ref) {
        var head = ref.object.sha;
        if (baseSha && head !== baseSha) {
          throw new Error("The site was updated since you opened the editor. Reload this page, then publish again.");
        }
        return gh(token, "GET", "/repos/" + REPO + "/git/commits/" + head).then(function (commit) {
          return Promise.all(
            files.map(function (file) {
              var payload = file.base64
                ? { content: file.base64, encoding: "base64" }
                : { content: file.text, encoding: "utf-8" };
              return gh(token, "POST", "/repos/" + REPO + "/git/blobs", payload).then(function (blob) {
                return { path: file.path, mode: "100644", type: "blob", sha: blob.sha };
              });
            })
          ).then(function (tree) {
            return gh(token, "POST", "/repos/" + REPO + "/git/trees", {
              base_tree: commit.tree.sha,
              tree: tree
            });
          }).then(function (tree) {
            return gh(token, "POST", "/repos/" + REPO + "/git/commits", {
              message: message,
              tree: tree.sha,
              parents: [head]
            });
          }).then(function (made) {
            return gh(token, "PATCH", "/repos/" + REPO + "/git/refs/heads/main", { sha: made.sha }).then(function () {
              baseSha = made.sha;
            });
          });
        });
      });
    }

    function ensureToken(promptEl) {
      var existing = getToken();
      if (existing) return Promise.resolve(existing);
      if (!promptEl || typeof promptEl !== "function") {
        return Promise.reject(new Error("A GitHub token is required to publish."));
      }
      return promptEl().then(function (token) {
        if (!token) throw new Error("Publish cancelled.");
        setToken(token);
        return token;
      });
    }

    function runPublish(statusEl, message, files, promptToken) {
      if (publishing) return Promise.resolve(false);
      publishing = true;
      if (statusEl) statusEl.textContent = "Publishing…";
      return ensureToken(promptToken)
        .then(function (token) {
          return publishFiles(token, message, files);
        })
        .then(function () {
          if (statusEl) statusEl.textContent = "Published. GitHub Pages will show it after the site refreshes.";
          return true;
        })
        .catch(function (err) {
          if (statusEl) statusEl.textContent = err && err.message ? err.message : "Publish failed.";
          return false;
        })
        .then(function (ok) {
          publishing = false;
          return ok;
        });
    }

    function isPublishing() {
      return publishing;
    }

    function getBaseSha() {
      return baseSha;
    }

    function setBaseSha(sha) {
      baseSha = sha || "";
    }

    return {
      rememberBase: rememberBase,
      publishFiles: publishFiles,
      ensureToken: ensureToken,
      runPublish: runPublish,
      isPublishing: isPublishing,
      getBaseSha: getBaseSha,
      setBaseSha: setBaseSha
    };
  }

  function verifyLogin(username, password) {
    var name = String(username || "").trim().toLowerCase();
    return sha256(String(password || "")).then(function (hash) {
      return name === USER && hash === PASS_HASH;
    });
  }

  global.MacLabEditor = {
    USER: USER,
    SESSION_KEY: SESSION_KEY,
    TOKEN_KEY: TOKEN_KEY,
    DRAFT_KEY: DRAFT_KEY,
    REPO: REPO,
    sha256: sha256,
    depthPrefix: depthPrefix,
    jsonText: jsonText,
    esc: esc,
    getPath: getPath,
    setPath: setPath,
    isLoggedIn: isLoggedIn,
    setLoggedIn: setLoggedIn,
    getToken: getToken,
    setToken: setToken,
    loadDrafts: loadDrafts,
    saveDrafts: saveDrafts,
    clearDrafts: clearDrafts,
    gh: gh,
    createPublisher: createPublisher,
    verifyLogin: verifyLogin
  };
})(window);
