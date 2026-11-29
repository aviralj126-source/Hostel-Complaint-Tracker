/**
 * storage.js
 * Handles all Browser LocalStorage operations for HostelCare.
 * Stores and retrieves users, complaints, notifications, and the login session.
 * Also seeds initial sample data on the first visit.
 */

const STORAGE_KEYS = {
    INITIALIZED: "hostelcare_initialized",
    USERS: "hostelcare_users",
    COMPLAINTS: "hostelcare_complaints",
    NOTIFICATIONS: "hostelcare_notifications",
    SESSION: "hostelcare_session"
};

/**
 * Sample users pre-loaded for the demo.
 * Includes the required demo Student (12304567) and Warden (WARDEN-01),
 * plus one extra student so the warden dashboard shows multiple students.
 */
const DEFAULT_USERS = [
    {
        id: "12304567",
        password: "student123",
        role: "student",
        name: "Aviral Jain",
        hostel: "Block 32",
        room: "3208",
        email: "aviral.12304567@hostelcare.edu",
        phone: "+91 98765 43210",
        program: "B.Tech Computer Science & Engineering",
        semester: "4th Semester"
    },
    {
        id: "12305102",
        password: "student123",
        role: "student",
        name: "Sneha Sharma",
        hostel: "Block 18",
        room: "1814",
        email: "sneha.12305102@hostelcare.edu",
        phone: "+91 98220 11223",
        program: "BBA (Hons.)",
        semester: "2nd Semester"
    },
    {
        id: "WARDEN-01",
        password: "admin123",
        role: "warden",
        name: "Dr. Rajesh Verma",
        hostel: "All Hostel Blocks",
        room: "Warden Office 101",
        email: "warden.01@hostelcare.edu",
        phone: "+91 98111 22334",
        program: "Hostel Administration",
        semester: "Chief Hostel Warden"
    }
];

/**
 * Sample complaints pre-loaded for demonstration.
 */
