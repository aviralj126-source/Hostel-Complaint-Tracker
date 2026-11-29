# HostelCare – Smart Hostel Complaint Management System

HostelCare is a frontend-only university hostel complaint management portal built with **HTML5**, **CSS3**, **Vanilla JavaScript**, and **Browser LocalStorage**. It requires no backend server, database, Node.js, or external packages.

## Features

- **Role-Based Demo Login**: Separate sign-in flows for **Student** and **Warden**.
- **Student Dashboard**:
  - Live complaint statistics (Total, Pending, In Progress, Resolved).
  - Submit new hostel maintenance complaints with category, priority, and description.
  - Search and filter complaint history by ID/keyword, status, category, or priority.
  - Complaint detail page with chronological **Status Timeline**, assigned staff, and warden remarks.
  - Withdraw **Pending** complaints directly from the list or detail page.
  - Real-time notifications whenever the warden updates a complaint.
  - Student profile view with editable contact info.
- **Warden Console**:
  - Overview metrics and prioritized action queue for Pending/In-Progress complaints.
  - Search and filter across all student complaints.
  - Manage complaints: update status, priority, assigned maintenance staff, and remarks.
  - Automatic student notifications and status timeline logging on every update.
- **LocalStorage Persistence**: All users, complaints, notifications, and login sessions persist across page refreshes.

## Demo Credentials

| Role | ID | Password | Details |
| :--- | :--- | :--- | :--- |
| **Student** | `12304567` | `student123` | Aviral Jain, Block 32, Room 3208 |
| **Warden** | `WARDEN-01` | `admin123` | Dr. Rajesh Verma, Chief Hostel Warden |

## Project Structure

```text
HostelCare/
├── index.html
├── student-dashboard.html
├── admin-dashboard.html
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   ├── storage.js
│   ├── student.js
│   └── admin.js
└── README.md
```

## How to Run Using VS Code Live Server

1. Open the **`HostelCare`** folder in **Visual Studio Code**.
2. Install the **Live Server** extension (by Ritwick Dey) if not already installed.
3. Right-click **`index.html`** in the VS Code Explorer and select **Open with Live Server**.
4. The portal will open in your browser. Click **Fill Student Demo** or **Fill Warden Demo** (or enter credentials manually) to explore the application.
5. To restore the initial sample complaints at any time, click **Reset Demo Data in LocalStorage** on the login page.
