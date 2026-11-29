/**
 * admin.js
 * Controls all features on the Warden Dashboard:
 * - Global complaint statistics and priority action queue
 * - Viewing, searching, and filtering all student complaints
 * - Opening complaint detail view with full status timeline
 * - Updating status, priority, assigned staff, and warden remarks
 * - Sending automatic notifications to students upon updates
 * - Viewing warden notifications and profile details
 */

document.addEventListener("DOMContentLoaded", () => {
    // Ensure only an authenticated warden can access this page
    let currentUser = requireAuth("warden");
    if (!currentUser) return;

    let activeSection = "overview";
    let selectedComplaintId = null;
    let previousSection = "complaints";

    const sectionTitles = {
        overview: "Warden Overview",
        complaints: "All Hostel Complaints",
        detail: "Manage Complaint & Timeline",
        notifications: "Warden Notifications",
        profile: "Warden Profile"
    };

    setupSidebarToggle();

    function updateWardenHeaderUI() {
        document.getElementById("sidebarWardenName").textContent = currentUser.name;
        document.getElementById("sidebarWardenMeta").textContent =
            `ID: ${currentUser.id} • ${currentUser.semester || "Chief Warden"}`;
    }

    /**
     * Switches the active visible panel inside the warden portal.
     */
    function switchSection(sectionName) {
        activeSection = sectionName;
        document.querySelectorAll(".portal-section").forEach((sec) => {
            sec.classList.add("hidden");
        });

        const target = document.getElementById("section-" + sectionName);
        if (target) {
            target.classList.remove("hidden");
        }

        document.getElementById("pageTitle").textContent =
            sectionTitles[sectionName] || "Warden Console";

        const navKey = sectionName === "detail" ? "complaints" : sectionName;
        document.querySelectorAll(".sidebar-nav .nav-item").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.section === navKey);
        });

        if (sectionName === "overview") renderOverview();
        if (sectionName === "complaints") renderAllComplaints();
        if (sectionName === "notifications") renderNotifications();
        if (sectionName === "profile") renderProfile();
    }

    /**
     * Updates unread notification counts in topbar and sidebar.
     */
    function refreshNotificationBadges() {
        const notifications = getNotificationsForUser(currentUser.id);
        const unreadCount = notifications.filter((n) => !n.isRead).length;

        document.getElementById("topbarNotifCount").textContent = unreadCount;
        const sidebarBadge = document.getElementById("sidebarNotifBadge");
        if (unreadCount > 0) {
            sidebarBadge.textContent = unreadCount;
            sidebarBadge.classList.remove("hidden");
        } else {
            sidebarBadge.classList.add("hidden");
        }
    }

    /**
     * Renders statistics cards and the priority action queue on the overview tab.
     */
    function renderOverview() {
        const complaints = getComplaints();

        document.getElementById("statTotal").textContent = complaints.length;
        document.getElementById("statPending").textContent =
            complaints.filter((c) => c.status === "Pending").length;
        document.getElementById("statProgress").textContent =
            complaints.filter((c) => c.status === "In Progress").length;
        document.getElementById("statResolved").textContent =
            complaints.filter((c) => c.status === "Resolved").length;

        // Prioritize Pending and In Progress items for quick warden action
        const priorityRank = { Urgent: 1, High: 2, Medium: 3, Low: 4 };
        const actionQueue = complaints
            .filter((c) => c.status === "Pending" || c.status === "In Progress")
            .sort((a, b) => (priorityRank[a.priority] || 5) - (priorityRank[b.priority] || 5))
            .slice(0, 6);

        const queueBody = document.getElementById("wardenQueueBody");
        if (actionQueue.length === 0) {
            queueBody.innerHTML = `
                <tr>
                    <td colspan="7">
                        <div class="empty-state">
                            <strong>No pending or active complaints</strong>
                            All hostel complaints have been resolved or closed.
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        queueBody.innerHTML = actionQueue
            .map((item) => `
                <tr>
                    <td>
                        <button type="button" class="complaint-id-link js-warden-detail" data-id="${escapeHTML(item.id)}" data-from="overview">
                            ${escapeHTML(item.id)}
                        </button>
                    </td>
                    <td>${escapeHTML(item.studentName)}<br><span class="muted-text">${escapeHTML(item.studentId)}</span></td>
                    <td>${escapeHTML(item.hostel)}<br><span class="muted-text">Room ${escapeHTML(item.room)}</span></td>
                    <td>${escapeHTML(item.title)}</td>
                    <td><span class="${getPriorityClass(item.priority)}">${escapeHTML(item.priority)}</span></td>
                    <td><span class="${getStatusClass(item.status)}">${escapeHTML(item.status)}</span></td>
                    <td>
                        <button type="button" class="btn btn-primary btn-sm js-warden-detail" data-id="${escapeHTML(item.id)}" data-from="overview">
                            Manage
                        </button>
                    </td>
                </tr>
            `)
            .join("");
    }

    /**
     * Filters and renders every complaint in the system.
     */
    function renderAllComplaints() {
        const complaints = getComplaints();
        const searchTerm = document.getElementById("wardenSearchInput").value.trim().toLowerCase();
        const statusFilter = document.getElementById("wardenStatusFilter").value;
        const categoryFilter = document.getElementById("wardenCategoryFilter").value;
        const priorityFilter = document.getElementById("wardenPriorityFilter").value;

        const filtered = complaints.filter((item) => {
            const matchesSearch =
                !searchTerm ||
                item.id.toLowerCase().includes(searchTerm) ||
                item.studentName.toLowerCase().includes(searchTerm) ||
                item.studentId.toLowerCase().includes(searchTerm) ||
                item.hostel.toLowerCase().includes(searchTerm) ||
                item.room.toLowerCase().includes(searchTerm) ||
                item.title.toLowerCase().includes(searchTerm) ||
                item.description.toLowerCase().includes(searchTerm);

            const matchesStatus = statusFilter === "All" || item.status === statusFilter;
            const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
            const matchesPriority = priorityFilter === "All" || item.priority === priorityFilter;

            return matchesSearch && matchesStatus && matchesCategory && matchesPriority;
        });

        document.getElementById("wardenResultCount").textContent =
            `${filtered.length} ${filtered.length === 1 ? "complaint" : "complaints"}`;

        const tbody = document.getElementById("wardenComplaintsBody");
        if (filtered.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="9">
                        <div class="empty-state">
                            <strong>No complaints match your filters</strong>
                            Try clearing the search box or changing filter selections.
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = filtered
            .map((item) => `
                <tr>
                    <td>
                        <button type="button" class="complaint-id-link js-warden-detail" data-id="${escapeHTML(item.id)}" data-from="complaints">
                            ${escapeHTML(item.id)}
                        </button>
                    </td>
                    <td>${escapeHTML(item.studentName)}<br><span class="muted-text">${escapeHTML(item.studentId)}</span></td>
                    <td>${escapeHTML(item.hostel)}, ${escapeHTML(item.room)}</td>
                    <td>${escapeHTML(item.title)}</td>
                    <td>${escapeHTML(item.category)}</td>
                    <td><span class="${getPriorityClass(item.priority)}">${escapeHTML(item.priority)}</span></td>
                    <td><span class="${getStatusClass(item.status)}">${escapeHTML(item.status)}</span></td>
                    <td>${escapeHTML(item.assignedStaff)}</td>
                    <td>
                        <button type="button" class="btn btn-outline-primary btn-sm js-warden-detail" data-id="${escapeHTML(item.id)}" data-from="complaints">
                            Manage
                        </button>
                    </td>
                </tr>
            `)
            .join("");
    }

    /**
     * Opens the Complaint Detail & Management View for a specific complaint.
     */
    function openComplaintDetail(complaintId, fromSection) {
        const complaint = getComplaintById(complaintId);
        if (!complaint) {
            showToast("Complaint not found.", "error");
            return;
        }

        selectedComplaintId = complaintId;
        previousSection = fromSection || "complaints";

        document.getElementById("detailComplaintId").textContent = complaint.id;
        document.getElementById("detailTitle").textContent = complaint.title;

        const statusBadge = document.getElementById("detailStatusBadge");
        statusBadge.textContent = complaint.status;
        statusBadge.className = getStatusClass(complaint.status);

        document.getElementById("detailStudent").textContent =
            `${complaint.studentName} (${complaint.studentId})`;
        document.getElementById("detailLocation").textContent =
            `${complaint.hostel}, Room ${complaint.room}`;
        document.getElementById("detailCategory").textContent = complaint.category;
        document.getElementById("detailPriority").innerHTML =
            `<span class="${getPriorityClass(complaint.priority)}">${escapeHTML(complaint.priority)}</span>`;
        document.getElementById("detailStaff").textContent = complaint.assignedStaff;
        document.getElementById("detailCreatedAt").textContent = formatDate(complaint.createdAt);
        document.getElementById("detailDescription").textContent = complaint.description;

        document.getElementById("detailTimeline").innerHTML = renderTimelineHTML(complaint.timeline);

        const updateForm = document.getElementById("wardenUpdateForm");
        const withdrawnNotice = document.getElementById("withdrawnNotice");
        const statusInput = document.getElementById("updateStatus");
        const priorityInput = document.getElementById("updatePriority");
        const staffInput = document.getElementById("updateStaff");
        const remarksInput = document.getElementById("updateRemarks");
        const saveBtn = document.getElementById("saveWardenUpdateBtn");

        const isWithdrawn = complaint.status === "Withdrawn";
        withdrawnNotice.classList.toggle("hidden", !isWithdrawn);

        statusInput.disabled = isWithdrawn;
        priorityInput.disabled = isWithdrawn;
        staffInput.disabled = isWithdrawn;
        remarksInput.disabled = isWithdrawn;
        saveBtn.disabled = isWithdrawn;

        if (!isWithdrawn) {
            statusInput.value = complaint.status;
            priorityInput.value = complaint.priority;
            staffInput.value = complaint.assignedStaff === "Unassigned" ? "" : complaint.assignedStaff;
            remarksInput.value = complaint.wardenRemarks || "";
        } else {
            updateForm.reset();
        }

        document.getElementById("backFromDetailBtn").textContent =
            previousSection === "overview"
                ? "← Back to Overview"
                : previousSection === "notifications"
                ? "← Back to Notifications"
                : "← Back to All Complaints";

        switchSection("detail");
    }

    /**
     * Renders notifications addressed to the warden.
     */
    function renderNotifications() {
        const listEl = document.getElementById("wardenNotificationsList");
        const notifications = getNotificationsForUser(currentUser.id);
        refreshNotificationBadges();

        if (notifications.length === 0) {
            listEl.innerHTML = `
                <div class="empty-state">
                    <strong>No notifications</strong>
                    New student complaints and withdrawals will appear here.
                </div>
            `;
            return;
        }

        listEl.innerHTML = notifications
            .map((notif) => {
                const unreadClass = notif.isRead ? "" : "unread";
                const unreadDot = notif.isRead ? "" : '<span class="unread-dot"></span>';
                const markReadBtn = notif.isRead
                    ? ""
                    : `<button type="button" class="btn btn-secondary btn-sm js-mark-read" data-id="${escapeHTML(notif.id)}">Mark Read</button>`;
                const viewBtn = notif.complaintId
                    ? `<button type="button" class="btn btn-outline-primary btn-sm js-notif-view" data-cid="${escapeHTML(notif.complaintId)}" data-nid="${escapeHTML(notif.id)}">Manage Complaint</button>`
                    : "";

                return `
                    <div class="notification-item ${unreadClass}">
                        <div>
                            <div class="notification-title">
                                ${unreadDot}
                                <span>${escapeHTML(notif.title)}</span>
                            </div>
                            <p class="notification-msg">${escapeHTML(notif.message)}</p>
                            <div class="notification-time">${escapeHTML(formatRelativeTime(notif.createdAt))} &bull; ${escapeHTML(formatDate(notif.createdAt))}</div>
                        </div>
                        <div class="table-actions">
                            ${viewBtn}
                            ${markReadBtn}
                        </div>
                    </div>
                `;
            })
            .join("");
    }

    /**
     * Populates the warden profile section.
     */
    function renderProfile() {
        document.getElementById("profileNameHeading").textContent = currentUser.name;
        document.getElementById("profileIdSubtext").textContent = `Warden ID: ${currentUser.id}`;
        document.getElementById("profId").value = currentUser.id;
        document.getElementById("profName").value = currentUser.name;
        document.getElementById("profHostel").value = currentUser.hostel;
        document.getElementById("profRoom").value = currentUser.room;
        document.getElementById("profEmail").value = currentUser.email || "";
        document.getElementById("profPhone").value = currentUser.phone || "";
    }

    /* ==================== Event Listeners ==================== */

    document.querySelectorAll(".sidebar-nav .nav-item").forEach((btn) => {
        btn.addEventListener("click", () => {
            switchSection(btn.dataset.section);
        });
    });

    document.getElementById("logoutBtn").addEventListener("click", logoutUser);
    document.getElementById("quickAllComplaintsBtn").addEventListener("click", () => switchSection("complaints"));
    document.getElementById("viewAllFromOverviewBtn").addEventListener("click", () => switchSection("complaints"));
    document.getElementById("topbarNotifBtn").addEventListener("click", () => switchSection("notifications"));
    document.getElementById("backFromDetailBtn").addEventListener("click", () => switchSection(previousSection));

    ["wardenSearchInput", "wardenStatusFilter", "wardenCategoryFilter", "wardenPriorityFilter"].forEach((id) => {
        const el = document.getElementById(id);
        const eventName = el.tagName === "INPUT" ? "input" : "change";
        el.addEventListener(eventName, renderAllComplaints);
    });

    document.getElementById("clearWardenFiltersBtn").addEventListener("click", () => {
        document.getElementById("wardenSearchInput").value = "";
        document.getElementById("wardenStatusFilter").value = "All";
        document.getElementById("wardenCategoryFilter").value = "All";
        document.getElementById("wardenPriorityFilter").value = "All";
        renderAllComplaints();
    });

    // Save warden updates and notify the student
    document.getElementById("wardenUpdateForm").addEventListener("submit", (event) => {
        event.preventDefault();
        if (!selectedComplaintId) return;

        const updates = {
            status: document.getElementById("updateStatus").value,
            priority: document.getElementById("updatePriority").value,
            assignedStaff: document.getElementById("updateStaff").value,
            wardenRemarks: document.getElementById("updateRemarks").value
        };

        const updatedComplaint = updateComplaintByWarden(selectedComplaintId, currentUser, updates);
        if (!updatedComplaint) {
            showToast("Failed to update complaint.", "error");
            return;
        }

        showToast(`Complaint ${updatedComplaint.id} updated & student notified.`, "success");
        openComplaintDetail(updatedComplaint.id, previousSection);
    });

    // Event delegation for detail links and notification buttons
    document.addEventListener("click", (event) => {
        const detailBtn = event.target.closest(".js-warden-detail");
        if (detailBtn) {
            openComplaintDetail(detailBtn.dataset.id, detailBtn.dataset.from);
            return;
        }

        const markReadBtn = event.target.closest(".js-mark-read");
        if (markReadBtn) {
            markNotificationRead(markReadBtn.dataset.id);
            renderNotifications();
            return;
        }

        const notifViewBtn = event.target.closest(".js-notif-view");
        if (notifViewBtn) {
            markNotificationRead(notifViewBtn.dataset.nid);
            refreshNotificationBadges();
            openComplaintDetail(notifViewBtn.dataset.cid, "notifications");
        }
    });

    document.getElementById("markAllReadBtn").addEventListener("click", () => {
        markAllNotificationsRead(currentUser.id);
        renderNotifications();
        showToast("All notifications marked as read.", "success");
    });

    document.getElementById("wardenProfileForm").addEventListener("submit", (event) => {
        event.preventDefault();
        const email = document.getElementById("profEmail").value.trim();
        const phone = document.getElementById("profPhone").value.trim();
        const updated = updateUserProfile(currentUser.id, { email, phone });
        if (updated) {
            currentUser = updated;
            showToast("Warden contact details saved.", "success");
        }
    });

    // Initial render
    updateWardenHeaderUI();
    refreshNotificationBadges();
    switchSection("overview");
});