const DEFAULT_COMPLAINTS = [
    {
        id: "HC-2026-1001",
        studentId: "12304567",
        studentName: "Aviral Jain",
        hostel: "Block 32",
        room: "3208",
        category: "Electrical",
        title: "Ceiling fan regulator making sparks and noise",
        description: "The ceiling fan speed regulator in room 3208 sparks occasionally when switched to speed 3 and produces a humming noise.",
        priority: "High",
        status: "In Progress",
        assignedStaff: "Ramesh Kumar (Electrician)",
        wardenRemarks: "Electrician assigned for inspection today between 3:00 PM and 5:00 PM.",
        createdAt: "2026-11-25T09:30:00.000Z",
        updatedAt: "2026-11-26T11:15:00.000Z",
        timeline: [
            {
                status: "Pending",
                note: "Complaint submitted by student.",
                updatedBy: "Aviral Jain (12304567)",
                timestamp: "2026-11-25T09:30:00.000Z"
            },
            {
                status: "In Progress",
                note: "Assigned to Ramesh Kumar (Electrician). Scheduled replacement of regulator.",
                updatedBy: "Dr. Rajesh Verma (WARDEN-01)",
                timestamp: "2026-11-26T11:15:00.000Z"
            }
        ]
    },
    {
        id: "HC-2026-1002",
        studentId: "12304567",
        studentName: "Aviral Jain",
        hostel: "Block 32",
        room: "3208",
        category: "Wi-Fi / Network",
        title: "Frequent Wi-Fi disconnection on 3rd floor",
        description: "Hostel Wi-Fi access point near Room 3208 disconnects every 15-20 minutes during evening hours, affecting online lectures.",
        priority: "Medium",
        status: "Pending",
        assignedStaff: "Unassigned",
        wardenRemarks: "",
        createdAt: "2026-11-28T16:45:00.000Z",
        updatedAt: "2026-11-28T16:45:00.000Z",
        timeline: [
            {
                status: "Pending",
                note: "Complaint submitted by student.",
                updatedBy: "Aviral Jain (12304567)",
                timestamp: "2026-11-28T16:45:00.000Z"
            }
        ]
    },
    {
        id: "HC-2026-1003",
        studentId: "12304567",
        studentName: "Aviral Jain",
        hostel: "Block 32",
        room: "3208",
        category: "Plumbing",
        title: "Washroom tap leaking continuously",
        description: "The washbasin tap in the shared wing washroom outside 3208 does not close fully and keeps dripping water.",
        priority: "Low",
        status: "Resolved",
        assignedStaff: "Suresh Yadav (Plumber)",
        wardenRemarks: "Washer replaced and valve tightened. Issue verified and closed.",
        createdAt: "2026-11-18T08:15:00.000Z",
        updatedAt: "2026-11-20T14:20:00.000Z",
        timeline: [
            {
                status: "Pending",
                note: "Complaint submitted by student.",
                updatedBy: "Aviral Jain (12304567)",
                timestamp: "2026-11-18T08:15:00.000Z"
            },
            {
                status: "In Progress",
                note: "Plumber Suresh Yadav dispatched to inspect washroom wing.",
                updatedBy: "Dr. Rajesh Verma (WARDEN-01)",
                timestamp: "2026-11-19T10:00:00.000Z"
            },
            {
                status: "Resolved",
                note: "Tap washer replaced. Leak completely stopped.",
                updatedBy: "Dr. Rajesh Verma (WARDEN-01)",
                timestamp: "2026-11-20T14:20:00.000Z"
            }
        ]
    },
    {
        id: "HC-2026-1004",
        studentId: "12305102",
        studentName: "Sneha Sharma",
        hostel: "Block 18",
        room: "1814",
        category: "Furniture",
        title: "Study chair wheel broken",
        description: "One of the caster wheels of the study chair broke off, making it wobble while sitting.",
        priority: "Low",
        status: "Pending",
        assignedStaff: "Unassigned",
        wardenRemarks: "",
        createdAt: "2026-11-27T12:10:00.000Z",
        updatedAt: "2026-11-27T12:10:00.000Z",
        timeline: [
            {
                status: "Pending",
                note: "Complaint submitted by student.",
                updatedBy: "Sneha Sharma (12305102)",
                timestamp: "2026-11-27T12:10:00.000Z"
            }
        ]
    },
    {
        id: "HC-2026-1005",
        studentId: "12305102",
        studentName: "Sneha Sharma",
        hostel: "Block 18",
        room: "1814",
        category: "Water & Sanitation",
        title: "RO drinking water cooler warm on 2nd floor",
        description: "The cooling unit of the drinking water dispenser on Block 18, 2nd floor is not cooling properly.",
        priority: "Urgent",
        status: "In Progress",
        assignedStaff: "Vikram Singh (Maintenance)",
        wardenRemarks: "Technician called to check compressor and filter.",
        createdAt: "2026-11-26T07:50:00.000Z",
        updatedAt: "2026-11-27T09:00:00.000Z",
        timeline: [
            {
                status: "Pending",
                note: "Complaint submitted by student.",
                updatedBy: "Sneha Sharma (12305102)",
                timestamp: "2026-11-26T07:50:00.000Z"
            },
            {
                status: "In Progress",
                note: "Escalated to Urgent. Maintenance technician assigned.",
                updatedBy: "Dr. Rajesh Verma (WARDEN-01)",
                timestamp: "2026-11-27T09:00:00.000Z"
            }
        ]
    }
];

/**
 * Sample notifications pre-loaded for demonstration.
 */
const DEFAULT_NOTIFICATIONS = [
    {
        id: "NOTIF-1001",
        userId: "12304567",
        complaintId: "HC-2026-1001",
        title: "Complaint In Progress",
        message: "Your complaint HC-2026-1001 (Ceiling fan regulator making sparks and noise) was assigned to Ramesh Kumar (Electrician).",
        type: "info",
        isRead: false,
        createdAt: "2026-11-26T11:15:00.000Z"
    },
    {
        id: "NOTIF-1002",
        userId: "12304567",
        complaintId: "HC-2026-1003",
        title: "Complaint Resolved",
        message: "Your complaint HC-2026-1003 (Washroom tap leaking continuously) has been marked Resolved.",
        type: "success",
        isRead: true,
        createdAt: "2026-11-20T14:20:00.000Z"
    },
    {
        id: "NOTIF-1003",
        userId: "WARDEN-01",
        complaintId: "HC-2026-1002",
        title: "New Complaint Filed",
        message: "Aviral Jain (Block 32, Room 3208) filed complaint HC-2026-1002: Frequent Wi-Fi disconnection on 3rd floor.",
        type: "warning",
        isRead: false,
        createdAt: "2026-11-28T16:45:00.000Z"
    }
];

/**
 * Initializes LocalStorage with sample data if it has not been seeded yet.
 */
function initializeStorage() {
    const isInitialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);
    if (!isInitialized) {
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(DEFAULT_USERS));
        localStorage.setItem(STORAGE_KEYS.COMPLAINTS, JSON.stringify(DEFAULT_COMPLAINTS));
        localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(DEFAULT_NOTIFICATIONS));
        localStorage.setItem(STORAGE_KEYS.INITIALIZED, "true");
    }
}

