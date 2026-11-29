/**
 * app.js
 * Shared helper functions, login handling, authentication guards,
 * toast alerts, formatting helpers, and reusable UI renderers.
 */

/**
 * Escapes HTML special characters to safely display user-entered text.
 */
function escapeHTML(str) {
    if (str === null || str === undefined) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

/**
 * Formats an ISO date string into a readable date and time.
 */
function formatDate(isoString) {
    if (!isoString) return "N/A";
    const date = new Date(isoString);
    if (isNaN(date.getTime())) return "N/A";
    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

/**
 * Returns a human-friendly relative time string (e.g., "2 hours ago").
 */
function formatRelativeTime(isoString) {
    if (!isoString) return "";
    const diffMs = Date.now() - new Date(isoString).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return diffMins + " min ago";
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return diffHours + (diffHours === 1 ? " hour ago" : " hours ago");
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return diffDays + (diffDays === 1 ? " day ago" : " days ago");
    return formatDate(isoString);
}

/**
 * Generates CSS class names for status badges.
 */
function getStatusClass(status) {
    switch (status) {
        case "Pending":
            return "badge badge-pending";
        case "In Progress":
            return "badge badge-progress";
        case "Resolved":
            return "badge badge-resolved";
        case "Rejected":
            return "badge badge-rejected";
        case "Withdrawn":
            return "badge badge-withdrawn";
        default:
            return "badge";
    }
}

/**
 * Generates CSS class names for priority badges.
 */
function getPriorityClass(priority) {
    switch (priority) {
        case "Low":
            return "priority priority-low";
        case "Medium":
            return "priority priority-medium";
        case "High":
            return "priority priority-high";
        case "Urgent":
            return "priority priority-urgent";
        default:
            return "priority";
    }
}

/**
 * Displays a temporary toast message at the bottom-right corner.
 */
function showToast(message, type) {
    let container = document.getElementById("toastContainer");
    if (!container) {
        container = document.createElement("div");
        container.id = "toastContainer";
        container.className = "toast-container";
        document.body.appendChild(container);
    }

    const toast = document.createElement("div");
    toast.className = "toast toast-" + (type || "info");
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add("toast-hide");
        setTimeout(() => {
            toast.remove();
        }, 250);
    }, 3200);
}

/**
 * Checks if a user is logged in and matches the required role.
 * Redirects to index.html (or the correct dashboard) if unauthorized.
 */
function requireAuth(expectedRole) {
    initializeStorage();
    const user = getLoggedInUser();
    if (!user) {
        window.location.href = "index.html";
        return null;
    }
    if (expectedRole && user.role !== expectedRole) {
        window.location.href = user.role === "warden"
            ? "admin-dashboard.html"
            : "student-dashboard.html";
        return null;
    }
    return user;
}

/**
 * Logs out the current user and returns to the login page.
 */
function logoutUser() {
    clearSession();
    window.location.href = "index.html";
}

/**
 * Renders the HTML for a complaint's chronological status timeline.
 */
function renderTimelineHTML(timeline) {
    if (!timeline || timeline.length === 0) {
        return '<p class="muted-text">No status history recorded yet.</p>';
    }

    // Show newest updates first or chronological? Chronological reads naturally like a progress tracker.
    return timeline
        .map((entry, index) => {
            const isLatest = index === timeline.length - 1;
            const dotClass = isLatest ? "timeline-dot timeline-dot-active" : "timeline-dot";
            return `
                <div class="timeline-item">
                    <div class="${dotClass}"></div>
                    <div class="timeline-content">
                        <div class="timeline-header">
                            <span class="${getStatusClass(entry.status)}">${escapeHTML(entry.status)}</span>
                            <span class="timeline-time">${escapeHTML(formatDate(entry.timestamp))}</span>
                        </div>
                        <p class="timeline-note">${escapeHTML(entry.note)}</p>
                        <p class="timeline-author">Updated by: ${escapeHTML(entry.updatedBy)}</p>
                    </div>
                </div>
            `;
        })
        .join("");
}

/**
 * Sets up mobile sidebar toggle behavior across dashboard pages.
 */
