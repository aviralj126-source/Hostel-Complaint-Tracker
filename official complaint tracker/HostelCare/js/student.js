/**
 * student.js
 * Controls all features on the Student Dashboard:
 * - Statistics overview and recent complaints
 * - Submitting a new complaint
 * - Searching, filtering, and viewing complaint history
 * - Viewing the complaint detail page with status timeline
 * - Withdrawing pending complaints
 * - Viewing and reading notifications
 * - Viewing and updating contact details in Profile
 */

document.addEventListener("DOMContentLoaded", () => {
    // Ensure only an authenticated student can access this page
    let currentUser = requireAuth("student");
    if (!currentUser) return;

    let activeSection = "overview";
    let selectedComplaintId = null;
    let previousSection = "complaints";

    const sectionTitles = {
        overview: "Dashboard Overview",
        submit: "Submit New Complaint",
        complaints: "My Complaints",
        detail: "Complaint Details & Timeline",
        notifications: "Notifications",
        profile: "My Profile"
    };

    setupSidebarToggle();

    // Initialize sidebar student info
    function updateStudentHeaderUI() {
        document.getElementById("sidebarStudentName").textContent = currentUser.name;
        document.getElementById("sidebarStudentMeta").textContent =
            `ID: ${currentUser.id} • ${currentUser.hostel}, Room ${currentUser.room}`;
        document.getElementById("formStudentInfo").value =
            `${currentUser.name} (${currentUser.id}) — ${currentUser.hostel}, Room ${currentUser.room}`;
    }

    /**
     * Switches the visible section inside the student portal.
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
            sectionTitles[sectionName] || "Student Portal";

        // Highlight active sidebar button (keep "My Complaints" active while viewing detail)
        const navKey = sectionName === "detail" ? "complaints" : sectionName;
        document.querySelectorAll(".sidebar-nav .nav-item").forEach((btn) => {
            btn.classList.toggle("active", btn.dataset.section === navKey);
        });

        // Refresh data for the selected section
        if (sectionName === "overview") renderOverview();
        if (sectionName === "complaints") renderFilteredComplaints();
        if (sectionName === "notifications") renderNotifications();
        if (sectionName === "profile") renderProfile();
    }

    /**
     * Updates notification count badges in the sidebar and topbar.
     */
    function refreshNotificationBadges() {
        const notifications = getNotificationsForUser(currentUser.id);
        const unreadCount = notifications.filter((n) => !n.isRead).length;

        const topbarCount = document.getElementById("topbarNotifCount");
        const sidebarBadge = document.getElementById("sidebarNotifBadge");

        topbarCount.textContent = unreadCount;
        if (unreadCount > 0) {
            sidebarBadge.textContent = unreadCount;
            sidebarBadge.classList.remove("hidden");
        } else {
            sidebarBadge.classList.add("hidden");
        }
    }

    /**
     * Renders dashboard statistic cards and the 5 most recent complaints.
     */
    function renderOverview() {
        const myComplaints = getComplaintsByStudent(currentUser.id);

        const total = myComplaints.length;
        const pending = myComplaints.filter((c) => c.status === "Pending").length;
        const inProgress = myComplaints.filter((c) => c.status === "In Progress").length;
        const resolved = myComplaints.filter((c) => c.status === "Resolved").length;

        document.getElementById("statTotal").textContent = total;
        document.getElementById("statPending").textContent = pending;
        document.getElementById("statProgress").textContent = inProgress;
        document.getElementById("statResolved").textContent = resolved;

        const recentBody = document.getElementById("recentComplaintsBody");
        const recentList = myComplaints.slice(0, 5);

        if (recentList.length === 0) {
            recentBody.innerHTML = `
                <tr>
                    <td colspan="7">
                        <div class="empty-state">
                            <strong>No complaints submitted yet</strong>
                            Click "+ New Complaint" above to file your first hostel request.
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        recentBody.innerHTML = recentList
            .map((item) => {
                const withdrawBtn = item.status === "Pending"
                    ? `<button type="button" class="btn btn-danger btn-sm js-withdraw" data-id="${escapeHTML(item.id)}">Withdraw</button>`
                    : "";
                return `
                    <tr>
                        <td>
                            <button type="button" class="complaint-id-link js-view-detail" data-id="${escapeHTML(item.id)}" data-from="overview">
                                ${escapeHTML(item.id)}
                            </button>
                        </td>
                        <td>${escapeHTML(item.title)}</td>
                        <td>${escapeHTML(item.category)}</td>
                        <td><span class="${getPriorityClass(item.priority)}">${escapeHTML(item.priority)}</span></td>
                        <td><span class="${getStatusClass(item.status)}">${escapeHTML(item.status)}</span></td>
                        <td>${escapeHTML(formatDate(item.updatedAt))}</td>
                        <td>
                            <div class="table-actions">
                                <button type="button" class="btn btn-secondary btn-sm js-view-detail" data-id="${escapeHTML(item.id)}" data-from="overview">
                                    Details
                                </button>
                                ${withdrawBtn}
                            </div>
                        </td>
                    </tr>
                `;
            })
            .join("");
    }

    /**
     * Filters and renders the student's full complaint history table.
     */
    function renderFilteredComplaints() {
        const myComplaints = getComplaintsByStudent(currentUser.id);
        const searchTerm = document.getElementById("studentSearchInput").value.trim().toLowerCase();
        const statusFilter = document.getElementById("studentStatusFilter").value;
        const categoryFilter = document.getElementById("studentCategoryFilter").value;
        const priorityFilter = document.getElementById("studentPriorityFilter").value;

        const filtered = myComplaints.filter((item) => {
            const matchesSearch =
                !searchTerm ||
                item.id.toLowerCase().includes(searchTerm) ||
                item.title.toLowerCase().includes(searchTerm) ||
                item.description.toLowerCase().includes(searchTerm) ||
                item.category.toLowerCase().includes(searchTerm);

            const matchesStatus = statusFilter === "All" || item.status === statusFilter;
            const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
            const matchesPriority = priorityFilter === "All" || item.priority === priorityFilter;

            return matchesSearch && matchesStatus && matchesCategory && matchesPriority;
        });

        document.getElementById("filteredResultCount").textContent =
            `${filtered.length} ${filtered.length === 1 ? "complaint" : "complaints"}`;

        const tbody = document.getElementById("studentComplaintsBody");
        if (filtered.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="8">
                        <div class="empty-state">
                            <strong>No matching complaints found</strong>
                            Try adjusting your search keywords or filter dropdowns.
                        </div>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = filtered
            .map((item) => {
                const withdrawBtn = item.status === "Pending"
                    ? `<button type="button" class="btn btn-danger btn-sm js-withdraw" data-id="${escapeHTML(item.id)}">Withdraw</button>`
                    : "";
                return `
                    <tr>
                        <td>
                            <button type="button" class="complaint-id-link js-view-detail" data-id="${escapeHTML(item.id)}" data-from="complaints">
                                ${escapeHTML(item.id)}
                            </button>
                        </td>
                        <td>${escapeHTML(item.title)}</td>
                        <td>${escapeHTML(item.category)}</td>
                        <td><span class="${getPriorityClass(item.priority)}">${escapeHTML(item.priority)}</span></td>
                        <td><span class="${getStatusClass(item.status)}">${escapeHTML(item.status)}</span></td>
                        <td>${escapeHTML(item.assignedStaff)}</td>
                        <td>${escapeHTML(formatDate(item.updatedAt))}</td>
                        <td>
                            <div class="table-actions">
                                <button type="button" class="btn btn-secondary btn-sm js-view-detail" data-id="${escapeHTML(item.id)}" data-from="complaints">
                                    Details
                                </button>
                                ${withdrawBtn}
                            </div>
                        </td>
                    </tr>
                `;
            })
            .join("");
    }

    /**
     * Opens the Complaint Detail View for a given complaint ID.
     */
    function openComplaintDetail(complaintId, fromSection) {
        const complaint = getComplaintById(complaintId);
        if (!complaint || complaint.studentId !== currentUser.id) {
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

        document.getElementById("detailCategory").textContent = complaint.category;
        document.getElementById("detailPriority").innerHTML =
            `<span class="${getPriorityClass(complaint.priority)}">${escapeHTML(complaint.priority)}</span>`;
        document.getElementById("detailLocation").textContent =
            `${complaint.hostel}, Room ${complaint.room}`;
        document.getElementById("detailStaff").textContent = complaint.assignedStaff;
        document.getElementById("detailCreatedAt").textContent = formatDate(complaint.createdAt);
        document.getElementById("detailUpdatedAt").textContent = formatDate(complaint.updatedAt);
        document.getElementById("detailDescription").textContent = complaint.description;

        const remarksBox = document.getElementById("detailRemarksBox");
        if (complaint.wardenRemarks && complaint.wardenRemarks.trim() !== "") {
            document.getElementById("detailRemarksText").textContent = complaint.wardenRemarks;
            remarksBox.classList.remove("hidden");
        } else {
            remarksBox.classList.add("hidden");
        }

        document.getElementById("detailTimeline").innerHTML = renderTimelineHTML(complaint.timeline);

        const actionsContainer = document.getElementById("detailActionButtons");
        if (complaint.status === "Pending") {
            actionsContainer.innerHTML = `
                <button type="button" class="btn btn-danger js-withdraw-detail" data-id="${escapeHTML(complaint.id)}">
                    Withdraw Pending Complaint
                </button>
            `;
        } else {
            actionsContainer.innerHTML = "";
        }

        document.getElementById("backFromDetailBtn").textContent =
            previousSection === "overview"
                ? "← Back to Overview"
                : previousSection === "notifications"
                ? "← Back to Notifications"
                : "← Back to My Complaints";

        switchSection("detail");
    }

    /**
     * Handles withdrawing a pending complaint after user confirmation.
     */
    function handleWithdraw(complaintId) {
        const confirmed = window.confirm(
            `Are you sure you want to withdraw complaint ${complaintId}? This cannot be undone.`
        );
        if (!confirmed) return;

        const result = withdrawComplaint(complaintId, currentUser);
        if (!result.success) {
            showToast(result.message, "error");
            return;
        }

        showToast(`Complaint ${complaintId} has been withdrawn.`, "success");
        refreshNotificationBadges();

        if (activeSection === "detail" && selectedComplaintId === complaintId) {
            openComplaintDetail(complaintId, previousSection);
        } else if (activeSection === "overview") {
            renderOverview();
        } else {
            renderFilteredComplaints();
        }
    }

    /**
     * Renders the student's notification feed.
     */
    function renderNotifications() {
        const listEl = document.getElementById("studentNotificationsList");
        const notifications = getNotificationsForUser(currentUser.id);
        refreshNotificationBadges();

        if (notifications.length === 0) {
            listEl.innerHTML = `
                <div class="empty-state">
                    <strong>No notifications yet</strong>
                    You will be notified here whenever a warden updates your complaints.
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
                    ? `<button type="button" class="btn btn-outline-primary btn-sm js-notif-view" data-cid="${escapeHTML(notif.complaintId)}" data-nid="${escapeHTML(notif.id)}">View Complaint</button>`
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
     * Populates the student profile form and summary card.
     */
    function renderProfile() {
        const initials = currentUser.name
            .split(" ")
            .map((part) => part[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();

        document.getElementById("profileAvatar").textContent = initials;
        document.getElementById("profileNameHeading").textContent = currentUser.name;
        document.getElementById("profileIdSubtext").textContent =
            `Registration ID: ${currentUser.id} • ${currentUser.hostel}, Room ${currentUser.room}`;

        document.getElementById("profId").value = currentUser.id;
        document.getElementById("profName").value = currentUser.name;
        document.getElementById("profHostel").value = currentUser.hostel;
        document.getElementById("profRoom").value = currentUser.room;
        document.getElementById("profProgram").value = currentUser.program || "B.Tech CSE";
        document.getElementById("profSemester").value = currentUser.semester || "4th Semester";
        document.getElementById("profEmail").value = currentUser.email || "";
        document.getElementById("profPhone").value = currentUser.phone || "";
    }

    /* ==================== Event Listeners ==================== */

    // Sidebar navigation buttons
    document.querySelectorAll(".sidebar-nav .nav-item").forEach((btn) => {
        btn.addEventListener("click", () => {
            switchSection(btn.dataset.section);
        });
    });

    document.getElementById("logoutBtn").addEventListener("click", logoutUser);
    document.getElementById("quickNewComplaintBtn").addEventListener("click", () => switchSection("submit"));
    document.getElementById("viewAllComplaintsBtn").addEventListener("click", () => switchSection("complaints"));
    document.getElementById("topbarNotifBtn").addEventListener("click", () => switchSection("notifications"));
    document.getElementById("backFromDetailBtn").addEventListener("click", () => switchSection(previousSection));

    // Submit complaint form handler
    document.getElementById("submitComplaintForm").addEventListener("submit", (event) => {
        event.preventDefault();
        const category = document.getElementById("complaintCategory").value;
        const title = document.getElementById("complaintTitle").value;
        const priority = document.getElementById("complaintPriority").value;
        const description = document.getElementById("complaintDescription").value;

        if (!category || !title.trim() || !description.trim()) {
            showToast("Please fill in all required complaint fields.", "error");
            return;
        }

        const created = addComplaint(currentUser, {
            category,
            title,
            priority,
            description
        });

        event.target.reset();
        updateStudentHeaderUI();
        showToast(`Complaint ${created.id} submitted successfully!`, "success");
        openComplaintDetail(created.id, "complaints");
    });

    // Live search and filter listeners
    ["studentSearchInput", "studentStatusFilter", "studentCategoryFilter", "studentPriorityFilter"].forEach((id) => {
        const el = document.getElementById(id);
        const eventName = el.tagName === "INPUT" ? "input" : "change";
        el.addEventListener(eventName, renderFilteredComplaints);
    });

    document.getElementById("clearStudentFiltersBtn").addEventListener("click", () => {
        document.getElementById("studentSearchInput").value = "";
        document.getElementById("studentStatusFilter").value = "All";
        document.getElementById("studentCategoryFilter").value = "All";
        document.getElementById("studentPriorityFilter").value = "All";
        renderFilteredComplaints();
    });

    // Event delegation for complaint table actions & detail view actions
    document.addEventListener("click", (event) => {
        const viewBtn = event.target.closest(".js-view-detail");
        if (viewBtn) {
            openComplaintDetail(viewBtn.dataset.id, viewBtn.dataset.from);
            return;
        }

        const withdrawBtn = event.target.closest(".js-withdraw, .js-withdraw-detail");
        if (withdrawBtn) {
            handleWithdraw(withdrawBtn.dataset.id);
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

    // Profile update handler
    document.getElementById("studentProfileForm").addEventListener("submit", (event) => {
        event.preventDefault();
        const email = document.getElementById("profEmail").value.trim();
        const phone = document.getElementById("profPhone").value.trim();
        const updated = updateUserProfile(currentUser.id, { email, phone });
        if (updated) {
            currentUser = updated;
            showToast("Profile contact information updated.", "success");
        }
    });

    // Initial render
    updateStudentHeaderUI();
    refreshNotificationBadges();
    switchSection("overview");
});