/**
 * Reads and parses JSON data safely from LocalStorage.
 */
function readStorage(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
        console.error("Failed to read LocalStorage key:", key, error);
        return fallback;
    }
}

/**
 * Writes JSON data safely to LocalStorage.
 */
function writeStorage(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

/* ==================== User & Session Functions ==================== */

function getUsers() {
    initializeStorage();
    return readStorage(STORAGE_KEYS.USERS, []);
}

function getUserById(userId) {
    const users = getUsers();
    return users.find((user) => user.id === userId) || null;
}

function updateUserProfile(userId, updatedFields) {
    const users = getUsers();
    const index = users.findIndex((user) => user.id === userId);
    if (index === -1) return null;

    users[index] = {
        ...users[index],
        ...updatedFields
    };
    writeStorage(STORAGE_KEYS.USERS, users);
    return users[index];
}

function getSession() {
    return readStorage(STORAGE_KEYS.SESSION, null);
}

function setSession(user) {
    const sessionData = {
        userId: user.id,
        role: user.role,
        loginTime: new Date().toISOString()
    };
    writeStorage(STORAGE_KEYS.SESSION, sessionData);
}

function clearSession() {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
}

function getLoggedInUser() {
    const session = getSession();
    if (!session || !session.userId) return null;
    return getUserById(session.userId);
}

/* ==================== Complaint Functions ==================== */

function getComplaints() {
    initializeStorage();
    return readStorage(STORAGE_KEYS.COMPLAINTS, []);
}

function saveComplaints(complaints) {
    writeStorage(STORAGE_KEYS.COMPLAINTS, complaints);
}

function getComplaintById(complaintId) {
    const complaints = getComplaints();
    return complaints.find((item) => item.id === complaintId) || null;
}

function getComplaintsByStudent(studentId) {
    const complaints = getComplaints();
    return complaints.filter((item) => item.studentId === studentId);
}

/**
 * Generates the next sequential complaint ID like HC-2026-1006.
 */
function generateComplaintId() {
    const complaints = getComplaints();
    let maxNumber = 1000;
    complaints.forEach((item) => {
        const parts = item.id.split("-");
        const num = parseInt(parts[2], 10);
        if (!isNaN(num) && num > maxNumber) {
            maxNumber = num;
        }
    });
    return "HC-2026-" + (maxNumber + 1);
}

/**
 * Creates a new complaint, saves it to LocalStorage, and notifies the warden.
 */
function addComplaint(student, formData) {
    const complaints = getComplaints();
    const now = new Date().toISOString();
    const newId = generateComplaintId();

    const newComplaint = {
        id: newId,
        studentId: student.id,
        studentName: student.name,
        hostel: student.hostel,
        room: student.room,
        category: formData.category,
        title: formData.title.trim(),
        description: formData.description.trim(),
        priority: formData.priority,
        status: "Pending",
        assignedStaff: "Unassigned",
        wardenRemarks: "",
        createdAt: now,
        updatedAt: now,
        timeline: [
            {
                status: "Pending",
                note: "Complaint submitted by student.",
                updatedBy: `${student.name} (${student.id})`,
                timestamp: now
            }
        ]
    };

    complaints.unshift(newComplaint);
    saveComplaints(complaints);

    // Notify the warden about the newly created complaint
    addNotification({
        userId: "WARDEN-01",
        complaintId: newId,
        title: "New Complaint Filed",
        message: `${student.name} (${student.hostel}, Room ${student.room}) filed ${newId}: ${newComplaint.title}`,
        type: "warning"
    });

    return newComplaint;
}

/**
 * Allows a student to withdraw their own Pending complaint.
 */
function withdrawComplaint(complaintId, student) {
    const complaints = getComplaints();
    const index = complaints.findIndex((item) => item.id === complaintId);
    if (index === -1) return { success: false, message: "Complaint not found." };

    const complaint = complaints[index];
    if (complaint.studentId !== student.id) {
        return { success: false, message: "Unauthorized action." };
    }
    if (complaint.status !== "Pending") {
        return { success: false, message: "Only pending complaints can be withdrawn." };
    }

    const now = new Date().toISOString();
    complaint.status = "Withdrawn";
    complaint.updatedAt = now;
    complaint.timeline.push({
        status: "Withdrawn",
        note: "Complaint withdrawn by student.",
        updatedBy: `${student.name} (${student.id})`,
        timestamp: now
    });

    complaints[index] = complaint;
    saveComplaints(complaints);

    addNotification({
        userId: "WARDEN-01",
        complaintId: complaint.id,
        title: "Complaint Withdrawn",
        message: `${student.name} withdrew pending complaint ${complaint.id} (${complaint.title}).`,
        type: "info"
    });

    return { success: true, complaint: complaint };
}

/**
 * Allows the warden to update status, priority, assigned staff, and remarks.
 * Automatically adds a timeline entry and sends a notification to the student.
 */
function updateComplaintByWarden(complaintId, warden, updates) {
    const complaints = getComplaints();
    const index = complaints.findIndex((item) => item.id === complaintId);
    if (index === -1) return null;

    const complaint = complaints[index];
    const oldStatus = complaint.status;
    const oldPriority = complaint.priority;
    const oldStaff = complaint.assignedStaff;
    const oldRemarks = complaint.wardenRemarks;
    const now = new Date().toISOString();

    complaint.status = updates.status;
    complaint.priority = updates.priority;
    complaint.assignedStaff = updates.assignedStaff.trim() || "Unassigned";
    complaint.wardenRemarks = updates.wardenRemarks.trim();
    complaint.updatedAt = now;

    // Build a descriptive note for the status timeline
    const changes = [];
    if (oldStatus !== complaint.status) {
        changes.push(`Status changed from ${oldStatus} to ${complaint.status}`);
    }
    if (oldPriority !== complaint.priority) {
        changes.push(`Priority set to ${complaint.priority}`);
    }
    if (oldStaff !== complaint.assignedStaff) {
        changes.push(`Assigned staff: ${complaint.assignedStaff}`);
    }
    if (complaint.wardenRemarks && complaint.wardenRemarks !== oldRemarks) {
        changes.push(`Remarks: "${complaint.wardenRemarks}"`);
    }

    const timelineNote = changes.length > 0
        ? changes.join(" | ")
        : "Complaint details reviewed and updated by Warden.";

    complaint.timeline.push({
        status: complaint.status,
        note: timelineNote,
        updatedBy: `${warden.name} (${warden.id})`,
        timestamp: now
    });

    complaints[index] = complaint;
    saveComplaints(complaints);

    // Send notification to the student whenever the warden updates the complaint
    let notifType = "info";
    if (complaint.status === "Resolved") notifType = "success";
    if (complaint.status === "Rejected") notifType = "warning";

    const notifTitle = oldStatus !== complaint.status
        ? `Complaint ${complaint.status}`
        : "Complaint Updated";

    const notifMessage = oldStatus !== complaint.status
        ? `Your complaint ${complaint.id} (${complaint.title}) status changed to ${complaint.status}.`
        : `Warden updated details on your complaint ${complaint.id} (${complaint.title}).`;

    addNotification({
        userId: complaint.studentId,
        complaintId: complaint.id,
        title: notifTitle,
        message: notifMessage,
        type: notifType
    });

    return complaint;
}

/* ==================== Notification Functions ==================== */

function getAllNotifications() {
    initializeStorage();
    return readStorage(STORAGE_KEYS.NOTIFICATIONS, []);
}

function getNotificationsForUser(userId) {
    return getAllNotifications().filter((item) => item.userId === userId);
}

function addNotification({ userId, complaintId, title, message, type }) {
    const notifications = getAllNotifications();
    const newNotification = {
        id: "NOTIF-" + Date.now() + "-" + Math.floor(Math.random() * 1000),
        userId: userId,
        complaintId: complaintId,
        title: title,
        message: message,
        type: type || "info",
        isRead: false,
        createdAt: new Date().toISOString()
    };
    notifications.unshift(newNotification);
    writeStorage(STORAGE_KEYS.NOTIFICATIONS, notifications);
    return newNotification;
}

function markNotificationRead(notificationId) {
    const notifications = getAllNotifications();
    const index = notifications.findIndex((item) => item.id === notificationId);
    if (index !== -1) {
        notifications[index].isRead = true;
        writeStorage(STORAGE_KEYS.NOTIFICATIONS, notifications);
    }
}

function markAllNotificationsRead(userId) {
    const notifications = getAllNotifications().map((item) => {
        if (item.userId === userId) {
            return { ...item, isRead: true };
        }
        return item;
    });
    writeStorage(STORAGE_KEYS.NOTIFICATIONS, notifications);
}

/**
 * Resets all HostelCare LocalStorage data back to the initial demo state.
 */
function resetDemoData() {
    localStorage.removeItem(STORAGE_KEYS.INITIALIZED);
    localStorage.removeItem(STORAGE_KEYS.USERS);
    localStorage.removeItem(STORAGE_KEYS.COMPLAINTS);
    localStorage.removeItem(STORAGE_KEYS.NOTIFICATIONS);
    localStorage.removeItem(STORAGE_KEYS.SESSION);
    initializeStorage();
}