function setupSidebarToggle() {
    const toggleBtn = document.getElementById("sidebarToggle");
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("sidebarOverlay");

    if (!toggleBtn || !sidebar || !overlay) return;

    function closeSidebar() {
        sidebar.classList.remove("open");
        overlay.classList.remove("active");
    }

    toggleBtn.addEventListener("click", () => {
        sidebar.classList.toggle("open");
        overlay.classList.toggle("active");
    });

    overlay.addEventListener("click", closeSidebar);

    // Close drawer automatically after selecting a nav item on smaller screens
    const navButtons = sidebar.querySelectorAll(".nav-item");
    navButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            if (window.innerWidth <= 960) {
                closeSidebar();
            }
        });
    });
}

/* ==================== Login Page Logic (index.html) ==================== */

document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("loginForm");
    if (!loginForm) return; // Only run login setup on index.html

    initializeStorage();

    // Redirect immediately if a valid session already exists
    const existingUser = getLoggedInUser();
    if (existingUser) {
        window.location.href = existingUser.role === "warden"
            ? "admin-dashboard.html"
            : "student-dashboard.html";
        return;
    }

    let selectedRole = "student";
    const roleTabs = document.querySelectorAll(".role-tab");
    const userIdInput = document.getElementById("loginUserId");
    const passwordInput = document.getElementById("loginPassword");
    const userIdLabel = document.getElementById("userIdLabel");
    const loginError = document.getElementById("loginError");
    const togglePasswordBtn = document.getElementById("togglePassword");
    const fillStudentBtn = document.getElementById("fillStudentDemo");
    const fillWardenBtn = document.getElementById("fillWardenDemo");
    const resetDemoBtn = document.getElementById("resetDemoDataBtn");

    function setRole(role) {
        selectedRole = role;
        roleTabs.forEach((tab) => {
            tab.classList.toggle("active", tab.dataset.role === role);
        });
        if (role === "warden") {
            userIdLabel.textContent = "Warden ID";
            userIdInput.placeholder = "e.g. WARDEN-01";
        } else {
            userIdLabel.textContent = "Student Registration ID";
            userIdInput.placeholder = "e.g. 12304567";
        }
        loginError.textContent = "";
        loginError.classList.add("hidden");
    }

    roleTabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            setRole(tab.dataset.role);
        });
    });

    if (togglePasswordBtn && passwordInput) {
        togglePasswordBtn.addEventListener("click", () => {
            const isPassword = passwordInput.type === "password";
            passwordInput.type = isPassword ? "text" : "password";
            togglePasswordBtn.textContent = isPassword ? "Hide" : "Show";
        });
    }

    if (fillStudentBtn) {
        fillStudentBtn.addEventListener("click", () => {
            setRole("student");
            userIdInput.value = "12304567";
            passwordInput.value = "student123";
            showToast("Student demo credentials filled.", "info");
        });
    }

    if (fillWardenBtn) {
        fillWardenBtn.addEventListener("click", () => {
            setRole("warden");
            userIdInput.value = "WARDEN-01";
            passwordInput.value = "admin123";
            showToast("Warden demo credentials filled.", "info");
        });
    }

    if (resetDemoBtn) {
        resetDemoBtn.addEventListener("click", () => {
            resetDemoData();
            userIdInput.value = "";
            passwordInput.value = "";
            loginError.classList.add("hidden");
            showToast("Demo data has been reset to defaults.", "success");
        });
    }

    loginForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const enteredId = userIdInput.value.trim();
        const enteredPassword = passwordInput.value;

        const users = getUsers();
        const matchedUser = users.find(
            (user) =>
                user.id.toLowerCase() === enteredId.toLowerCase() &&
                user.password === enteredPassword &&
                user.role === selectedRole
        );

        if (!matchedUser) {
            loginError.textContent =
                selectedRole === "student"
                    ? "Invalid Student ID or password. Demo: 12304567 / student123"
                    : "Invalid Warden ID or password. Demo: WARDEN-01 / admin123";
            loginError.classList.remove("hidden");
            return;
        }

        setSession(matchedUser);
        window.location.href =
            matchedUser.role === "warden"
                ? "admin-dashboard.html"
                : "student-dashboard.html";
    });
});
